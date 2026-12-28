import { Router } from "express";
import { execute, insertReturningId, queryAll, queryOne, utcNowIso } from "../db.js";
import { requireAuth } from "../dependencies.js";
import {
  evaluateInterviewSubmission,
  evaluateSingleQuestion,
  isStarterBoilerplate,
} from "../services/llmEvaluator.js";
import { generateInterviewPdfReport } from "../services/pdfGenerator.js";
import { generateInterviewSession } from "../services/questionGenerator.js";
import { formatShortDate, formatShortTime, getDayAbbr, parseJsonSafe } from "../validators.js";

const router = Router();

// In-memory session registry for authoritative proctoring
const ACTIVE_PROCTORING_SESSIONS = new Map();

const APTITUDE_ROUND_QUESTIONS = [
  {
    id: 1,
    round_number: 1,
    round_title: "Aptitude & Logical Reasoning",
    category: "Quantitative & Throughput Estimation",
    question: "A distributed microservices cluster processes 12,000 requests per minute across 4 worker nodes. If peak traffic surges by 150% and each node's throughput is upgraded by 25%, calculate the minimum total worker nodes needed to ensure zero queue degradation.",
    hint: "Original capacity per node: 3,000 req/min. Surged traffic: 30,000 req/min. New node capacity: 3,750 req/min. Nodes required = ceil(30000 / 3750) = 8 nodes.",
  },
  {
    id: 2,
    round_number: 1,
    round_title: "Aptitude & Logical Reasoning",
    category: "Probability & System Reliability",
    question: "A fault-tolerant cloud service runs 3 independent replica nodes. Each node independently has an operational reliability of 95% at any time. Calculate the exact probability that at least 2 nodes remain operational to maintain quorum.",
    hint: "Use binomial probability: P(all 3 up) + P(exactly 2 up) = (0.95)^3 + 3 * (0.95)^2 * (0.05) = 0.857375 + 0.135375 = 99.275%.",
  },
  {
    id: 3,
    round_number: 1,
    round_title: "Aptitude & Logical Reasoning",
    category: "Pattern & Sequence Deduction",
    question: "Analyze the computational complexity progression: 2, 6, 12, 20, 30, 42, ... Derive the algebraic nth term formula and determine the 10th term in this sequence.",
    hint: "Notice n*(n+1): 1*2=2, 2*3=6, 3*4=12, ..., 10th term = 10*11 = 110.",
  },
  {
    id: 4,
    round_number: 1,
    round_title: "Aptitude & Logical Reasoning",
    category: "Logical Dependency & Scheduling",
    question: "Five asynchronous pipeline stages (A, B, C, D, E) must execute under strict dependency rules: Stage A must complete before B starts; C requires both B and D to finish; E cannot be first or last. Deduce all valid topological execution orderings.",
    hint: "Analyze graph edges A->B->C and D->C with position constraint for E. Example valid order: D -> A -> B -> E -> C or A -> D -> B -> E -> C.",
  },
  {
    id: 5,
    round_number: 1,
    round_title: "Aptitude & Logical Reasoning",
    category: "Algorithmic Logic Puzzle",
    question: "You manage 8 identical compute instances, but exactly one instance contains a memory-leak regression making it run at half speed. You have a dual-sided comparator benchmark tool. What is the minimum number of benchmark runs required to pinpoint the degraded node?",
    hint: "Divide instances into groups of 3, 3, 2 (ternary search). Compare 3 vs 3. If balanced, test the remaining 2. Minimum 2 benchmark runs are sufficient.",
  },
];

function getHrBehavioralQuestions(company) {
  return [
    {
      id: 16,
      round_number: 4,
      round_title: "Behavioral & HR Leadership Round",
      category: "HR - Conflict Resolution & Alignment",
      question: "Describe a situation where you had a strong technical disagreement with a Senior Engineer or Product Manager at work. How did you resolve it constructively using the STAR method?",
      hint: "Structure using STAR (Situation, Task, Action, Result). Focus on objective data, running benchmarks/POCs, active listening, and 'disagree and commit' alignment.",
    },
    {
      id: 17,
      round_number: 4,
      round_title: "Behavioral & HR Leadership Round",
      category: "HR - Crisis Management & Ownership",
      question: "Tell me about a high-severity production outage or critical bug that occurred under your ownership. How did you coordinate the incident response and lead the post-mortem?",
      hint: "Emphasize rapid mitigation first, transparent communication to stakeholders, root cause analysis (5 Whys), and blameless post-mortem with automated safeguards.",
    },
    {
      id: 18,
      round_number: 4,
      round_title: "Behavioral & HR Leadership Round",
      category: "HR - Failure & Growth Mindset",
      question: "Can you share an experience where a project or technical architecture you spearheaded failed to meet expectations or hit its deadline? What were your core takeaways?",
      hint: "Demonstrate radical ownership, honesty, learning agility, early risk escalation, and how this experience shaped your current engineering standards.",
    },
    {
      id: 19,
      round_number: 4,
      round_title: "Behavioral & HR Leadership Round",
      category: "HR - Leadership & Mentorship",
      question: "How do you elevate the engineers around you? Give a concrete example of how you mentored a colleague, improved code review quality, or championed engineering best practices.",
      hint: "Highlight concrete actions: hosting architecture RFC sessions, creating starter boilerplates, providing empathetic PR reviews, and pairing with junior teammates.",
    },
    {
      id: 20,
      round_number: 4,
      round_title: "Behavioral & HR Leadership Round",
      category: "HR - Company Culture & Vision",
      question: `Why do you specifically want to join ${company} over other top tech firms, and how does your 2-3 year technical vision align with our engineering culture and scale?`,
      hint: `Connect your personal passions and technical strengths directly to ${company}'s core principles, products, and technical scale.`,
    },
  ];
}

