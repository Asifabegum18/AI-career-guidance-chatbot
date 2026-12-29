export const LEARNING_SYLLABI = {
  python: [
    { order: 1, topicSlug: 'python-fundamentals', title: 'Python Fundamentals', recommendedForLevel: 1, estimatedMinutes: 15, subtopics: ['CPython runtime & bytecode', 'PEP 8 style', 'REPL & scripts', 'Indentation blocks'], summary: 'Understand how Python parses, compiles to bytecode, and executes statements cleanly.' },
    { order: 2, topicSlug: 'variables-and-data-types', title: 'Variables and Data Types', recommendedForLevel: 1, estimatedMinutes: 15, subtopics: ['Dynamic typing & object references', 'int, float, str, bool, None', 'Type hints', 'Mutability'], summary: 'Master variable binding, object identity vs equality, and primitive data types.' },
    { order: 3, topicSlug: 'operators-and-expressions', title: 'Operators and Expressions', recommendedForLevel: 1, estimatedMinutes: 12, subtopics: ['Arithmetic & floor division', 'Boolean short-circuiting', 'is vs ==', 'Walrus operator :=', 'Bitwise basics'], summary: 'Write clear expressions while avoiding subtle precedence and identity bugs.' },
    { order: 4, topicSlug: 'conditional-statements', title: 'Conditional Statements', recommendedForLevel: 1, estimatedMinutes: 12, subtopics: ['if / elif / else', 'Truthiness rules', 'Ternary expressions', 'Structural pattern matching (match/case)'], summary: 'Control execution branching cleanly using explicit truthiness checks and guard clauses.' },
    { order: 5, topicSlug: 'loops', title: 'Loops', recommendedForLevel: 1, estimatedMinutes: 15, subtopics: ['for & while loops', 'enumerate & zip', 'break / continue / loop-else', 'Comprehensions'], summary: 'Iterate over collections idiomatically without index off-by-one bugs.' },
    { order: 6, topicSlug: 'functions', title: 'Functions', recommendedForLevel: 2, estimatedMinutes: 20, subtopics: ['def & return', '*args / **kwargs', 'Mutable default pitfall', 'LEGB scope & closures', 'Decorators'], summary: 'Design reusable, testable functions with clean signatures and scope safety.' },
    { order: 7, topicSlug: 'data-structures', title: 'Data Structures', recommendedForLevel: 2, estimatedMinutes: 25, subtopics: ['list, tuple, set, dict internals', 'Hashability & O(1) lookups', 'collections.Counter & defaultdict', 'Slicing & copying'], summary: 'Choose the right Python container by time complexity, ordering, and mutability.' },
    { order: 8, topicSlug: 'object-oriented-programming', title: 'Object-Oriented Programming', recommendedForLevel: 3, estimatedMinutes: 25, subtopics: ['Classes & __init__', 'Composition vs inheritance', 'Dunder methods (__repr__, __eq__)', '@dataclass & properties'], summary: 'Model domain entities using cohesive classes, dataclasses, and clean interfaces.' },
    { order: 9, topicSlug: 'exception-handling', title: 'Exception Handling', recommendedForLevel: 3, estimatedMinutes: 18, subtopics: ['try / except / else / finally', 'Custom exception classes', 'Exception chaining (raise from)', 'Anti-patterns'], summary: 'Handle failures explicitly with structured error boundaries and context preservation.' },
    { order: 10, topicSlug: 'file-handling', title: 'File Handling', recommendedForLevel: 3, estimatedMinutes: 18, subtopics: ['with open() context managers', 'UTF-8 encoding', 'pathlib.Path', 'Streaming large files & JSON/CSV'], summary: 'Read and write files deterministically using context managers and pathlib.' },
    { order: 11, topicSlug: 'modules-and-packages', title: 'Modules and Packages', recommendedForLevel: 3, estimatedMinutes: 18, subtopics: ['import resolution & __name__ == "__main__"', '__init__.py', 'venv & pyproject.toml', 'Circular import avoidance'], summary: 'Structure multi-file Python codebases with clean dependency isolation.' },
    { order: 12, topicSlug: 'iterators-and-generators', title: 'Iterators and Generators', recommendedForLevel: 4, estimatedMinutes: 22, subtopics: ['__iter__ & __next__', 'yield & lazy evaluation', 'Generator expressions', 'itertools pipelines'], summary: 'Build memory-efficient streaming pipelines using lazy evaluation and custom iterators.' },
    { order: 13, topicSlug: 'advanced-python', title: 'Advanced Python', recommendedForLevel: 5, estimatedMinutes: 30, subtopics: ['GIL & concurrency (asyncio vs multiprocessing)', 'Context manager protocols (__enter__/__exit__)', 'Descriptors & metaclasses', 'Profiling with cProfile'], summary: 'Architect high-concurrency, profiled, production-grade Python systems.' },
  ],
  sql: [
    { order: 1, topicSlug: 'relational-fundamentals', title: 'Relational Modeling & SELECT Fundamentals', recommendedForLevel: 1, estimatedMinutes: 15, subtopics: ['Tables & primary/foreign keys', 'Logical execution order', 'DISTINCT & aliasing'], summary: 'Query relational schemas following SQL logical execution order.' },
    { order: 2, topicSlug: 'filtering-and-sorting', title: 'Filtering, Null Semantics & Sorting', recommendedForLevel: 1, estimatedMinutes: 15, subtopics: ['WHERE & boolean logic', 'IS NULL vs = NULL', 'ORDER BY & LIMIT/OFFSET'], summary: 'Filter rows accurately including SQL three-valued NULL logic.' },
    { order: 3, topicSlug: 'aggregations-and-grouping', title: 'Aggregations & GROUP BY / HAVING', recommendedForLevel: 2, estimatedMinutes: 18, subtopics: ['COUNT/SUM/AVG', 'GROUP BY rules', 'WHERE vs HAVING', 'Conditional aggregation'], summary: 'Compute accurate cohort and metric summaries across grouped datasets.' },
    { order: 4, topicSlug: 'joins-and-set-operations', title: 'Joins & Set Operations', recommendedForLevel: 2, estimatedMinutes: 22, subtopics: ['INNER vs LEFT JOIN', 'ON vs WHERE filter traps', 'Self joins & UNION ALL'], summary: 'Combine normalized tables safely without losing or duplicating rows.' },
    { order: 5, topicSlug: 'ctes-and-subqueries', title: 'CTEs & Subqueries', recommendedForLevel: 3, estimatedMinutes: 20, subtopics: ['WITH CTE readability', 'Correlated vs non-correlated subqueries', 'EXISTS vs IN'], summary: 'Decompose complex analytics queries into readable modular steps.' },
    { order: 6, topicSlug: 'window-functions', title: 'Window Functions', recommendedForLevel: 3, estimatedMinutes: 25, subtopics: ['OVER (PARTITION BY ... ORDER BY ...)', 'ROW_NUMBER / RANK / DENSE_RANK', 'LAG / LEAD & running totals'], summary: 'Perform ranking, moving averages, and top-N-per-group analytics without collapsing rows.' },
    { order: 7, topicSlug: 'indexing-and-query-optimization', title: 'Indexing & EXPLAIN ANALYZE', recommendedForLevel: 4, estimatedMinutes: 25, subtopics: ['B-tree index internals', 'SARGable predicates', 'Reading EXPLAIN plans', 'Transactions & isolation'], summary: 'Diagnose slow queries and optimize schema indexes for production latency.' },
  ],
  javascript: [
    { order: 1, topicSlug: 'js-types-and-scope', title: 'Types, Equality & Lexical Scope', recommendedForLevel: 1, estimatedMinutes: 15, subtopics: ['let/const & TDZ', 'Strict === vs ==', 'Lexical scope & hoisting', 'Truthy/falsy vs nullish ??'], summary: 'Avoid coercion and hoisting bugs with predictable lexical scoping.' },
    { order: 2, topicSlug: 'closures-and-functions', title: 'Closures, Higher-Order Functions & this', recommendedForLevel: 2, estimatedMinutes: 20, subtopics: ['Lexical closures', 'Stale closures', 'Arrow functions vs this binding', 'Debouncing'], summary: 'Leverage closures cleanly for state encapsulation and async utilities.' },
    { order: 3, topicSlug: 'immutability-and-collections', title: 'Arrays, Objects, Map/Set & Immutability', recommendedForLevel: 2, estimatedMinutes: 20, subtopics: ['map/filter/reduce', 'Shallow vs deep copy', 'Map & Set vs plain objects', 'Prototype pollution hygiene'], summary: 'Transform application state cleanly without subtle shared-reference mutations.' },
    { order: 4, topicSlug: 'event-loop-and-async', title: 'Event Loop, Promises & Async/Await', recommendedForLevel: 3, estimatedMinutes: 25, subtopics: ['Call stack, microtasks & macrotasks', 'Promise.all vs allSettled', 'AbortController', 'Error propagation'], summary: 'Coordinate concurrent async workflows reliably without unhandled rejections or race conditions.' },
  ],
  'machine learning': [
    { order: 1, topicSlug: 'ml-problem-framing-and-splits', title: 'Problem Framing & Leakage-Free Splitting', recommendedForLevel: 2, estimatedMinutes: 20, subtopics: ['Train/val/test splits', 'Temporal & group leakage', 'Target leakage', 'Baseline heuristics'], summary: 'Establish realistic offline validation before fitting complex models.' },
    { order: 2, topicSlug: 'feature-pipelines-and-preprocessing', title: 'Preprocessing & Scikit-Learn Pipelines', recommendedForLevel: 2, estimatedMinutes: 22, subtopics: ['Scaling & encoding', 'Imputation inside CV folds', 'ColumnTransformer & Pipeline'], summary: 'Guarantee reproducible preprocessing without leaking test-fold statistics.' },
    { order: 3, topicSlug: 'evaluation-metrics-and-imbalance', title: 'Evaluation Metrics & Class Imbalance', recommendedForLevel: 3, estimatedMinutes: 25, subtopics: ['Precision/Recall/F1', 'ROC-AUC vs PR-AUC', 'Threshold tuning', 'Regression RMSE vs MAE'], summary: 'Choose evaluation metrics aligned with asymmetric business costs.' },
    { order: 4, topicSlug: 'bias-variance-and-regularization', title: 'Bias-Variance Tradeoff & Generalization', recommendedForLevel: 3, estimatedMinutes: 22, subtopics: ['Overfitting vs underfitting', 'L1/L2 regularization', 'Learning curves', 'Hyperparameter tuning'], summary: 'Diagnose error sources systematically and improve unseen-data generalization.' },
    { order: 5, topicSlug: 'model-monitoring-and-drift', title: 'Production Monitoring & Drift Detection', recommendedForLevel: 4, estimatedMinutes: 25, subtopics: ['Data vs concept drift', 'Calibration & slicing', 'Shadow deployments', 'Retraining triggers'], summary: 'Keep deployed ML models reliable as real-world distributions shift.' },
  ],
  'large language models': [
    { order: 1, topicSlug: 'llm-api-and-structured-outputs', title: 'LLM APIs, Prompting & Structured Schemas', recommendedForLevel: 2, estimatedMinutes: 20, subtopics: ['System vs user instructions', 'JSON mode & Zod/Pydantic validation', 'Deterministic fallbacks', 'Token budgets'], summary: 'Build reliable application integrations with strict output validation.' },
    { order: 2, topicSlug: 'rag-architecture', title: 'Retrieval-Augmented Generation (RAG)', recommendedForLevel: 3, estimatedMinutes: 25, subtopics: ['Chunking & overlap', 'Embeddings & hybrid search', 'Reranking', 'Citation grounding'], summary: 'Ground LLM responses in verifiable external documents rather than model memory.' },
    { order: 3, topicSlug: 'prompt-injection-and-safety', title: 'Security, Prompt Injection & Guardrails', recommendedForLevel: 3, estimatedMinutes: 20, subtopics: ['Untrusted input isolation', 'Data-instruction separation', 'PII/output filtering', 'Rate limiting'], summary: 'Defend LLM apps against instruction hijacking in untrusted user documents.' },
    { order: 4, topicSlug: 'llm-evaluation-and-fine-tuning', title: 'Offline Evaluation & Fine-Tuning Trade-Offs', recommendedForLevel: 4, estimatedMinutes: 25, subtopics: ['RAG vs LoRA fine-tuning', 'Faithfulness & recall evals', 'Regression suites', 'Latency/cost observability'], summary: 'Measure and iterate on AI systems rigorously rather than relying on manual vibes.' },
  ],
  'data structures & algorithms': [
    { order: 1, topicSlug: 'asymptotic-complexity', title: 'Big-O Time & Space Complexity', recommendedForLevel: 1, estimatedMinutes: 18, subtopics: ['Worst vs amortized cost', 'Memory call stack', 'Choosing constraints-driven algorithms'], summary: 'Estimate runtime bottlenecks before writing code.' },
    { order: 2, topicSlug: 'arrays-hashing-two-pointers', title: 'Arrays, Hash Maps & Two Pointers', recommendedForLevel: 2, estimatedMinutes: 22, subtopics: ['O(1) frequency/index maps', 'Sliding window', 'In-place partitioning'], summary: 'Turn O(n^2) brute-force scans into linear O(n) solutions.' },
    { order: 3, topicSlug: 'trees-graphs-and-traversal', title: 'Trees, Graphs, BFS & DFS', recommendedForLevel: 3, estimatedMinutes: 25, subtopics: ['BFS shortest path', 'DFS recursion/stack', 'Cycle detection & topological sort'], summary: 'Solve dependency ordering and network reachability problems reliably.' },
    { order: 4, topicSlug: 'heaps-and-dynamic-programming', title: 'Heaps, Greedy Proofs & Dynamic Programming', recommendedForLevel: 4, estimatedMinutes: 28, subtopics: ['Top-k min/max heaps', 'Optimal substructure', 'Memoization vs tabulation'], summary: 'Decompose complex optimization problems into overlapping subproblems.' },
  ],
  'rest apis': [
    { order: 1, topicSlug: 'http-semantics-and-routing', title: 'HTTP Methods, Status Codes & Idempotency', recommendedForLevel: 2, estimatedMinutes: 18, subtopics: ['REST resource design', 'Idempotency guarantees', '401 vs 403 vs 404 contracts'], summary: 'Design predictable HTTP APIs aligned with standard client & retry behavior.' },
    { order: 2, topicSlug: 'validation-pagination-and-security', title: 'Validation, Pagination & Ownership Security', recommendedForLevel: 3, estimatedMinutes: 22, subtopics: ['Input schema bounds', 'Cursor vs offset pagination', 'Rate limiting', 'Authorization checks'], summary: 'Protect backend endpoints against malformed payloads and horizontal privilege escalation.' },
  ],
  react: [
    { order: 1, topicSlug: 'components-props-and-keys', title: 'Reconciliation, Pure State & Stable Keys', recommendedForLevel: 2, estimatedMinutes: 18, subtopics: ['Immutable updates', 'Object.is reference checks', 'Stable unique keys'], summary: 'Prevent stale UI and state attachment bugs during React re-renders.' },
    { order: 2, topicSlug: 'effects-async-and-cleanup', title: 'Effects, Async Fetching & Cleanup Safety', recommendedForLevel: 3, estimatedMinutes: 22, subtopics: ['useEffect lifecycle', 'AbortController cleanup', 'Loading/Empty/Error states'], summary: 'Keep async UI components responsive and free of memory leaks or race conditions.' },
  ],
};

