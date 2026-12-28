import { reloadEnv } from "../config.js";

export const QUESTION_RUBRICS = {
  fiber: {
    topic: "React Fiber & Virtual DOM Reconciliation",
    keywords: ["fiber", "reconciliation", "reconcil", "virtual dom", "vdom", "diff", "key", "workinprogress", "double buffer", "time slic", "render phase", "commit phase", "o(n)", "heuristic", "component identity"],
    coreConcepts: ["double buffering (current vs workInProgress)", "heuristic O(n) diffing", "key stability", "interruptible work loop"],
  },
  vitals: {
    topic: "Core Web Vitals & Performance Optimization",
    keywords: ["lcp", "inp", "cls", "largest contentful paint", "cumulative layout shift", "interaction to next paint", "fetchpriority", "code splitting", "dynamic import", "lazy", "font-display", "long task", "hydration", "bundle size"],
    coreConcepts: ["fetchpriority & critical path", "code splitting with dynamic imports", "layout stability dimensions", "long task breaking"],
  },
  closure: {
    topic: "JavaScript Closures, Event Loop & Memory Management",
    keywords: ["closure", "lexical scope", "lexical environment", "event loop", "microtask", "macrotask", "task queue", "promise", "settimeout", "garbage collect", "retainer", "memory leak", "useeffect cleanup", "call stack"],
    coreConcepts: ["lexical scope & heap retention", "microtask vs macrotask execution order", "cleanup in useEffect"],
  },
  redis: {
    topic: "Distributed Caching & Redis Architecture",
    keywords: ["redis", "cache-aside", "cache penetration", "bloom filter", "cache stampede", "cache avalanche", "mutex", "distributed lock", "ttl", "eviction", "allkeys-lru", "cluster", "sentinel", "replication", "write-through"],
    coreConcepts: ["Cache-Aside pattern & TTL", "Bloom filter for cache penetration", "Mutex lock for stampede", "Cluster sharding"],
  },
  index: {
    topic: "Database Indexing, Isolation Levels & MVCC",
    keywords: ["b-tree", "hash index", "range query", "isolation", "read committed", "repeatable read", "serializable", "mvcc", "acid", "deadlock", "row locking", "snapshot", "wait-for graph"],
    coreConcepts: ["B-Tree range searches vs Hash exact lookups", "MVCC concurrency control", "Deadlock detection graphs"],
  },
  idempotency: {
    topic: "Distributed Systems & Idempotent Transactions",
    keywords: ["idempotency", "idempotency-key", "transactional outbox", "saga", "2pc", "two-phase commit", "distributed lock", "deduplication", "kafka", "rabbitmq", "at-least-once", "eventual consistency"],
    coreConcepts: ["Idempotency-Key headers & DB deduplication", "Transactional Outbox Pattern", "Saga orchestration/choreography"],
  },
  collab: {
    topic: "Real-time Collaboration & Conflict Resolution",
    keywords: ["websocket", "operational transformation", " ot ", "crdt", "conflict resolution", "delta", "heartbeat", "state sync", "versioning", "event sourcing"],
    coreConcepts: ["WebSockets for bi-directional streaming", "CRDTs vs Operational Transformation", "Heartbeats & reconnection sync"],
  },
  oauth: {
    topic: "OAuth2 PKCE, JWT & Web Security",
    keywords: ["oauth", "pkce", "jwt", "httponly", "samesite", "csrf", "xss", "csp", "content security policy", "refresh token", "code challenge", "token rotation"],
    coreConcepts: ["PKCE code verifier and challenge", "HttpOnly & SameSite cookies", "CSP headers for XSS prevention"],
  },
  pagination: {
    topic: "Pagination, Rate Limiting & Connection Pooling",
    keywords: ["cursor", "offset", "pagination", "rate limit", "token bucket", "sliding window", "connection pool", "pgbouncer", "database connections", "throughput"],
    coreConcepts: ["Cursor-based vs Offset pagination performance", "Token Bucket algorithm", "PgBouncer connection pooling"],
  },
  rag: {
    topic: "Retrieval-Augmented Generation & Vector Search",
    keywords: ["rag", "retrieval", "embedding", "vector database", "dense vector", "sparse vector", "bm25", "rerank", "cross-encoder", "chunking", "hybrid search", "cosine similarity"],
    coreConcepts: ["Hybrid search (dense vector + sparse BM25)", "Chunking strategy", "Cross-encoder reranking"],
  },
  vllm: {
    topic: "LLM Serving, vLLM & Inference Optimization",
    keywords: ["vllm", "pagedattention", "quantization", "fp8", "awq", "kv cache", "continuous batching", "prefix cache", "speculative decoding", "latency", "throughput", "gpu memory"],
    coreConcepts: ["PagedAttention & KV Cache management", "Continuous batching", "Quantization (FP8/AWQ)"],
  },
  sys_scale: {
    topic: "Global High-Availability Distributed Systems",
    keywords: ["anycast", "geo-dns", "l4", "l7", "load balancer", "envoy", "nginx", "multi-region", "active-active", "cdn", "edge", "replication", "partition tolerance", "cap theorem", "failover"],
    coreConcepts: ["Anycast Geo-DNS & L4/L7 load balancing", "Active-Active Multi-Region replication", "Edge caching & CDN PoPs", "Partition tolerance and failover"],
  },
  sys_sharding: {
    topic: "Data Sharding, Hotspots & Resilient Storage",
    keywords: ["consistent hashing", "virtual node", "shard", "sharding", "hotspot", "partition key", "composite key", "re-indexing", "vnode", "rebalancing", "micro-sharding"],
    coreConcepts: ["Consistent Hashing with virtual nodes", "Composite shard key salt to prevent hotspots", "Automated live data migration"],
  },
  sys_resilience: {
    topic: "Microservice Resilience & Circuit Breakers",
    keywords: ["circuit breaker", "half-open", "closed", "open", "bulkhead", "exponential backoff", "jitter", "retry", "fallback", "degradation", "timeout", "cascading"],
    coreConcepts: ["Circuit Breaker 3-state machine", "Exponential backoff with full jitter", "Bulkhead isolation thread pools", "Graceful fallback responses"],
  },
  sys_security: {
    topic: "Zero-Trust Architecture & Service Mesh Security",
    keywords: ["zero-trust", "zero trust", "mtls", "spiffe", "spire", "x.509", "certificate", "service mesh", "istio", "linkerd", "rbac", "vpc", "mutual tls"],
    coreConcepts: ["SPIFFE/SPIRE cryptographic workload identity", "Automated short-lived X.509 cert rotation via mTLS", "Granular L7 RBAC authorization policies"],
  },
  hr_star: {
    topic: "Behavioral Leadership & Conflict Resolution (STAR)",
    keywords: ["situation", "task", "action", "result", "star", "conflict", "disagreement", "alignment", "disagree and commit", "data-driven", "benchmark", "stakeholder", "outcome", "metric", "retrospective"],
    coreConcepts: ["STAR structured narrative", "Objective data and proof-of-concept resolution", "Active listening & Disagree and Commit", "Quantifiable positive outcome"],
  },
  cpp_core: {
    topic: "C++ Memory, Modern Semantics & OOP",
    keywords: ["raii", "pointer", "reference", "destructor", "vtable", "vptr", "move semantics", "rvalue", "lvalue", "std::move", "unique_ptr", "shared_ptr", "weak_ptr", "const", "virtual", "template", "sfinae", "concepts", "stl", "stack", "heap", "new", "delete", "atomic", "mutex", "false sharing", "cache line", "memory order"],
    coreConcepts: ["RAII deterministic destruction", "Move semantics & rvalue references", "Smart pointer ownership models", "Vtable polymorphism & virtual destructors"],
  },
  python_core: {
    topic: "Python Internals, GIL & Memory",
    keywords: ["gil", "global interpreter lock", "mutable", "immutable", "generator", "yield", "decorator", "comprehension", "asyncio", "coroutine", "event loop", "dunder", "__init__", "reference count", "garbage collect", "generational", "descriptor", "__get__", "__set__"],
    coreConcepts: ["GIL bytecode serialization & CPU vs IO concurrency", "Reference counting & cyclic GC", "Decorators & closures", "Generators lazy evaluation"],
  },
  java_core: {
    topic: "Java JVM, Concurrency & Collections",
    keywords: ["jvm", "heap", "stack", "metaspace", "garbage collection", "g1 gc", "synchronized", "volatile", "atomic", "cas", "concurrenthashmap", "generics", "stream", "classloader", "thread"],
    coreConcepts: ["JVM Memory generations (Young/Old/Metaspace)", "Volatile visibility vs synchronized atomicity", "ConcurrentHashMap CAS node locking"],
  },
};

