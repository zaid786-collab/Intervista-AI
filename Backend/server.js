import path from "node:path";
import { fileURLToPath } from "node:url";
import cors from "cors";
import express from "express";
import { reloadEnv } from "./src/config.js";
import { closeDb, isPostgres } from "./src/db.js";
import adminRouter from "./src/routes/admin.js";
import aiRouter from "./src/routes/ai.js";
import authRouter from "./src/routes/auth.js";
import challengesRouter from "./src/routes/challenges.js";
import companiesRouter from "./src/routes/companies.js";
import dashboardRouter from "./src/routes/dashboard.js";
import feedbackRouter from "./src/routes/feedback.js";
import interviewsRouter from "./src/routes/interviews.js";
import leaderboardJobsRouter from "./src/routes/leaderboardJobs.js";
import paymentsRouter from "./src/routes/payments.js";
import resourcesRouter from "./src/routes/resources.js";
import usersRouter from "./src/routes/users.js";
import { seedDatabase } from "./src/seed.js";

reloadEnv();

export const app = express();
const PORT = Number.parseInt(process.env.PORT || "8000", 10);

app.use(
  cors({
    origin: true,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "Accept"],
  })
);
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// API Routers
app.use("/api/auth", authRouter);
app.use("/api/users", usersRouter);
app.use("/api/admin", adminRouter);
app.use("/api/dashboard", dashboardRouter);
app.use("/api/resources", resourcesRouter);
app.use("/api", aiRouter);
app.use("/api/challenges", challengesRouter);
app.use("/api/companies", companiesRouter);
app.use("/api/interviews", interviewsRouter);
app.use("/api", leaderboardJobsRouter);
app.use("/api/payments", paymentsRouter);
app.use("/", feedbackRouter);

// Health & Root endpoints
app.get("/", (_req, res) => {
  res.json({
    message: "Welcome to Intervista AI Backend",
    status: "online",
    version: "2.0.0",
    runtime: "Node.js / Express",
  });
});

app.get("/health", (_req, res) => {
  res.json({
    status: "healthy",
    database: isPostgres ? "postgresql connected" : "sqlite connected",
    runtime: "node",
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ detail: `Route not found: ${req.method} ${req.originalUrl}` });
});

// Error handler
app.use((err, _req, res, _next) => {
  console.error("[SERVER ERROR]", err);
  const status = err.statusCode || err.status || 500;
  res.status(status).json({
    detail: err.message || "Internal server error",
  });
});

async function start() {
  await seedDatabase();
  const server = app.listen(PORT, "0.0.0.0", () => {
    console.log(`Intervista AI Node.js Backend running on http://0.0.0.0:${PORT}`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await closeDb();
      process.exit(0);
    });
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

// Start server only when executed directly
const isMainModule =
  Boolean(process.argv[1]) && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMainModule) {
  start().catch((err) => {
    console.error("Failed to start server:", err);
    process.exit(1);
  });
}

export { start };
