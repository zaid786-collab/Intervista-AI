import nodemailer from "nodemailer";
import { reloadEnv } from "../config.js";

reloadEnv();

export function isSmtpConfigured() {
  const host = process.env.SMTP_HOST;
  const username = process.env.SMTP_USERNAME;
  const password = process.env.SMTP_PASSWORD;
  const sender = process.env.SMTP_FROM || username;
  return Boolean(host && username && password && sender);
}

export function isEmailApiConfigured() {
  const apiKey = process.env.EMAIL_PROVIDER_API_KEY || process.env.RESEND_API_KEY;
  return Boolean(apiKey && apiKey.trim());
}

export function getConfiguredSender() {
  const sender = process.env.EMAIL_FROM || process.env.SMTP_FROM;
  if (sender) return sender;
  const username = process.env.SMTP_USERNAME;
  const fromName = process.env.EMAIL_FROM_NAME || "Intervista AI";
  if (username) return `${fromName} <${username}>`;
  return `${fromName} <no-reply@intervista.ai>`;
}

function createSmtpTransport() {
  const host = process.env.SMTP_HOST;
  const username = process.env.SMTP_USERNAME;
  // Clean whitespace often found in copied Gmail App Passwords (e.g. 'abcd efgh ijkl mnop')
  const password = (process.env.SMTP_PASSWORD || "").replace(/\s+/g, "");
  const port = Number.parseInt(process.env.SMTP_PORT || "587", 10);

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user: username, pass: password },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 10000,
  });
}

async function sendViaResend({ apiKey, from, to, subject, text, html }) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const payload = { from, to: [to], subject, text };
    if (html) payload.html = html;
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey.trim()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    if (res.status >= 200 && res.status < 300) {
      return { ok: true, status: res.status, body: "" };
    }
    const errText = await res.text().catch(() => "");
    return { ok: false, status: res.status, body: errText.slice(0, 200) };
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Send a verification code using Resend API (if configured) or SMTP, or log in dev mode.
 */
export async function sendVerificationOtp(recipient, code) {
  reloadEnv();
  const resendApiKey = process.env.RESEND_API_KEY;
  const otpText =
    `Your Intervista AI verification code is: ${code}\n\n` +
    "It expires in 10 minutes. Do not share this code with anyone.";

  if (resendApiKey && resendApiKey.trim()) {
    const sender = process.env.EMAIL_FROM || process.env.SMTP_FROM || "onboarding@resend.dev";
    try {
      const res = await sendViaResend({
        apiKey: resendApiKey,
        from: sender,
        to: recipient,
        subject: "Your Intervista AI verification code",
        text: otpText,
      });
      if (res.ok) {
        console.log(`[EMAIL] Verification email successfully sent to ${recipient} via Resend`);
        return true;
      }
      console.warn(
        `[EMAIL] Resend API delivery failed for ${recipient} with status ${res.status}: ${res.body}. Falling back to SMTP.`
      );
    } catch (resendErr) {
      console.warn(`[EMAIL] Resend API request exception for ${recipient}: ${resendErr.message}. Falling back to SMTP.`);
    }
  }

  if (!isSmtpConfigured()) {
    console.log("\n==========================================");
    console.log(`[DEV AUTH OTP] Verification Code for ${recipient}: ${code}`);
    console.log("==========================================\n");
    return false;
  }

  try {
    const transporter = createSmtpTransport();
    const sender = process.env.SMTP_FROM || process.env.SMTP_USERNAME;
    await transporter.sendMail({
      from: sender,
      to: recipient,
      subject: "Your Intervista AI verification code",
      text: otpText,
    });
    console.log(`[EMAIL] Verification email successfully sent to ${recipient}`);
    return true;
  } catch (err) {
    console.warn(`[EMAIL] SMTP sending failed: ${err.message}. Falling back to OTP logging.`);
    console.log("\n==========================================");
    console.log(`[FALLBACK AUTH OTP] Could not reach SMTP (${err.message}).`);
    console.log(`[AUTH OTP] Verification Code for ${recipient}: ${code}`);
    console.log("==========================================\n");
    return false;
  }
}

/**
 * Send a confirmation email to the candidate when they apply for a recommended job.
 */
