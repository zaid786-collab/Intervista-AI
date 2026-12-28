import { Router } from "express";
import { queryAll } from "../db.js";
import { optionalAuth } from "../dependencies.js";
import { sendJobApplicationEmail } from "../services/emailService.js";

const router = Router();

const DEFAULT_LEADERBOARD = [
  { rank: 1, name: "Sarah Chen", role: "Senior Frontend", interviews: 42, avg_score: 96, xp: 4850, badge: "Master" },
  { rank: 2, name: "Alex Rivera", role: "Full Stack Dev", interviews: 38, avg_score: 94, xp: 4210, badge: "Diamond" },
  { rank: 3, name: "Priya Sharma", role: "Backend Engineer", interviews: 35, avg_score: 92, xp: 3950, badge: "Platinum" },
  { rank: 4, name: "Michael Zhang", role: "ML Engineer", interviews: 31, avg_score: 89, xp: 3400, badge: "Gold" },
  { rank: 5, name: "David Kim", role: "DevOps / SRE", interviews: 28, avg_score: 88, xp: 3120, badge: "Gold" },
];

const FEATURED_JOBS = [
  {
    id: 1,
    title: "Senior Frontend Engineer",
    company: "Google",
    location: "Mountain View, CA (Hybrid)",
    salary: "$165k - $220k",
    type: "Full-Time",
    match_score: 94,
    skills: ["React", "TypeScript", "Performance", "Web Vitals"],
    logo: "G",
  },
  {
    id: 2,
    title: "Backend Distributed Systems Engineer",
    company: "Microsoft",
    location: "Redmond, WA (Remote)",
    salary: "$155k - $210k",
    type: "Full-Time",
    match_score: 91,
    skills: ["Node.js", "JavaScript", "Redis", "Distributed Systems"],
    logo: "M",
  },
  {
    id: 3,
    title: "Full Stack Engineer (Growth)",
    company: "Meta",
    location: "Menlo Park, CA (Hybrid)",
    salary: "$170k - $230k",
    type: "Full-Time",
    match_score: 88,
    skills: ["React", "GraphQL", "Node.js", "System Design"],
    logo: "∞",
  },
  {
    id: 4,
    title: "AI Platform Engineer",
    company: "Amazon",
    location: "Seattle, WA (Hybrid)",
    salary: "$160k - $225k",
    type: "Full-Time",
    match_score: 86,
    skills: ["TypeScript", "Node.js", "vLLM", "AWS"],
    logo: "A",
  },
];

router.get("/leaderboard", optionalAuth, async (_req, res, next) => {
  try {
    const users = await queryAll("SELECT * FROM users ORDER BY xp DESC LIMIT 10");
    if (users.length === 0) {
      return res.json(DEFAULT_LEADERBOARD);
    }
    const result = users.map((u, idx) => {
      const xp = Number(u.xp || 1200);
      const badge = xp >= 4000 ? "Master" : xp >= 3000 ? "Diamond" : xp >= 2000 ? "Platinum" : "Gold";
      return {
        rank: idx + 1,
        name: u.name,
        role: u.target_role || "Software Engineer",
        interviews: Math.max(Math.floor(xp / 100), 5),
        avg_score: Math.min(75 + Math.floor(xp / 200), 98),
        xp,
        badge,
      };
    });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

router.get("/jobs", optionalAuth, (_req, res) => {
  return res.json(FEATURED_JOBS);
});

router.post("/jobs/apply", optionalAuth, async (req, res, next) => {
  try {
    const {
      job_id: jobId = null,
      company,
      role,
      location = "Remote / Hybrid",
      salary = "Competitive",
      recipient_email: recipientEmail = null,
      candidate_name: candidateName = null,
    } = req.body || {};

    if (!company || !role) {
      return res.status(422).json({ detail: "company and role are required." });
    }

    const targetEmail = recipientEmail || (req.user ? req.user.email : "candidate@intervista.ai");
    const targetName = candidateName || (req.user ? req.user.name : "Candidate");

    await sendJobApplicationEmail({
      recipient: targetEmail,
      userName: targetName,
      company,
      role,
      location,
      salary,
    });

    return res.json({
      success: true,
      message: `Application for ${role} at ${company} submitted successfully. Confirmation email sent to ${targetEmail}.`,
      job_id: jobId,
      company,
      role,
      email_sent_to: targetEmail,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
