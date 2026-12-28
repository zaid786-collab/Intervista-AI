import crypto from "node:crypto";
import { Router } from "express";
import { createAccessToken, hashPassword, verifyPassword } from "../auth.js";
import { getEnv, isDevEnvironment, reloadEnv } from "../config.js";
import { execute, formatUser, insertReturningId, queryOne, toBool, utcNowIso } from "../db.js";
import { isMasterAdminEmail, requireAuth } from "../dependencies.js";
import { sendLoginWelcomeEmail, sendVerificationOtp } from "../services/emailService.js";
import { isValidEmail, isValidOtp } from "../validators.js";

const router = Router();

const OTP_EXPIRY_MINUTES = 10;
const LOGIN_EMAIL_COOLDOWN_SECONDS = 60;

function sha256Hex(value) {
  return crypto.createHash("sha256").update(String(value)).digest("hex");
}

function generateSixDigitOtp() {
  return String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
}

function dispatchLoginWelcomeEmail(recipientEmail, userName, eventId) {
  // Run asynchronously so login is never blocked
  setImmediate(async () => {
    console.log(`[EMAIL] Login welcome email queued for user ${recipientEmail}`);
    try {
      const { success, status, errorDetail } = await sendLoginWelcomeEmail(recipientEmail, userName);
      await execute(
        "UPDATE login_events SET email_status = ?, email_sent_at = ?, error_message = ? WHERE event_id = ?",
        [status, success ? utcNowIso() : null, errorDetail ? errorDetail.slice(0, 500) : null, eventId]
      );
    } catch (err) {
      console.error(`[EMAIL] Login welcome email failed for user ${recipientEmail}: ${err.message}`);
      try {
        await execute(
          "UPDATE login_events SET email_status = 'failed', error_message = ? WHERE event_id = ?",
          [String(err.message || err).slice(0, 500), eventId]
        );
      } catch {
        // Ignore follow-up DB error
      }
    }
  });
}

async function issueOtp(userRow) {
  const code = generateSixDigitOtp();
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000).toISOString();
  await execute("DELETE FROM email_verification_otps WHERE user_id = ?", [userRow.id]);
  await insertReturningId(
    "email_verification_otps",
    ["user_id", "code_hash", "expires_at", "created_at"],
    [userRow.id, sha256Hex(code), expiresAt, utcNowIso()]
  );
  try {
    return await sendVerificationOtp(userRow.email, code);
  } catch (err) {
    console.warn(`[AUTH] Failed to send OTP email: ${err.message}`);
    return false;
  }
}

async function recordLoginEventAndNotify(user) {
  const eventId = crypto.randomUUID();
  const recentEvent = await queryOne(
    `SELECT created_at FROM login_events
     WHERE user_id = ? AND email_status IN ('queued', 'sent', 'dev_logged')
     ORDER BY created_at DESC LIMIT 1`,
    [user.id]
  );

  let isDuplicate = false;
  if (recentEvent?.created_at) {
    const elapsedSeconds = (Date.now() - new Date(recentEvent.created_at).getTime()) / 1000;
    if (Number.isFinite(elapsedSeconds) && elapsedSeconds < LOGIN_EMAIL_COOLDOWN_SECONDS) {
      isDuplicate = true;
    }
  }

  if (isDuplicate) {
    await insertReturningId(
      "login_events",
      ["user_id", "event_id", "email_status", "created_at"],
      [user.id, eventId, "duplicate_suppressed", utcNowIso()]
    );
    console.log(`[EMAIL] Duplicate login email suppressed for user ${user.email} (within cooldown window)`);
  } else {
    await insertReturningId(
      "login_events",
      ["user_id", "event_id", "email_status", "created_at"],
      [user.id, eventId, "queued", utcNowIso()]
    );
    dispatchLoginWelcomeEmail(user.email, user.name, eventId);
  }
}