export async function sendJobApplicationEmail({
  recipient,
  userName,
  company,
  role,
  location = "Remote / Hybrid",
  salary = "Competitive",
}) {
  reloadEnv();
  const userDisplay = userName || "Candidate";
  const subject = `Application Confirmed: ${role} at ${company} ✦ Intervista AI`;

  const textContent =
    `Hello ${userDisplay},\n\n` +
    `Great news! Your application for the position of ${role} at ${company} has been successfully submitted through Intervista AI.\n\n` +
    `Application Details:\n` +
    `• Company: ${company}\n` +
    `• Position: ${role}\n` +
    `• Location: ${location}\n` +
    `• Package / Compensation: ${salary}\n` +
    `• Status: Profile & ATS Resume Sent to Hiring Team\n\n` +
    `Next Steps:\n` +
    `1. Practice targeted mock interviews for ${company} in your Intervista AI Dashboard.\n` +
    `2. Keep your algorithm problem-solving and system design streak active.\n` +
    `3. You will receive interview scheduling invitations as recruiters review candidate metrics.\n\n` +
    `Best regards,\n` +
    `The Intervista AI Career & Placement Team\n` +
    `https://intervista.ai\n`;

  if (!isSmtpConfigured()) {
    console.log("\n==========================================");
    console.log("[DEV JOB APPLICATION EMAIL]");
    console.log(`To: ${recipient}`);
    console.log(`Subject: ${subject}`);
    console.log(`Details: ${role} at ${company} (${location} | ${salary})`);
    console.log("==========================================\n");
    return true;
  }

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <body style="margin: 0; padding: 20px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #050814; color: #f8fafc;">
      <div style="max-width: 580px; margin: 0 auto; background: #0c111e; border: 1px solid rgba(255,255,255,0.12); border-radius: 16px; padding: 32px; box-shadow: 0 10px 30px rgba(0,0,0,0.5);">
        <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 24px;">
          <div style="background: linear-gradient(135deg, #2563eb, #38bdf8); color: #fff; width: 36px; height: 36px; border-radius: 10px; display: inline-flex; align-items: center; justify-content: center; font-size: 18px; font-weight: bold;">✦</div>
          <h2 style="margin: 0; color: #ffffff; font-size: 20px;">Intervista AI Career Portal</h2>
        </div>
        <p style="font-size: 15px; color: #cbd5e1; line-height: 1.5;">Hello <strong>${userDisplay}</strong>,</p>
        <p style="font-size: 14px; color: #94a3b8; line-height: 1.6;">
          Your application for <strong style="color: #38bdf8;">${role}</strong> at <strong style="color: #ffffff;">${company}</strong> has been successfully received and submitted!
        </p>
        <div style="background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08); border-radius: 12px; padding: 18px; margin: 20px 0;">
          <h3 style="margin: 0 0 12px 0; font-size: 14px; color: #38bdf8; text-transform: uppercase; letter-spacing: 0.5px;">Application Summary</h3>
          <div style="font-size: 13.5px; color: #cbd5e1; line-height: 1.8;">
            <div><strong>Company:</strong> ${company}</div>
            <div><strong>Role:</strong> ${role}</div>
            <div><strong>Location:</strong> ${location}</div>
            <div><strong>Package:</strong> ${salary}</div>
            <div><strong>Status:</strong> Profile &amp; Verified Scores Submitted</div>
          </div>
        </div>
        <p style="font-size: 13.5px; color: #94a3b8; line-height: 1.6;">
          <strong>Next Steps:</strong> Prepare for technical rounds by running simulated ${company} mock interviews on your Intervista AI dashboard.
        </p>
        <div style="margin-top: 28px; padding-top: 20px; border-top: 1px solid rgba(255,255,255,0.08); font-size: 12px; color: #64748b; text-align: center;">
          Intervista AI • Advanced Agentic Interview Intelligence • <a href="https://intervista.ai" style="color: #38bdf8; text-decoration: none;">Dashboard</a>
        </div>
      </div>
    </body>
    </html>
  `;

  try {
    const transporter = createSmtpTransport();
    const sender = process.env.SMTP_FROM || process.env.SMTP_USERNAME;
    await transporter.sendMail({
      from: sender,
      to: recipient,
      subject,
      text: textContent,
      html: htmlContent,
    });
    console.log(`[EMAIL] Job application confirmation email successfully sent to ${recipient}`);
    return true;
  } catch (err) {
    console.warn(`[EMAIL] SMTP sending job application email failed: ${err.message}`);
    console.log("\n==========================================");
    console.log(`[FALLBACK JOB EMAIL] To: ${recipient} (${role} at ${company})`);
    console.log("==========================================\n");
    return false;
  }
}

/**
 * Send an instant feedback notification email directly to Intervista AI's Gmail.
 */
export async function sendFeedbackEmail({
  name = "",
  email = "",
  feedbackType = "General Feedback",
  rating = null,
  messageText = "",
  pageContext = "Home Page",
}) {
  reloadEnv();
  const destinationEmail =
    process.env.FEEDBACK_RECEIVER_EMAIL || process.env.SMTP_USERNAME || "intervistaai06@gmail.com";
  const userName = name && name.trim() ? name.trim() : "Anonymous Visitor";
  const userEmail = email && email.trim() ? email.trim() : "Not provided";
  const validRating = rating && rating >= 1 && rating <= 5 ? Math.floor(rating) : null;
  const starsHtml = validRating ? "★".repeat(validRating) + "☆".repeat(5 - validRating) : "";
  const ratingDisplay = validRating ? `${validRating} / 5 Stars ${starsHtml}` : "Not Rated";

  const subject = `✦ [Instant Feedback] ${feedbackType} from ${userName} (${ratingDisplay})`;
  const textContent =
    `New Feedback Received via Intervista AI (${pageContext})\n` +
    `====================================================\n\n` +
    `• Type: ${feedbackType}\n` +
    `• Rating: ${ratingDisplay}\n` +
    `• Submitter Name: ${userName}\n` +
    `• Submitter Email: ${userEmail}\n` +
    `• Origin Page: ${pageContext}\n\n` +
    `Message / Feedback:\n` +
    `-------------------\n` +
    `${messageText}\n\n` +
    `====================================================\n` +
    `Intervista AI Instant Feedback System`;

  if (!isSmtpConfigured()) {
    console.log("\n==========================================");
    console.log("[DEV INSTANT FEEDBACK RECEIVED]");
    console.log(`To: ${destinationEmail}`);
    console.log(`Subject: ${subject}`);
    console.log(`From: ${userName} <${userEmail}>`);
    console.log(`Type: ${feedbackType} | Rating: ${ratingDisplay}`);
    console.log(`Message: ${messageText}`);
    console.log("==========================================\n");
    return true;
  }

  const replyCta =
    email && email.includes("@")
      ? `<div style="text-align: center; margin: 26px 0 12px 0;">
          <a href="mailto:${userEmail}?subject=Re:%20Thank%20you%20for%20your%20feedback%20on%20Intervista%20AI" style="display: inline-block; background: linear-gradient(90deg, #2563eb, #0284c7); color: #ffffff; text-decoration: none; padding: 12px 28px; border-radius: 10px; font-weight: 600; font-size: 14px;">
            Reply to ${userName} →
          </a>
        </div>`
      : "";

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"></head>
    <body style="margin: 0; padding: 24px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #050814; color: #f8fafc;">
      <div style="max-width: 600px; margin: 0 auto; background: #0b1120; border: 1px solid rgba(56, 189, 248, 0.25); border-radius: 16px; padding: 32px; box-shadow: 0 16px 40px rgba(0,0,0,0.6);">
        <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid rgba(255,255,255,0.08); padding-bottom: 18px; margin-bottom: 24px;">
          <div>
            <span style="font-size: 11px; font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase; color: #38bdf8; display: block; margin-bottom: 4px;">INTERVISTA AI NOTIFICATION</span>
            <h2 style="margin: 0; font-size: 22px; color: #ffffff; font-weight: 700;">Instant Feedback Received</h2>
          </div>
          <div style="background: linear-gradient(135deg, #2563eb, #06b6d4); color: #fff; padding: 6px 14px; border-radius: 20px; font-size: 12px; font-weight: 600;">
            ${feedbackType}
          </div>
        </div>
        <div style="background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06); border-radius: 12px; padding: 20px; margin-bottom: 24px;">
          <table style="width: 100%; border-collapse: collapse; font-size: 14px; color: #cbd5e1;">
            <tr>
              <td style="padding: 6px 0; color: #94a3b8; width: 130px;">Rating:</td>
              <td style="padding: 6px 0; color: #fbbf24; font-size: 16px; font-weight: bold;">
                ${validRating ? `${starsHtml} (${validRating}/5)` : "<span style='color:#94a3b8; font-size:13px;'>Not rated</span>"}
              </td>
            </tr>
            <tr>
              <td style="padding: 6px 0; color: #94a3b8;">User Name:</td>
              <td style="padding: 6px 0; color: #ffffff; font-weight: 600;">${userName}</td>
            </tr>
            <tr>
              <td style="padding: 6px 0; color: #94a3b8;">Email:</td>
              <td style="padding: 6px 0;">
                ${email ? `<a href="mailto:${userEmail}" style="color: #38bdf8; text-decoration: none;">${userEmail}</a>` : "<span style='color:#64748b;'>Not provided</span>"}
              </td>
            </tr>
            <tr>
              <td style="padding: 6px 0; color: #94a3b8;">Page Context:</td>
              <td style="padding: 6px 0; color: #94a3b8;">${pageContext}</td>
            </tr>
          </table>
        </div>
        <div style="margin-bottom: 24px;">
          <h4 style="margin: 0 0 10px 0; font-size: 13px; text-transform: uppercase; letter-spacing: 0.8px; color: #38bdf8;">Feedback Message</h4>
          <div style="background: #060913; border: 1px solid rgba(255,255,255,0.1); border-left: 4px solid #38bdf8; border-radius: 8px; padding: 18px; color: #f1f5f9; font-size: 15px; line-height: 1.7; white-space: pre-wrap;">${messageText}</div>
        </div>
        ${replyCta}
        <div style="margin-top: 28px; padding-top: 20px; border-top: 1px solid rgba(255,255,255,0.06); font-size: 12px; color: #64748b; text-align: center;">
          Sent automatically from Intervista AI Instant Feedback System • <a href="https://intervista.ai" style="color: #38bdf8; text-decoration: none;">Intervista AI</a>
        </div>
      </div>
    </body>
    </html>
  `;

  try {
    const transporter = createSmtpTransport();
    const sender = process.env.SMTP_FROM || process.env.SMTP_USERNAME;
    const mailOptions = {
      from: sender,
      to: destinationEmail,
      subject,
      text: textContent,
      html: htmlContent,
    };
    if (email && email.includes("@")) {
      mailOptions.replyTo = email.trim();
    }
    await transporter.sendMail(mailOptions);
    console.log(`[EMAIL] Instant feedback email successfully sent to ${destinationEmail}`);
    return true;
  } catch (err) {
    console.warn(`[EMAIL] SMTP sending feedback email failed: ${err.message}`);
    console.log("\n==========================================");
    console.log(`[FALLBACK FEEDBACK EMAIL] To: ${destinationEmail} | Message: ${messageText}`);
    console.log("==========================================\n");
    return false;
  }
}

