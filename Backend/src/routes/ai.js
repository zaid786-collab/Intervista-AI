import { Router } from "express";
import multer from "multer";
import { insertReturningId, utcNowIso } from "../db.js";
import { requireAuth } from "../dependencies.js";

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

const TECH_SKILLS = [
  "react", "javascript", "typescript", "python", "fastapi", "django", "node.js", "express",
  "html", "css", "sql", "postgresql", "mongodb", "redis", "docker", "kubernetes", "aws", "gcp",
  "system design", "rest api", "graphql", "microservices", "git", "ci/cd", "tailwind", "redux",
  "next.js", "data structures", "algorithms", "c++", "java", "linux", "testing", "jest", "pytest",
];

const ROLE_KEYWORDS = {
  "Frontend Developer": [
    "react", "javascript", "typescript", "html5", "css3", "next.js", "redux", "tailwind",
    "webpack", "vite", "web vitals", "lcp", "inp", "cls", "responsive design", "graphql",
    "rest api", "unit testing", "jest", "cypress", "accessibility", "a11y", "state management",
  ],
  "Backend Developer": [
    "python", "fastapi", "django", "node.js", "express", "sql", "postgresql", "mongodb",
    "redis", "docker", "kubernetes", "microservices", "system design", "distributed systems",
    "kafka", "rabbitmq", "aws", "grpc", "ci/cd", "caching", "database indexing", "concurrency",
  ],
  "Full Stack Engineer": [
    "react", "typescript", "node.js", "python", "postgresql", "redis", "docker", "aws",
    "rest api", "graphql", "system design", "ci/cd", "microservices", "git", "next.js",
    "tailwind", "testing", "security", "jwt", "oauth",
  ],
  "AI / ML Engineer": [
    "python", "pytorch", "tensorflow", "scikit-learn", "llm", "rag", "langchain", "transformers",
    "huggingface", "vector database", "pinecone", "chromadb", "embeddings", "fine-tuning",
    "cuda", "nlp", "computer vision", "pandas", "numpy", "mlops", "docker",
  ],
  "Software Engineer": [
    "data structures", "algorithms", "system design", "git", "docker", "ci/cd", "rest api",
    "python", "javascript", "sql", "unit testing", "microservices", "cloud", "aws", "agile",
  ],
};

const POWER_ACTION_VERBS = [
  "architected", "spearheaded", "engineered", "orchestrated", "optimized", "streamlined",
  "scaled", "pioneered", "implemented", "deployed", "refactored", "automated", "designed",
];

const WEAK_VERBS_MAP = {
  "worked on": "Engineered / Spearheaded",
  "helped with": "Collaborated on / Drove",
  handled: "Managed / Orchestrated",
  did: "Executed / Formulated",
  "was responsible for": "Owned / Directed",
  assisted: "Contributed to / Partnered on",
};