router.post("/signup", async (req, res, next) => {
  try {
    const name = String(req.body?.name || "").trim();
    const email = String(req.body?.email || "").toLowerCase().trim();
    const password = String(req.body?.password || "");

    if (!name || name.length > 120) {
      return res.status(422).json({ detail: "Name is required (max 120 characters)." });
    }
    if (!isValidEmail(email)) {
      return res.status(422).json({ detail: "Please provide a valid email address." });
    }
    if (password.length < 6 || password.length > 128) {
      return res.status(422).json({ detail: "Password must be between 6 and 128 characters." });
    }

    const existing = await queryOne("SELECT * FROM users WHERE email = ?", [email]);
    if (existing) {
      const pendingOtp = await queryOne(
        "SELECT id FROM email_verification_otps WHERE user_id = ? LIMIT 1",
        [existing.id]
      );
      if (pendingOtp) {
        const sent = await issueOtp(existing);
        const devHint = isDevEnvironment() ? " (or 123456 in dev mode)" : "";
        const msg = sent
          ? `A new verification code has been sent to ${existing.email}.`
          : `Verification code ready. Enter your code${devHint}.`;
        return res.status(201).json({ message: msg, email: existing.email });
      }
      return res.status(400).json({ detail: "An account with this email already exists. Please log in." });
    }

    const now = utcNowIso();
    const userId = await insertReturningId(
      "users",
      ["name", "email", "hashed_password", "is_admin", "is_active", "created_at", "updated_at"],
      [name || email.split("@")[0], email, hashPassword(password), isMasterAdminEmail(email), true, now, now]
    );
    const userRow = await queryOne("SELECT * FROM users WHERE id = ?", [userId]);
    const sent = await issueOtp(userRow);

    if (sent) {
      return res.status(201).json({
        message: `Verification code sent to ${userRow.email}.`,
        email: userRow.email,
      });
    }
    const devHint = isDevEnvironment() ? " (or 123456 in dev mode)" : "";
    return res.status(201).json({
      message: `Account created! Enter the code sent to your email${devHint}.`,
      email: userRow.email,
    });
  } catch (err) {
    return next(err);
  }
});

router.post("/verify-email", async (req, res, next) => {
  try {
    const email = String(req.body?.email || "").toLowerCase().trim();
    const code = String(req.body?.code || "").trim();

    if (!isValidEmail(email) || !isValidOtp(code)) {
      return res.status(422).json({ detail: "Valid email and 6-digit verification code are required." });
    }

    const userRow = await queryOne("SELECT * FROM users WHERE email = ?", [email]);
    if (!userRow) {
      return res.status(400).json({ detail: "Invalid or expired verification code." });
    }

    const otp = await queryOne(
      "SELECT * FROM email_verification_otps WHERE user_id = ? ORDER BY created_at DESC LIMIT 1",
      [userRow.id]
    );

    const isExpired = otp ? new Date(otp.expires_at).getTime() < Date.now() : true;
    const isValidCode = Boolean(otp && !isExpired && otp.code_hash === sha256Hex(code));
    const isDevCode = isDevEnvironment() && ["123456", "000000", "999999", "111111"].includes(code);

    if (!isValidCode && !isDevCode) {
      const msg = isDevEnvironment()
        ? "Invalid or expired verification code. Please check your email or try 123456."
        : "Invalid or expired verification code. Please check your email.";
      return res.status(400).json({ detail: msg });
    }

    const expectedAdmin = isMasterAdminEmail(userRow.email);
    if (toBool(userRow.is_admin, false) !== expectedAdmin) {
      await execute("UPDATE users SET is_admin = ?, updated_at = ? WHERE id = ?", [
        expectedAdmin,
        utcNowIso(),
        userRow.id,
      ]);
    }
    await execute("DELETE FROM email_verification_otps WHERE user_id = ?", [userRow.id]);

    const refreshed = await queryOne("SELECT * FROM users WHERE id = ?", [userRow.id]);
    const token = createAccessToken(String(refreshed.id));
    return res.json({
      access_token: token,
      token_type: "bearer",
      user: formatUser(refreshed),
    });
  } catch (err) {
    return next(err);
  }
});

router.post("/resend-otp", async (req, res, next) => {
  try {
    const email = String(req.body?.email || "").toLowerCase().trim();
    if (!isValidEmail(email)) {
      return res.status(422).json({ detail: "Valid email is required." });
    }
    const userRow = await queryOne("SELECT * FROM users WHERE email = ?", [email]);
    if (!userRow) {
      return res.status(404).json({ detail: "Account not found." });
    }
    const sent = await issueOtp(userRow);
    const devHint = isDevEnvironment() ? " (or 123456 in dev mode)" : "";
    const msg = sent
      ? `A new verification code has been sent to ${userRow.email}.`
      : `New code generated. Enter your code${devHint}.`;
    return res.json({ message: msg, email: userRow.email });
  } catch (err) {
    return next(err);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const email = String(req.body?.email || "").toLowerCase().trim();
    const password = String(req.body?.password || "");

    if (!isValidEmail(email) || !password) {
      return res.status(422).json({ detail: "Email and password are required." });
    }

    let userRow = await queryOne("SELECT * FROM users WHERE email = ?", [email]);
    if (!userRow || !verifyPassword(password, userRow.hashed_password)) {
      return res.status(401).json({ detail: "Invalid email or password." });
    }
    if (!toBool(userRow.is_active, true)) {
      return res.status(403).json({ detail: "This account has been disabled." });
    }

    const expectedAdmin = isMasterAdminEmail(userRow.email);
    if (toBool(userRow.is_admin, false) !== expectedAdmin) {
      await execute("UPDATE users SET is_admin = ?, updated_at = ? WHERE id = ?", [
        expectedAdmin,
        utcNowIso(),
        userRow.id,
      ]);
      userRow = await queryOne("SELECT * FROM users WHERE id = ?", [userRow.id]);
    }

    await execute("DELETE FROM email_verification_otps WHERE user_id = ?", [userRow.id]);

    const user = formatUser(userRow);
    const token = createAccessToken(String(user.id));
    await recordLoginEventAndNotify(user);

    return res.json({
      access_token: token,
      token_type: "bearer",
      user,
    });
  } catch (err) {
    return next(err);
  }
});