/**
 * Sends a branded 'Welcome Back to Intervista AI' login notification email.
 * Returns: { success, status: 'sent' | 'dev_logged' | 'failed', errorDetail }
 */
export async function sendLoginWelcomeEmail(recipient, userName = "", appUrl = null) {
  reloadEnv();
  const displayName = (userName || "").trim() || String(recipient).split("@")[0];
  const baseUrl = (appUrl || process.env.APP_URL || "http://localhost:5173").replace(/\/+$/, "");
  const dashboardUrl = `${baseUrl}/dashboard`;
  const subject = "Welcome Back to Intervista AI 👋";

  const textContent =
    `Hello ${displayName},\n\n` +
    `Welcome back to Intervista AI!\n\n` +
    `Your account has been successfully signed in. You're ready to continue preparing for your next interview.\n\n` +
    `Practice realistic interviews, improve your answers, analyze your performance, and build confidence with AI-powered interview preparation.\n\n` +
    `Start Practicing: ${dashboardUrl}\n\n` +
    `Good luck with your preparation,\n` +
    `The Intervista AI Team\n` +
    `${baseUrl}\n\n` +
    `---\n` +
    `Security Notice: If you did not sign in to your Intervista AI account recently, please secure your account immediately.\n`;

  const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${subject}</title>
</head>
<body style="margin: 0; padding: 24px 12px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #050814; color: #f8fafc;">
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
    <tr>
      <td align="center">
        <div style="max-width: 580px; width: 100%; background: #0b1120; border: 1px solid rgba(56, 189, 248, 0.22); border-radius: 16px; padding: 36px 28px; box-shadow: 0 16px 40px rgba(0, 0, 0, 0.6); text-align: left; box-sizing: border-box;">
          <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 26px; border-bottom: 1px solid rgba(255, 255, 255, 0.08); padding-bottom: 18px;">
            <div style="background: linear-gradient(135deg, #2563eb, #38bdf8); color: #ffffff; width: 38px; height: 38px; border-radius: 10px; display: inline-flex; align-items: center; justify-content: center; font-size: 20px; font-weight: bold; line-height: 38px; text-align: center;">✦</div>
            <div>
              <span style="font-size: 18px; font-weight: 700; color: #ffffff; letter-spacing: 0.5px;">Intervista <span style="color: #38bdf8;">AI</span></span>
              <span style="display: block; font-size: 11px; color: #94a3b8; letter-spacing: 1px; text-transform: uppercase;">Agentic Interview Intelligence</span>
            </div>
          </div>
          <h1 style="font-size: 22px; color: #ffffff; margin: 0 0 16px 0; font-weight: 700;">Welcome Back, ${displayName}! 👋</h1>
          <p style="font-size: 15px; color: #cbd5e1; line-height: 1.6; margin: 0 0 16px 0;">
            Your account has been <strong>successfully signed in</strong>. You're ready to continue preparing for your next high-stakes interview.
          </p>
          <p style="font-size: 14px; color: #94a3b8; line-height: 1.6; margin: 0 0 24px 0;">
            Practice realistic AI mock interviews, refine your responses in real time, analyze in-depth performance rubrics, and build unstoppable interview confidence.
          </p>
          <div style="background: rgba(37, 99, 235, 0.08); border: 1px solid rgba(56, 189, 248, 0.18); border-radius: 12px; padding: 16px 20px; margin-bottom: 28px;">
            <div style="color: #f1f5f9; font-size: 14px; font-weight: 600;">✓ Account Authentication Confirmed</div>
            <div style="font-size: 12.5px; color: #94a3b8; margin-top: 6px;">
              Signed in account: <strong style="color: #cbd5e1;">${recipient}</strong>
            </div>
          </div>
          <div style="text-align: center; margin: 32px 0;">
            <a href="${dashboardUrl}" target="_blank" style="display: inline-block; background: linear-gradient(135deg, #2563eb, #00d4ff); color: #ffffff; text-decoration: none; padding: 14px 34px; border-radius: 10px; font-weight: 600; font-size: 15px;">
              Start Practicing →
            </a>
          </div>
          <p style="font-size: 14px; color: #cbd5e1; line-height: 1.5; margin: 28px 0 6px 0;">
            Good luck with your preparation,<br>
            <strong style="color: #ffffff;">The Intervista AI Team</strong>
          </p>
          <div style="margin-top: 32px; padding-top: 20px; border-top: 1px solid rgba(255, 255, 255, 0.08); font-size: 11.5px; color: #64748b; line-height: 1.6;">
            <div>Intervista AI • Advanced AI-Powered Interview Preparation Platform</div>
            <div style="margin-top: 6px;">
              <a href="${baseUrl}" style="color: #38bdf8; text-decoration: none;">Visit Website</a> •
              <a href="${dashboardUrl}" style="color: #38bdf8; text-decoration: none;">Candidate Dashboard</a>
            </div>
            <div style="margin-top: 10px; color: #475569;">
              Security Notice: If you did not sign in to your Intervista AI account recently, please secure your account immediately.
            </div>
          </div>
        </div>
      </td>
    </tr>
  </table>
</body>
</html>`;

  // 1. Check API provider (Resend / Transactional API)
  if (isEmailApiConfigured()) {
    const apiKey = (process.env.EMAIL_PROVIDER_API_KEY || process.env.RESEND_API_KEY || "").trim();
    const sender = getConfiguredSender();
    try {
      const res = await sendViaResend({
        apiKey,
        from: sender,
        to: recipient,
        subject,
        text: textContent,
        html: htmlContent,
      });
      if (res.ok) {
        console.log(`[EMAIL] Login welcome email sent successfully to ${recipient} via API`);
        return { success: true, status: "sent", errorDetail: "" };
      }
      console.warn(
        `[EMAIL] API delivery failed for ${recipient}: HTTP ${res.status}: ${res.body}. Attempting SMTP fallback...`
      );
    } catch (apiErr) {
      console.warn(`[EMAIL] API call exception for ${recipient}: ${apiErr.message}. Attempting SMTP fallback...`);
    }
  }

  // 2. Check SMTP configuration
  if (isSmtpConfigured()) {
    try {
      const transporter = createSmtpTransport();
      const sender = getConfiguredSender();
      await transporter.sendMail({
        from: sender,
        to: recipient,
        subject,
        text: textContent,
        html: htmlContent,
      });
      console.log(`[EMAIL] Login welcome email sent successfully to ${recipient}`);
      return { success: true, status: "sent", errorDetail: "" };
    } catch (err) {
      console.error(`[EMAIL] Login welcome email failed for user ${recipient}: ${err.message}`);
      return { success: false, status: "failed", errorDetail: String(err.message || err) };
    }
  }

  // 3. Dev mode fallback
  console.log("\n==========================================");
  console.log("[EMAIL] Login welcome email sent successfully (Dev Mode)");
  console.log(`To: ${recipient}`);
  console.log("Subject: Welcome Back to Intervista AI");
  console.log(`Candidate: ${displayName}`);
  console.log(`Dashboard Link: ${dashboardUrl}`);
  console.log("==========================================\n");
  return { success: true, status: "dev_logged", errorDetail: "" };
}
