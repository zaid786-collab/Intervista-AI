import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const BACKEND_DIR = path.resolve(__dirname, "..");
export const ENV_FILE = path.join(BACKEND_DIR, ".env");

/**
 * Loads or re-loads Backend/.env into process.env with override=true
 * so modifications to Backend/.env take effect immediately.
 */
export function reloadEnv() {
  if (fs.existsSync(ENV_FILE)) {
    dotenv.config({ path: ENV_FILE, override: true, quiet: true });
  } else {
    dotenv.config({ override: true, quiet: true });
  }
}

// Load immediately on module import
reloadEnv();

/**
 * Retrieves an environment variable with live reloading from Backend/.env.
 */
export function getEnv(key, defaultValue = "") {
  reloadEnv();
  const val = process.env[key];
  return val !== undefined && val !== null ? String(val).trim() : defaultValue;
}

/**
 * Checks whether the server is running in a dev/local/test environment.
 */
export function isDevEnvironment() {
  const env = getEnv("ENVIRONMENT", getEnv("ENV", "development")).toLowerCase().trim();
  return ["dev", "development", "local", "test"].includes(env);
}
