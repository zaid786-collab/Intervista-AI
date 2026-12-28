import { Router } from "express";
import { execute, formatUser, queryOne, utcNowIso } from "../db.js";
import { requireAuth } from "../dependencies.js";

const router = Router();

router.get("/me", requireAuth, (req, res) => {
  return res.json(req.user);
});

router.patch("/me/progress", requireAuth, async (req, res, next) => {
  try {
    const raw = req.body?.progress;
    const progress = Number.parseInt(raw, 10);
    if (!Number.isFinite(progress) || progress < 0 || progress > 100) {
      return res.status(422).json({ detail: "progress must be an integer between 0 and 100." });
    }
    await execute("UPDATE users SET progress = ?, updated_at = ? WHERE id = ?", [
      progress,
      utcNowIso(),
      req.user.id,
    ]);
    const updated = await queryOne("SELECT * FROM users WHERE id = ?", [req.user.id]);
    return res.json(formatUser(updated));
  } catch (err) {
    return next(err);
  }
});

export default router;