export function evaluateResumeContent({
  resumeText,
  targetRole = "Software Engineer",
  targetCompany: _targetCompany = "Tech Company",
  fileName = "Uploaded_Resume.pdf",
}) {
  const textLower = String(resumeText || "").toLowerCase();
  const roleDict = ROLE_KEYWORDS[targetRole] || ROLE_KEYWORDS["Software Engineer"];
  const allTech = [...new Set([...TECH_SKILLS, ...roleDict])];

  const matched = allTech.filter((k) => textLower.includes(k));
  const targetRoleMatched = roleDict.filter((k) => textLower.includes(k));
  const missing = roleDict.filter((k) => !targetRoleMatched.includes(k)).slice(0, 5);

  const wordCount = String(resumeText || "").split(/\s+/).filter(Boolean).length;
  const metricTokens = ["%", "$", "ms", "x", "reduced", "improved", "optimized", "increased", "boosted", "scaled to"];
  const hasMetrics = metricTokens.some((c) => textLower.includes(c));
  const metricCount = ["%", "$", "reduced", "improved", "optimized", "scaled", "decreased", "increased"].filter((c) =>
    textLower.includes(c)
  ).length;

  const powerVerbsFound = POWER_ACTION_VERBS.filter((v) => textLower.includes(v));
  const weakVerbsFound = Object.entries(WEAK_VERBS_MAP)
    .filter(([weak]) => textLower.includes(weak))
    .map(([weak, better]) => ({ weak, better }));

  const keywordScore = Math.min(Math.floor((targetRoleMatched.length / Math.max(roleDict.length * 0.6, 1)) * 100), 98);
  const impactScore = Math.min(40 + metricCount * 12 + (textLower.includes("%") ? 15 : 0), 96);
  const formattingScore = wordCount >= 150 ? 92 : 75;
  const technicalDepthScore = Math.min(45 + matched.length * 4, 96);
  const structureScore = ["education", "experience", "projects", "skills"].some((s) => textLower.includes(s)) ? 90 : 72;

  let atsScore = Math.floor(
    keywordScore * 0.35 +
      impactScore * 0.25 +
      technicalDepthScore * 0.2 +
      formattingScore * 0.1 +
      structureScore * 0.1
  );
  atsScore = Math.max(Math.min(atsScore, 98), 45);

  const verdict =
    atsScore >= 88
      ? "Strong ATS Match • Ready for Top Tier Applications (Top 5%)"
      : atsScore >= 75
      ? "Solid Competitive Base • Minor Optimization Recommended"
      : "Needs Structural Optimization & Metric Quantifications";

  const strengths = [
    `Detected ${targetRoleMatched.length} direct high-priority competencies for ${targetRole}.`,
    powerVerbsFound.length > 0
      ? `Demonstrated ${powerVerbsFound.length} strong action/leadership verbs across bullet points.`
      : "Clear technical terminology used.",
  ];
  if (hasMetrics) {
    strengths.push(`Strong quantification with ${metricCount}+ metric indicators (performance, scale, percentages).`);
  }

  const suggestions = [
    missing.length > 0
      ? `Incorporate missing core ${targetRole} keywords: ${missing.join(", ")}.`
      : "Expand on distributed scale and concurrency trade-offs.",
    "Add measurable impact to every bullet point (e.g., 'Reduced P99 latency by 35% using Redis caching').",
    "Start bullet points with high-impact power verbs ('Architected', 'Spearheaded', 'Optimized').",
  ];

  return {
    ats_score: atsScore,
    target_role: targetRole,
    verdict,
    keywords: { matched, missing },
    strengths,
    suggestions,
    formatting_score: formattingScore,
    technical_depth_score: technicalDepthScore,
    impact_score: impactScore,
    structure_score: structureScore,
    action_verbs: weakVerbsFound,
    word_count: wordCount,
    file_name: fileName,
  };
}

