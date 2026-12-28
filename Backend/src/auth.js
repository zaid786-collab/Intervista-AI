import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { reloadEnv } from "./config.js";

reloadEnv();

const JWT_SECRET_KEY = process.env.JWT_SECRET_KEY || "dev-secret-change-me";
const JWT_ALGORITHM = process.env.JWT_ALGORITHM || "HS256";
const ACCESS_TOKEN_EXPIRE_MINUTES = Number.parseInt(
  process.env.ACCESS_TOKEN_EXPIRE_MINUTES || "1440",
  10
);

export function hashPassword(plainPassword) {
  return bcrypt.hashSync(String(plainPassword), 10);
}

export function verifyPassword(plainPassword, hashedPassword) {
  if (!plainPassword || !hashedPassword) return false;
  try {
    return bcrypt.compareSync(String(plainPassword), String(hashedPassword));
  } catch {
    return false;
  }
}

/**
 * Create a signed JWT where `sub` is the user's id as a string.
 */
export function createAccessToken(subject, expiresMinutes = null) {
  const mins = expiresMinutes !== null && expiresMinutes !== undefined
    ? Number(expiresMinutes)
    : ACCESS_TOKEN_EXPIRE_MINUTES;
  return jwt.sign({ sub: String(subject) }, JWT_SECRET_KEY, {
    algorithm: JWT_ALGORITHM,
    expiresIn: `${mins}m`,
  });
}

/**
 * Return the subject (user id) encoded in the token, or null if invalid/expired.
 */
export function decodeAccessToken(token) {
  if (!token) return null;
  try {
    const payload = jwt.verify(token, JWT_SECRET_KEY, {
      algorithms: [JWT_ALGORITHM],
    });
    return payload && payload.sub !== undefined ? String(payload.sub) : null;
  } catch {
    return null;
  }
}
