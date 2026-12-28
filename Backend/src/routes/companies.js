import { Router } from "express";
import { execute, insertReturningId, queryAll, queryOne, utcNowIso } from "../db.js";
import { optionalAuth, requireAuth } from "../dependencies.js";

const router = Router();

const COMPANIES_LIST = [
  "Google", "Microsoft", "Amazon", "Meta", "Apple",
  "Netflix", "Adobe", "Salesforce", "IBM", "Oracle",
  "NVIDIA", "Infosys", "TCS", "Wipro", "Accenture",
];

const COMPANY_PREP_DATA = {
  Google: {
    tagline: "Search, Cloud, AI & Distributed Systems",
    description: "Google interviews heavily test clean algorithmic thinking, Big-O optimization, and scalable system design.",
    difficulty: "Hard",
    topics: ["Dynamic Programming", "Graph BFS/DFS", "Distributed Systems", "Trie & Prefix Trees"],
    common_questions: [
      "Median of Two Sorted Arrays",
      "Word Ladder II",
      "Design Google Drive / File Storage",
      "Design Google Auto-Complete / Typeahead",
    ],
  },
  Microsoft: {
    tagline: "Azure Cloud, Enterprise Platforms & AI",
    description: "Microsoft interviews focus on object-oriented system design, concurrency, and balanced tree algorithms.",
    difficulty: "Medium-Hard",
    topics: ["Binary Search Trees", "Linked Lists", "OOP Architecture", "System Design"],
    common_questions: [
      "LRU Cache",
      "Reverse Nodes in k-Group",
      "Design a Cloud File Sharing System",
      "Serialize and Deserialize Binary Tree",
    ],
  },
  Amazon: {
    tagline: "E-Commerce, AWS & Leadership Principles",
    description: "Amazon places 50% weight on Leadership Principles (LP) and 50% on Data Structures and High-Scale System Design.",
    difficulty: "Medium-Hard",
    topics: ["Two Pointers", "Sliding Window", "Monotonic Stack", "Behavioral LP"],
    common_questions: [
      "Course Schedule II",
      "Trapping Rain Water",
      "Design Amazon Locker Delivery System",
      "Design Scalable Recommendation Engine",
    ],
  },
  Meta: {
    tagline: "Social Graphs, Real-Time Messaging & High Throughput",
    description: "Meta speed coding interviews require writing bug-free code for 2 medium problems in 45 minutes.",
    difficulty: "Hard",
    topics: ["Graph Traversals", "Binary Trees", "HashMap Optimization", "Intervals"],
    common_questions: [
      "Lowest Common Ancestor of a Binary Tree",
      "Merge Intervals",
      "Design Facebook NewsFeed / Live Comments",
      "Kth Largest Element in an Array",
    ],
  },
};

function resolveCompanyKey(name) {
  return COMPANIES_LIST.find((c) => c.toLowerCase() === String(name).toLowerCase()) || name;
}

router.get("", (_req, res) => {
  return res.json({ companies: COMPANIES_LIST });
});

router.get("/:name", optionalAuth, async (req, res, next) => {
  try {
    const compKey = resolveCompanyKey(req.params.name);
    const details = COMPANY_PREP_DATA[compKey] || {
      tagline: `Technical Interview Preparation for ${compKey}`,
      description: `Master data structures, algorithms, and system design tailored for ${compKey}.`,
      difficulty: "Medium",
      topics: ["Algorithms", "Data Structures", "System Design", "Behavioral Questions"],
      common_questions: [
        "Two Sum / 3Sum",
        "LRU Cache Implementation",
        "Design Scalable API Backend",
        "Valid Parentheses & String Parsing",
      ],
    };

    let solvedTopics = [];
    if (req.user) {
      const records = await queryAll(
        "SELECT topic FROM user_company_solved WHERE user_id = ? AND company = ?",
        [req.user.id, compKey]
      );
      solvedTopics = records.map((r) => r.topic);
    }

    return res.json({
      name: compKey,
      ...details,
      solved_topics: solvedTopics,
    });
  } catch (err) {
    return next(err);
  }
});

router.post("/:name/toggle-solved", requireAuth, async (req, res, next) => {
  try {
    const compKey = resolveCompanyKey(req.params.name);
    const title = String(req.body?.title || "").trim();
    if (!title) {
      return res.status(422).json({ detail: "title is required" });
    }

    const existing = await queryOne(
      "SELECT id FROM user_company_solved WHERE user_id = ? AND company = ? AND topic = ?",
      [req.user.id, compKey, title]
    );

    let isSolved;
    if (existing) {
      await execute("DELETE FROM user_company_solved WHERE id = ?", [existing.id]);
      isSolved = false;
    } else {
      await insertReturningId(
        "user_company_solved",
        ["user_id", "company", "topic", "solved_at"],
        [req.user.id, compKey, title, utcNowIso()]
      );
      isSolved = true;
    }

    const records = await queryAll(
      "SELECT topic FROM user_company_solved WHERE user_id = ? AND company = ?",
      [req.user.id, compKey]
    );
    return res.json({
      company: compKey,
      topic: title,
      is_solved: isSolved,
      solved_topics: records.map((r) => r.topic),
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