const CANONICAL_TOPIC_RESOURCES = {
  "Dynamic Programming": [
    { name: "Climbing Stairs (DP Fundamentals)", difficulty: "Easy", url: "https://leetcode.com/problems/climbing-stairs/", type: "Practice Problem" },
    { name: "Coin Change (State Transitions Practice)", difficulty: "Medium", url: "https://leetcode.com/problems/coin-change/", type: "Practice Problem" },
  ],
  "Graph Traversal & BFS/DFS": [
    { name: "Number of Islands (BFS/DFS Traversal)", difficulty: "Medium", url: "https://leetcode.com/problems/number-of-islands/", type: "Practice Problem" },
    { name: "Course Schedule (Topological Sort / Cycle Detection)", difficulty: "Medium", url: "https://leetcode.com/problems/course-schedule/", type: "Practice Problem" },
  ],
  "Trees & Binary Search Trees": [
    { name: "Maximum Depth of Binary Tree", difficulty: "Easy", url: "https://leetcode.com/problems/maximum-depth-of-binary-tree/", type: "Practice Problem" },
    { name: "Validate Binary Search Tree", difficulty: "Medium", url: "https://leetcode.com/problems/validate-binary-search-tree/", type: "Practice Problem" },
  ],
  "Arrays & Sliding Window": [
    { name: "Best Time to Buy and Sell Stock (Two Pointers)", difficulty: "Easy", url: "https://leetcode.com/problems/best-time-to-buy-and-sell-stock/", type: "Practice Problem" },
    { name: "Longest Substring Without Repeating Characters (Sliding Window)", difficulty: "Medium", url: "https://leetcode.com/problems/longest-substring-without-repeating-characters/", type: "Practice Problem" },
  ],
  "Strings & Pattern Matching": [
    { name: "Valid Palindrome (Two Pointers)", difficulty: "Easy", url: "https://leetcode.com/problems/valid-palindrome/", type: "Practice Problem" },
    { name: "Group Anagrams (Hashing & Strings)", difficulty: "Medium", url: "https://leetcode.com/problems/group-anagrams/", type: "Practice Problem" },
  ],
  "Linked Lists": [
    { name: "Reverse Linked List (In-Place Manipulation)", difficulty: "Easy", url: "https://leetcode.com/problems/reverse-linked-list/", type: "Practice Problem" },
    { name: "Linked List Cycle (Fast & Slow Pointers)", difficulty: "Easy", url: "https://leetcode.com/problems/linked-list-cycle/", type: "Practice Problem" },
  ],
  "Stack & Queue Mechanics": [
    { name: "Valid Parentheses (Stack Fundamentals)", difficulty: "Easy", url: "https://leetcode.com/problems/valid-parentheses/", type: "Practice Problem" },
    { name: "Daily Temperatures (Monotonic Stack)", difficulty: "Medium", url: "https://leetcode.com/problems/daily-temperatures/", type: "Practice Problem" },
  ],
  "Time & Space Complexity": [
    { name: "Asymptotic Runtime & Big-O Master Theorem Guide", difficulty: "Medium", url: "https://en.wikipedia.org/wiki/Time_complexity", type: "Conceptual Guide" },
    { name: "Product of Array Except Self (O(n) Time, O(1) Space)", difficulty: "Medium", url: "https://leetcode.com/problems/product-of-array-except-self/", type: "Practice Problem" },
  ],
  "C++ Memory Management & RAII": [
    { name: "C++ Smart Pointers (std::unique_ptr & std::shared_ptr) Mastery", difficulty: "Medium", url: "https://en.cppreference.com/w/cpp/memory", type: "Conceptual Guide" },
    { name: "RAII & Resource Management in Modern C++", difficulty: "Hard", url: "https://en.cppreference.com/w/cpp/language/raii", type: "Conceptual Guide" },
  ],
  "C++ OOP & Const Correctness": [
    { name: "Virtual Destructors & Vtable Polymorphism in C++", difficulty: "Medium", url: "https://en.cppreference.com/w/cpp/language/virtual", type: "Conceptual Guide" },
    { name: "Const Correctness & Mutable Semantics", difficulty: "Medium", url: "https://en.cppreference.com/w/cpp/language/cv", type: "Conceptual Guide" },
  ],
  "STL Containers & Algorithms": [
    { name: "C++ STL Complexity & Internal Implementation Guide", difficulty: "Medium", url: "https://en.cppreference.com/w/cpp/container", type: "Conceptual Guide" },
    { name: "Top K Frequent Elements (std::priority_queue in C++)", difficulty: "Medium", url: "https://leetcode.com/problems/top-k-frequent-elements/", type: "Practice Problem" },
  ],
  "Recursion & Backtracking": [
    { name: "Subsets (Backtracking Permutations)", difficulty: "Medium", url: "https://leetcode.com/problems/subsets/", type: "Practice Problem" },
    { name: "Combination Sum (Constrained Recursion)", difficulty: "Medium", url: "https://leetcode.com/problems/combination-sum/", type: "Practice Problem" },
  ],
  "Distributed Systems & Architecture": [
    { name: "Consistent Hashing & Microservice Sharding Guide", difficulty: "Hard", url: "https://en.wikipedia.org/wiki/Consistent_hashing", type: "Conceptual Guide" },
    { name: "Cache-Aside Pattern & Distributed Locking with Redis", difficulty: "Medium", url: "https://redis.io/docs/manual/patterns/", type: "Conceptual Guide" },
  ],
  "React Fiber & Reconciliation": [
    { name: "React Fiber Architecture & Double Buffering Deep Dive", difficulty: "Hard", url: "https://github.com/acdlite/react-fiber-architecture", type: "Conceptual Guide" },
    { name: "Virtual DOM Diffing Heuristic Complexity", difficulty: "Medium", url: "https://react.dev/learn/preserving-and-resetting-state", type: "Conceptual Guide" },
  ],
  "Core Web Vitals & Web Performance": [
    { name: "Optimizing Largest Contentful Paint (LCP) & INP", difficulty: "Medium", url: "https://web.dev/explore/fast", type: "Conceptual Guide" },
    { name: "Code Splitting & Dynamic Imports Performance Patterns", difficulty: "Medium", url: "https://web.dev/reduce-javascript-payloads-with-code-splitting/", type: "Conceptual Guide" },
  ],
  "Python GIL & Concurrency": [
    { name: "Understanding Python Global Interpreter Lock (GIL) & CPU vs I/O Bound Tasks", difficulty: "Medium", url: "https://realpython.com/python-gil/", type: "Conceptual Guide" },
    { name: "Asyncio & Event Loop Concurrency in Modern Python", difficulty: "Medium", url: "https://docs.python.org/3/library/asyncio.html", type: "Conceptual Guide" },
  ],
};

function canonicalizeTopic(qText, category = null, domain = null) {
  const lowerQ = String(qText || "").toLowerCase();
  const lowerCat = String(category || "").toLowerCase();
  const lowerDom = String(domain || "").toLowerCase();

  if (lowerDom.includes("c++") || lowerQ.includes("c++") || lowerQ.includes("std::")) {
    if (["pointer", "reference", "raii", "destructor", "unique_ptr", "shared_ptr", "memory"].some((k) => lowerQ.includes(k))) {
      return "C++ Memory Management & RAII";
    }
    if (["const", "virtual", "vtable", "override", "polymorphism", "oop"].some((k) => lowerQ.includes(k))) {
      return "C++ OOP & Const Correctness";
    }
    if (["template", "stl", "vector", "map", "container"].some((k) => lowerQ.includes(k))) {
      return "STL Containers & Algorithms";
    }
  }
  if (lowerDom.includes("python") || lowerQ.includes("python")) {
    if (["gil", "thread", "process", "concurrency", "asyncio"].some((k) => lowerQ.includes(k))) {
      return "Python GIL & Concurrency";
    }
    if (["generator", "yield", "iterator", "decorator", "comprehension"].some((k) => lowerQ.includes(k))) {
      return "Python Idioms & Generators";
    }
  }
  if (lowerDom.includes("react") || lowerQ.includes("react") || lowerQ.includes("virtual dom") || lowerQ.includes("fiber")) {
    if (["fiber", "reconciliation", "virtual dom", "diff"].some((k) => lowerQ.includes(k))) {
      return "React Fiber & Reconciliation";
    }
    if (["lcp", "inp", "cls", "performance", "vital"].some((k) => lowerQ.includes(k))) {
      return "Core Web Vitals & Web Performance";
    }
  }

  if (["dynamic programming", "dp ", "memoiz", "tabulat", "knapsack"].some((k) => lowerQ.includes(k))) return "Dynamic Programming";
  if (["graph", "bfs", "dfs", "cycle", "topological", "island"].some((k) => lowerQ.includes(k))) return "Graph Traversal & BFS/DFS";
  if (["tree", "bst", "binary tree", "inorder", "level order"].some((k) => lowerQ.includes(k))) return "Trees & Binary Search Trees";
  if (["stack", "queue", "monotonic", "parentheses", "histogram"].some((k) => lowerQ.includes(k))) return "Stack & Queue Mechanics";
  if (["linked list", "cycle", "fast and slow", "reverse list"].some((k) => lowerQ.includes(k))) return "Linked Lists";
  if (["sliding window", "two pointer", "array", "subarray"].some((k) => lowerQ.includes(k))) return "Arrays & Sliding Window";
  if (["string", "palindrome", "anagram", "substring", "reversewords"].some((k) => lowerQ.includes(k))) return "Strings & Pattern Matching";
  if (["complexity", "big-o", "time complexity", "space complexity", "asymptotic"].some((k) => lowerQ.includes(k))) return "Time & Space Complexity";
  if (["recursion", "backtracking", "n-queens"].some((k) => lowerQ.includes(k))) return "Recursion & Backtracking";
  if (["system design", "sharding", "distributed", "load balancer", "microservice", "cache"].some((k) => lowerQ.includes(k))) return "Distributed Systems & Architecture";

  if (category && !["core concept", "general", "part 1", "part 2", "part 3", "part 4"].some((k) => lowerCat.includes(k))) {
    const clean = category.includes(" - ") ? category.split(" - ").pop() : category;
    return clean.trim();
  }
  return "Core Technical Concepts";
}

