import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import pg from "pg";
import { BACKEND_DIR, reloadEnv } from "./config.js";

reloadEnv();

const { Pool } = pg;

const DEFAULT_DATABASE_PATH = path.join(BACKEND_DIR, "intervista_ai_v2.db");
const configuredUrl = (process.env.DATABASE_URL || "").trim();

export const isPostgres =
  configuredUrl.startsWith("postgres://") || configuredUrl.startsWith("postgresql://");

let pgPool = null;
let sqliteDb = null;

function resolveSqlitePath(url) {
  if (!url) return DEFAULT_DATABASE_PATH;
  if (url.startsWith("sqlite:///./")) {
    return path.resolve(BACKEND_DIR, url.slice("sqlite:///./".length));
  }
  if (url.startsWith("sqlite:////")) {
    return url.slice("sqlite:///".length);
  }
  if (url.startsWith("sqlite:///")) {
    return path.resolve(url.slice("sqlite:///".length));
  }
  if (url.startsWith("sqlite:")) {
    return path.resolve(BACKEND_DIR, url.slice("sqlite:".length));
  }
  return DEFAULT_DATABASE_PATH;
}

function getPgPool() {
  if (!pgPool) {
    pgPool = new Pool({
      connectionString: configuredUrl,
      ssl:
        process.env.PGSSLMODE === "disable" || configuredUrl.includes("localhost")
          ? false
          : { rejectUnauthorized: false },
    });
  }
  return pgPool;
}

function getSqliteDb() {
  if (!sqliteDb) {
    const dbPath = resolveSqlitePath(configuredUrl);
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    sqliteDb = new DatabaseSync(dbPath);
    sqliteDb.exec("PRAGMA journal_mode = WAL;");
    sqliteDb.exec("PRAGMA busy_timeout = 15000;");
    sqliteDb.exec("PRAGMA foreign_keys = ON;");
  }
  return sqliteDb;
}

function toPgSql(sql) {
  let index = 0;
  return sql.replace(/\?/g, () => `$${++index}`);
}

function normalizeSqliteParams(params) {
  return params.map((p) => {
    if (p === undefined) return null;
    if (typeof p === "boolean") return p ? 1 : 0;
    if (p instanceof Date) return p.toISOString();
    return p;
  });
}

function normalizePgParams(params) {
  return params.map((p) => (p === undefined ? null : p));
}

export function utcNowIso() {
  return new Date().toISOString();
}

export function toBool(value, defaultValue = false) {
  if (value === undefined || value === null) return defaultValue;
  return value === true || value === 1 || value === "1" || value === "true" || value === "t";
}

/**
 * Normalizes a user row from SQLite/Postgres into the exact UserOut JSON shape.
 */
export function formatUser(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    name: row.name,
    email: row.email,
    is_admin: toBool(row.is_admin, false),
    is_active: toBool(row.is_active, true),
    progress: Number(row.progress ?? 0),
    xp: row.xp !== null && row.xp !== undefined ? Number(row.xp) : 1250,
    target_role: row.target_role ?? "Software Engineer",
    bio: row.bio ?? null,
    skills: row.skills ?? null,
    avatar: row.avatar ?? null,
    auth_provider: row.auth_provider ?? "local",
    subscription_plan: row.subscription_plan ?? "free",
    subscription_cycle: row.subscription_cycle ?? "monthly",
    subscription_expires_at: row.subscription_expires_at ?? null,
    last_login_at: row.last_login_at ?? null,
    last_active_at: row.last_active_at ?? null,
    last_login_ip: row.last_login_ip ?? null,
    last_login_user_agent: row.last_login_user_agent ?? null,
    is_blocked: toBool(row.is_blocked, false),
    block_reason: row.block_reason ?? null,
    created_at: row.created_at || utcNowIso(),
  };
}

/**
 * Executes a query returning all matching rows.
 */
export async function queryAll(sql, params = []) {
  if (isPostgres) {
    const res = await getPgPool().query(toPgSql(sql), normalizePgParams(params));
    return res.rows;
  }
  const stmt = getSqliteDb().prepare(sql);
  return stmt.all(...normalizeSqliteParams(params));
}

/**
 * Executes a query returning the first matching row or null.
 */
export async function queryOne(sql, params = []) {
  if (isPostgres) {
    const res = await getPgPool().query(toPgSql(sql), normalizePgParams(params));
    return res.rows[0] || null;
  }
  const stmt = getSqliteDb().prepare(sql);
  return stmt.get(...normalizeSqliteParams(params)) || null;
}

/**
 * Executes an INSERT/UPDATE/DELETE statement.
 * Returns { changes, lastInsertRowid }.
 */
