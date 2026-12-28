import { hashPassword } from "./auth.js";
import { ensureDbSchema, execute, insertReturningId, queryAll, queryOne, toBool, utcNowIso } from "./db.js";
import { isMasterAdminEmail } from "./dependencies.js";
import { DEFAULT_DSA_TOPICS } from "./routes/resources.js";

export async function normalizeAdminPrivileges() {
  try {
    const users = await queryAll("SELECT id, email, is_admin FROM users");
    for (const user of users) {
      const isMaster = isMasterAdminEmail(user.email);
      const currentlyAdmin = toBool(user.is_admin, false);
      if (currentlyAdmin && !isMaster) {
        await execute("UPDATE users SET is_admin = ? WHERE id = ?", [false, user.id]);
        console.log(`[ADMIN] Demoted non-master admin account: ${user.email}`);
      } else if (!currentlyAdmin && isMaster) {
        await execute("UPDATE users SET is_admin = ? WHERE id = ?", [true, user.id]);
        console.log(`[ADMIN] Promoted master admin account: ${user.email}`);
      }
    }
  } catch (err) {
    console.warn(`[ADMIN] Could not normalize admin privileges during startup: ${err.message}`);
  }
}

export async function seedDatabase() {
  await ensureDbSchema();
  const now = utcNowIso();

  // Seed DSA topics and resources
  const topicCountRow = await queryOne("SELECT COUNT(*) AS cnt FROM dsa_topics");
  if (Number(topicCountRow?.cnt || 0) === 0) {
    console.log("Seeding DSA topics and resources...");
    for (const topicData of DEFAULT_DSA_TOPICS) {
      const topicId = await insertReturningId(
        "dsa_topics",
        ["title", "description", "icon", "problem_count", "created_at"],
        [topicData.title, topicData.description, topicData.icon, topicData.problemCount, now]
      );
      for (const prob of topicData.problems) {
        await insertReturningId(
          "resources",
          ["topic_id", "topic_title", "title", "difficulty", "leetcode_url", "category", "created_at"],
          [topicId, topicData.title, prob.name, prob.difficulty, prob.leetcode, "DSA", now]
        );
      }
    }
  }

  // Seed default demo users if empty
  const userCountRow = await queryOne("SELECT COUNT(*) AS cnt FROM users");
  if (Number(userCountRow?.cnt || 0) === 0) {
    console.log("Seeding default demo & sample accounts...");
    await insertReturningId(
      "users",
      ["name", "email", "hashed_password", "is_admin", "is_active", "created_at", "updated_at"],
      ["Admin User", "admin@intervista.ai", hashPassword("admin123"), false, true, now, now]
    );
    await insertReturningId(
      "users",
      ["name", "email", "hashed_password", "is_admin", "is_active", "created_at", "updated_at"],
      ["Demo User", "demo@intervista.ai", hashPassword("demo123"), false, true, now, now]
    );
    console.log("Default users created: admin@intervista.ai / admin123, demo@intervista.ai / demo123");
  }

  // Ensure legacy demo admin is demoted
  const legacyAdmin = await queryOne("SELECT id, is_admin FROM users WHERE email = ?", ["admin@intervista.ai"]);
  if (legacyAdmin && toBool(legacyAdmin.is_admin, false)) {
    await execute("UPDATE users SET is_admin = ? WHERE id = ?", [false, legacyAdmin.id]);
  }

  await normalizeAdminPrivileges();
  console.log("Database seed complete!");
}