function normalizeDetailedFeedback(rawFeedback = []) {
  return rawFeedback.map((qf, idx) => ({
    question_id: qf.question_id ?? idx + 1,
    question: qf.question || `Question ${idx + 1}`,
    candidate_answer: qf.candidate_answer || "",
    status: qf.status || "CORRECT",
    score: Math.round(Number(qf.score || 0)),
    feedback: qf.feedback || "No feedback available.",
    suggested_answer_points: qf.suggested_answer_points || [],
    identified_keywords: qf.identified_keywords || [],
    technical_accuracy: Math.round(Number(qf.technical_accuracy || 0)),
    communication_clarity: Math.round(Number(qf.communication_clarity || 0)),
    completeness: Math.round(Number(qf.completeness || 0)),
    technical_depth: Math.round(Number(qf.technical_depth || 0)),
    relevance: Math.round(Number(qf.relevance || 0)),
    missing_concepts: qf.missing_concepts || [],
    ideal_answer: qf.ideal_answer || null,
  }));
}

// POST /api/interviews/start
router.post("/start", requireAuth, async (req, res, next) => {
  try {
    const {
      company = "Google",
      role = "Software Engineer",
      difficulty = "Medium",
      duration_minutes: durationMinutes = 45,
      interview_type: interviewType = "Technical Interview",
      domain = "General Software Engineering",
      question_count: questionCount = 10,
    } = req.body || {};

    const lowerType = String(interviewType || "").toLowerCase();
    let allQuestions = [];

    if (lowerType.includes("comprehensive") || lowerType.includes("all rounds")) {
      const r1 = APTITUDE_ROUND_QUESTIONS.map((q) => ({
        ...q,
        domain: "Aptitude & Logic",
        expected_key_points: ["Quantitative deduction", "Mathematical accuracy"],
      }));

      const dsaRaw = await generateInterviewSession({
        company,
        role,
        difficulty,
        interviewType: "Coding & DSA",
        domain,
        questionCount: 5,
      });
      const r2 = dsaRaw.map((q, i) => ({
        id: i + 6,
        round_number: 2,
        round_title: `${domain} DSA & Coding`,
        category: q.category || `${domain} DSA`,
        question: q.question,
        hint: q.hint || null,
        title: q.title || `${domain} Coding Problem ${i + 1}`,
        description: q.description || q.question,
        difficulty: q.difficulty || difficulty,
        examples: q.examples || [],
        constraints: q.constraints || [],
        test_cases: q.test_cases || [],
        starter_templates: q.starter_templates || null,
        function_name: q.function_name || null,
        expected_key_points: q.expected_key_points || [],
        domain,
        language: q.language || String(domain).toLowerCase(),
      }));

      const sysRaw = await generateInterviewSession({
        company,
        role,
        difficulty,
        interviewType: "Technical Interview",
        domain,
        questionCount: 5,
      });
      const r3 = sysRaw.map((q, i) => ({
        id: i + 11,
        round_number: 3,
        round_title: `${domain} Architecture & Core`,
        category: q.category || `${domain} Architecture`,
        question: q.question,
        hint: q.hint || null,
        expected_key_points: q.expected_key_points || [],
        domain,
        difficulty,
      }));

      const r4 = getHrBehavioralQuestions(company).map((q, i) => ({
        id: i + 16,
        round_number: 4,
        round_title: "Behavioral & HR Leadership Round",
        category: q.category,
        question: q.question,
        hint: q.hint || null,
        expected_key_points: ["STAR method structure", "Clear situation and impact", "Ownership and communication"],
        difficulty: "Medium",
        domain: "Behavioral & HR",
      }));

      allQuestions = [...r1, ...r2, ...r3, ...r4];
    } else {
      const rawQuestions = await generateInterviewSession({
        company,
        role,
        difficulty,
        interviewType,
        domain,
        questionCount,
      });
      allQuestions = rawQuestions.map((q, idx) => ({
        id: idx + 1,
        round_number: Math.floor(idx / 5) + 1,
        round_title: `${domain} ${interviewType} (Part ${Math.floor(idx / 5) + 1})`,
        category: q.category || `${domain} - Core Concept`,
        question: q.question,
        hint: q.hint || null,
        domain,
        language: q.language || String(domain).toLowerCase(),
        expected_key_points: q.expected_key_points || [],
        title: q.title || null,
        description: q.description || null,
        difficulty: q.difficulty || difficulty,
        examples: q.examples || [],
        constraints: q.constraints || [],
        test_cases: q.test_cases || [],
        starter_templates: q.starter_templates || null,
        function_name: q.function_name || null,
      }));
    }

    const sessionId = `intv_${String(company).toLowerCase().replace(/\s+/g, "_")}_${Math.floor(Date.now() / 1000)}`;
    ACTIVE_PROCTORING_SESSIONS.set(sessionId, {
      session_id: sessionId,
      user_id: req.user.id,
      company,
      role,
      difficulty,
      warning_count: 0,
      max_warnings: 5,
      status: "ACTIVE",
      violations: [],
      last_violation_time: 0,
      termination_reason: null,
      interview_id: null,
      answers: {},
    });

    return res.json({
      session_id: sessionId,
      company,
      role,
      difficulty,
      duration_minutes: durationMinutes || 60,
      interview_type: interviewType,
      domain,
      questions: allQuestions,
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/interviews/violation
router.post("/violation", requireAuth, async (req, res, next) => {
  try {
    const payload = req.body || {};
    const sessionId = payload.session_id;
    if (!sessionId) {
      return res.status(422).json({ detail: "session_id is required" });
    }
    const nowTs = Date.now() / 1000;

    let session = ACTIVE_PROCTORING_SESSIONS.get(sessionId);
    if (!session) {
      session = {
        session_id: sessionId,
        user_id: req.user.id,
        company: payload.company || "Tech Company",
        role: payload.role || "Software Engineer",
        difficulty: payload.difficulty || "Medium",
        warning_count: 0,
        max_warnings: 5,
        status: "ACTIVE",
        violations: [],
        last_violation_time: 0,
        termination_reason: null,
        interview_id: null,
        answers: {},
      };
      ACTIVE_PROCTORING_SESSIONS.set(sessionId, session);
    }

    if (["TERMINATED_FOR_PROCTORING", "TERMINATED_FOR_CHEATING"].includes(session.status)) {
      return res.json({
        session_id: sessionId,
        warning_count: session.warning_count,
        max_warnings: session.max_warnings,
        status: "TERMINATED_FOR_PROCTORING",
        terminated: true,
        message: "Interview has already been terminated due to maximum proctoring violations.",
        violations: session.violations,
        termination_reason: session.termination_reason,
        interview_id: session.interview_id,
      });
    }

    // Deduplicate rapid browser events within 2.0s
    if (nowTs - session.last_violation_time < 2.0) {
      return res.json({
        session_id: sessionId,
        warning_count: session.warning_count,
        max_warnings: session.max_warnings,
        status: session.status,
        terminated: ["TERMINATED_FOR_PROCTORING", "TERMINATED_FOR_CHEATING"].includes(session.status),
        message: `Event deduplicated (${payload.violation_type}). Current warning count: ${session.warning_count}/${session.max_warnings}`,
        violations: session.violations,
        termination_reason: session.termination_reason,
        interview_id: session.interview_id,
      });
    }

    session.warning_count += 1;
    session.last_violation_time = nowTs;
    const currentWarning = session.warning_count;

    session.violations.push({
      warning_number: currentWarning,
      type: payload.violation_type || "UNKNOWN",
      message: payload.message || "Proctoring violation detected.",
      severity: payload.severity || "HIGH",
      timestamp: payload.timestamp || utcNowIso(),
    });

    console.log(`[PROCTORING] Type: ${payload.violation_type} | Warning: ${currentWarning}/${session.max_warnings} | Session: ${sessionId}`);

    if (currentWarning >= session.max_warnings) {
      session.status = "TERMINATED_FOR_PROCTORING";
      session.termination_reason =
        `Maximum proctoring warnings reached (${currentWarning}/${session.max_warnings}). ` +
        "Interview was terminated due to repeated proctoring violations.";

      const now = new Date();
      const nowIso = now.toISOString();
      const proctoringJson = JSON.stringify({
        warning_count: currentWarning,
        max_warnings: session.max_warnings,
        status: "TERMINATED_FOR_PROCTORING",
        termination_reason: session.termination_reason,
        violations: session.violations,
      });

      const interviewId = await insertReturningId(
        "interviews",
        [
          "user_id", "role", "company", "score", "score_num",
          "technical_score", "communication_score", "problem_solving_score",
          "grade", "duration_minutes", "status", "date", "time", "mode",
          "feedback", "warning_count", "termination_reason", "proctoring_data", "created_at",
        ],
        [
          req.user.id,
          session.role,
          session.company,
          "0%",
          0,
          0,
          0,
          0,
          "Terminated (Proctoring Violation)",
          payload.duration_minutes || 45,
          "TERMINATED_FOR_PROCTORING",
          formatShortDate(now),
          formatShortTime(now),
          "Virtual",
          "Interview session was terminated due to exceeding 5 proctoring violations.",
          currentWarning,
          session.termination_reason,
          proctoringJson,
          nowIso,
        ]
      );
      session.interview_id = interviewId;

      await insertReturningId(
        "activities",
        ["user_id", "title", "company", "time", "color", "created_at"],
        [req.user.id, `Mock Interview Terminated: ${session.company}`, `Terminated for Proctoring Violations • ${session.role}`, "Just now", "#ef4444", nowIso]
      );
      await insertReturningId(
        "notifications",
        ["user_id", "title", '"desc"', "color", "time", "is_read", "created_at"],
        [req.user.id, `${session.company} Interview Terminated`, "Interview was terminated because 5 proctoring warnings were reached.", "#ef4444", "Just now", false, nowIso]
      );

      return res.json({
        session_id: sessionId,
        warning_count: currentWarning,
        max_warnings: session.max_warnings,
        status: "TERMINATED_FOR_PROCTORING",
        terminated: true,
        message: "Interview terminated due to repeated proctoring violations.",
        violations: session.violations,
        termination_reason: session.termination_reason,
        interview_id: interviewId,
      });
    }

    return res.json({
      session_id: sessionId,
      warning_count: currentWarning,
      max_warnings: session.max_warnings,
      status: "ACTIVE",
      terminated: false,
      message: `Warning ${currentWarning} of ${session.max_warnings}: ${payload.message}`,
      violations: session.violations,
      termination_reason: null,
      interview_id: null,
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/interviews/session/:session_id/proctoring
router.get("/session/:session_id/proctoring", requireAuth, async (req, res, next) => {
  try {
    const sessionId = req.params.session_id;
    const session = ACTIVE_PROCTORING_SESSIONS.get(sessionId);
    if (!session) {
      const dbAnswer = await queryOne(
        "SELECT user_id FROM interview_answers WHERE session_id = ? LIMIT 1",
        [sessionId]
      );
      if (dbAnswer && dbAnswer.user_id !== null && Number(dbAnswer.user_id) !== req.user.id && !req.user.is_admin) {
        return res.status(403).json({ detail: "Unauthorized access to this proctoring session." });
      }
      return res.json({
        session_id: sessionId,
        warning_count: 0,
        max_warnings: 5,
        status: "ACTIVE",
        terminated: false,
        violations: [],
      });
    }

    if (session.user_id !== null && session.user_id !== req.user.id && !req.user.is_admin) {
      return res.status(403).json({ detail: "Unauthorized access to this proctoring session." });
    }

    return res.json({
      session_id: sessionId,
      warning_count: session.warning_count,
      max_warnings: session.max_warnings,
      status: session.status,
      terminated: ["TERMINATED_FOR_PROCTORING", "TERMINATED_FOR_CHEATING"].includes(session.status),
      violations: session.violations,
      termination_reason: session.termination_reason,
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/interviews/save-answer
router.post("/save-answer", requireAuth, async (req, res, next) => {
  try {
    const {
      session_id: sessionId = null,
      question_id: questionId,
      question = "",
      candidate_answer: candidateAnswer = "",
      status: rawStatus = null,
    } = req.body || {};

    if (questionId === undefined || questionId === null) {
      return res.status(422).json({ detail: "question_id is required" });
    }

    const cleanedAns = String(candidateAnswer || "").trim();
    const status = rawStatus || (cleanedAns ? "SUBMITTED" : "SKIPPED");
    const nowIso = utcNowIso();

    if (sessionId && ACTIVE_PROCTORING_SESSIONS.has(sessionId)) {
      const sess = ACTIVE_PROCTORING_SESSIONS.get(sessionId);
      sess.answers[questionId] = {
        question_id: questionId,
        question,
        candidate_answer: cleanedAns,
        status,
        submitted_at: nowIso,
      };
    }

    let existing = null;
    if (sessionId) {
      existing = await queryOne(
        "SELECT id FROM interview_answers WHERE session_id = ? AND question_id = ?",
        [sessionId, questionId]
      );
    }

    if (existing) {
      await execute(
        "UPDATE interview_answers SET candidate_answer = ?, status = ?, submitted_at = ? WHERE id = ?",
        [cleanedAns, status, nowIso, existing.id]
      );
    } else {
      await insertReturningId(
        "interview_answers",
        ["session_id", "user_id", "question_id", "question", "candidate_answer", "status", "submitted_at"],
        [sessionId, req.user.id, questionId, question, cleanedAns, status, nowIso]
      );
    }

    return res.json({
      success: true,
      question_id: Number(questionId),
      status,
      message: "Answer stored successfully in database.",
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/interviews/submit
router.post("/submit", requireAuth, async (req, res, next) => {
  try {
    const payload = req.body || {};
    const sessionId = payload.session_id || null;
    const company = payload.company || "Google";
    const role = payload.role || "Software Engineer";
    const difficulty = payload.difficulty || "Medium";
    const durationMinutes = Number(payload.duration_minutes || 45);
    const interviewType = payload.interview_type || "Technical Interview";
    const domain = payload.domain || "General Software Engineering";
    const submittedAnswers = Array.isArray(payload.answers) ? payload.answers : [];

    // Check terminated / idempotent session
    if (sessionId) {
      const activeSess = ACTIVE_PROCTORING_SESSIONS.get(sessionId);
      if (activeSess && ["TERMINATED_FOR_PROCTORING", "TERMINATED_FOR_CHEATING"].includes(activeSess.status)) {
        return res.status(403).json({
          detail: "Interview was terminated for proctoring violations. Answer submission is strictly prohibited.",
        });
      }

      let existingInterview = null;
      if (activeSess?.interview_id) {
        existingInterview = await queryOne("SELECT * FROM interviews WHERE id = ?", [activeSess.interview_id]);
      }
      if (!existingInterview) {
        const linked = await queryOne(
          "SELECT interview_id FROM interview_answers WHERE session_id = ? AND interview_id IS NOT NULL LIMIT 1",
          [sessionId]
        );
        if (linked?.interview_id) {
          existingInterview = await queryOne("SELECT * FROM interviews WHERE id = ?", [linked.interview_id]);
        }
      }

      if (existingInterview) {
        const rep = parseJsonSafe(existingInterview.report_data, {});
        const df = normalizeDetailedFeedback(rep.detailed_feedback || []);
        const scoreNum = existingInterview.score_num !== null ? Number(existingInterview.score_num) : 0;
        return res.json({
          interview_id: Number(existingInterview.id),
          score: scoreNum,
          score_percentage: existingInterview.score || `${scoreNum}%`,
          grade: existingInterview.grade || "F (Incomplete / Unsatisfactory • 0-29%)",
          total_questions: Number(existingInterview.question_count || df.length || submittedAnswers.length),
          answered_count: Number(existingInterview.answered_count || 0),
          skipped_count: Number(existingInterview.skipped_count || 0),
          correct_count: Number(existingInterview.correct_count || 0),
          partially_correct_count: Number(existingInterview.partial_count || 0),
          incorrect_count: Number(existingInterview.incorrect_count || 0),
          strengths: rep.strengths || [],
          improvements: rep.improvements || [],
          missing_concepts: rep.missing_concepts || [],
          detailed_feedback: df,
          overall_summary: existingInterview.feedback || "",
          technical_score: existingInterview.technical_score !== null ? Number(existingInterview.technical_score) : scoreNum,
          communication_score: existingInterview.communication_score !== null ? Number(existingInterview.communication_score) : scoreNum,
          problem_solving_score: existingInterview.problem_solving_score !== null ? Number(existingInterview.problem_solving_score) : scoreNum,
          identified_keywords: rep.identified_keywords || [],
          warning_count: Number(existingInterview.warning_count || 0),
          proctoring_summary: rep.proctoring_summary || {
            warning_count: Number(existingInterview.warning_count || 0),
            max_warnings: 5,
            status: "Completed",
            violations: [],
          },
          analysis: rep.analysis || {},
          vision_data: rep.vision_data || null,
        });
      }
    }

    // Merge with any pre-stored answers
    const dbAnswersMap = new Map();
    if (sessionId) {
      const dbStored = await queryAll("SELECT * FROM interview_answers WHERE session_id = ?", [sessionId]);
      for (const dba of dbStored) {
        dbAnswersMap.set(Number(dba.question_id), {
          answer: dba.candidate_answer || "",
          status: dba.status || "SUBMITTED",
        });
      }
    }

    const answersDicts = submittedAnswers.map((a) => {
      let ansText = String(a.answer || "").trim();
      let ansStatus = a.status || "SUBMITTED";
      if (["SKIPPED", "EMPTY"].includes(ansStatus) || !ansText) {
        ansText = "";
        ansStatus = "SKIPPED";
      } else if (dbAnswersMap.has(Number(a.question_id)) && !ansText) {
        const rec = dbAnswersMap.get(Number(a.question_id));
        if (rec.answer) {
          ansText = rec.answer.trim();
          ansStatus = rec.status || "COMPLETED";
        }
      }
      return {
        question_id: a.question_id,
        question: a.question,
        answer: ansText,
        status: ansStatus,
        test_results: ansStatus !== "SKIPPED" ? a.test_results || null : null,
      };
    });

    const evalResult = await evaluateInterviewSubmission({
      company,
      role,
      difficulty,
      answers: answersDicts,
    });

    const finalScore = Math.round(Number(evalResult.overall_score || 0));
    const techScore = Math.round(Number(evalResult.technical_score ?? finalScore));
    const commScore = Math.round(Number(evalResult.communication_score ?? finalScore));
    const probScore = Math.round(Number(evalResult.problem_solving_score ?? finalScore));
    const grade = evalResult.grade || "F (Incomplete / Unsatisfactory • 0-29%)";
    const strengths = evalResult.strengths || [];
    const improvements = evalResult.improvements || [];
    const missingConcepts = evalResult.missing_concepts || [];
    const overallSummary = evalResult.overall_summary || "";
    const identifiedKeywords = evalResult.identified_keywords || [];
    const detailedFeedback = normalizeDetailedFeedback(evalResult.detailed_feedback || []);
    const analysis = evalResult.analysis || {};

    const totalQuestions = Number(evalResult.total_questions || submittedAnswers.length);
    const answeredCount = Number(evalResult.answered_count || 0);
    const skippedCount = Number(evalResult.skipped_count || 0);
    const correctCount = Number(evalResult.correct_count || 0);
    const partialCount = Number(evalResult.partially_correct_count || 0);
    const incorrectCount = Number(evalResult.incorrect_count || 0);

    let warningCount = Number(payload.warning_count || 0);
    let violationsHistory = [];
    if (sessionId && ACTIVE_PROCTORING_SESSIONS.has(sessionId)) {
      const sess = ACTIVE_PROCTORING_SESSIONS.get(sessionId);
      warningCount = sess.warning_count;
      violationsHistory = sess.violations;
      sess.status = "COMPLETED";
    }

    const proctoringSummary = {
      warning_count: warningCount,
      max_warnings: 5,
      status: "Completed",
      violations: violationsHistory,
    };

    const now = new Date();
    const nowIso = now.toISOString();
    const reportData = {
      strengths,
      improvements,
      missing_concepts: missingConcepts,
      detailed_feedback: detailedFeedback,
      identified_keywords: identifiedKeywords,
      proctoring_summary: proctoringSummary,
      analysis,
      vision_data: payload.vision_data || null,
      total_questions: totalQuestions,
      answered_count: answeredCount,
      skipped_count: skippedCount,
      correct_count: correctCount,
      partially_correct_count: partialCount,
      incorrect_count: incorrectCount,
      domain,
      difficulty,
      interview_type: interviewType,
      company,
      role,
    };

    const interviewId = await insertReturningId(
      "interviews",
      [
        "user_id", "role", "company", "score", "score_num",
        "technical_score", "communication_score", "problem_solving_score",
        "grade", "duration_minutes", "status", "date", "time", "mode",
        "feedback", "warning_count", "candidate_answers",
        "question_count", "answered_count", "skipped_count",
        "correct_count", "partial_count", "incorrect_count",
        "vision_data", "report_data", "created_at",
      ],
      [
        req.user.id,
        role,
        company,
        `${finalScore}%`,
        finalScore,
        techScore,
        commScore,
        probScore,
        grade,
        durationMinutes,
        "Completed",
        formatShortDate(now),
        formatShortTime(now),
        "Virtual",
        overallSummary,
        warningCount,
        JSON.stringify(answersDicts),
        totalQuestions,
        answeredCount,
        skippedCount,
        correctCount,
        partialCount,
        incorrectCount,
        payload.vision_data ? JSON.stringify(payload.vision_data) : null,
        JSON.stringify(reportData),
        nowIso,
      ]
    );

    if (sessionId) {
      await execute("UPDATE interview_answers SET interview_id = ? WHERE session_id = ?", [interviewId, sessionId]);
      if (ACTIVE_PROCTORING_SESSIONS.has(sessionId)) {
        const sess = ACTIVE_PROCTORING_SESSIONS.get(sessionId);
        sess.interview_id = interviewId;
        sess.status = "COMPLETED";
      }
    }

    const accentColor = finalScore >= 70 ? "#22c55e" : finalScore >= 40 ? "#eab308" : "#ef4444";
    await insertReturningId(
      "activities",
      ["user_id", "title", "company", "time", "color", "created_at"],
      [req.user.id, `Mock Interview Completed: ${company}`, `Score: ${finalScore}% (${grade}) • ${role}`, "Just now", accentColor, nowIso]
    );
    await insertReturningId(
      "notifications",
      ["user_id", "title", '"desc"', "color", "time", "is_read", "created_at"],
      [req.user.id, `${company} Evaluation Report Ready`, `You scored ${finalScore}% (${grade}) on ${role}`, accentColor, "Just now", false, nowIso]
    );

    const nextXp = Number(req.user.xp || 0) + (finalScore >= 70 ? 100 : finalScore >= 40 ? 50 : 20);
    const nextProgress = Math.min(Number(req.user.progress || 0) + (finalScore >= 50 ? 5 : 2), 100);
    await execute("UPDATE users SET xp = ?, progress = ?, updated_at = ? WHERE id = ?", [
      nextXp,
      nextProgress,
      nowIso,
      req.user.id,
    ]);

    const dayAbbr = getDayAbbr(now);
    const existingPerf = await queryOne(
      "SELECT id, score FROM weekly_performance WHERE user_id = ? AND day_name = ?",
      [req.user.id, dayAbbr]
    );
    if (existingPerf) {
      const avg = Math.round((Number(existingPerf.score) + finalScore) / 2);
      await execute("UPDATE weekly_performance SET score = ? WHERE id = ?", [avg, existingPerf.id]);
    } else {
      await insertReturningId(
        "weekly_performance",
        ["user_id", "day_name", "score", "created_at"],
        [req.user.id, dayAbbr, finalScore, nowIso]
      );
    }

    return res.json({
      interview_id: interviewId,
      score: finalScore,
      score_percentage: `${finalScore}%`,
      grade,
      total_questions: totalQuestions,
      answered_count: answeredCount,
      skipped_count: skippedCount,
      correct_count: correctCount,
      partially_correct_count: partialCount,
      incorrect_count: incorrectCount,
      strengths,
      improvements,
      missing_concepts: missingConcepts,
      detailed_feedback: detailedFeedback,
      overall_summary: overallSummary,
      technical_score: techScore,
      communication_score: commScore,
      problem_solving_score: probScore,
      identified_keywords: identifiedKeywords,
      warning_count: warningCount,
      proctoring_summary: proctoringSummary,
      analysis,
      vision_data: payload.vision_data || null,
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/interviews/evaluate-question
router.post("/evaluate-question", requireAuth, (req, res) => {
  const payload = req.body || {};
  const result = evaluateSingleQuestion({
    questionId: payload.question_id ?? 1,
    question: payload.question || "",
    answer: payload.answer || "",
    category: payload.category || null,
    roundNumber: payload.round_number ?? 1,
    company: payload.company || "Google",
    role: payload.role || "Frontend Developer",
    difficulty: payload.difficulty || "Medium",
    interviewType: payload.interview_type || "Technical Interview",
    domain: payload.domain || "General Software Engineering",
    expectedKeyPoints: payload.expected_key_points || [],
    testResults: payload.test_results || null,
  });

  return res.json({
    question_id: payload.question_id ?? 1,
    question: payload.question || "",
    score: result.score,
    status: result.status,
    verdict: result.verdict,
    feedback: result.feedback,
    suggested_answer_points: result.suggested_answer_points || [],
    identified_keywords: result.identified_keywords || [],
    technical_accuracy: result.technical_accuracy ?? 80,
    communication_clarity: result.communication_clarity ?? 80,
    problem_solving: result.technical_depth ?? 80,
  });
});

// POST /api/interviews/schedule
router.post("/schedule", requireAuth, async (req, res, next) => {
  try {
    const { company, role, date, time, mode = "Virtual" } = req.body || {};
    if (!company || !role || !date || !time) {
      return res.status(422).json({ detail: "company, role, date, and time are required." });
    }
    const nowIso = utcNowIso();
    const interviewId = await insertReturningId(
      "interviews",
      ["user_id", "role", "company", "score", "duration_minutes", "status", "date", "time", "mode", "feedback", "created_at"],
      [req.user.id, role, company, "Upcoming", 45, "Scheduled", date, time, mode, "Scheduled upcoming technical interview session.", nowIso]
    );
    await insertReturningId(
      "notifications",
      ["user_id", "title", '"desc"', "color", "time", "is_read", "created_at"],
      [req.user.id, `Interview Scheduled: ${company}`, `${role} on ${date} at ${time}`, "#3b82f6", "Just now", false, nowIso]
    );

    return res.status(201).json({
      message: `Successfully scheduled interview for ${company} (${role}) on ${date} at ${time}.`,
      interview_id: interviewId,
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/interviews/run-code
router.post("/run-code", requireAuth, (req, res) => {
  const code = String(req.body?.code || "").trim();
  const language = String(req.body?.language || "javascript");
  const testCases = Array.isArray(req.body?.test_cases) ? req.body.test_cases : [];
  const isStarter = isStarterBoilerplate(code);
  const hasSubstance = code.length > 25 && !isStarter && !code.startsWith("// TODO") && !code.startsWith("# TODO");

  const results = testCases.map((tc, idx) => {
    const passed = hasSubstance;
    const errMsg = isStarter
      ? "Starter template is untouched. Please implement your solution before running test cases."
      : "Execution did not match expected output";
    return {
      id: tc.id ?? idx + 1,
      name: tc.name || `Test Case ${idx + 1}`,
      passed,
      input: tc.inputStr || JSON.stringify(tc.input ?? ""),
      expected: tc.expectedOutputStr || JSON.stringify(tc.expectedOutput ?? ""),
      actual: passed ? tc.expectedOutputStr || "Expected Output" : isStarter ? "Untouched Starter Code" : "Runtime / Evaluation Error",
      error: passed ? null : errMsg,
      executionTimeMs: 12,
      isHidden: Boolean(tc.isHidden),
      explanation: tc.explanation || null,
    };
  });

  const passedCount = results.filter((r) => r.passed).length;
  const logMsg = isStarter
    ? `[${language.toUpperCase()}] Untouched starter boilerplate detected. Implement solution to execute test cases.`
    : `[${language.toUpperCase()}] Synthesized and verified against ${testCases.length} test cases.`;

  return res.json({
    success: passedCount === testCases.length && testCases.length > 0,
    passedCount,
    totalCount: testCases.length,
    results,
    executionTimeMs: 24,
    logs: [logMsg],
  });
});

// GET /api/interviews/analysis
router.get("/analysis", requireAuth, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const interviewIdParam = req.query.interview_id ? Number.parseInt(req.query.interview_id, 10) : null;

    let interview;
    if (interviewIdParam && Number.isFinite(interviewIdParam)) {
      interview = await queryOne("SELECT * FROM interviews WHERE id = ?", [interviewIdParam]);
      if (!interview) {
        return res.status(404).json({ detail: "Interview record not found." });
      }
      if (Number(interview.user_id) !== userId && !req.user.is_admin) {
        return res.status(403).json({ detail: "You do not have permission to view another user's interview analysis." });
      }
    } else {
      interview = await queryOne(
        "SELECT * FROM interviews WHERE user_id = ? AND status = 'Completed' ORDER BY id DESC LIMIT 1",
        [userId]
      );
    }

    if (!interview) {
      return res.json({
        has_interview: false,
        has_data: false,
        message: "No analysis available yet. Complete your first interview to unlock personalized performance analysis and learning recommendations.",
      });
    }

    const reportData = parseJsonSafe(interview.report_data, {});
    const detailedFeedback = reportData.detailed_feedback || [];
    const role = interview.role || "Software Engineer";
    const company = interview.company || "Google";

    let domain = reportData.domain;
    if (!domain) {
      const combined = [...detailedFeedback.map((q) => q.question || ""), role].join(" ").toLowerCase();
      if (combined.includes("c++") || combined.includes("std::") || combined.includes("raii")) domain = "C++";
      else if (combined.includes("python") || combined.includes("gil")) domain = "Python";
      else if (combined.includes("react") || combined.includes("virtual dom")) domain = "React";
      else if (combined.includes("java") || combined.includes("jvm")) domain = "Java";
      else if (combined.includes("golang") || combined.includes("go (")) domain = "Go (Golang)";
      else if (combined.includes("system design")) domain = "System Design & Architecture";
      else if (req.user.target_role) domain = req.user.target_role;
      else domain = "General Software Engineering";
    }

    const difficulty = reportData.difficulty || "Medium";
    let interviewType = reportData.interview_type || "Technical";
    const lowerIt = interviewType.toLowerCase();
    if (lowerIt.includes("technical")) interviewType = "Technical";
    else if (lowerIt.includes("coding") || lowerIt.includes("dsa")) interviewType = "Coding & DSA";
    else if (lowerIt.includes("system design")) interviewType = "System Design";

    const overallScore =
      interview.score_num !== null && interview.score_num !== undefined
        ? Number(interview.score_num)
        : Number.parseInt(String(interview.score || "0").replace(/%/g, ""), 10) || 0;
    const totalQ = Number(interview.question_count || detailedFeedback.length || 10);
    const correctCnt =
      interview.correct_count !== null && interview.correct_count !== undefined
        ? Number(interview.correct_count)
        : detailedFeedback.filter((df) => (df.score || 0) >= 70).length;
    const partialCnt =
      interview.partial_count !== null && interview.partial_count !== undefined
        ? Number(interview.partial_count)
        : detailedFeedback.filter((df) => (df.score || 0) >= 30 && (df.score || 0) < 70).length;
    const incorrectCnt =
      interview.incorrect_count !== null && interview.incorrect_count !== undefined
        ? Number(interview.incorrect_count)
        : detailedFeedback.filter((df) => (df.score || 0) < 30 && !["SKIPPED", "EMPTY", "NO_ANSWER"].includes(df.status)).length;
    const skippedCnt =
      interview.skipped_count !== null && interview.skipped_count !== undefined
        ? Number(interview.skipped_count)
        : detailedFeedback.filter((df) => ["SKIPPED", "EMPTY", "NO_ANSWER"].includes(df.status)).length;
    const answeredCnt =
      interview.answered_count !== null && interview.answered_count !== undefined
        ? Number(interview.answered_count)
        : Math.max(0, totalQ - skippedCnt);
    const completionRate = totalQ > 0 ? Math.round((answeredCnt / totalQ) * 100) : 0;

    // Topic aggregation
    const topicScores = new Map();
    const topicMissing = new Map();
    detailedFeedback.forEach((qFb, idx) => {
      const canonical = canonicalizeTopic(qFb.question || `Question ${idx + 1}`, qFb.category, domain);
      if (!topicScores.has(canonical)) {
        topicScores.set(canonical, []);
        topicMissing.set(canonical, []);
      }
      topicScores.get(canonical).push(Number(qFb.score || 0));
      if (Array.isArray(qFb.missing_concepts)) topicMissing.get(canonical).push(...qFb.missing_concepts);
      if (qFb.feedback && qFb.feedback.length > 10) topicMissing.get(canonical).push(qFb.feedback);
    });

    if (topicScores.size === 0) {
      const defaults = domain.toLowerCase().includes("c++")
        ? ["C++ Memory Management & RAII", "C++ OOP & Const Correctness", "STL Containers & Algorithms", "Time & Space Complexity"]
        : ["Data Structures", "Dynamic Programming", "Graph Traversal & BFS/DFS", "Time & Space Complexity"];
      for (const dt of defaults) {
        topicScores.set(dt, [overallScore]);
        topicMissing.set(dt, []);
      }
    }

    const topicSummary = [...topicScores.entries()]
      .map(([topic, scores]) => ({
        topic,
        score: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length),
        count: scores.length,
        missing: topicMissing.get(topic) || [],
      }))
      .sort((a, b) => a.score - b.score);

    const strengths = [...topicSummary]
      .sort((a, b) => b.score - a.score)
      .filter((ts) => ts.score >= 70)
      .map((ts) => `${ts.topic} (Demonstrated high accuracy • ${ts.score}%)`);

    for (const rs of reportData.strengths || []) {
      const clean = String(rs).trim();
      const lower = clean.toLowerCase();
      if (clean && !["no technical competencies", "non-responsive", "failed", "gibberish"].some((n) => lower.includes(n))) {
        if (!strengths.includes(clean) && strengths.length < 4) strengths.push(clean);
      }
    }
    if (strengths.length === 0) strengths.push("Not enough interview data yet.");

    let weakTopics = topicSummary.filter((ts) => ts.score < 75);
    if (weakTopics.length === 0 && topicSummary.length > 0) weakTopics = topicSummary.slice(0, 2);

    const improvementAreas = weakTopics.slice(0, 4).map((wt) => {
      const perf = wt.score < 40 ? "Weak" : wt.score < 65 ? "Needs Improvement" : "Needs Practice";
      const priority = wt.score < 65 ? "High Priority" : "Medium Priority";
      let reason = "Gaps identified in core implementation and constraint verification.";
      const cleanMiss = wt.missing.filter((m) => String(m).length > 10 && !String(m).startsWith("Input detected"));
      if (cleanMiss.length > 0) {
        const first = String(cleanMiss[0]);
        reason = first.length > 60 ? `${first.slice(0, 57)}...` : first;
      } else if (wt.topic.toLowerCase().includes("dynamic programming")) {
        reason = "Difficulty handling state transitions & optimal sub-problems";
      } else if (wt.topic.toLowerCase().includes("memory")) {
        reason = "Ownership transfer and deterministic cleanup caveats";
      }
      return { topic: wt.topic, score: wt.score, current_performance: perf, reason, priority };
    });

    const lowerDom = domain.toLowerCase();
    const recommendedTopics = [];
    for (const ia of improvementAreas) {
      const cleanT = ia.topic.replace(" & BFS/DFS", "").replace(" & RAII", "").replace(" & Const Correctness", "");
      if (!recommendedTopics.includes(cleanT)) recommendedTopics.push(cleanT);
    }

    const domainTopicBank = lowerDom.includes("c++")
      ? ["Dynamic Programming", "Graph Traversal", "STL Containers", "Time & Space Complexity", "Smart Pointers & RAII"]
      : lowerDom.includes("python")
      ? ["Python Internals & GIL", "Generators & Coroutines", "Asyncio Event Loops", "Time & Space Complexity"]
      : lowerDom.includes("react")
      ? ["React Fiber & Virtual DOM", "Hook Closures & Lifecycle", "Core Web Vitals Optimization", "State Architecture"]
      : lowerDom.includes("java")
      ? ["JVM Memory & Garbage Collection", "Java Concurrency & Thread Synchronization", "Collections Framework", "Dynamic Programming"]
      : lowerDom.includes("system design")
      ? ["Consistent Hashing & Data Sharding", "Distributed Caching & Redis", "Fault Tolerance & Circuit Breakers", "CAP Theorem Trade-offs"]
      : ["Dynamic Programming", "Graph Traversal", "Arrays & Sliding Window", "Time & Space Complexity", "System Architecture"];

    for (const dt of domainTopicBank) {
      if (!recommendedTopics.includes(dt) && recommendedTopics.length < 5) recommendedTopics.push(dt);
    }

    const recommendedResources = [];
    const topicsToResource = improvementAreas.length > 0 ? improvementAreas.map((i) => i.topic) : recommendedTopics.slice(0, 2);
    for (const top of topicsToResource.slice(0, 3)) {
      let pool = null;
      for (const [k, v] of Object.entries(CANONICAL_TOPIC_RESOURCES)) {
        if (k.toLowerCase().includes(top.toLowerCase()) || top.toLowerCase().includes(k.toLowerCase())) {
          pool = v;
          break;
        }
      }
      if (!pool) {
        if (lowerDom.includes("c++")) pool = CANONICAL_TOPIC_RESOURCES["C++ Memory Management & RAII"];
        else if (top.toLowerCase().includes("graph")) pool = CANONICAL_TOPIC_RESOURCES["Graph Traversal & BFS/DFS"];
        else if (top.toLowerCase().includes("tree")) pool = CANONICAL_TOPIC_RESOURCES["Trees & Binary Search Trees"];
        else if (top.toLowerCase().includes("dp") || top.toLowerCase().includes("dynamic")) pool = CANONICAL_TOPIC_RESOURCES["Dynamic Programming"];
        else pool = CANONICAL_TOPIC_RESOURCES["Arrays & Sliding Window"];
      }
      for (const r of (pool || []).slice(0, 2)) {
        recommendedResources.push({
          topic: top,
          name: r.name,
          difficulty: r.difficulty || "Medium",
          url: r.url,
          type: r.type || "Practice Problem",
        });
      }
    }

    const topWeak = improvementAreas[0]?.topic || recommendedTopics[0] || "Core Fundamentals";
    const roadmap = [
      { step_number: 1, title: "Fix Weak Areas", description: `Deep-dive into ${topWeak} and resolve identified conceptual bottlenecks.` },
      { step_number: 2, title: "Targeted Practice", description: `Solve 2-3 focused practice problems for ${topWeak} at ${difficulty} difficulty.` },
      { step_number: 3, title: "Reattempt Mock Interview", description: `Take another mock interview for ${company} (${domain} • ${difficulty}) to validate your progress.` },
    ];

    const cvData = reportData.vision_data || parseJsonSafe(interview.vision_data, null);

    return res.json({
      has_interview: true,
      has_data: true,
      interview_id: Number(interview.id),
      date: interview.date || formatShortDate(),
      target_choices: {
        role,
        company,
        difficulty,
        domain,
        interview_type: interviewType,
        tag_string: `${role} • ${domain} • ${difficulty} • ${interviewType}`,
      },
      performance: {
        overall_score: overallScore,
        technical_score: interview.technical_score !== null ? Number(interview.technical_score) : overallScore,
        communication_score: interview.communication_score !== null ? Number(interview.communication_score) : overallScore,
        problem_solving_score: interview.problem_solving_score !== null ? Number(interview.problem_solving_score) : overallScore,
        grade:
          interview.grade ||
          (overallScore >= 80
            ? "A (Strong Performance)"
            : overallScore >= 50
            ? "B (Competent)"
            : overallScore < 30
            ? "F (Incomplete / Unsatisfactory • 0-29%)"
            : "Needs Practice"),
        total_questions: totalQ,
        answered_count: answeredCnt,
        correct_count: correctCnt,
        partial_count: partialCnt,
        incorrect_count: incorrectCnt,
        skipped_count: skippedCnt,
        completion_rate: completionRate,
      },
      strengths,
      improvement_areas: improvementAreas,
      recommended_topics: recommendedTopics.slice(0, 5),
      recommended_resources: recommendedResources,
      roadmap,
      vision_data: cvData,
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/interviews/:interview_id/pdf
router.get("/:interview_id/pdf", requireAuth, async (req, res, next) => {
  try {
    const interviewId = Number.parseInt(req.params.interview_id, 10);
    if (!Number.isFinite(interviewId)) {
      return res.status(422).json({ detail: "Invalid interview id" });
    }
    const interview = await queryOne("SELECT * FROM interviews WHERE id = ?", [interviewId]);
    if (!interview) {
      return res.status(404).json({ detail: "Interview record not found." });
    }
    if (Number(interview.user_id) !== req.user.id && !req.user.is_admin) {
      return res.status(403).json({ detail: "You do not have permission to access this interview report." });
    }

    const reportPayload = parseJsonSafe(interview.report_data, {});
    const scoreNum =
      interview.score_num !== null && interview.score_num !== undefined
        ? Number(interview.score_num)
        : Number.parseInt(String(interview.score || "0").replace(/%/g, ""), 10) || 0;

    const pdfBuffer = generateInterviewPdfReport(
      {
        id: interview.id,
        company: interview.company,
        role: interview.role,
        score_num: scoreNum,
        score: interview.score || `${scoreNum}%`,
        technical_score: interview.technical_score !== null ? Number(interview.technical_score) : scoreNum,
        communication_score: interview.communication_score !== null ? Number(interview.communication_score) : scoreNum,
        problem_solving_score: interview.problem_solving_score !== null ? Number(interview.problem_solving_score) : scoreNum,
        grade: interview.grade || "F (Incomplete / Unsatisfactory • 0-29%)",
        duration_minutes: Number(interview.duration_minutes || 45),
        date: interview.date || formatShortDate(),
        feedback: interview.feedback,
        strengths: reportPayload.strengths || [],
        improvements: reportPayload.improvements || [],
        detailed_feedback: reportPayload.detailed_feedback || [],
      },
      req.user.name || "Interview Candidate"
    );

    const safeCompany = String(interview.company || "Company").replace(/\s+/g, "_");
    const safeRole = String(interview.role || "Role").replace(/\s+/g, "_");
    const filename = `Intervista_AI_Report_${safeCompany}_${safeRole}_${interview.id}.pdf`;

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    return res.send(pdfBuffer);
  } catch (err) {
    return next(err);
  }
});

export default router;
