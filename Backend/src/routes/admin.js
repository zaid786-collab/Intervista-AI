import { Router } from "express";
import { execute, formatUser, queryAll, queryOne, toBool, utcNowIso } from "../db.js";
import { isMasterAdminEmail, requireAdmin } from "../dependencies.js";

const router = Router();

router.get("/users", requireAdmin, async (_req, res, next) => {
  try {
    const rows = await queryAll("SELECT * FROM users ORDER BY created_at DESC");
    return res.json(rows.map(formatUser));
  } catch (err) {
    return next(err);
  }
});

router.get("/users/:user_id", requireAdmin, async (req, res, next) => {
  try {
    const userId = Number.parseInt(req.params.user_id, 10);
    if (!Number.isFinite(userId)) {
      return res.status(422).json({ detail: "Invalid user id" });
    }
    const userRow = await queryOne("SELECT * FROM users WHERE id = ?", [userId]);
    if (!userRow) {
      return res.status(404).json({ detail: "User not found" });
    }

    const completedRow = await queryOne(
      "SELECT COUNT(*) AS cnt FROM interviews WHERE user_id = ? AND status = 'Completed'",
      [userId]
    );
    const scheduledRow = await queryOne(
      "SELECT COUNT(*) AS cnt FROM interviews WHERE user_id = ? AND status = 'Scheduled'",
      [userId]
    );
    const statsRow = await queryOne(
      `SELECT AVG(score_num) AS avg_score, MAX(score_num) AS best_score, COALESCE(SUM(duration_minutes), 0) AS mins
       FROM interviews WHERE user_id = ? AND status = 'Completed'`,
      [userId]
    );
    const solvedResRow = await queryOne(
      "SELECT COUNT(*) AS cnt FROM user_solved_resources WHERE user_id = ?",
      [userId]
    );
    const solvedChRow = await queryOne(
      "SELECT COUNT(*) AS cnt FROM user_solved_challenges WHERE user_id = ?",
      [userId]
    );
    const unreadNotifRow = await queryOne(
      "SELECT COUNT(*) AS cnt FROM notifications WHERE user_id = ? AND is_read = ?",
      [userId, false]
    );
    const recentInterviews = await queryAll(
      "SELECT * FROM interviews WHERE user_id = ? ORDER BY created_at DESC LIMIT 5",
      [userId]
    );

    const avgScore = statsRow?.avg_score !== null && statsRow?.avg_score !== undefined
      ? Math.round(Number(statsRow.avg_score))
      : null;
    const bestScore = statsRow?.best_score !== null && statsRow?.best_score !== undefined
      ? Math.round(Number(statsRow.best_score))
      : null;

    return res.json({
      ...formatUser(userRow),
      completed_interviews: Number(completedRow?.cnt || 0),
      scheduled_interviews: Number(scheduledRow?.cnt || 0),
      average_interview_score: avgScore,
      best_interview_score: bestScore,
      practice_minutes: Number(statsRow?.mins || 0),
      solved_resources: Number(solvedResRow?.cnt || 0),
      solved_challenges: Number(solvedChRow?.cnt || 0),
      unread_notifications: Number(unreadNotifRow?.cnt || 0),
      recent_interviews: recentInterviews.map((i) => ({
        id: Number(i.id),
        role: i.role,
        company: i.company,
        score: i.score,
        score_num: i.score_num !== null ? Number(i.score_num) : null,
        technical_score: i.technical_score !== null ? Number(i.technical_score) : null,
        communication_score: i.communication_score !== null ? Number(i.communication_score) : null,
        problem_solving_score: i.problem_solving_score !== null ? Number(i.problem_solving_score) : null,
        grade: i.grade,
        status: i.status,
        date: i.date,
        time: i.time,
        mode: i.mode,
        feedback: i.feedback,
        duration_minutes: Number(i.duration_minutes || 45),
        warning_count: Number(i.warning_count || 0),
        termination_reason: i.termination_reason,
        started_at: i.started_at,
        ended_at: i.ended_at,
        duration_seconds: i.duration_seconds !== null ? Number(i.duration_seconds) : null,
      })),
    });
  } catch (err) {
    return next(err);
  }
});

router.patch("/users/:user_id", requireAdmin, async (req, res, next) => {
  try {
    const userId = Number.parseInt(req.params.user_id, 10);
    if (!Number.isFinite(userId)) {
      return res.status(422).json({ detail: "Invalid user id" });
    }
    const userRow = await queryOne("SELECT * FROM users WHERE id = ?", [userId]);
    if (!userRow) {
      return res.status(404).json({ detail: "User not found" });
    }

    const payload = req.body || {};
    const isTargetMaster = isMasterAdminEmail(userRow.email);

    if (isTargetMaster) {
      if (payload.is_admin === false) {
        return res.status(400).json({ detail: "The master administrator account cannot be demoted." });
      }
      if (payload.is_active === false) {
        return res.status(400).json({ detail: "The master administrator account cannot be disabled." });
      }
    }

    if (payload.is_admin === true && !isTargetMaster) {
      return res.status(400).json({
        detail: "Admin privileges cannot be granted to this account. Only the master admin is permitted.",
      });
    }

    let nextIsActive = toBool(userRow.is_active, true);
    if (payload.is_active !== undefined && payload.is_active !== null) {
      nextIsActive = Boolean(payload.is_active);
    }

    let nextProgress = Number(userRow.progress ?? 0);
    if (payload.progress !== undefined && payload.progress !== null) {
      const parsedProgress = Number.parseInt(payload.progress, 10);
      if (!Number.isFinite(parsedProgress) || parsedProgress < 0 || parsedProgress > 100) {
        return res.status(422).json({ detail: "progress must be between 0 and 100." });
      }
      nextProgress = parsedProgress;
    }

    // Invariant: only master admin has is_admin=true
    await execute(
      "UPDATE users SET is_active = ?, progress = ?, is_admin = ?, updated_at = ? WHERE id = ?",
      [nextIsActive, nextProgress, isTargetMaster, utcNowIso(), userId]
    );
    const updated = await queryOne("SELECT * FROM users WHERE id = ?", [userId]);
    return res.json(formatUser(updated));
  } catch (err) {
    return next(err);
  }
});

router.delete("/users/:user_id", requireAdmin, async (req, res, next) => {
  try {
    const userId = Number.parseInt(req.params.user_id, 10);
    if (!Number.isFinite(userId)) {
      return res.status(422).json({ detail: "Invalid user id" });
    }
    const userRow = await queryOne("SELECT * FROM users WHERE id = ?", [userId]);
    if (!userRow) {
      return res.status(404).json({ detail: "User not found" });
    }
    if (isMasterAdminEmail(userRow.email) || Number(userRow.id) === req.user.id) {
      return res.status(400).json({ detail: "The master administrator account cannot be deleted." });
    }
    await execute("DELETE FROM users WHERE id = ?", [userId]);
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
});

export default router;