export async function execute(sql, params = []) {
  if (isPostgres) {
    const res = await getPgPool().query(toPgSql(sql), normalizePgParams(params));
    const insertedId = res.rows && res.rows[0] && res.rows[0].id !== undefined ? Number(res.rows[0].id) : null;
    return { changes: res.rowCount || 0, lastInsertRowid: insertedId, row: res.rows?.[0] || null };
  }
  const stmt = getSqliteDb().prepare(sql);
  const info = stmt.run(...normalizeSqliteParams(params));
  return {
    changes: Number(info.changes || 0),
    lastInsertRowid: info.lastInsertRowid !== undefined ? Number(info.lastInsertRowid) : null,
    row: null,
  };
}

/**
 * Inserts a record and returns the inserted numeric id on both Postgres and SQLite.
 */
export async function insertReturningId(table, columns, values) {
  const placeholders = columns.map(() => "?").join(", ");
  if (isPostgres) {
    const sql = `INSERT INTO ${table} (${columns.join(", ")}) VALUES (${placeholders}) RETURNING id`;
    const res = await execute(sql, values);
    return res.lastInsertRowid;
  }
  const sql = `INSERT INTO ${table} (${columns.join(", ")}) VALUES (${placeholders})`;
  const res = await execute(sql, values);
  return res.lastInsertRowid;
}

/**
 * Executes raw DDL statements (used during schema bootstrap).
 */
async function execDDL(sql) {
  if (isPostgres) {
    await getPgPool().query(sql);
  } else {
    getSqliteDb().exec(sql);
  }
}