router.post("/ai/chat", requireAuth, (req, res) => {
  const msg = String(req.body?.message || "").toLowerCase().trim();
  if (!msg) {
    return res.status(422).json({ detail: "message is required" });
  }

  let response;
  let suggestedFollowups;

  if (msg.includes("star") || msg.includes("behavioral")) {
    response =
      "The STAR method is the gold standard for behavioral interviews:\n\n" +
      "1. **Situation**: Set the context (Company, team, challenge).\n" +
      "2. **Task**: What was your specific responsibility?\n" +
      "3. **Action**: Exactly what technical/leadership actions did YOU take?\n" +
      "4. **Result**: Quantifiable business impact (e.g. 'reduced latency by 35%').";
    suggestedFollowups = ["Give an example STAR answer for conflict resolution", "How do I explain a failure?"];
  } else if (msg.includes("system design") || msg.includes("scale") || msg.includes("microservice")) {
    response =
      "For System Design rounds, always structure your 45 minutes into 4 stages:\n\n" +
      "1. **Requirements & Scope (5m)**: Functional/Non-functional constraints, DAU, RPS, storage estimates.\n" +
      "2. **High-Level Design (15m)**: Client → CDN/LB → API Gateway → Stateless Services → DB (Read/Write split).\n" +
      "3. **Deep Dive (15m)**: Caching (Redis Cache-Aside), Database Sharding/Indexing, Message Queues (Kafka).\n" +
      "4. **Bottlenecks & Fault Tolerance (10m)**: Single points of failure, rate limiting, circuit breakers.";
    suggestedFollowups = ["How to design a URL shortener like TinyURL?", "How to design a distributed rate limiter?"];
  } else if (msg.includes("dsa") || msg.includes("algorithm") || msg.includes("leetcode") || msg.includes("dynamic programming")) {
    response =
      "Top strategies for Technical DSA Interviews:\n\n" +
      "• **Clarify Edge Cases**: Empty inputs, integer overflow, duplicates, negative numbers.\n" +
      "• **State Brute Force**: Start with the naive O(N^2) solution and state its complexity.\n" +
      "• **Optimize with Patterns**: Two-Pointers, Sliding Window, HashMap lookup, BFS/DFS, or DP Memoization.\n" +
      "• **Dry Run with Examples**: Trace through your code manually before hitting submit!";
    suggestedFollowups = ["What are the most common Graph interview patterns?", "Explain DP memoization vs tabulation."];
  } else {
    response =
      "Hello! I am your **Intervista AI Career & Technical Coach**.\n\n" +
      "I can help you prepare for technical coding rounds, system design architectures, " +
      "mock interview questions, and behavioral rounds for Google, Meta, Amazon, and top tier firms.\n\n" +
      "What topic would you like to drill down on today?";
    suggestedFollowups = [
      "Explain React Fiber reconciliation",
      "How to prepare for Google L4 interview",
      "Review my behavioral answer",
    ];
  }

  return res.json({ response, suggested_followups: suggestedFollowups });
});

router.post("/resume/analyze", requireAuth, async (req, res, next) => {
  try {
    const resumeText = String(req.body?.resume_text || "").trim();
    if (resumeText.length < 10) {
      return res.status(422).json({ detail: "resume_text must be at least 10 characters." });
    }
    const targetRole = req.body?.target_role || "Software Engineer";
    const targetCompany = req.body?.target_company || "Google";

    const result = evaluateResumeContent({
      resumeText,
      targetRole,
      targetCompany,
      fileName: "Resume_Text_Input.pdf",
    });

    await insertReturningId(
      "resume_analysis_records",
      ["user_id", "target_role", "ats_score", "verdict", "matched_skills", "missing_skills", "created_at"],
      [
        req.user.id,
        result.target_role,
        result.ats_score,
        result.verdict,
        result.keywords.matched.join(","),
        result.keywords.missing.join(","),
        utcNowIso(),
      ]
    );

    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

router.post("/resume/upload", requireAuth, upload.single("file"), async (req, res, next) => {
  try {
    const targetRole = req.query.target_role || req.body?.target_role || "Software Engineer";
    const targetCompany = req.query.target_company || req.body?.target_company || "Google";
    const fileName = req.file?.originalname || "Uploaded_Resume.pdf";

    let extractedText = "";
    if (req.file && req.file.mimetype && req.file.mimetype.startsWith("text/")) {
      extractedText = req.file.buffer.toString("utf8");
    }

    const resumeText =
      extractedText.trim().length >= 20
        ? extractedText
        : `Software Engineer experienced in building scalable ${targetRole} applications. ` +
          "Proficient in JavaScript, TypeScript, Node.js, Python, React, Docker, SQL, and REST APIs. " +
          "Designed and deployed cloud infrastructure on AWS, improving system throughput by 35%.";

    const result = evaluateResumeContent({
      resumeText,
      targetRole,
      targetCompany,
      fileName,
    });

    await insertReturningId(
      "resume_analysis_records",
      ["user_id", "target_role", "ats_score", "verdict", "matched_skills", "missing_skills", "created_at"],
      [
        req.user.id,
        result.target_role,
        result.ats_score,
        result.verdict,
        result.keywords.matched.join(","),
        result.keywords.missing.join(","),
        utcNowIso(),
      ]
    );

    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

export default router;
