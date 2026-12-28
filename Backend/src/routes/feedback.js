import { Router } from "express";
import { insertReturningId, utcNowIso } from "../db.js";
import { optionalAuth } from "../dependencies.js";
import { sendFeedbackEmail } from "../services/emailService.js";

const router = Router();

async function handleSubmitFeedback(req, res, next) {
  try {
    const payload = req.body || {};
    const messageClean = String(payload.message || "").trim();
    if (!messageClean) {
      return res.status(422).json({ detail: "Feedback message cannot be empty." });
    }

    const userId = req.user ? req.user.id : null;
    const submitterName = payload.name && String(payload.name).trim()
      ? String(payload.name).trim()
      : req.user
      ? req.user.name
      : "Anonymous Visitor";
    const submitterEmail = payload.email && String(payload.email).trim()
      ? String(payload.email).trim()
      : req.user
      ? req.user.email
      : "";
    const feedbackType = payload.feedback_type || "General Feedback";
    const rating = payload.rating !== undefined && payload.rating !== null ? Number(payload.rating) : null;
    const pageContext = payload.page_context || "Home Page - Instant Feedback";
    const now = utcNowIso();

    const feedbackId = await insertReturningId(
      "feedbacks",
      ["user_id", "name", "email", "feedback_type", "rating", "message", "page_context", "created_at"],
      [userId, submitterName, submitterEmail, feedbackType, rating, messageClean, pageContext, now]
    );

    if (req.user) {
      try {
        await insertReturningId(
          "notifications",
          ["user_id", "title", '"desc"', "color", "time", "is_read", "created_at"],
          [req.user.id, "Feedback Received ✦", "Thanks for your feedback! Our team has received it.", "#06b6d4", "Just now", false, now]
        );
      } catch (err) {
        console.warn("[FEEDBACK] Could not create user notification:", err.message);
      }
    }

    let emailSent = false;
    try {
      emailSent = await sendFeedbackEmail({
        name: submitterName,
        email: submitterEmail,
        feedbackType,
        rating,
        messageText: messageClean,
        pageContext,
      });
    } catch (err) {
      console.error("[FEEDBACK] Error dispatching feedback email:", err.message);
    }

    return res.status(201).json({
      success: true,
      message: "Thank you! Your feedback has been received and sent directly to the Intervista team.",
      feedback_id: feedbackId,
      sent_to_email: emailSent,
    });
  } catch (err) {
    return next(err);
  }
}

router.post("/api/feedback", optionalAuth, handleSubmitFeedback);
router.post("/feedback", optionalAuth, handleSubmitFeedback);

export default router;