/**
 * Curated multi-level 12-section lessons for flagship topics so users always get deep technical teaching even offline.
 */
export const CURATED_LESSONS = {
  'python::functions': {
    Beginner: {
      introduction: 'Functions are named, reusable blocks of logic that accept inputs, perform focused work, and return a predictable result.',
      definition: 'A Python function is an object created with `def` (or `lambda`) that binds parameters to arguments on each call and exits via `return` (defaulting to `None`).',
      detailedExplanation: 'Instead of copying logic across multiple scripts, you encapsulate a single responsibility inside a function. Parameters act as local labels bound to whatever objects the caller passes in. Keeping functions short and pure (depending only on their inputs and avoiding hidden global mutations) makes debugging and unit testing straightforward.',
      whyItMatters: 'Clean functions form the building blocks of maintainable APIs, data pipelines, and test suites. Most runtime bugs in beginner Python code stem from unclear inputs, missing `return` statements, or hidden shared state.',
      internalMechanics: 'When Python executes `def`, it compiles the function body into a code object once and creates a function object storing default parameter values in `__defaults__`. At call time, a fresh local stack frame is allocated for local variables.',
      syntax: 'def function_name(param1: type, param2: type = default) -> return_type:\n    """Concise docstring."""\n    return result',
      codeExamples: [
        {
          title: 'Basic function with type hints and guard clause',
          language: 'python',
          code: 'def calculate_discount(price: float, percent: float) -> float:\n    if price < 0 or not (0 <= percent <= 100):\n        raise ValueError("Invalid price or discount percent")\n    return round(price * (1 - percent / 100), 2)\n\nprint(calculate_discount(200, 15))',
          output: '170.0',
          explanation: 'Validates inputs early with a guard clause and returns a rounded float without modifying external state.',
        },
        {
          title: 'Avoiding the mutable default argument trap',
          language: 'python',
          code: 'def add_tag(tag: str, tags: list[str] | None = None) -> list[str]:\n    if tags is None:\n        tags = []\n    tags.append(tag)\n    return tags\n\nprint(add_tag("api"))\nprint(add_tag("ml"))',
          output: "['api']\n['ml']",
          explanation: 'Using `None` creates a brand-new list per call instead of leaking tags between independent calls.',
        },
      ],
      walkthrough: [
        '1. `def calculate_discount(...)` binds the function object without running its body yet.',
        '2. Calling `calculate_discount(200, 15)` opens a fresh local frame with `price = 200` and `percent = 15`.',
        '3. Guard clause checks bounds before running math—failing loudly instead of returning nonsense negative prices.',
        '4. `return` passes `170.0` back to the caller and discards the temporary frame.',
      ],
      realWorldApplications: [
        'Validation helpers before saving database records.',
        'Reusable feature-engineering transformations in ML training and inference pipelines.',
      ],
      commonMistakes: [
        'Using `tags=[]` as a default argument, causing items to accumulate across calls.',
        'Forgetting `return`, which silently returns `None`.',
      ],
      bestPractices: [
        'Use explicit type annotations and `None` sentinel defaults for mutable parameters.',
        'Keep each function focused on one clear responsibility under ~30 lines.',
      ],
      summary: 'Functions encapsulate reusable behavior cleanly when parameters, types, guard clauses, and safe defaults are used explicitly.',
      keyTakeaways: ['Default mutable values are evaluated once at `def` time', 'Guard invalid inputs early', 'Always return explicit values'],
      relatedConcepts: ['Closures & LEGB Scope', 'Decorators', 'Unit Testing with pytest'],
      importantNotes: ['Never shadow built-in names like `list`, `dict`, or `id` as parameter names.'],
      practicalExercise: {
        title: 'Safe Batch Normalizer',
        instructions: 'Write `normalize_scores(scores: list[float], max_score: float = 100.0) -> list[float]` that validates `max_score > 0` and scales each score into `[0, 1]` without mutating the caller list.',
        starterHint: 'Return a new list comprehension `[round(s / max_score, 4) for s in scores]` after checking `max_score <= 0`.',
        expectedOutcome: 'Raises `ValueError` for non-positive `max_score` and preserves original input list.',
      },
      knowledgeCheck: {
        mcqs: [
          {
            id: 'py-fn-beg-1',
            prompt: 'Why is `def append_log(msg, logs=[]):` bug-prone in Python?',
            options: ['Python forbids lists as defaults', 'The same list object is created once at definition time and reused across calls', 'It slows down garbage collection', 'It converts `logs` into a tuple'],
            correctIndex: 1,
            explanation: 'Default argument objects are instantiated once when `def` runs, so mutating `logs` affects subsequent calls.',
          },
          {
            id: 'py-fn-beg-2',
            prompt: 'What does a Python function return if execution reaches the end without encountering a `return` statement?',
            options: ['0', 'An empty string', 'None', 'Raises RuntimeError'],
            correctIndex: 2,
            explanation: 'Functions without an executed `return value` implicitly return `None`.',
          },
        ],
        conceptualPrompt: 'In 2–3 sentences, explain why pure functions (no hidden global mutation) make backend services easier to test.',
        conceptualHint: 'Focus on predictability: identical inputs always produce identical outputs with no side-effect setup needed.',
      },
    },
    Intermediate: {
      introduction: 'Intermediate Python functions leverage flexible argument unpacking, lexical closures (LEGB), and decorators to compose cross-cutting behavior cleanly.',
      definition: 'Python resolves identifiers via LEGB (Local -> Enclosing -> Global -> Built-in) scope and treats functions as first-class objects that can be accepted, returned, and wrapped by decorators.',
      detailedExplanation: 'Understanding `*args` / `**kwargs`, keyword-only arguments (`*`), and closures enables clean SDK wrappers, retry decorators, and stateful callbacks without brittle classes. Using `functools.wraps` preserves metadata (`__name__`, `__doc__`) on wrapped functions.',
      whyItMatters: 'Web frameworks (FastAPI/Flask routes), CLI tools, and ML hooks rely heavily on decorators and first-class function callbacks.',
      internalMechanics: 'When an inner function references a variable from an enclosing function, Python creates a `cell` object stored in `__closure__` so the variable survives after the outer stack frame returns.',
      syntax: 'from functools import wraps\n\ndef decorator(fn):\n    @wraps(fn)\n    def wrapper(*args, **kwargs):\n        return fn(*args, **kwargs)\n    return wrapper',
      codeExamples: [
        {
          title: 'Retry decorator with exponential backoff',
          language: 'python',
          code: 'from functools import wraps\n\ndef retry(max_attempts: int = 3):\n    def outer(fn):\n        @wraps(fn)\n        def wrapper(*args, **kwargs):\n            for attempt in range(1, max_attempts + 1):\n                try:\n                    return fn(*args, **kwargs)\n                except RuntimeError:\n                    if attempt == max_attempts:\n                        raise\n        return wrapper\n    return outer',
          output: 'Retries up to 3 times before re-raising RuntimeError.',
          explanation: 'Uses a three-layer factory closure (`retry -> outer -> wrapper`) and preserves metadata with `@wraps`.',
        },
        {
          title: 'Keyword-only API boundaries for clarity',
          language: 'python',
          code: 'def create_user(email: str, *, is_admin: bool = False, role: str = "member"):\n    return {"email": email, "is_admin": is_admin, "role": role}\n\nprint(create_user("a@b.com", role="editor"))',
          output: "{'email': 'a@b.com', 'is_admin': False, 'role': 'editor'}",
          explanation: 'The `*` separator forces boolean flags to be named explicitly at call sites.',
        },
      ],
      walkthrough: [
        '1. `retry(3)` returns `outer`, capturing `max_attempts = 3` in a closure cell.',
        '2. Applying `@retry(3)` passes the target function `fn` into `outer`, returning `wrapper`.',
        '3. `@wraps(fn)` copies `__name__`, `__doc__`, and `__wrapped__` so debuggers and test runners see the original function.',
      ],
      realWorldApplications: [
        'Authentication middleware & route decorators in FastAPI/Flask.',
        'Caching (`functools.lru_cache`) and timing/retry wrappers for external APIs.',
      ],
      commonMistakes: [
        'Omitting `@functools.wraps(fn)`, which replaces the decorated function name with `"wrapper"`.',
        'Loop-variable late binding inside closures (creating lambdas in a loop referencing the changing loop variable).',
      ],
      bestPractices: [
        'Always attach `@wraps(fn)` inside decorators.',
        'Place `*` before boolean/configuration flags in public function signatures.',
      ],
      summary: 'First-class functions, closures, keyword-only arguments, and decorators turn boilerplate cross-cutting concerns into clean reusable wrappers.',
      keyTakeaways: ['LEGB governs name resolution', 'Always use `@wraps` on decorators', 'Keyword-only args prevent positional flag bugs'],
      relatedConcepts: ['Iterators & Generators', 'Context Managers', 'TypeVar & ParamSpec'],
      importantNotes: ['Inside nested functions, rebinding an enclosing integer/counter requires `nonlocal counter`.'],
      practicalExercise: {
        title: 'Execution Timer Decorator',
        instructions: 'Write a `@measure_ms` decorator using `time.perf_counter()` and `@wraps` that logs elapsed milliseconds after calling the wrapped function.',
        starterHint: 'Record `start = time.perf_counter()` inside `try`, call `fn(*args, **kwargs)`, and print elapsed in `finally`.',
        expectedOutcome: 'Preserves `wrapped.__name__` and returns the original function return value.',
      },
      knowledgeCheck: {
        mcqs: [
          {
            id: 'py-fn-int-1',
            prompt: 'Why should every custom Python decorator apply `@functools.wraps(fn)` to its inner wrapper?',
            options: ['To compile the function into C extensions', 'To preserve the original function metadata (`__name__`, `__doc__`, `__wrapped__`) for introspection/testing', 'To bypass the GIL', 'To prevent syntax errors'],
            correctIndex: 1,
            explanation: 'Without `@wraps`, tools like pytest, Sphinx, and OpenAPI generators inspect `"wrapper"` instead of the actual endpoint/function.',
          },
        ],
        conceptualPrompt: 'Explain the Python late-binding closure trap inside a `for i in range(3): funcs.append(lambda: i)` loop and how default binding fixes it.',
        conceptualHint: 'Closures look up `i` at call time, when the loop has already finished at `2`; binding `lambda i=i: i` captures the current value per iteration.',
      },
    },
    Advanced: {
      introduction: 'At production scale, Python function design intersects with typed generic signatures (`ParamSpec`), memory-bounded memoization, descriptor protocols, and coroutine execution frames.',
      definition: 'In CPython, functions implement the non-data descriptor protocol (`__get__`), enabling methods to bind `self` lazily when accessed on class instances, while `ParamSpec` preserves static call signatures through decorators.',
      detailedExplanation: 'Every method in Python works because `FunctionType.__get__(instance, owner)` returns a bound method object currying `instance` as the first argument. Meanwhile, unbounded caches (`@lru_cache(maxsize=None)`) on instance methods leak `self` references indefinitely unless bounded or keyed carefully.',
      whyItMatters: 'Senior engineers prevent subtle memory leaks from decorator caches on instance methods and preserve full IDE/mypy type checking across decorator wrappers.',
      internalMechanics: 'When you write `obj.method()`, Python looks up `method` on `type(obj)`, invokes `func.__get__(obj, type(obj))`, and constructs a short-lived `PyMethodObject`. Caching methods globally pins `obj` forever in the cache dict.',
      syntax: 'from typing import Callable, TypeVar, ParamSpec\nfrom functools import wraps\n\nP = ParamSpec("P")\nR = TypeVar("R")\n\ndef typed_wrapper(fn: Callable[P, R]) -> Callable[P, R]: ...',
      codeExamples: [
        {
          title: 'Type-safe decorator with ParamSpec & TypeVar',
          language: 'python',
          code: 'from functools import wraps\nfrom typing import Callable, ParamSpec, TypeVar\n\nP = ParamSpec("P")\nR = TypeVar("R")\n\ndef audited(fn: Callable[P, R]) -> Callable[P, R]:\n    @wraps(fn)\n    def inner(*args: P.args, **kwargs: P.kwargs) -> R:\n        return fn(*args, **kwargs)\n    return inner',
          output: 'Type checkers retain exact parameter names & return type on decorated call sites.',
          explanation: '`ParamSpec` avoids losing parameter hints when wrapping arbitrary signatures with `*args, **kwargs`.',
        },
      ],
      walkthrough: [
        '1. `ParamSpec("P")` captures positional + keyword parameter specifications of `fn`.',
        '2. Returning `Callable[P, R]` lets static analyzers catch wrong arguments on decorated functions.',
        '3. Avoid placing `@lru_cache` directly on instance methods; cache at module level or store per-instance LRU cache.',
      ],
      realWorldApplications: [
        'Typed SDK instrumentation decorators in large monorepos.',
        'Preventing memory bloat in long-running FastAPI worker processes.',
      ],
      commonMistakes: [
        'Stacking `@lru_cache` directly on an instance method (`def compute(self, x)`), pinning `self` in RAM forever.',
      ],
      bestPractices: [
        'Use `ParamSpec` + `TypeVar` for shared decorators.',
        'Set bounded `maxsize` on caches and never retain `self` inside global memo tables.',
      ],
      summary: 'Understanding descriptor binding, `ParamSpec` typing, and cache lifetime semantics eliminates subtle leaks and blind spots in production Python.',
      keyTakeaways: ['Functions are descriptors that bind `self` on attribute access', 'Use `ParamSpec` to keep decorators type-safe', 'Global `@lru_cache` on methods leaks `self`'],
      relatedConcepts: ['Descriptors', 'WeakReferences (`weakref`)', 'Async Coroutines'],
      importantNotes: ['Prefer `functools.cached_property` over `@lru_cache` for per-instance derived attributes.'],
      practicalExercise: {
        title: 'Bounded Per-Instance Cache',
        instructions: 'Refactor a class using global `@lru_cache` on a method so cached values die automatically when the instance is garbage collected.',
        starterHint: 'Assign `self._cache = lru_cache(maxsize=64)(self._compute_uncached)` inside `__init__`, or use `weakref`.',
        expectedOutcome: 'Instance garbage collection reclaims cache memory cleanly.',
      },
      knowledgeCheck: {
        mcqs: [
          {
            id: 'py-fn-adv-1',
            prompt: 'What memory leak occurs when applying `@functools.lru_cache(maxsize=128)` directly onto an instance method `def fetch(self, key):`?',
            options: ['Python skips caching integers', 'The global LRU cache retains strong references to `self` instances across calls, preventing garbage collection', 'It converts `self` to a weakref automatically', 'It disables `__init__`'],
            correctIndex: 1,
            explanation: 'A class-level `@lru_cache` stores `(self, key)` tuples globally, holding strong references to every instance until evicted.',
          },
        ],
        conceptualPrompt: 'Explain how Python’s descriptor protocol enables `obj.method()` to receive `self` automatically.',
        conceptualHint: 'Functions implement `__get__(obj, cls)`, returning a bound method object that prepends `obj` when invoked.',
      },
    },
  },
};