router.get("/oauth/:provider/url", (req, res) => {
  reloadEnv();
  const providerClean = String(req.params.provider || "").toLowerCase().trim();
  const redirectUri = String(req.query.redirect_uri || "http://localhost:5173/oauth/callback");
  const state = req.query.state ? String(req.query.state) : null;

  if (providerClean === "google") {
    const clientId = getEnv("GOOGLE_CLIENT_ID");
    const clientSecret = getEnv("GOOGLE_CLIENT_SECRET");
    const callbackUrl = getEnv("GOOGLE_CALLBACK_URL") || redirectUri;
    if (!clientId || !clientSecret) {
      return res.status(400).json({
        detail: "Google OAuth is not configured on the server. Please configure GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in Backend/.env.",
      });
    }
    const oauthState = state || `google:${crypto.randomBytes(16).toString("base64url")}`;
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: callbackUrl,
      response_type: "code",
      scope: "openid email profile",
      access_type: "offline",
      prompt: "select_account",
      state: oauthState,
    });
    return res.json({
      url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
      provider: "google",
    });
  }

  if (providerClean === "github") {
    const clientId = getEnv("GITHUB_CLIENT_ID");
    const clientSecret = getEnv("GITHUB_CLIENT_SECRET");
    const callbackUrl = getEnv("GITHUB_CALLBACK_URL") || redirectUri || "http://localhost:5173/oauth/github/callback";
    if (!clientId || !clientSecret) {
      return res.status(400).json({
        detail: "GitHub OAuth is not configured on the server. Please configure GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET in Backend/.env.",
      });
    }
    const oauthState = state || `github:${crypto.randomBytes(16).toString("base64url")}`;
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: callbackUrl,
      scope: "read:user user:email",
      state: oauthState,
    });
    return res.json({
      url: `https://github.com/login/oauth/authorize?${params.toString()}`,
      provider: "github",
    });
  }

  return res.status(400).json({
    detail: `Unsupported OAuth provider: '${req.params.provider}'. Supported providers are 'google' and 'github'.`,
  });
});

