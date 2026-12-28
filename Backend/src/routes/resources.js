import { Router } from "express";
import { execute, insertReturningId, queryAll, queryOne, utcNowIso } from "../db.js";
import { requireAdmin, requireAuth } from "../dependencies.js";

const router = Router();

export const DEFAULT_DSA_TOPICS = [
  {
    icon: "▣",
    title: "Arrays",
    description: "Searching, sorting, prefix sums, hashing and two-pointer problems.",
    problemCount: 75,
    problems: [
      { name: "Two Sum", difficulty: "Easy", leetcode: "https://leetcode.com/problems/two-sum/" },
      { name: "Best Time to Buy and Sell Stock", difficulty: "Easy", leetcode: "https://leetcode.com/problems/best-time-to-buy-and-sell-stock/" },
      { name: "Maximum Subarray", difficulty: "Medium", leetcode: "https://leetcode.com/problems/maximum-subarray/" },
      { name: "Product of Array Except Self", difficulty: "Medium", leetcode: "https://leetcode.com/problems/product-of-array-except-self/" },
      { name: "First Missing Positive", difficulty: "Hard", leetcode: "https://leetcode.com/problems/first-missing-positive/" },
    ],
  },
  {
    icon: "Aa",
    title: "Strings",
    description: "String manipulation, hashing, patterns, anagrams and sliding window.",
    problemCount: 65,
    problems: [
      { name: "Valid Anagram", difficulty: "Easy", leetcode: "https://leetcode.com/problems/valid-anagram/" },
      { name: "Valid Palindrome", difficulty: "Easy", leetcode: "https://leetcode.com/problems/valid-palindrome/" },
      { name: "Longest Substring Without Repeating Characters", difficulty: "Medium", leetcode: "https://leetcode.com/problems/longest-substring-without-repeating-characters/" },
      { name: "Group Anagrams", difficulty: "Medium", leetcode: "https://leetcode.com/problems/group-anagrams/" },
      { name: "Minimum Window Substring", difficulty: "Hard", leetcode: "https://leetcode.com/problems/minimum-window-substring/" },
    ],
  },
  {
    icon: "↗",
    title: "Linked List",
    description: "Reversal, cycle detection, merging, fast-slow pointers and more.",
    problemCount: 55,
    problems: [
      { name: "Reverse Linked List", difficulty: "Easy", leetcode: "https://leetcode.com/problems/reverse-linked-list/" },
      { name: "Merge Two Sorted Lists", difficulty: "Easy", leetcode: "https://leetcode.com/problems/merge-two-sorted-lists/" },
      { name: "Linked List Cycle", difficulty: "Easy", leetcode: "https://leetcode.com/problems/linked-list-cycle/" },
      { name: "Add Two Numbers", difficulty: "Medium", leetcode: "https://leetcode.com/problems/add-two-numbers/" },
      { name: "Merge k Sorted Lists", difficulty: "Hard", leetcode: "https://leetcode.com/problems/merge-k-sorted-lists/" },
    ],
  },
  {
    icon: "◫",
    title: "Stack & Queue",
    description: "Monotonic stacks, queues, expressions and implementation problems.",
    problemCount: 50,
    problems: [
      { name: "Valid Parentheses", difficulty: "Easy", leetcode: "https://leetcode.com/problems/valid-parentheses/" },
      { name: "Min Stack", difficulty: "Medium", leetcode: "https://leetcode.com/problems/min-stack/" },
      { name: "Evaluate Reverse Polish Notation", difficulty: "Medium", leetcode: "https://leetcode.com/problems/evaluate-reverse-polish-notation/" },
      { name: "Daily Temperatures", difficulty: "Medium", leetcode: "https://leetcode.com/problems/daily-temperatures/" },
      { name: "Largest Rectangle in Histogram", difficulty: "Hard", leetcode: "https://leetcode.com/problems/largest-rectangle-in-histogram/" },
    ],
  },
  {
    icon: "◇",
    title: "Trees",
    description: "Traversal, BST, recursion, depth, views and tree-based problems.",
    problemCount: 80,
    problems: [
      { name: "Maximum Depth of Binary Tree", difficulty: "Easy", leetcode: "https://leetcode.com/problems/maximum-depth-of-binary-tree/" },
      { name: "Invert Binary Tree", difficulty: "Easy", leetcode: "https://leetcode.com/problems/invert-binary-tree/" },
      { name: "Binary Tree Level Order Traversal", difficulty: "Medium", leetcode: "https://leetcode.com/problems/binary-tree-level-order-traversal/" },
      { name: "Validate Binary Search Tree", difficulty: "Medium", leetcode: "https://leetcode.com/problems/validate-binary-search-tree/" },
      { name: "Binary Tree Maximum Path Sum", difficulty: "Hard", leetcode: "https://leetcode.com/problems/binary-tree-maximum-path-sum/" },
    ],
  },
  {
    icon: "◎",
    title: "Graphs",
    description: "BFS, DFS, shortest paths, connected components and graph algorithms.",
    problemCount: 75,
    problems: [
      { name: "Number of Islands", difficulty: "Medium", leetcode: "https://leetcode.com/problems/number-of-islands/" },
      { name: "Clone Graph", difficulty: "Medium", leetcode: "https://leetcode.com/problems/clone-graph/" },
      { name: "Course Schedule", difficulty: "Medium", leetcode: "https://leetcode.com/problems/course-schedule/" },
      { name: "Word Ladder", difficulty: "Hard", leetcode: "https://leetcode.com/problems/word-ladder/" },
    ],
  },
];

