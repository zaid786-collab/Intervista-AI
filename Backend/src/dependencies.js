import { decodeAccessToken } from "./auth.js";
import { formatUser, queryOne } from "./db.js";

export const MASTER_ADMIN_EMAIL = "zaidkhan24082006@gmail.com";

export function isMasterAdminEmail(email) {
  if (!email) return false;
  return String(email).toLowerCase().trim() === MASTER_ADMIN_EMAIL.toLowerCase();
}

function extractBearerToken(req) {
  const authHeader = req.headers.authorization || req.headers.Authorization;
  if (!authHeader || typeof authHeader !== "string") return null;
  const parts = authHeader.trim().split(/\s+/);
  if (parts.length !== 2 || parts[0].toLowerCase() !== "bearer") return null;
  return parts[1];
}

/**
 * Express middleware: requires a valid Bearer JWT and active user account.
 */
export async function requireAuth(req, res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    res.set("WWW-Authenticate", "Bearer");
    return res.status(401).json({ detail: "Could not validate credentials" });
  }

  const userIdStr = decodeAccessToken(token);
  const userId = userIdStr !== null ? Number.parseInt(userIdStr, 10) : NaN;
  if (!Number.isFinite(userId)) {
    res.set("WWW-Authenticate", "Bearer");
    return res.status(401).json({ detail: "Could not validate credentials" });
  }

  try {
    const row = await queryOne("SELECT * FROM users WHERE id = ?", [userId]);
    if (!row) {
      res.set("WWW-Authenticate", "Bearer");
      return res.status(401).json({ detail: "Could not validate credentials" });
    }
    const user = formatUser(row);
    if (!user.is_active) {
      return res.status(403).json({ detail: "Account is disabled" });
    }
    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

/**
 * Express middleware: attaches req.user when a valid token is present, otherwise null.
 */
export async function optionalAuth(req, _res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    req.user = null;
    return next();
  }

  const userIdStr = decodeAccessToken(token);
  const userId = userIdStr !== null ? Number.parseInt(userIdStr, 10) : NaN;
  if (!Number.isFinite(userId)) {
    req.user = null;
    return next();
  }

  try {
    const row = await queryOne("SELECT * FROM users WHERE id = ?", [userId]);
    const user = row ? formatUser(row) : null;
    req.user = user && user.is_active ? user : null;
    return next();
  } catch {
    req.user = null;
    return next();
  }
}

/**
 * Express middleware: requires an authenticated master admin account.
 */
export function requireAdmin(req, res, next) {
  return requireAuth(req, res, () => {
    if (!isMasterAdminEmail(req.user?.email)) {
      return res.status(403).json({
        detail: "Access denied. Admin portal is restricted exclusively to the master administrator account.",
      });
    }
    if (!req.user.is_admin) {
      return res.status(403).json({
        detail: "Admin privileges required",
      });
    }
    return next();
  });
}