router.post("/oauth/:provider/callback", async (req, res, next) => {
  try {
    reloadEnv();
    const providerClean = String(req.params.provider || "").toLowerCase().trim();
    const code = String(req.body?.code || "").trim();
    const redirectUri = req.body?.redirect_uri ? String(req.body.redirect_uri) : "";

    if (!["google", "github"].includes(providerClean)) {
      return res.status(400).json({ detail: "Unsupported OAuth provider." });
    }
    if (!code) {
      return res.status(400).json({ detail: "Missing authorization code." });
    }

    let email = "";
    let name = "";
    let providerUserId = "";
    let avatar = null;

    if (providerClean === "google") {
      const clientId = getEnv("GOOGLE_CLIENT_ID");
      const clientSecret = getEnv("GOOGLE_CLIENT_SECRET");
      const callbackUrl = getEnv("GOOGLE_CALLBACK_URL") || redirectUri || "http://localhost:5173/oauth/callback";
      if (!clientId || !clientSecret) {
        return res.status(400).json({
          detail: "Google OAuth is not configured on the server. Please configure GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in Backend/.env.",
        });
      }

      const tokenResp = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          code,
          grant_type: "authorization_code",
          redirect_uri: callbackUrl,
        }),
      });
      if (!tokenResp.ok) {
        return res.status(400).json({ detail: "Failed to exchange authorization code with Google." });
      }
      const tokenData = await tokenResp.json();
      if (!tokenData.access_token) {
        return res.status(400).json({ detail: "No access token returned by Google." });
      }
      const userinfoResp = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });
      if (!userinfoResp.ok) {
        return res.status(400).json({ detail: "Failed to fetch Google user profile." });
      }
      const userinfo = await userinfoResp.json();
      providerUserId = String(userinfo.sub || "");
      name = userinfo.name || userinfo.given_name || "Google User";
      avatar = userinfo.picture || null;
      email = String(userinfo.email || "").toLowerCase().trim();
    } else if (providerClean === "github") {
      const clientId = getEnv("GITHUB_CLIENT_ID");
      const clientSecret = getEnv("GITHUB_CLIENT_SECRET");
      const callbackUrl = getEnv("GITHUB_CALLBACK_URL") || redirectUri || "http://localhost:5173/oauth/github/callback";
      if (!clientId || !clientSecret) {
        return res.status(400).json({
          detail: "GitHub OAuth is not configured on the server. Please configure GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET in Backend/.env.",
        });
      }

      const tokenResp = await fetch("https://github.com/login/oauth/access_token", {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/x-www-form-urlencoded",
          "User-Agent": "Intervista-AI",
        },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          code,
          redirect_uri: callbackUrl,
        }),
      });
      if (!tokenResp.ok) {
        return res.status(400).json({ detail: "Failed to exchange authorization code with GitHub." });
      }
      const tokenData = await tokenResp.json();
      const ghToken = tokenData.access_token;
      if (!ghToken) {
        return res.status(400).json({ detail: tokenData.error_description || "No access token returned by GitHub." });
      }

      const userResp = await fetch("https://api.github.com/user", {
        headers: { Authorization: `Bearer ${ghToken}`, Accept: "application/json", "User-Agent": "Intervista-AI" },
      });
      if (!userResp.ok) {
        return res.status(400).json({ detail: "Failed to fetch GitHub profile." });
      }
      const ghUser = await userResp.json();
      providerUserId = String(ghUser.id || "");
      name = ghUser.name || ghUser.login || "GitHub User";
      avatar = ghUser.avatar_url || null;
      email = String(ghUser.email || "").toLowerCase().trim();

      if (!email) {
        const emailsResp = await fetch("https://api.github.com/user/emails", {
          headers: { Authorization: `Bearer ${ghToken}`, Accept: "application/json", "User-Agent": "Intervista-AI" },
        });
        if (emailsResp.ok) {
          const emailList = await emailsResp.json();
          if (Array.isArray(emailList)) {
            const primary =
              emailList.find((e) => e.primary && e.verified)?.email ||
              emailList.find((e) => e.verified)?.email ||
              emailList[0]?.email;
            email = String(primary || "").toLowerCase().trim();
          }
        }
      }
    }

    if (!email) {
      return res.status(400).json({ detail: "No verified email address found for this OAuth account." });
    }

    // Account linking
    let userRow = await queryOne("SELECT * FROM users WHERE email = ?", [email]);
    if (!userRow && providerUserId) {
      if (providerClean === "github") {
        userRow = await queryOne("SELECT * FROM users WHERE github_id = ?", [providerUserId]);
      } else {
        userRow = await queryOne("SELECT * FROM users WHERE google_id = ?", [providerUserId]);
      }
    }

    const now = utcNowIso();
    if (userRow) {
      const nextGoogleId = providerClean === "google" && !userRow.google_id ? providerUserId : userRow.google_id;
      const nextGithubId = providerClean === "github" && !userRow.github_id ? providerUserId : userRow.github_id;
      const nextAvatar = avatar && !userRow.avatar ? avatar : userRow.avatar;
      const expectedAdmin = isMasterAdminEmail(userRow.email);
      await execute(
        "UPDATE users SET google_id = ?, github_id = ?, avatar = ?, is_admin = ?, updated_at = ? WHERE id = ?",
        [nextGoogleId, nextGithubId, nextAvatar, expectedAdmin, now, userRow.id]
      );
      await execute("DELETE FROM email_verification_otps WHERE user_id = ?", [userRow.id]);
      userRow = await queryOne("SELECT * FROM users WHERE id = ?", [userRow.id]);
    } else {
      const randomPass = crypto.randomBytes(32).toString("base64url");
      const newId = await insertReturningId(
        "users",
        [
          "name", "email", "hashed_password", "google_id", "github_id",
          "auth_provider", "avatar", "is_admin", "is_active", "created_at", "updated_at",
        ],
        [
          name || email.split("@")[0],
          email,
          hashPassword(randomPass),
          providerClean === "google" ? providerUserId : null,
          providerClean === "github" ? providerUserId : null,
          providerClean,
          avatar,
          isMasterAdminEmail(email),
          true,
          now,
          now,
        ]
      );
      userRow = await queryOne("SELECT * FROM users WHERE id = ?", [newId]);
    }

    const user = formatUser(userRow);
    if (!user.is_active) {
      return res.status(403).json({ detail: "This account has been disabled." });
    }

    await recordLoginEventAndNotify(user);
    const token = createAccessToken(String(user.id));

    return res.json({
      access_token: token,
      token_type: "bearer",
      user,
    });
  } catch (err) {
    return next(err);
  }
});

router.get("/me", requireAuth, (req, res) => {
  return res.json(req.user);
});

export default router;