router.get("", async (req, res, next) => {
  try {
    const search = req.query.search ? String(req.query.search).toLowerCase() : null;
    const difficulty = req.query.difficulty ? String(req.query.difficulty) : null;

    const dbTopics = await queryAll("SELECT * FROM dsa_topics ORDER BY id ASC");

    if (dbTopics.length === 0) {
      const result = DEFAULT_DSA_TOPICS.map((topic) => ({
        icon: topic.icon,
        title: topic.title,
        description: topic.description,
        problemCount: topic.problemCount,
        problems: topic.problems.filter((prob) => {
          if (search && !prob.name.toLowerCase().includes(search)) return false;
          if (difficulty && difficulty !== "All" && prob.difficulty.toLowerCase() !== difficulty.toLowerCase()) {
            return false;
          }
          return true;
        }),
      }));
      return res.json(result);
    }

    const result = [];
    for (const topic of dbTopics) {
      let problems;
      if (difficulty && difficulty !== "All") {
        problems = await queryAll(
          "SELECT * FROM resources WHERE topic_id = ? AND difficulty = ? ORDER BY id ASC",
          [topic.id, difficulty]
        );
      } else {
        problems = await queryAll(
          "SELECT * FROM resources WHERE topic_id = ? ORDER BY id ASC",
          [topic.id]
        );
      }
      const probList = problems
        .filter((p) => !search || String(p.title).toLowerCase().includes(search))
        .map((p) => ({
          id: Number(p.id),
          name: p.title,
          difficulty: p.difficulty,
          leetcode: p.leetcode_url,
        }));

      result.push({
        id: Number(topic.id),
        icon: topic.icon,
        title: topic.title,
        description: topic.description,
        problemCount: Number(topic.problem_count || 0),
        problems: probList,
      });
    }

    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

router.get("/solved", requireAuth, async (req, res, next) => {
  try {
    const rows = await queryAll(
      "SELECT resource_title FROM user_solved_resources WHERE user_id = ?",
      [req.user.id]
    );
    return res.json(rows.map((r) => r.resource_title));
  } catch (err) {
    return next(err);
  }
});

router.post("/toggle-solved", requireAuth, async (req, res, next) => {
  try {
    const title = String(req.body?.title || "").trim();
    if (!title) {
      return res.status(422).json({ detail: "title is required" });
    }
    const existing = await queryOne(
      "SELECT id FROM user_solved_resources WHERE user_id = ? AND resource_title = ?",
      [req.user.id, title]
    );

    let isSolved;
    if (existing) {
      await execute("DELETE FROM user_solved_resources WHERE id = ?", [existing.id]);
      isSolved = false;
    } else {
      await insertReturningId(
        "user_solved_resources",
        ["user_id", "resource_title", "solved_at"],
        [req.user.id, title, utcNowIso()]
      );
      isSolved = true;
    }

    const allSolved = await queryAll(
      "SELECT resource_title FROM user_solved_resources WHERE user_id = ?",
      [req.user.id]
    );
    return res.json({
      title,
      is_solved: isSolved,
      solved_titles: allSolved.map((r) => r.resource_title),
    });
  } catch (err) {
    return next(err);
  }
});

// Admin CRUD Endpoints
router.post("", requireAdmin, async (req, res, next) => {
  try {
    const { name, difficulty = "Easy", leetcode = null } = req.body || {};
    if (!name) {
      return res.status(422).json({ detail: "name is required" });
    }
    const topicTitle = String(req.query.topic_title || "Arrays");
    const topic = await queryOne("SELECT id FROM dsa_topics WHERE title = ?", [topicTitle]);
    const id = await insertReturningId(
      "resources",
      ["topic_id", "topic_title", "title", "difficulty", "leetcode_url", "category", "created_at"],
      [topic ? topic.id : null, topicTitle, name, difficulty, leetcode, "DSA", utcNowIso()]
    );
    return res.status(201).json({ message: "Resource created successfully", id });
  } catch (err) {
    return next(err);
  }
});

router.delete("/:resource_id", requireAdmin, async (req, res, next) => {
  try {
    const resourceId = Number.parseInt(req.params.resource_id, 10);
    const existing = await queryOne("SELECT id FROM resources WHERE id = ?", [resourceId]);
    if (!existing) {
      return res.status(404).json({ detail: "Resource not found" });
    }
    await execute("DELETE FROM resources WHERE id = ?", [resourceId]);
    return res.json({ message: "Resource deleted successfully" });
  } catch (err) {
    return next(err);
  }
});

export default router;
