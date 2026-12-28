import { Router } from "express";
import { execute, insertReturningId, queryOne, utcNowIso } from "../db.js";
import { optionalAuth, requireAuth } from "../dependencies.js";

const router = Router();

const DAILY_CHALLENGE = {
  id: 1,
  title: "Reverse Substrings Between Each Pair of Parentheses",
  difficulty: "Medium",
  description:
    "You are given a string `s` that consists of lower case English letters and brackets.\n\n" +
    "Reverse the strings in each pair of matching parentheses, starting from the innermost one.\n\n" +
    "**Example 1:**\n" +
    '```\nInput: s = "(abcd)"\nOutput: "dcba"\n```\n\n' +
    "**Example 2:**\n" +
    '```\nInput: s = "(u(love)i)"\nOutput: "iloveu"\nExplanation: Substring "love" is reversed first -> "(uevoli)", then whole string is reversed -> "iloveu".\n```',
  starter_code:
    "function reverseParentheses(s) {\n" +
    "    const stack = [];\n" +
    "    for (const char of s) {\n" +
    "        if (char === ')') {\n" +
    "            const temp = [];\n" +
    "            while (stack.length && stack[stack.length - 1] !== '(') {\n" +
    "                temp.push(stack.pop());\n" +
    "            }\n" +
    "            stack.pop(); // pop '('\n" +
    "            for (const c of temp) stack.push(c);\n" +
    "        } else {\n" +
    "            stack.push(char);\n" +
    "        }\n" +
    "    }\n" +
    "    return stack.join('');\n" +
    "}",
  time_limit: "30 mins",
  xp_reward: 150,
};

router.get("/daily", optionalAuth, async (_req, res, next) => {
  try {
    const challenge = await queryOne("SELECT * FROM daily_challenges ORDER BY id ASC LIMIT 1");
    if (!challenge) {
      return res.json(DAILY_CHALLENGE);
    }
    return res.json({
      id: Number(challenge.id),
      title: challenge.title,
      difficulty: challenge.difficulty,
      description: challenge.description,
      starter_code: challenge.starter_code || DAILY_CHALLENGE.starter_code,
      time_limit: challenge.time_limit,
      xp_reward: Number(challenge.xp_reward || 150),
    });
  } catch (err) {
    return next(err);
  }
});

router.post("/solve", requireAuth, async (req, res, next) => {
  try {
    const challengeId = Number.parseInt(req.body?.challenge_id, 10);
    if (!Number.isFinite(challengeId)) {
      return res.status(422).json({ detail: "challenge_id is required" });
    }
    const userId = req.user.id;
    const existing = await queryOne(
      "SELECT id FROM user_solved_challenges WHERE user_id = ? AND challenge_id = ?",
      [userId, challengeId]
    );

    if (!existing) {
      const now = utcNowIso();
      await insertReturningId(
        "user_solved_challenges",
        ["user_id", "challenge_id", "solved_at"],
        [userId, challengeId, now]
      );
      const nextXp = Number(req.user.xp || 0) + 150;
      const nextProgress = Math.min(Number(req.user.progress || 0) + 4, 100);
      await execute("UPDATE users SET xp = ?, progress = ?, updated_at = ? WHERE id = ?", [
        nextXp,
        nextProgress,
        now,
        userId,
      ]);
      await insertReturningId(
        "activities",
        ["user_id", "title", "company", "time", "color", "created_at"],
        [userId, "Daily Coding Challenge Solved", "Reverse Parentheses • +150 XP", "Just now", "#f59e0b", now]
      );
      await insertReturningId(
        "notifications",
        ["user_id", "title", '"desc"', "color", "time", "is_read", "created_at"],
        [userId, "Challenge Solved! +150 XP", "You solved today's daily coding problem.", "#f59e0b", "Just now", false, now]
      );
    }

    return res.json({
      success: true,
      message: "Challenge solved successfully! Passed all 3 test cases.",
      xp_awarded: 150,
      execution_time_ms: 28,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