const OFF_TOPIC_TERMS = new Set([
  "cricket", "football", "soccer", "tennis", "badminton", "basketball", "baseball", "rugby", "hockey",
  "bat", "ball", "wicket", "bowler", "batsman", "stadium", "fifa", "ipl", "messi", "ronaldo", "virat",
  "video game", "playstation", "xbox", "pubg", "fortnite", "gaming", "streamer", "streamers",
  "movie", "movies", "cinema", "actor", "actress", "netflix", "hollywood", "bollywood", "song", "songs",
  "singer", "dancing", "concert", "theater", "theatre", "popcorn", "series", "anime", "manga",
  "weather", "sunny", "rain", "raining", "rainy", "breeze", "monsoon", "summer", "winter", "hot outside",
  "cold outside", "climate", "sky", "beautiful day", "nice today",
  "pizza", "burger", "biryani", "lunch", "dinner", "breakfast", "snack", "tasty", "delicious",
  "eating", "ate", "cook", "cooking", "recipe", "coffee", "tea", "chai",
  "sleeping", "sleepy", "tired", "lazy", "bored", "party", "partying", "club", "hangout",
  "girlfriend", "boyfriend", "shopping", "clothes", "car", "driving", "pet", "dog", "cat",
]);

const NO_ANSWER_PATTERNS = [
  /^(i\s*(do\s*not|don'?t)\s*know\b)/,
  /^(no\s*idea\b)/,
  /^(not\s*sure\b)/,
  /^(i\s*(am\s*not|'m\s*not)\s*sure\b)/,
  /^(i\s*have\s*no\s*idea\b)/,
  /^(can'?t\s*answer\b)/,
  /^(cannot\s*answer\b)/,
  /^(i\s*am\s*not\s*aware\b)/,
  /^(i\s*(do\s*not|don'?t)\s*remember\b)/,
  /^(don'?t\s*remember\b)/,
  /^(no\s*clue\b)/,
  /^(i\s*have\s*no\s*clue\b)/,
  /^(haven'?t\s*(studied|learned|read|heard)\b)/,
  /^(skip\b)/,
  /^(pass\b)/,
  /^(no\s*answer\b)/,
  /^(na|n\/a|none|nothing)\b/,
];

const STOP_WORDS = new Set([
  "what", "when", "where", "which", "that", "this", "with", "from", "your", "have",
  "been", "does", "will", "would", "could", "should", "about", "their", "there",
  "than", "then", "into", "also", "each", "other", "some", "more", "most", "very",
  "just", "like", "make", "many", "only", "over", "such", "take", "they", "these",
  "much", "well", "here", "explain", "describe", "discuss", "difference", "between",
  "how", "why", "given", "using", "implement", "calculate", "design",
]);

export function findRubricForQuestion(questionText, domain = null, expectedKeyPoints = null) {
  if (Array.isArray(expectedKeyPoints) && expectedKeyPoints.length > 0) {
    const kws = new Set();
    for (const pt of expectedKeyPoints) {
      const matches = String(pt).match(/[a-zA-Z0-9_+-]{3,}/g) || [];
      for (const w of matches) kws.add(w.toLowerCase());
    }
    if (domain) kws.add(String(domain).toLowerCase());
    return {
      topic: `${domain || "Technical"} Concept`,
      keywords: [...kws],
      coreConcepts: expectedKeyPoints,
    };
  }

  const lower = String(questionText || "").toLowerCase();
  const lowerDom = String(domain || "").toLowerCase();

  if (lowerDom.includes("c++") || lower.includes("c++") || lower.includes("pointer") || lower.includes("raii") || lower.includes("vtable") || lower.includes("rvalue")) return QUESTION_RUBRICS.cpp_core;
  if (lowerDom.includes("python") || lower.includes("python") || lower.includes("gil") || lower.includes("decorator") || lower.includes("asyncio")) return QUESTION_RUBRICS.python_core;
  if (lowerDom.includes("java") || lower.includes("java") || lower.includes("jvm") || lower.includes("concurrenthashmap")) return QUESTION_RUBRICS.java_core;
  if (lower.includes("fiber") || lower.includes("reconciliation") || lower.includes("virtual dom")) return QUESTION_RUBRICS.fiber;
  if (lower.includes("vitals") || lower.includes("lcp") || lower.includes("inp") || lower.includes("cls")) return QUESTION_RUBRICS.vitals;
  if (lower.includes("closure") || lower.includes("event loop") || lower.includes("microtask")) return QUESTION_RUBRICS.closure;
  if (lower.includes("redis") || lower.includes("cache") || lower.includes("caching")) return QUESTION_RUBRICS.redis;
  if (lower.includes("index") || lower.includes("b-tree") || lower.includes("isolation") || lower.includes("mvcc")) return QUESTION_RUBRICS.index;
  if (lower.includes("idempotency") || lower.includes("payment") || lower.includes("transactional outbox") || lower.includes("saga")) return QUESTION_RUBRICS.idempotency;
  if (lower.includes("collab") || lower.includes("docs") || lower.includes("conflict") || lower.includes("crdt") || lower.includes("operational transformation")) return QUESTION_RUBRICS.collab;
  if (lower.includes("oauth") || lower.includes("pkce") || lower.includes("jwt") || lower.includes("csrf") || lower.includes("xss")) return QUESTION_RUBRICS.oauth;
  if (lower.includes("pagination") || lower.includes("rate limit") || lower.includes("pool")) return QUESTION_RUBRICS.pagination;
  if (lower.includes("rag") || lower.includes("hybrid search") || lower.includes("vector")) return QUESTION_RUBRICS.rag;
  if (lower.includes("vllm") || lower.includes("quantization") || lower.includes("inference") || lower.includes("kv cache")) return QUESTION_RUBRICS.vllm;
  if (lower.includes("500 million") || lower.includes("geo-dns") || lower.includes("multi-region") || lower.includes("high availability") || lower.includes("high-availability") || lower.includes("distributed system")) return QUESTION_RUBRICS.sys_scale;
  if (lower.includes("sharding") || lower.includes("hotspot") || lower.includes("consistent hashing")) return QUESTION_RUBRICS.sys_sharding;
  if (lower.includes("cascading") || lower.includes("circuit breaker") || lower.includes("microservices mesh")) return QUESTION_RUBRICS.sys_resilience;
  if (lower.includes("zero-trust") || lower.includes("zero trust") || lower.includes("mtls") || lower.includes("spiffe")) return QUESTION_RUBRICS.sys_security;
  if (lower.includes("star") || lower.includes("disagreement") || lower.includes("outage") || lower.includes("failed to meet") || lower.includes("elevate") || lower.includes("why do you specifically")) return QUESTION_RUBRICS.hr_star;
  return null;
}

export function isSkippedAnswer(text, status = null) {
  if (status && ["SKIPPED", "SKIP", "EMPTY"].includes(String(status).toUpperCase())) return true;
  const trimmed = String(text || "").trim().toLowerCase();
  return ["skip", "skipped", "i skip", "skip question", "skip this question"].includes(trimmed);
}

export function isStarterBoilerplate(text) {
  const trimmed = String(text || "").trim();
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();
  const starterMarkers = [
    "// write your c++ solution here",
    "// write your solution here",
    "// write your code here",
    "// your code here",
    "/* write your solution here */",
    "/* write your code here */",
    "# write your python solution here",
    "# write your code here",
    "// your code goes here",
    "todo: implement",
    "pass  # write your code here",
  ];
  if (starterMarkers.some((m) => lower.includes(m))) {
    let cleaned = trimmed.replace(/\/\/.*/g, "").replace(/\/\*[\s\S]*?\*\//g, "").replace(/#.*/g, "").replace(/\s+/g, "");
    let cleanedNoSig = cleaned
      .replace(/#include<[^>]+>/g, "")
      .replace(/std::stringreverseWords\(std::strings\)\{returns;\}/g, "")
      .replace(/functionreverseWords\(s\)\{returns;\}/g, "")
      .replace(/classLRUCache\{[\s\S]*?\}/g, "");
    if (cleanedNoSig.trim().length <= 15 || cleaned.includes("returns;") || cleaned.includes("return-1;")) {
      return true;
    }
  }
  return false;
}

export function isEmptyAnswer(text) {
  return String(text || "").trim().length === 0;
}

export function isNoAnswer(text) {
  const trimmed = String(text || "").trim().toLowerCase();
  if (!trimmed) return true;
  const clean = trimmed.replace(/[^\w\s']/g, " ").trim();
  if (NO_ANSWER_PATTERNS.some((p) => p.test(clean))) return true;
  return ["idk", "dont know", "dont know the answer", "no idea", "not sure", "cant answer", "no answer provided"].includes(clean);
}

export function isMeaninglessOrGibberish(text) {
  const trimmed = String(text || "").trim();
  if (!trimmed || trimmed.length < 4) return true;
  const lower = trimmed.toLowerCase();
  const nonAnswers = [
    "asdf", "test", "testing", "na", "n/a", "none", "nothing", "pass", "help",
    "no answer provided.", "qwerty", "hello", "hi", "gibberish", "xyz", "abc", "foo", "bar",
  ];
  if (nonAnswers.includes(lower)) return true;
  if (/([^\s])\1{4,}/.test(trimmed)) return true;
  if (/(asdf|qwer|zxcv|hjkl|12345|67890)/.test(lower) && trimmed.length < 35) return true;
  const words = lower.match(/\b[a-z]{4,}\b/g) || [];
  if (words.length > 0 && words.length <= 4) {
    const vowelCount = [...lower].filter((c) => "aeiou".includes(c)).length;
    if (vowelCount === 0 || (lower.length > 8 && vowelCount / lower.length < 0.12)) {
      return true;
    }
  }
  return false;
}

export function isKeywordStuffing(answer) {
  const trimmed = String(answer || "").trim();
  const words = trimmed.match(/\b[a-zA-Z0-9_+#.-]+\b/g) || [];
  if (words.length < 5) return false;
  const verbPatterns = [
    /\b(is|are|was|were|be|been|being|has|have|had|do|does|did)\b/i,
    /\b(use|uses|used|using|allow|allows|allowed|allowing|enable|enables|enabled)\b/i,
    /\b(provide|provides|provided|work|works|worked|working|refer|refers|referred)\b/i,
    /\b(mean|means|meant|help|helps|helped|implement|implements|implemented)\b/i,
    /\b(handle|handles|handled|store|stores|stored|manage|manages|managed)\b/i,
    /\b(execute|executes|executed|allocate|allocates|allocated|destroy|destroys)\b/i,
    /\b(because|since|when|which|that|by|so|in order to|due to|whereas|while)\b/i,
  ];
  return !verbPatterns.some((pat) => pat.test(trimmed));
}

export function isClearlyIrrelevant(question, answer, domain = null, expectedConcepts = null) {
  const lowerQ = String(question || "").toLowerCase();
  const lowerA = String(answer || "").toLowerCase();
  const wordsInA = new Set(lowerA.match(/\b[a-z]{3,}\b/g) || []);

  const offTopicMatches = [...OFF_TOPIC_TERMS].filter((term) =>
    term.includes(" ") ? lowerA.includes(term) : wordsInA.has(term)
  );
  if (offTopicMatches.length > 0) {
    const technicalTerms = [
      "algorithm", "function", "variable", "pointer", "memory", "virtual", "class", "object",
      "database", "cache", "thread", "process", "network", "server", "o(n)", "complexity",
      "ownership", "destructor", "unique_ptr", "shared_ptr", "raii", "reference", "heap", "stack",
    ];
    if (!technicalTerms.some((tt) => lowerA.includes(tt))) return true;
    const offTopicPhrases = ["i like", "playing", "watching", "nice today", "weather is", "food", "movie", "cricket", "football", "sunny day"];
    if (
      offTopicPhrases.some((p) => lowerA.includes(p)) &&
      !["pointer", "unique_ptr", "shared_ptr", "polymorphism", "virtual", "stack", "heap"].some((qt) => lowerA.includes(qt))
    ) {
      return true;
    }
  }

  const qWords = new Set((lowerQ.match(/[a-z]{3,}/g) || []).filter((w) => !STOP_WORDS.has(w)));
  const aWords = new Set(lowerA.match(/[a-z]{3,}/g) || []);
  const target = new Set(qWords);
  if (Array.isArray(expectedConcepts)) {
    for (const ec of expectedConcepts) {
      for (const w of String(ec).toLowerCase().match(/[a-z]{3,}/g) || []) target.add(w);
    }
  }
  if (domain) {
    for (const w of String(domain).toLowerCase().match(/[a-z]{3,}/g) || []) target.add(w);
  }
  for (const w of aWords) {
    if (target.has(w)) return false;
  }
  return true;
}

export function isTechnicallyContradicted(question, answer) {
  const lowerQ = String(question || "").toLowerCase();
  const lowerA = String(answer || "").toLowerCase();
  const contradictions = [
    [/\bpointer\b/, [/\bis a function\b/, /\bcreate database\b/, /\bdatabase table\b/, /\bsql query\b/]],
    [/\bpolymorphism\b/, [/\bvariable cannot change\b/, /\bdisallows inheritance\b/, /\bprevents overriding\b/]],
    [/\bstack\b/, [/\bdynamically sized on heap\b/, /\bslower than heap\b/, /\binfinite memory\b/]],
    [/\bvirtual function\b/, [/\bcannot be overridden\b/, /\bcompile-time only\b/, /\bis a database\b/]],
    [/\bunique_ptr\b/, [/\bunique_ptr has shared ownership\b/, /\bunique_ptr allows shared ownership\b/, /\bunique_ptr is shared ownership\b/]],
    [/\bgil\b/, [/\bmulti-core cpu parallelism for threads\b/, /\baccelerates cpu threads\b/]],
  ];
  return contradictions.some(([concept, bads]) => concept.test(lowerQ) && bads.some((b) => b.test(lowerA)));
}

export function evaluateZeroCreditGate({
  question,
  answer,
  status = null,
  expectedConcepts = null,
  domain = null,
  questionId = 1,
}) {
  const trimmed = String(answer || "").trim();

  if (isSkippedAnswer(trimmed, status) || isEmptyAnswer(trimmed) || isStarterBoilerplate(trimmed)) {
    return {
      question_id: questionId,
      question,
      candidate_answer: "",
      status: "SKIPPED",
      score: 0,
      relevance: 0,
      technical_accuracy: 0,
      completeness: 0,
      technical_depth: 0,
      communication_clarity: 0,
      verdict: "Skipped • 0/100",
      feedback: "Question was skipped by candidate. Zero credit assigned.",
      strengths: [],
      weaknesses: ["Question was skipped entirely."],
      missing_concepts: expectedConcepts || ["Response to this question"],
      suggested_answer_points: expectedConcepts || ["Address question requirements and theoretical principles."],
      identified_keywords: [],
      ideal_answer: "Provide a complete technical explanation covering core concepts and trade-offs.",
    };
  }

  if (isNoAnswer(trimmed)) {
    return {
      question_id: questionId,
      question,
      candidate_answer: trimmed,
      status: "NO_ANSWER",
      score: 0,
      relevance: 0,
      technical_accuracy: 0,
      completeness: 0,
      technical_depth: 0,
      communication_clarity: 0,
      verdict: "No Answer • 0/100",
      feedback: `Candidate indicated lack of knowledge ('${trimmed}'). No substantive technical reasoning provided.`,
      strengths: [],
      weaknesses: ["Candidate stated they do not know or are unsure of the concept."],
      missing_concepts: expectedConcepts || ["Fundamental understanding of this topic"],
      suggested_answer_points: expectedConcepts || ["Review the core principles and review documentation."],
      identified_keywords: [],
      ideal_answer: "Articulate the theoretical mechanisms, architectural choices, and asymptotic bounds.",
    };
  }

  if (isMeaninglessOrGibberish(trimmed)) {
    return {
      question_id: questionId,
      question,
      candidate_answer: trimmed,
      status: "IRRELEVANT",
      score: 0,
      relevance: 0,
      technical_accuracy: 0,
      completeness: 0,
      technical_depth: 0,
      communication_clarity: 0,
      verdict: "Gibberish / Meaningless • 0/100",
      feedback: "Input detected as gibberish, placeholder, or keyboard mash. Zero credit assigned.",
      strengths: [],
      weaknesses: ["Response was non-responsive noise with no technical meaning."],
      missing_concepts: expectedConcepts || ["Coherent explanation of the topic"],
      suggested_answer_points: expectedConcepts || ["Provide a clear, grammatically sound technical explanation."],
      identified_keywords: [],
      ideal_answer: "Formulate a well-reasoned, coherent explanation in clear technical English.",
    };
  }

  if (isKeywordStuffing(trimmed)) {
    return {
      question_id: questionId,
      question,
      candidate_answer: trimmed,
      status: "IRRELEVANT",
      score: 0,
      relevance: 0,
      technical_accuracy: 0,
      completeness: 0,
      technical_depth: 0,
      communication_clarity: 0,
      verdict: "Keyword Stuffing • 0/100",
      feedback: "Response is an unconnected list of buzzwords with no sentence structure, verbs, or logical reasoning. Technical interview evaluation requires demonstrated understanding, not keyword matching.",
      strengths: [],
      weaknesses: ["Candidate strung keywords together without coherent explanatory sentences."],
      missing_concepts: expectedConcepts || ["Structured conceptual articulation"],
      suggested_answer_points: expectedConcepts || ["Explain how the concepts interact using complete, structured sentences."],
      identified_keywords: [],
      ideal_answer: "Connect concepts logically with explanations of mechanisms and trade-offs.",
    };
  }

  if (isClearlyIrrelevant(question, trimmed, domain, expectedConcepts)) {
    return {
      question_id: questionId,
      question,
      candidate_answer: trimmed,
      status: "IRRELEVANT",
      score: 0,
      relevance: 0,
      technical_accuracy: 0,
      completeness: 0,
      technical_depth: 0,
      communication_clarity: 0,
      verdict: "Off-Topic / Irrelevant • 0/100",
      feedback: "Response is completely off-topic and unrelated to the question asked. Candidate discussed unrelated everyday topics instead of addressing the technical question.",
      strengths: [],
      weaknesses: ["Response does not address the question asked."],
      missing_concepts: expectedConcepts || ["Direct engagement with the technical question"],
      suggested_answer_points: expectedConcepts || ["Read the prompt carefully and address the specific engineering problem."],
      identified_keywords: [],
      ideal_answer: "Focus entirely on the technical problem posed in the question.",
    };
  }

  if (isTechnicallyContradicted(question, trimmed)) {
    return {
      question_id: questionId,
      question,
      candidate_answer: trimmed,
      status: "INCORRECT",
      score: 0,
      relevance: 10,
      technical_accuracy: 0,
      completeness: 0,
      technical_depth: 0,
      communication_clarity: 10,
      verdict: "Factually Contradicted • 0/100",
      feedback: "Response directly contradicts fundamental technical principles (e.g. defining pointers as database functions or mischaracterizing core semantics).",
      strengths: [],
      weaknesses: ["Fundamentally incorrect claim made about core technical concepts."],
      missing_concepts: expectedConcepts || ["Accurate conceptual definition"],
      suggested_answer_points: expectedConcepts || ["State the verified definition and operational model of the concept."],
      identified_keywords: [],
      ideal_answer: "Provide a factually correct definition and explain its operational role.",
    };
  }

  return null;
}

export function evaluateAptitudeAnswer(qText, answerText) {
  const lowerQ = String(qText || "").toLowerCase();
  const lowerAns = String(answerText || "").toLowerCase();
  const cleanAns = lowerAns.replace(/[^\w\s.,%()\-*+/=]/g, " ");

  if (lowerQ.includes("12,000") || lowerQ.includes("12000") || (lowerQ.includes("microservices") && lowerQ.includes("worker nodes"))) {
    const has8 = /\b(8|eight)\b/.test(lowerAns);
    const hasCalc = ["30000", "30,000", "3750", "3,750", "3000", "3,000", "ceil"].some((t) => lowerAns.includes(t));
    if (has8 && hasCalc) {
      return {
        score: 100, status: "correct", verdict: "Accepted • 100/100",
        feedback: "Perfect! Correctly deduced that peak surged traffic is 30,000 req/min and each upgraded node handles 3,750 req/min, requiring exactly 8 worker nodes.",
        keywords: ["8 nodes", "30,000 req/min", "3,750 req/min", "throughput scaling"],
        suggested_answer_points: ["Original node capacity: 3,000 req/min", "Surged traffic: 30,000 req/min", "Upgraded node: 3,750 req/min", "Ceil(30,000 / 3,750) = 8 nodes"],
        technical_accuracy: 100, communication_clarity: 95, problem_solving: 100,
      };
    }
    if (has8) {
      return {
        score: 88, status: "correct", verdict: "Correct Answer • 88/100",
        feedback: "Correct answer (8 worker nodes). To maximize your score, show the intermediate mathematical calculations: 30,000 req/min surged traffic / 3,750 req/min upgraded node capacity.",
        keywords: ["8 nodes"],
        suggested_answer_points: ["Original node capacity: 3,000 req/min", "Surged traffic: 30,000 req/min", "Upgraded node: 3,750 req/min", "Result: 8 nodes"],
        technical_accuracy: 90, communication_clarity: 80, problem_solving: 90,
      };
    }
    if (hasCalc) {
      return {
        score: 50, status: "partial", verdict: "Partially Correct • 50/100",
        feedback: "Good attempt at calculating throughput, but the final node count is incorrect or missing. The minimum number of worker nodes needed is 8.",
        keywords: ["throughput calculation"],
        suggested_answer_points: ["Surged traffic = 30,000 req/min", "Upgraded node = 3,750 req/min", "Nodes needed = 8"],
        technical_accuracy: 50, communication_clarity: 60, problem_solving: 50,
      };
    }
    return {
      score: 20, status: "incorrect", verdict: "Incorrect • 20/100",
      feedback: "Incorrect answer. The correct calculation requires 8 worker nodes (12,000 * 2.5 = 30,000 req/min; upgraded node capacity = 3,750 req/min; 30,000 / 3,750 = 8 nodes).",
      keywords: [],
      suggested_answer_points: ["Original capacity per node: 3,000 req/min", "Surged traffic: 30,000 req/min", "New node capacity: 3,750 req/min", "Total nodes required = 8"],
      technical_accuracy: 20, communication_clarity: 40, problem_solving: 15,
    };
  }

  if (lowerQ.includes("replica nodes") || lowerQ.includes("quorum") || (lowerQ.includes("fault-tolerant") && lowerQ.includes("95%"))) {
    const hasProb = ["99.275", "99.28", "99.3", "0.99275", "0.9928", "99.27%"].some((p) => lowerAns.includes(p));
    const hasBinomial = ["binomial", "(0.95)^3", "0.857", "0.135", "combination", "p(all 3)"].some((b) => lowerAns.includes(b));
    if (hasProb) {
      return {
        score: hasBinomial ? 100 : 90, status: "correct",
        verdict: `Accepted • ${hasBinomial ? "100/100" : "90/100"}`,
        feedback: "Correct! The exact probability that at least 2 nodes remain operational is 99.275% (using binomial expansion P(3) + P(2)).",
        keywords: ["99.275%", "binomial probability", "quorum reliability"],
        suggested_answer_points: ["P(all 3 operational) = 0.95^3 = 0.857375", "P(exactly 2) = 3 * 0.95^2 * 0.05 = 0.135375", "Total probability = 99.275%"],
        technical_accuracy: hasBinomial ? 100 : 92, communication_clarity: 90, problem_solving: 100,
      };
    }
    if (hasBinomial) {
      return {
        score: 55, status: "partial", verdict: "Partially Correct • 55/100",
        feedback: "Correct methodology (binomial distribution for quorum), but calculation error in the final percentage. The exact probability is 99.275%.",
        keywords: ["binomial probability"],
        suggested_answer_points: ["P(X >= 2) = P(3) + P(2) = 99.275%"],
        technical_accuracy: 60, communication_clarity: 65, problem_solving: 55,
      };
    }
    return {
      score: 20, status: "incorrect", verdict: "Incorrect • 20/100",
      feedback: "Incorrect answer. Use binomial probability P(X >= 2): P(all 3 up) + P(exactly 2 up) = (0.95)^3 + 3*(0.95)^2*(0.05) = 99.275%.",
      keywords: [],
      suggested_answer_points: ["P(all 3) = 0.857375", "P(exactly 2) = 0.135375", "Sum = 99.275%"],
      technical_accuracy: 20, communication_clarity: 35, problem_solving: 20,
    };
  }

  if (lowerQ.includes("2, 6, 12, 20, 30, 42") || (lowerQ.includes("progression") && lowerQ.includes("10th term"))) {
    const has110 = /\b(110|one hundred ten)\b/.test(lowerAns);
    const hasFormula = ["n*(n+1)", "n*(n + 1)", "n(n+1)", "n(n + 1)", "n^2+n", "n^2 + n", "n*n+n"].some((f) => cleanAns.includes(f));
    if (has110 && hasFormula) {
      return {
        score: 100, status: "correct", verdict: "Accepted • 100/100",
        feedback: "Flawless deduction! Derived the algebraic formula n*(n+1) and correctly determined that the 10th term is 10 * 11 = 110.",
        keywords: ["110", "n*(n+1)", "sequence pattern", "nth term"],
        suggested_answer_points: ["Pattern: 1*2=2, 2*3=6, 3*4=12...", "General formula: a_n = n*(n+1)", "10th term: 10 * 11 = 110"],
        technical_accuracy: 100, communication_clarity: 95, problem_solving: 100,
      };
    }
    if (has110) {
      return {
        score: 85, status: "correct", verdict: "Correct Answer • 85/100",
        feedback: "Correct value for the 10th term (110). To gain full marks, explicitly write the algebraic nth term formula n*(n+1).",
        keywords: ["110"],
        suggested_answer_points: ["nth term formula: n*(n+1)", "10th term = 110"],
        technical_accuracy: 90, communication_clarity: 80, problem_solving: 85,
      };
    }
    if (hasFormula) {
      return {
        score: 60, status: "partial", verdict: "Partially Correct • 60/100",
        feedback: "Formula n*(n+1) is correct, but calculation for the 10th term (10*11 = 110) was missed or incorrect.",
        keywords: ["n*(n+1)"],
        suggested_answer_points: ["10th term = 10 * 11 = 110"],
        technical_accuracy: 65, communication_clarity: 60, problem_solving: 60,
      };
    }
    return {
      score: 15, status: "incorrect", verdict: "Incorrect • 15/100",
      feedback: "Incorrect progression analysis. Notice that each term is n*(n+1): 1*2=2, 2*3=6, 3*4=12. The 10th term is 10*11 = 110.",
      keywords: [],
      suggested_answer_points: ["Pattern is n*(n+1)", "10th term = 10 * 11 = 110"],
      technical_accuracy: 15, communication_clarity: 30, problem_solving: 15,
    };
  }

  if (lowerQ.includes("pipeline stages") || lowerQ.includes("topological") || (lowerQ.includes("stage a") && lowerQ.includes("stage b"))) {
    const hasOrder = ["d -> a -> b", "a -> d -> b", "d-a-b", "a-d-b", "d, a, b", "a, d, b"].some((o) => cleanAns.includes(o));
    const hasRules = ["dependency", "topological", "incoming", "prerequisite", "dag"].some((r) => lowerAns.includes(r));
    const hasE = lowerAns.includes("e") && (lowerAns.includes("first") || lowerAns.includes("last") || lowerAns.includes("between"));
    if (hasOrder || (hasRules && hasE)) {
      return {
        score: 92, status: "correct", verdict: "Accepted • 92/100",
        feedback: "Strong topological reasoning! Correctly observed that A precedes B, C requires B and D, and E is placed in valid interior positions (e.g., D -> A -> B -> E -> C).",
        keywords: ["topological sort", "DAG", "dependency graph"],
        suggested_answer_points: ["A must precede B", "C requires B and D", "E cannot be index 1 or 5", "Example valid order: D -> A -> B -> E -> C"],
        technical_accuracy: 95, communication_clarity: 90, problem_solving: 92,
      };
    }
    return {
      score: 25, status: "incorrect", verdict: "Incorrect • 25/100",
      feedback: "Invalid topological ordering. Valid orderings must have A before B, C after both B and D, and E neither first nor last (e.g., D -> A -> B -> E -> C).",
      keywords: [],
      suggested_answer_points: ["Dependency edges: A->B->C, D->C", "Valid order: D -> A -> B -> E -> C or A -> D -> B -> E -> C"],
      technical_accuracy: 25, communication_clarity: 40, problem_solving: 25,
    };
  }

  if (lowerQ.includes("8 identical compute") || lowerQ.includes("benchmark runs") || lowerQ.includes("comparator")) {
    const has2 = /\b(2|two)\b/.test(lowerAns);
    const hasTernary = ["3, 3, 2", "3,3,2", "ternary", "3 and 3", "divide into 3", "three groups", "3 nodes"].some((t) => lowerAns.includes(t));
    if (has2 && hasTernary) {
      return {
        score: 100, status: "correct", verdict: "Accepted • 100/100",
        feedback: "Optimal algorithmic puzzle solution! Correctly partitioned into groups of (3, 3, 2) using ternary search to isolate the degraded node in minimum 2 runs.",
        keywords: ["2 benchmark runs", "ternary search (3, 3, 2)", "optimal partitioning"],
        suggested_answer_points: ["Divide into groups of 3, 3, 2", "Run 1: Compare 3 vs 3", "Run 2: Test remaining degraded subset", "Minimum runs = 2"],
        technical_accuracy: 100, communication_clarity: 95, problem_solving: 100,
      };
    }
    if (has2) {
      return {
        score: 85, status: "correct", verdict: "Correct Answer • 85/100",
        feedback: "Correct answer (2 benchmark runs). Explain the ternary partitioning strategy (groups of 3, 3, 2) for maximum technical clarity.",
        keywords: ["2 runs"],
        suggested_answer_points: ["Ternary search (3, 3, 2)", "Minimum 2 runs"],
        technical_accuracy: 88, communication_clarity: 80, problem_solving: 88,
      };
    }
    if (lowerAns.includes("3") && (lowerAns.includes("binary") || lowerAns.includes("divide"))) {
      return {
        score: 50, status: "partial", verdict: "Partially Correct • 50/100",
        feedback: "Binary division gives 3 runs (8 -> 4 -> 2 -> 1). However, ternary partitioning (3, 3, 2) allows pinpointing the node in only 2 runs.",
        keywords: ["binary vs ternary search"],
        suggested_answer_points: ["Ternary search 3, 3, 2 gives 2 runs", "Binary gives 3 runs"],
        technical_accuracy: 55, communication_clarity: 60, problem_solving: 50,
      };
    }
    return {
      score: 20, status: "incorrect", verdict: "Incorrect • 20/100",
      feedback: "Incorrect answer. Minimum 2 benchmark runs are required using ternary search: divide into (3, 3, 2), compare 3 vs 3 on run 1, and test the remaining subset on run 2.",
      keywords: [],
      suggested_answer_points: ["Divide into 3, 3, 2", "Minimum 2 benchmark runs"],
      technical_accuracy: 20, communication_clarity: 35, problem_solving: 20,
    };
  }

  return null;
}

function getGrade(score) {
  if (score >= 90) return "A+ (Strong Hire • Outstanding)";
  if (score >= 80) return "A (Hire • Strong Performance)";
  if (score >= 70) return "B+ (Leaning Hire • Good Fundamentals)";
  if (score >= 50) return "B- (Borderline • Needs Practice)";
  if (score >= 30) return "C (Needs Significant Preparation)";
  return "F (Incomplete / Unsatisfactory • 0-29%)";
}

export function evaluateSingleQuestion({
  questionId = 1,
  question = "",
  answer = "",
  category: _category = null,
  roundNumber: _roundNumber = 1,
  company: _company = "Google",
  role: _role = "Software Engineer",
  difficulty: _difficulty = "Medium",
  interviewType: _interviewType = "Technical Interview",
  domain = "General Software Engineering",
  expectedKeyPoints = null,
  testResults = null,
  status = null,
}) {
  const trimmedAns = String(answer || "").trim();

  // 1. Zero-credit gate
  const gateEval = evaluateZeroCreditGate({
    question,
    answer: trimmedAns,
    status,
    expectedConcepts: expectedKeyPoints,
    domain,
    questionId,
  });
  if (gateEval) return gateEval;

  // 2. Aptitude evaluation
  const aptEval = evaluateAptitudeAnswer(question, trimmedAns);
  if (aptEval) {
    const aptScore = Math.max(0, Math.min(100, Math.round(aptEval.score)));
    return {
      question_id: questionId,
      question,
      candidate_answer: trimmedAns,
      score: aptScore,
      status: aptScore >= 70 ? "CORRECT" : aptScore >= 30 ? "PARTIAL" : "INCORRECT",
      relevance: 90,
      technical_accuracy: aptEval.technical_accuracy ?? aptScore,
      completeness: aptEval.technical_accuracy ?? aptScore,
      technical_depth: aptEval.problem_solving ?? aptScore,
      communication_clarity: aptEval.communication_clarity ?? 80,
      verdict: aptEval.verdict,
      feedback: aptEval.feedback,
      strengths: aptScore >= 70 ? ["Correctly solved numerical/logical deduction problem."] : [],
      weaknesses: aptScore >= 70 ? [] : ["Calculation error or missing formula steps."],
      missing_concepts: aptScore >= 70 ? [] : ["Exact numerical deduction"],
      suggested_answer_points: aptEval.suggested_answer_points || [],
      identified_keywords: aptEval.keywords || [],
      ideal_answer: "Provide step-by-step arithmetic deduction and final numerical solution.",
    };
  }

  // 3. Automated DSA test case evaluation
  if (testResults && typeof testResults === "object" && (testResults.totalCount || 0) > 0) {
    const total = testResults.totalCount || 1;
    const passed = testResults.passedCount || 0;
    const ratio = passed / total;
    const baseScore = Math.round(ratio * 80);
    const hasComplexity = ["o(", "o (", "complexity", "big-o", "big o", "runtime"].some((c) =>
      trimmedAns.toLowerCase().includes(c)
    );
    const finalScore = ratio > 0 ? Math.min(baseScore + (hasComplexity ? 15 : 0) + 5, 100) : 0;
    const statusStr = finalScore >= 70 ? "CORRECT" : finalScore >= 30 ? "PARTIAL" : "INCORRECT";
    const verdict = `${ratio === 1 ? "Accepted" : ratio > 0 ? "Partially Accepted" : "Failed"} • ${finalScore}/100`;
    let feedback = `Automated test runner: ${passed}/${total} test cases passed (${testResults.executionTimeMs || 10}ms). `;
    feedback +=
      ratio === 1
        ? "Outstanding solution! Code passed all edge cases."
        : ratio > 0
        ? `${total - passed} test case(s) failed. Check boundary conditions.`
        : "All test cases failed. Code failed to meet requirements.";

    return {
      question_id: questionId,
      question,
      candidate_answer: trimmedAns,
      score: finalScore,
      status: statusStr,
      relevance: ratio > 0 ? 90 : 30,
      technical_accuracy: Math.round(ratio * 100),
      completeness: Math.round(ratio * 100),
      technical_depth: finalScore,
      communication_clarity: 80,
      verdict,
      feedback,
      strengths: ratio >= 0.7 ? ["Automated test cases passed successfully."] : [],
      weaknesses: ratio < 1 ? [`${total - passed} automated test cases failed.`] : [],
      missing_concepts: ratio < 1 ? ["Edge case handling"] : [],
      suggested_answer_points: [
        `Ensure correct function output matching expected assertions (${passed}/${total} passed)`,
        "Optimize runtime time and memory space complexities",
      ],
      identified_keywords: ["test cases", "runtime execution"],
      ideal_answer: "Complete bug-free implementation passing all boundary and performance test cases.",
    };
  }

  // 4. 5-factor semantic rubric evaluation
  const rubric = findRubricForQuestion(question, domain, expectedKeyPoints);
  const lowerAns = trimmedAns.toLowerCase();
  const wordCount = trimmedAns.split(/\s+/).filter(Boolean).length;

  const allKeywords = rubric ? rubric.keywords : ["complexity", "trade-off", "performance", "architecture", "data structure", "concurrency"];
  const matchedKw = allKeywords.filter((kw) => lowerAns.includes(kw));
  const hasComplexity = ["o(", "o (", "complexity", "big-o", "big o", "runtime", "auxiliary space", "time complexity"].some((c) => lowerAns.includes(c));
  const hasTradeoffs = ["trade-off", "tradeoff", "advantage", "disadvantage", "pros", "cons", "scale", "bottleneck", "edge case", "versus", "vs"].some((t) => lowerAns.includes(t));
  const hasStructure = ["1.", "2.", "-", "•", "\n\n", "step", "first", "second", "finally"].some((s) => trimmedAns.includes(s));
  const hasCode = ["function", "const", "def ", "class ", "return", "select", "import", "async", "await", "()", "{}"].some((f) => lowerAns.includes(f));

  const coreConcepts = rubric ? rubric.coreConcepts : expectedKeyPoints || [];
  const conceptsHit = coreConcepts.filter((c) => {
    const tokens = String(c).toLowerCase().match(/[a-z]{4,}/g) || [];
    return tokens.some((w) => lowerAns.includes(w));
  });

  let relevance;
  let techAcc;
  let completeness;
  let depth;
  let comm;

  if (matchedKw.length === 0 && conceptsHit.length === 0) {
    relevance = 25;
    techAcc = Math.min(15 + wordCount * 0.3, 30);
    completeness = 15;
    depth = 15;
    comm = Math.min(20 + (hasStructure ? 10 : 0), 40);
  } else if (matchedKw.length <= 2) {
    relevance = 65;
    techAcc = Math.min(35 + matchedKw.length * 12 + wordCount * 0.2, 60);
    completeness = 40 + conceptsHit.length * 15;
    depth = 30 + (hasComplexity ? 15 : 0) + (hasTradeoffs ? 10 : 0);
    comm = Math.min(50 + (hasStructure ? 10 : 0), 75);
  } else {
    relevance = 90;
    techAcc = Math.min(60 + matchedKw.length * 8 + (hasCode ? 10 : 0), 95);
    completeness = Math.min(50 + conceptsHit.length * 20, 95);
    depth = Math.min(50 + (hasComplexity ? 20 : 5) + (hasTradeoffs ? 20 : 5), 95);
    comm = Math.min(65 + (hasStructure ? 15 : 5) + (wordCount >= 50 ? 15 : 5), 95);
  }

  if (wordCount < 12) {
    techAcc = Math.max(techAcc - 25, 0);
    comm = Math.max(comm - 20, 0);
    depth = Math.max(depth - 20, 0);
    completeness = Math.max(completeness - 20, 0);
  }

  const weightedScore = 0.25 * relevance + 0.3 * techAcc + 0.2 * completeness + 0.15 * depth + 0.1 * comm;
  const qScore = relevance < 20 ? 0 : Math.max(0, Math.min(100, Math.round(weightedScore)));
  const statusStr = qScore >= 70 ? "CORRECT" : qScore >= 30 ? "PARTIAL" : "INCORRECT";
  const label =
    qScore >= 80 ? "Strong Answer" : qScore >= 70 ? "Solid Answer" : qScore >= 40 ? "Partially Correct" : qScore > 0 ? "Needs Work" : "Zero Credit";
  const verdict = `${label} • ${qScore}/100`;

  let feedback;
  let strengths;
  let weaknesses;
  let missing;

  if (qScore >= 80) {
    feedback = `Outstanding technical execution! Covered key concepts (${matchedKw.slice(0, 3).join(", ") || "principles"}) with clear reasoning.`;
    strengths = [`Strong explanation of ${matchedKw.slice(0, 3).join(", ") || "core concepts"}.`];
    weaknesses = [];
    missing = [];
  } else if (qScore >= 65) {
    feedback = `Solid understanding demonstrated. Covered ${matchedKw.length} key concepts. Elaborate more on failure modes and runtime complexity.`;
    strengths = [`Good grasp of ${matchedKw.slice(0, 2).join(", ") || "fundamentals"}.`];
    weaknesses = ["Could provide deeper trade-off analysis and failure handling."];
    missing = coreConcepts.filter((c) => !conceptsHit.includes(c)).slice(0, 2);
  } else if (qScore >= 30) {
    feedback = "Basic conceptual awareness. Lacks architectural depth, concrete examples, or complexity trade-offs.";
    strengths = ["Attempted explanation of foundational concepts."];
    weaknesses = ["Answer was high-level or missed critical underlying mechanisms."];
    missing = coreConcepts.filter((c) => !conceptsHit.includes(c)).slice(0, 3);
  } else {
    feedback = "Answer lacked required technical depth or failed to address the core problem. Review the reference points below.";
    strengths = [];
    weaknesses = ["Lacked substantive technical accuracy or was too superficial."];
    missing = coreConcepts.length > 0 ? coreConcepts.slice(0, 3) : ["Technical explanation"];
  }

  return {
    question_id: questionId,
    question,
    candidate_answer: trimmedAns,
    score: qScore,
    status: statusStr,
    relevance: Math.round(relevance),
    technical_accuracy: Math.round(techAcc),
    completeness: Math.round(completeness),
    technical_depth: Math.round(depth),
    communication_clarity: Math.round(comm),
    verdict,
    feedback,
    strengths,
    weaknesses,
    missing_concepts: missing,
    suggested_answer_points: rubric
      ? rubric.coreConcepts
      : [
          "State fundamental system constraints and assumptions upfront",
          "Detail asymptotic time and space complexities (Big-O)",
          "Explain architectural failure modes and mitigation strategies",
        ],
    identified_keywords: matchedKw.slice(0, 6),
    ideal_answer: "A complete response addresses core theoretical principles, internal data structures, asymptotic complexities, and operational trade-offs.",
  };
}

export function evaluateWithLocalRubric(company, role, difficulty, answers) {
  const detailedFeedback = [];
  const allMatchedKeywords = new Set();
  const allStrengths = [];
  const allWeaknesses = [];
  const allMissingConcepts = new Set();

  for (const item of answers) {
    const evalRes = evaluateSingleQuestion({
      questionId: item.question_id ?? 1,
      question: item.question || "",
      answer: String(item.answer || "").trim(),
      category: item.category,
      roundNumber: item.round_number ?? 1,
      company,
      role,
      difficulty,
      domain: item.domain,
      expectedKeyPoints: item.expected_key_points,
      testResults: item.test_results,
      status: item.status,
    });
    detailedFeedback.push(evalRes);
    for (const kw of evalRes.identified_keywords || []) allMatchedKeywords.add(kw);
    if (evalRes.score >= 70) {
      allStrengths.push(...(evalRes.strengths || []));
    } else if (!["SKIPPED", "EMPTY"].includes(evalRes.status)) {
      allWeaknesses.push(...(evalRes.weaknesses || []));
    }
    for (const mc of evalRes.missing_concepts || []) allMissingConcepts.add(mc);
  }

  const numAnswers = answers.length > 0 ? answers.length : 1;
  const totalScoreSum = detailedFeedback.reduce((acc, df) => acc + df.score, 0);
  const finalScore = Math.max(0, Math.min(100, Math.round((totalScoreSum / (numAnswers * 100)) * 100)));

  const avgTech = Math.round(detailedFeedback.reduce((a, d) => a + (d.technical_accuracy || 0), 0) / numAnswers);
  const avgComm = Math.round(detailedFeedback.reduce((a, d) => a + (d.communication_clarity || 0), 0) / numAnswers);
  const avgProb = Math.round(detailedFeedback.reduce((a, d) => a + (d.technical_depth || 0), 0) / numAnswers);

  const isSkip = (d) => ["SKIPPED", "EMPTY", "NO_ANSWER"].includes(d.status);
  const skippedCount = detailedFeedback.filter(isSkip).length;
  const correctCount = detailedFeedback.filter((d) => !isSkip(d) && d.score >= 70).length;
  const partialCount = detailedFeedback.filter((d) => !isSkip(d) && d.score >= 30 && d.score < 70).length;
  const incorrectCount = detailedFeedback.filter((d) => !isSkip(d) && d.score < 30).length;
  const answeredCount = numAnswers - skippedCount;

  const grade = getGrade(finalScore);
  const cleanStrengths = [...new Set(allStrengths)].slice(0, 4);
  const cleanImprovements = [...new Set(allWeaknesses)].slice(0, 4);

  if (cleanStrengths.length === 0) {
    cleanStrengths.push(
      finalScore === 0
        ? "No technical competencies demonstrated in submitted answers."
        : `Basic familiarity with ${role} concepts.`
    );
  }
  if (cleanImprovements.length === 0 && finalScore < 100) {
    cleanImprovements.push("Deepen asymptotic Big-O runtime analysis and edge-case handling.");
  }

  const overallSummary =
    `Candidate achieved an authoritative score of ${finalScore}/100 (${grade}) for ${company}'s ${role} position across ${numAnswers} questions. ` +
    `Questions breakdown: ${correctCount} Correct, ${partialCount} Partially Correct, ${incorrectCount} Incorrect, ${skippedCount} Skipped.`;

  return {
    score: finalScore,
    overall_score: finalScore,
    technical_score: avgTech,
    communication_score: avgComm,
    problem_solving_score: avgProb,
    grade,
    question_count: numAnswers,
    total_questions: numAnswers,
    answered_count: answeredCount,
    skipped_count: skippedCount,
    correct_count: correctCount,
    partial_count: partialCount,
    partially_correct_count: partialCount,
    incorrect_count: incorrectCount,
    overall_summary: overallSummary,
    strengths: cleanStrengths,
    improvements: cleanImprovements,
    missing_concepts: [...allMissingConcepts].slice(0, 6),
    identified_keywords: [...allMatchedKeywords],
    detailed_feedback: detailedFeedback,
    analysis: {
      overall_performance: {
        overall_score: finalScore,
        performance_level: grade,
        completion_rate: `${Math.round((answeredCount / numAnswers) * 100)}%`,
        total_questions: numAnswers,
        answered_count: answeredCount,
        skipped_count: skippedCount,
      },
      technical_performance: {
        technical_score: avgTech,
        problem_solving_score: avgProb,
        conceptual_understanding: avgTech >= 75 ? "High" : avgTech >= 45 ? "Moderate" : "Low",
      },
      communication: {
        communication_score: avgComm,
        clarity: avgComm >= 75 ? "Strong" : avgComm >= 45 ? "Adequate" : "Needs Improvement",
      },
      strengths: cleanStrengths,
      weaknesses: cleanImprovements,
      missing_concepts: [...allMissingConcepts].slice(0, 6),
    },
  };
}

async function evaluateWithGemini(company, role, difficulty, answers, apiKey) {
  const preEvaluated = new Map();
  const toSend = [];

  answers.forEach((item, idx) => {
    const qId = item.question_id ?? idx + 1;
    const gateRes = evaluateZeroCreditGate({
      question: item.question || "",
      answer: String(item.answer || "").trim(),
      status: item.status,
      questionId: qId,
    });
    if (gateRes) preEvaluated.set(qId, gateRes);
    else toSend.push([qId, item]);
  });

  if (toSend.length === 0) {
    return evaluateWithLocalRubric(company, role, difficulty, answers);
  }

  let qaText = "";
  for (const [qId, item] of toSend) {
    qaText += `\n--- Question (ID: ${qId}) ---\nQuestion: ${item.question}\nCandidate Answer: ${item.answer}\n`;
  }

  const systemInstruction =
    `You are a strict, professional Staff Technical Interviewer evaluating candidate answers for ${company}'s ${role} position (${difficulty} difficulty).\n\n` +
    `CRITICAL EVALUATION RULES:\n` +
    `1. ZERO-CREDIT FOR IRRELEVANT OR NON-ANSWERS:\n` +
    `   - Completely off-topic or personal topics -> score = 0, status = 'IRRELEVANT', relevance = 0.\n` +
    `   - Keyword stuffing -> score = 0, status = 'IRRELEVANT'.\n` +
    `   - Candidate says they do not know -> score = 0, status = 'NO_ANSWER'.\n` +
    `   - Contradicts core facts -> score 0-10, status = 'INCORRECT'.\n` +
    `2. STRICT 5-DIMENSION RUBRIC: Relevance (25%), Technical Correctness (30%), Completeness (20%), Technical Depth (15%), Communication Clarity (10%).\n` +
    `Return ONLY a valid JSON object with keys: overall_summary, strengths, improvements, missing_concepts, identified_keywords, detailed_feedback.`;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: `${systemInstruction}\n\nCandidate Answers to evaluate:\n${qaText}` }] }],
        generationConfig: { temperature: 0.1, responseMimeType: "application/json" },
      }),
      signal: controller.signal,
    });
    if (!response.ok) return null;

    const data = await response.json();
    let rawText = String(data?.candidates?.[0]?.content?.parts?.[0]?.text || "").trim();
    if (rawText.startsWith("```json")) rawText = rawText.slice(7);
    if (rawText.startsWith("```")) rawText = rawText.slice(3);
    if (rawText.endsWith("```")) rawText = rawText.slice(0, -3);

    const parsed = JSON.parse(rawText.trim());
    const geminiMap = new Map();
    for (const df of parsed.detailed_feedback || []) {
      geminiMap.set(df.question_id, df);
    }

    const merged = answers.map((item, idx) => {
      const qId = item.question_id ?? idx + 1;
      if (preEvaluated.has(qId)) return preEvaluated.get(qId);
      if (geminiMap.has(qId)) {
        const gf = { ...geminiMap.get(qId) };
        const statusVal = String(gf.status || "CORRECT").toUpperCase();
        const relVal = Number(gf.relevance ?? 80);
        if (["SKIPPED", "EMPTY", "NO_ANSWER", "IRRELEVANT"].includes(statusVal) || relVal < 20) {
          gf.score = 0;
          gf.relevance = 0;
          gf.technical_accuracy = 0;
          gf.completeness = 0;
          gf.technical_depth = 0;
          gf.communication_clarity = 0;
          gf.status = ["SKIPPED", "EMPTY", "NO_ANSWER", "IRRELEVANT"].includes(statusVal) ? statusVal : "IRRELEVANT";
        } else {
          gf.score = Math.max(0, Math.min(100, Math.round(Number(gf.score || 0))));
        }
        return gf;
      }
      return evaluateSingleQuestion({
        questionId: qId,
        question: item.question || "",
        answer: item.answer || "",
        company,
        role,
        difficulty,
      });
    });

    const numAnswers = answers.length || 1;
    const totalSum = merged.reduce((acc, df) => acc + df.score, 0);
    const finalScore = Math.max(0, Math.min(100, Math.round((totalSum / (numAnswers * 100)) * 100)));
    const isSkip = (d) => ["SKIPPED", "EMPTY", "NO_ANSWER"].includes(d.status);
    const skippedCount = merged.filter(isSkip).length;
    const correctCount = merged.filter((d) => !isSkip(d) && d.score >= 70).length;
    const partialCount = merged.filter((d) => !isSkip(d) && d.score >= 30 && d.score < 70).length;
    const incorrectCount = merged.filter((d) => !isSkip(d) && d.score < 30).length;
    const answeredCount = numAnswers - skippedCount;
    const avgTech = Math.round(merged.reduce((a, d) => a + (d.technical_accuracy || 0), 0) / numAnswers);
    const avgComm = Math.round(merged.reduce((a, d) => a + (d.communication_clarity || 0), 0) / numAnswers);
    const avgProb = Math.round(merged.reduce((a, d) => a + (d.technical_depth || 0), 0) / numAnswers);
    const grade = getGrade(finalScore);

    return {
      overall_score: finalScore,
      technical_score: avgTech,
      communication_score: avgComm,
      problem_solving_score: avgProb,
      grade,
      total_questions: numAnswers,
      answered_count: answeredCount,
      skipped_count: skippedCount,
      correct_count: correctCount,
      partially_correct_count: partialCount,
      incorrect_count: incorrectCount,
      overall_summary: parsed.overall_summary || `Candidate completed ${numAnswers} questions with final score ${finalScore}/100 (${grade}).`,
      strengths: parsed.strengths || [],
      improvements: parsed.improvements || [],
      missing_concepts: parsed.missing_concepts || [],
      identified_keywords: parsed.identified_keywords || [],
      detailed_feedback: merged,
      analysis: {
        overall_performance: {
          overall_score: finalScore,
          performance_level: grade,
          completion_rate: `${Math.round((answeredCount / numAnswers) * 100)}%`,
          total_questions: numAnswers,
          answered_count: answeredCount,
          skipped_count: skippedCount,
        },
        technical_performance: { technical_score: avgTech, problem_solving_score: avgProb },
        communication: { communication_score: avgComm },
        strengths: parsed.strengths || [],
        weaknesses: parsed.improvements || [],
        missing_concepts: parsed.missing_concepts || [],
      },
    };
  } catch (err) {
    console.warn(`[LLM Evaluator] Gemini API error: ${err.message}`);
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function evaluateInterviewSubmission({ company, role, difficulty, answers }) {
  reloadEnv();
  const geminiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (geminiKey && geminiKey.length > 10) {
    const result = await evaluateWithGemini(company, role, difficulty, answers, geminiKey);
    if (result && result.overall_score !== undefined) return result;
  }
  return evaluateWithLocalRubric(company, role, difficulty, answers);
}