function getSchemaStatements() {
  const idCol = isPostgres ? "SERIAL PRIMARY KEY" : "INTEGER PRIMARY KEY AUTOINCREMENT";
  const boolDefaultFalse = isPostgres ? "BOOLEAN NOT NULL DEFAULT FALSE" : "INTEGER NOT NULL DEFAULT 0";
  const boolDefaultTrue = isPostgres ? "BOOLEAN NOT NULL DEFAULT TRUE" : "INTEGER NOT NULL DEFAULT 1";
  const tsCol = isPostgres ? "TIMESTAMPTZ" : "TEXT";

  return [
    `CREATE TABLE IF NOT EXISTS users (
      id ${idCol},
      name VARCHAR(120) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      hashed_password VARCHAR(255),
      google_id VARCHAR(120),
      github_id VARCHAR(120),
      auth_provider VARCHAR(50) NOT NULL DEFAULT 'local',
      is_admin ${boolDefaultFalse},
      progress INTEGER NOT NULL DEFAULT 0,
      xp INTEGER NOT NULL DEFAULT 1250,
      target_role VARCHAR(120) DEFAULT 'Software Engineer',
      bio VARCHAR(500) DEFAULT 'Passionate software engineer practicing for top tech interviews.',
      skills VARCHAR(500) DEFAULT 'React, Node.js, Python, System Design, SQL',
      avatar VARCHAR(500),
      is_active ${boolDefaultTrue},
      last_login_at ${tsCol},
      last_active_at ${tsCol},
      last_login_ip VARCHAR(100),
      last_login_user_agent VARCHAR(500),
      is_blocked ${boolDefaultFalse},
      block_reason VARCHAR(500),
      subscription_plan VARCHAR(50) NOT NULL DEFAULT 'free',
      subscription_cycle VARCHAR(20) NOT NULL DEFAULT 'monthly',
      subscription_expires_at ${tsCol},
      created_at ${tsCol} NOT NULL,
      updated_at ${tsCol} NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS email_verification_otps (
      id ${idCol},
      user_id INTEGER NOT NULL,
      code_hash VARCHAR(64) NOT NULL,
      expires_at ${tsCol} NOT NULL,
      created_at ${tsCol} NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS dsa_topics (
      id ${idCol},
      title VARCHAR(120) NOT NULL UNIQUE,
      description VARCHAR(500),
      icon VARCHAR(20),
      problem_count INTEGER NOT NULL DEFAULT 0,
      created_at ${tsCol} NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS resources (
      id ${idCol},
      topic_id INTEGER,
      topic_title VARCHAR(120),
      title VARCHAR(255) NOT NULL,
      difficulty VARCHAR(20) NOT NULL DEFAULT 'Easy',
      leetcode_url VARCHAR(500),
      category VARCHAR(100) NOT NULL DEFAULT 'DSA',
      created_at ${tsCol} NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS user_solved_resources (
      id ${idCol},
      user_id INTEGER NOT NULL,
      resource_id INTEGER,
      resource_title VARCHAR(255) NOT NULL,
      solved_at ${tsCol} NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS interviews (
      id ${idCol},
      user_id INTEGER,
      role VARCHAR(120) NOT NULL,
      company VARCHAR(120) NOT NULL,
      score VARCHAR(20),
      score_num INTEGER,
      technical_score INTEGER,
      communication_score INTEGER,
      problem_solving_score INTEGER,
      grade VARCHAR(50),
      duration_minutes INTEGER NOT NULL DEFAULT 45,
      status VARCHAR(50) NOT NULL DEFAULT 'Completed',
      date VARCHAR(50),
      time VARCHAR(50),
      mode VARCHAR(50),
      feedback TEXT,
      report_data TEXT,
      warning_count INTEGER DEFAULT 0,
      termination_reason VARCHAR(255),
      candidate_answers TEXT,
      question_count INTEGER DEFAULT 0,
      answered_count INTEGER DEFAULT 0,
      skipped_count INTEGER DEFAULT 0,
      correct_count INTEGER DEFAULT 0,
      partial_count INTEGER DEFAULT 0,
      incorrect_count INTEGER DEFAULT 0,
      vision_data TEXT,
      proctoring_data TEXT,
      started_at ${tsCol},
      ended_at ${tsCol},
      duration_seconds INTEGER,
      created_at ${tsCol} NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS interview_answers (
      id ${idCol},
      session_id VARCHAR(100),
      interview_id INTEGER,
      user_id INTEGER,
      question_id INTEGER NOT NULL,
      question TEXT NOT NULL,
      candidate_answer TEXT,
      status VARCHAR(50) NOT NULL DEFAULT 'SUBMITTED',
      submitted_at ${tsCol} NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS weekly_performance (
      id ${idCol},
      user_id INTEGER,
      day_name VARCHAR(20) NOT NULL,
      score INTEGER NOT NULL,
      created_at ${tsCol} NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS activities (
      id ${idCol},
      user_id INTEGER,
      title VARCHAR(255) NOT NULL,
      company VARCHAR(255),
      time VARCHAR(100),
      color VARCHAR(50) NOT NULL DEFAULT '#2563eb',
      created_at ${tsCol} NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS notifications (
      id ${idCol},
      user_id INTEGER,
      title VARCHAR(255) NOT NULL,
      "desc" VARCHAR(500),
      color VARCHAR(50) NOT NULL DEFAULT '#2563eb',
      time VARCHAR(100),
      is_read ${boolDefaultFalse},
      created_at ${tsCol} NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS daily_challenges (
      id ${idCol},
      title VARCHAR(255) NOT NULL,
      difficulty VARCHAR(50) DEFAULT 'Medium',
      description TEXT NOT NULL,
      starter_code TEXT,
      time_limit VARCHAR(50) DEFAULT '30 mins',
      xp_reward INTEGER DEFAULT 150,
      created_at ${tsCol} NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS user_solved_challenges (
      id ${idCol},
      user_id INTEGER NOT NULL,
      challenge_id INTEGER NOT NULL,
      solved_at ${tsCol} NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS resume_analysis_records (
      id ${idCol},
      user_id INTEGER,
      target_role VARCHAR(120) NOT NULL,
      ats_score INTEGER NOT NULL,
      verdict VARCHAR(255) NOT NULL,
      matched_skills TEXT,
      missing_skills TEXT,
      created_at ${tsCol} NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS user_company_solved (
      id ${idCol},
      user_id INTEGER NOT NULL,
      company VARCHAR(100) NOT NULL,
      topic VARCHAR(100) NOT NULL,
      solved_at ${tsCol} NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS payment_transactions (
      id ${idCol},
      user_id INTEGER NOT NULL,
      user_email VARCHAR(255),
      user_name VARCHAR(120),
      plan_name VARCHAR(50) NOT NULL,
      billing_cycle VARCHAR(20) NOT NULL DEFAULT 'monthly',
      amount INTEGER NOT NULL,
      currency VARCHAR(10) NOT NULL DEFAULT 'INR',
      payment_method VARCHAR(50) NOT NULL DEFAULT 'card',
      payment_status VARCHAR(50) NOT NULL DEFAULT 'succeeded',
      transaction_id VARCHAR(100) NOT NULL UNIQUE,
      invoice_id VARCHAR(100) NOT NULL UNIQUE,
      promo_code VARCHAR(50),
      discount_amount INTEGER NOT NULL DEFAULT 0,
      card_last4 VARCHAR(10),
      card_brand VARCHAR(30),
      receipt_url VARCHAR(500),
      created_at ${tsCol} NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS feedbacks (
      id ${idCol},
      user_id INTEGER,
      name VARCHAR(120),
      email VARCHAR(255),
      feedback_type VARCHAR(50) NOT NULL DEFAULT 'General Feedback',
      rating INTEGER,
      message TEXT NOT NULL,
      page_context VARCHAR(100) DEFAULT 'Home Page',
      created_at ${tsCol} NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS login_events (
      id ${idCol},
      user_id INTEGER NOT NULL,
      event_id VARCHAR(64) NOT NULL UNIQUE,
      email_status VARCHAR(50) NOT NULL DEFAULT 'queued',
      email_sent_at ${tsCol},
      error_message VARCHAR(500),
      created_at ${tsCol} NOT NULL
    )`,
  ];
}