export const buildFallbackLesson = ({ skillName, topic, level = 'Beginner' }) => {
  const title = topic?.title || skillName;
  const subList = (topic?.subtopics || ['core syntax', 'edge cases', 'testing']).join(', ');
  const lang = /sql/i.test(skillName)
    ? 'sql'
    : /javascript|react|node/i.test(skillName)
      ? 'javascript'
      : 'python';

  const depthPrefix = level === 'Advanced'
    ? 'At an Advanced engineering level, focus on production failure modes, internal runtime semantics, complexity bounds, and scalability trade-offs.'
    : level === 'Intermediate'
      ? 'At an Intermediate level, focus on idiomatic patterns, composing clean interfaces, avoiding common pitfalls, and handling edge cases reliably.'
      : 'At a Beginner level, start with clear mental models, clean syntax, and concrete step-by-step walkthroughs before adding complexity.';

  const codeSamples = lang === 'sql'
    ? [
        {
          title: `${title} — ${level} SQL Pattern`,
          language: 'sql',
          code: `-- ${level} example for ${title}\nSELECT category, COUNT(*) AS total_rows\nFROM events\nWHERE created_at >= '2026-01-01'\nGROUP BY category\nHAVING COUNT(*) > 5\nORDER BY total_rows DESC;`,
          output: 'category | total_rows\napi      | 42\nauth     | 18',
          explanation: `Demonstrates clean filtering before grouping and explicit ordering aligned with ${title}.`,
        },
        {
          title: `${title} — Defensive Null/Boundary Query`,
          language: 'sql',
          code: `SELECT u.id, COALESCE(COUNT(o.id), 0) AS orders_count\nFROM users u\nLEFT JOIN orders o ON o.user_id = u.id AND o.status = 'completed'\nGROUP BY u.id;`,
          output: 'id | orders_count\n1  | 3\n2  | 0',
          explanation: 'Places the right-table predicate inside `ON` so users with zero completed orders remain visible.',
        },
      ]
    : lang === 'javascript'
      ? [
          {
            title: `${title} — ${level} Implementation`,
            language: 'javascript',
            code: `// ${level} pattern for ${title}\nfunction summarizeRecords(records, minScore = 0) {\n  if (!Array.isArray(records)) return [];\n  return records\n    .filter((r) => r && typeof r.name === 'string' && r.score >= minScore)\n    .map((r) => ({ name: r.name.trim(), score: Number(r.score) }));\n}\n\nconsole.log(summarizeRecords([{ name: ' API ', score: 85 }, { name: 'Low', score: 20 }], 50));`,
            output: "[ { name: 'API', score: 85 } ]",
            explanation: `Illustrates guard clauses, pure array transformations, and defensive normalization for ${title}.`,
          },
          {
            title: `${title} — Safe Lookup with Map`,
            language: 'javascript',
            code: `const indexById = new Map([\n  ['u1', { role: 'AI Engineer' }],\n  ['u2', { role: 'Backend Developer' }],\n]);\nconsole.log(indexById.get('u1')?.role ?? 'Unassigned');`,
            output: 'AI Engineer',
            explanation: 'Uses `Map` for O(1) lookup without object prototype collision pitfalls.',
          },
        ]
      : [
          {
            title: `${title} — ${level} Idiomatic Pattern`,
            language: 'python',
            code: `# ${level} demonstration: ${title}\ndef process_items(items: list[dict], threshold: int = 1) -> list[str]:\n    if not items:\n        return []\n    return [\n        item["name"].strip()\n        for item in items\n        if isinstance(item.get("count"), int) and item["count"] >= threshold\n    ]\n\nsample = [{"name": "  model_a ", "count": 3}, {"name": "model_b", "count": 0}]\nprint(process_items(sample, threshold=1))`,
            output: "['model_a']",
            explanation: `Shows defensive guard clauses, safe dictionary access via \`.get()\`, and clean iteration applied to ${title}.`,
          },
          {
            title: `${title} — Handling Failure Boundaries`,
            language: 'python',
            code: `def safe_ratio(numerator: float, denominator: float) -> float | None:\n    if denominator == 0:\n        return None\n    return round(numerator / denominator, 4)\n\nprint(safe_ratio(10, 4), safe_ratio(10, 0))`,
            output: '2.5 None',
            explanation: 'Explicitly checks boundary inputs instead of letting runtime division failures cascade silently.',
          },
        ];

  return {
    introduction: `${title} is a core building block of ${skillName} (${subList}). ${depthPrefix}`,
    definition: `${title} in ${skillName} provides structured mechanisms for ${topic?.summary || `solving ${subList} cleanly and predictably`}.`,
    detailedExplanation: `${depthPrefix} Mastering ${title} requires connecting syntax to runtime behavior across ${subList}. When engineers write ${skillName} code without solid foundations in ${title}, subtle bugs appear around invalid inputs, state mutations, scaling limits, and error recovery. Understanding both the happy-path mechanics and failure boundaries lets you implement reliable, testable solutions.`,
    whyItMatters: `Practitioners applying ${skillName} in production rely on ${title} daily to keep behavior predictable, avoid runtime bottlenecks, and make modules easy to review and maintain.`,
    internalMechanics: level === 'Advanced'
      ? `Internally, ${title} trades off memory allocation, execution overhead, and abstraction boundaries. Measuring actual memory/time behavior under realistic inputs prevents premature optimization while catching pathological O(n^2) or resource-leak paths.`
      : `Under the hood, ${skillName} evaluates ${title} deterministically step by step, allocating only the scopes or structures needed for the active operation.`,
    syntax: codeSamples[0].code.split('\n').slice(0, 4).join('\n'),
    codeExamples: codeSamples,
    walkthrough: [
      `1. Validate inputs and boundary conditions first before transforming data.`,
      `2. Execute the core ${title} construct (${topic?.subtopics?.[0] || 'core logic'}) deterministically.`,
      `3. Return clean outputs or explicit error/fallback values without unintended side effects.`,
    ],
    realWorldApplications: [
      `Production ${skillName} workflows requiring reliable data validation and repeatable execution.`,
      `Automated test suites and API/data-processing pipelines built around ${title}.`,
    ],
    commonMistakes: [
      `Skipping boundary cases (empty inputs, nulls, zero values, or malformed records).`,
      `Coupling ${title} logic directly to mutable shared state instead of passing explicit inputs.`,
    ],
    bestPractices: [
      `Write small, focused examples and verify edge cases explicitly.`,
      `Prefer clarity and explicit error handling over overly clever one-liners.`,
    ],
    summary: `${title} strengthens your ${skillName} fluency across ${subList} by prioritizing correctness, edge-case hygiene, and readable structure.`,
    keyTakeaways: [
      `Understand the core contract and edge cases of ${title}`,
      `Keep examples modular and easy to test`,
      `Apply ${level}-appropriate defensive checks before shipping`,
    ],
    relatedConcepts: topic?.subtopics || [skillName, 'Automated Testing', 'Edge Case Handling'],
    importantNotes: [
      `Reading a lesson builds conceptual familiarity—verified L0–L5 competency updates strictly after passing practical assessments.`,
    ],
    practicalExercise: {
      title: `Practice: ${title} (${level})`,
      instructions: `Write a small standalone function or query practicing ${title} (${topic?.subtopics?.[0] || skillName}) that handles at least one empty/invalid edge case cleanly.`,
      starterHint: 'Start with a guard clause for empty/invalid input, then implement the clean core transform and print a sample result.',
      expectedOutcome: 'Produces expected output on valid inputs and fails/returns cleanly on boundary inputs.',
    },
    knowledgeCheck: {
      mcqs: [
        {
          id: `kc-${topic?.topicSlug || 'topic'}-1`,
          prompt: `When implementing ${title} in ${skillName} (${level}), which practice best prevents silent production defects?`,
          options: [
            'Ignoring edge cases until users report errors',
            'Handling boundary conditions (empty/null/invalid inputs) explicitly and verifying with repeatable test cases',
            'Reusing global mutable state across calls',
            'Catching all errors and suppressing them without logging',
          ],
          correctIndex: 1,
          explanation: 'Explicit boundary guards and reproducible test cases catch subtle defects before deployment.',
        },
        {
          id: `kc-${topic?.topicSlug || 'topic'}-2`,
          prompt: `Which statement best describes effective mastery of ${title}?`,
          options: [
            'Memorizing definitions without writing examples',
            'Understanding internal trade-offs, common pitfalls, and applying them to real scenarios',
            'Writing the longest possible implementation',
            'Avoiding error handling',
          ],
          correctIndex: 1,
          explanation: 'Engineering mastery combines mental models, practical application, and awareness of failure modes.',
        },
      ],
      conceptualPrompt: `In your own words, explain one real failure mode when using ${title} incorrectly in ${skillName} and how you guard against it.`,
      conceptualHint: 'Reference input boundaries, state/memory effects, or failure handling.',
    },
    source: 'structured_fallback',
  };
};
