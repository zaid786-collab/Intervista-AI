import { Router } from "express";
import { queryAll, queryOne, toBool } from "../db.js";
import { requireAuth } from "../dependencies.js";

const router = Router();

router.get("", requireAuth, async (req, res, next) => {
  try {
    const userId = req.user.id;

    const totalRow = await queryOne(
      "SELECT COUNT(*) AS cnt FROM interviews WHERE user_id = ? AND status = 'Completed'",
      [userId]
    );
    const totalInterviews = Number(totalRow?.cnt || 0);

    const scoreStats = await queryOne(
      `SELECT AVG(score_num) AS avg_score, MAX(score_num) AS best_score
       FROM interviews WHERE user_id = ? AND status = 'Completed' AND score_num IS NOT NULL`,
      [userId]
    );
    const avgScoreStr =
      scoreStats?.avg_score !== null && scoreStats?.avg_score !== undefined
        ? `${Math.round(Number(scoreStats.avg_score))}%`
        : "0%";
    const bestScoreStr =
      scoreStats?.best_score !== null && scoreStats?.best_score !== undefined
        ? `${Math.round(Number(scoreStats.best_score))}%`
        : "0%";

    const minsRow = await queryOne(
      "SELECT COALESCE(SUM(duration_minutes), 0) AS mins FROM interviews WHERE user_id = ? AND status = 'Completed'",
      [userId]
    );
    const totalMinutes = Number(minsRow?.mins || 0);
    let practiceTimeStr;
    if (totalMinutes === 0) {
      practiceTimeStr = "0 mins";
    } else if (totalMinutes < 60) {
      practiceTimeStr = `${totalMinutes} mins`;
    } else {
      const hours = Math.floor(totalMinutes / 60);
      const mins = Math.floor(totalMinutes % 60);
      practiceTimeStr = mins > 0 ? `${hours}h ${mins}m` : `${hours} hrs`;
    }

    const recentRows = await queryAll(
      `SELECT * FROM interviews
       WHERE user_id = ? AND status IN ('Completed', 'Pending')
       ORDER BY id DESC`,
      [userId]
    );
    const recentInterviews = recentRows.map((item) => ({
      id: Number(item.id),
      role: item.role,
      company: item.company,
      score: item.score,
      score_num: item.score_num !== null ? Number(item.score_num) : null,
      technical_score: item.technical_score !== null ? Number(item.technical_score) : null,
      communication_score: item.communication_score !== null ? Number(item.communication_score) : null,
      problem_solving_score: item.problem_solving_score !== null ? Number(item.problem_solving_score) : null,
      grade: item.grade,
      status: item.status,
      date: item.date,
      time: item.time,
      mode: item.mode,
      feedback: item.feedback,
      duration_minutes: Number(item.duration_minutes || 45),
    }));

    const upcomingRows = await queryAll(
      "SELECT * FROM interviews WHERE user_id = ? AND status = 'Scheduled' ORDER BY id ASC",
      [userId]
    );
    const upcomingInterviews = upcomingRows.map((item) => ({
      id: Number(item.id),
      role: item.role,
      company: item.company,
      score: item.score,
      score_num: item.score_num !== null ? Number(item.score_num) : null,
      status: item.status,
      date: item.date,
      time: item.time,
      mode: item.mode,
      feedback: item.feedback,
      duration_minutes: Number(item.duration_minutes || 45),
    }));

    const perfRows = await queryAll(
      "SELECT day_name, score FROM weekly_performance WHERE user_id = ? ORDER BY id ASC",
      [userId]
    );
    const perfMap = new Map();
    for (const p of perfRows) perfMap.set(p.day_name, Number(p.score || 0));
    const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const weeklyPerformance = days.map((day) => ({
      name: day,
      score: perfMap.get(day) ?? 0,
    }));

    const activityRows = await queryAll(
      "SELECT id, title, company, time, color FROM activities WHERE user_id = ? ORDER BY id DESC",
      [userId]
    );
    const activities = activityRows.map((a) => ({
      id: Number(a.id),
      title: a.title,
      company: a.company,
      time: a.time,
      color: a.color || "#2563eb",
    }));

    const notifRows = await queryAll(
      'SELECT id, title, "desc", color, time, is_read FROM notifications WHERE user_id = ? ORDER BY id DESC',
      [userId]
    );
    const notifications = notifRows.map((n) => ({
      id: Number(n.id),
      title: n.title,
      desc: n.desc,
      color: n.color || "#2563eb",
      time: n.time,
      is_read: toBool(n.is_read, false),
    }));

    return res.json({
      metrics: {
        total_interviews: totalInterviews,
        avg_score: avgScoreStr,
        best_score: bestScoreStr,
        practice_time: practiceTimeStr,
      },
      weekly_performance: weeklyPerformance,
      recent_interviews: recentInterviews,
      upcoming_interviews: upcomingInterviews,
      activities,
      notifications,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