async function getTableColumns(table) {
  if (isPostgres) {
    const rows = await queryAll(
      "SELECT column_name FROM information_schema.columns WHERE table_name = ?",
      [table]
    );
    return new Set(rows.map((r) => r.column_name));
  }
  const rows = await queryAll(`PRAGMA table_info(${table})`);
  return new Set(rows.map((r) => r.name));
}

/**
 * Creates all database tables if missing and idempotently adds any new columns
 * introduced over prior versions (mirrors ensure_db_columns() from main.py).
 */
export async function ensureDbSchema() {
  for (const stmt of getSchemaStatements()) {
    await execDDL(stmt);
  }

  const tsCol = isPostgres ? "TIMESTAMPTZ" : "TEXT";
  const boolFalse = isPostgres ? "BOOLEAN DEFAULT FALSE" : "INTEGER DEFAULT 0";
  const boolTrue = isPostgres ? "BOOLEAN DEFAULT TRUE" : "INTEGER DEFAULT 1";

  const interviewCols = await getTableColumns("interviews");
  const interviewMigrations = [
    ["score_num", "INTEGER"],
    ["technical_score", "INTEGER"],
    ["communication_score", "INTEGER"],
    ["problem_solving_score", "INTEGER"],
    ["grade", "VARCHAR(50)"],
    ["report_data", "TEXT"],
    ["warning_count", "INTEGER DEFAULT 0"],
    ["termination_reason", "VARCHAR(255)"],
    ["vision_data", "TEXT"],
    ["proctoring_data", "TEXT"],
    ["candidate_answers", "TEXT"],
    ["question_count", "INTEGER DEFAULT 0"],
    ["answered_count", "INTEGER DEFAULT 0"],
    ["skipped_count", "INTEGER DEFAULT 0"],
    ["correct_count", "INTEGER DEFAULT 0"],
    ["partial_count", "INTEGER DEFAULT 0"],
    ["incorrect_count", "INTEGER DEFAULT 0"],
    ["started_at", tsCol],
    ["ended_at", tsCol],
    ["duration_seconds", "INTEGER"],
  ];
  for (const [col, colType] of interviewMigrations) {
    if (!interviewCols.has(col)) {
      try {
        await execDDL(`ALTER TABLE interviews ADD COLUMN ${col} ${colType}`);
      } catch {
        // Ignore if column already exists concurrently
      }
    }
  }

  const userCols = await getTableColumns("users");
  const userMigrations = [
    ["google_id", "VARCHAR(120)"],
    ["github_id", "VARCHAR(120)"],
    ["auth_provider", "VARCHAR(50) DEFAULT 'local'"],
    ["is_admin", boolFalse],
    ["progress", "INTEGER DEFAULT 0"],
    ["xp", "INTEGER DEFAULT 1250"],
    ["target_role", "VARCHAR(120) DEFAULT 'Software Engineer'"],
    ["bio", "VARCHAR(500) DEFAULT 'Passionate software engineer practicing for top tech interviews.'"],
    ["skills", "VARCHAR(500) DEFAULT 'React, Node.js, Python, System Design, SQL'"],
    ["avatar", "VARCHAR(500)"],
    ["is_active", boolTrue],
    ["subscription_plan", "VARCHAR(50) DEFAULT 'free'"],
    ["subscription_cycle", "VARCHAR(20) DEFAULT 'monthly'"],
    ["subscription_expires_at", tsCol],
    ["last_login_at", tsCol],
    ["last_active_at", tsCol],
    ["last_login_ip", "VARCHAR(100)"],
    ["last_login_user_agent", "VARCHAR(500)"],
    ["is_blocked", boolFalse],
    ["block_reason", "VARCHAR(500)"],
  ];
  for (const [col, colType] of userMigrations) {
    if (!userCols.has(col)) {
      try {
        await execDDL(`ALTER TABLE users ADD COLUMN ${col} ${colType}`);
      } catch {
        // Ignore if column already exists concurrently
      }
    }
  }
}

export async function closeDb() {
  if (pgPool) {
    await pgPool.end();
    pgPool = null;
  }
  if (sqliteDb) {
    sqliteDb.close();
    sqliteDb = null;
  }
}
