import { CAREER_ROLES_SEED } from '../data/careerRoles.seed.js';
import { canonicalizeSkill } from './careerDna.service.js';
import { computeSkillGapMatrix } from './competency.service.js';

const PROJECT_BLUEPRINTS = [
  {
    id: 'rag-eval-workbench',
    targetSkills: ['python', 'large language models', 'rag', 'rest apis', 'unit testing', 'docker'],
    title: 'Grounded Technical Docs Q&A API with Automated Evaluation Harness',
    difficulty: 'Advanced',
    problemStatement: 'Engineering teams waste hours searching fragmented docs, while naive LLM chatbots hallucinate unverified answers.',
    whyItMatters: 'Proves you can ship reliable AI APIs with schema validation, retrieval grounding, and automated regression evals—not just a wrapper.',
    architecture: 'Client -> FastAPI/Node REST Gateway (Zod/Pydantic validation) -> Hybrid BM25 + Vector Retriever -> Gemini Structured Output -> Eval Runner + PostgreSQL logs.',
    technologies: ['Python', 'FastAPI', 'REST APIs', 'Large Language Models', 'RAG', 'Docker', 'PyTest'],
    developmentPhases: [
      'Phase 1: Build document chunking & deterministic retrieval index with metadata citations.',
      'Phase 2: Implement REST API with prompt-injection boundaries and strict JSON response validation.',
      'Phase 3: Create a 25-question benchmark dataset measuring citation recall, faithfulness, and p95 latency.',
      'Phase 4: Containerize with multi-stage Dockerfile and add CI test workflow.',
    ],
    expectedDeliverables: ['Documented REST API repo', '25-case automated eval script & results table', 'Containerized setup via docker-compose'],
    testingStrategy: 'Unit tests for chunking & JSON parser, integration tests for API status codes, and regression eval thresholds on CI.',
    evaluationMetrics: ['Citation precision >= 85%', 'Schema validity = 100%', 'p95 endpoint latency < 2.5s'],
    deploymentRequirements: 'Dockerfile + docker-compose.yml with healthcheck endpoint and .env.example (zero committed secrets).',
    githubDocumentation: 'Include architecture diagram, setup steps, eval methodology, and sample failure-case analysis in README.md.',
    resumePresentation: 'Built a grounded Q&A REST service with citation verification and a 25-case automated evaluation suite achieving [X]% citation precision and [Y]ms median latency.',
  },
  {
    id: 'ml-churn-pipeline',
    targetSkills: ['python', 'machine learning', 'scikit-learn', 'pandas', 'sql', 'docker'],
    title: 'Leak-Free Customer Churn Prediction & Drift Monitoring Pipeline',
    difficulty: 'Intermediate',
    problemStatement: 'Subscription businesses lose revenue silently because naive predictive models leak future data or degrade silently after deployment.',
    whyItMatters: 'Demonstrates end-to-end ML rigor: SQL feature extraction, leak-free scikit-learn pipelines, imbalanced metric selection, and serving.',
    architecture: 'PostgreSQL/SQLite Warehouse -> SQL Feature Queries -> Scikit-learn Pipeline (Imputer + Scaler + Classifier) -> FastAPI Inference Endpoint + Drift Checker.',
    technologies: ['Python', 'SQL', 'Pandas', 'Scikit-learn', 'Machine Learning', 'FastAPI', 'Docker'],
    developmentPhases: [
      'Phase 1: Write reproducible SQL feature extraction queries with strict temporal cutoff dates.',
      'Phase 2: Benchmark dummy/logistic baselines vs gradient boosted trees using PR-AUC.',
      'Phase 3: Wrap inference inside a validated API and log feature distribution drift alerts.',
    ],
    expectedDeliverables: ['Reproducible training script & model card', 'Baseline vs final PR-AUC comparison', 'Serving API with input validation'],
    testingStrategy: 'Data-leakage unit tests asserting temporal split separation and API contract tests.',
    evaluationMetrics: ['PR-AUC lift over logistic baseline', 'Calibration error (Brier score)', 'Inference latency < 50ms'],
    deploymentRequirements: 'Containerized inference API with pinned requirements.txt/lockfile.',
    githubDocumentation: 'Model card explaining dataset assumptions, class imbalance handling, and ethical/business limits.',
    resumePresentation: 'Engineered a leak-free churn prediction pipeline in Python and SQL, improving PR-AUC by [X]% over baseline and serving predictions via FastAPI.',
  },
  {
    id: 'backend-rate-limited-service',
    targetSkills: ['node.js', 'rest apis', 'sql', 'postgresql', 'unit testing', 'docker', 'data structures & algorithms'],
    title: 'Multi-Tenant Job Queue & Rate-Limited Task API',
    difficulty: 'Intermediate',
    problemStatement: 'Unthrottled backend APIs fail under burst traffic and lack clean idempotency, ownership checks, and observability.',
    whyItMatters: 'Shows real backend engineering maturity—database indexing, sliding-window rate limiting, auth isolation, and integration tests.',
    architecture: 'Express/Fastify API -> JWT Auth & Ownership Middleware -> Token-Bucket Rate Limiter -> PostgreSQL Indexed Tables -> Background Worker.',
    technologies: ['Node.js', 'PostgreSQL', 'SQL', 'REST APIs', 'Unit Testing', 'Docker'],
    developmentPhases: [
      'Phase 1: Design normalized PostgreSQL schema with composite indexes and migrations.',
      'Phase 2: Implement JWT auth, strict Zod validation, and sliding-window rate limiter.',
      'Phase 3: Write automated integration test suite covering concurrency, auth isolation, and retries.',
    ],
    expectedDeliverables: ['Normalized schema & migration scripts', 'OpenAPI spec', 'Automated test suite passing in CI'],
    testingStrategy: 'Integration tests covering 401/403 ownership isolation, idempotency keys, and rate-limit 429 responses.',
    evaluationMetrics: ['100% pass on ownership & validation tests', 'p95 query latency < 30ms with EXPLAIN ANALYZE verification'],
    deploymentRequirements: 'Docker Compose with API + PostgreSQL + healthcheck.',
    githubDocumentation: 'API endpoint reference, database ERD, and load-test benchmark notes.',
    resumePresentation: 'Built a multi-tenant REST API with PostgreSQL indexing, sliding-window rate limiting, and automated integration tests verifying tenant isolation.',
  },
  {
    id: 'fullstack-analytics-portal',
    targetSkills: ['javascript', 'typescript', 'react', 'node.js', 'rest apis', 'sql', 'git'],
    title: 'Accessible Career/Learning Analytics Web App with Full Auth & Persistence',
    difficulty: 'Intermediate',
    problemStatement: 'Many student web apps stop at static CRUD forms without role-based auth, accessible responsive UI, or real test coverage.',
    whyItMatters: 'Demonstrates full-stack product ownership across accessible React UI, validated REST APIs, and relational persistence.',
    architecture: 'React + Tailwind SPA -> REST API with Zod Validation & JWT -> PostgreSQL/MongoDB Indexed Store.',
    technologies: ['React', 'JavaScript', 'Node.js', 'REST APIs', 'SQL', 'Unit Testing'],
    developmentPhases: [
      'Phase 1: Build authenticated REST API with schema validation and indexed data models.',
      'Phase 2: Implement responsive React UI with explicit loading, empty, error states, and keyboard accessibility.',
      'Phase 3: Add component and API integration tests plus live deployment.',
    ],
    expectedDeliverables: ['Deployed web application', 'Tested REST API', 'Accessible responsive UI'],
    testingStrategy: 'API endpoint tests + React component rendering/interaction tests.',
    evaluationMetrics: ['Zero critical accessibility contrast/landmark errors', 'All API & UI tests passing'],
    deploymentRequirements: 'Live hosted frontend + backend or reproducible Docker Compose setup.',
    githubDocumentation: 'Screenshots, environment variable guide, and API contract docs.',
    resumePresentation: 'Developed an accessible full-stack React and Node.js analytics platform with schema-validated APIs and automated integration tests.',
  },
  {
    id: 'bi-executive-warehouse',
    targetSkills: ['sql', 'power bi', 'tableau', 'excel', 'pandas', 'postgresql'],
    title: 'Star-Schema Revenue & Retention Analytics Warehouse + BI Dashboard',
    difficulty: 'Intermediate',
    problemStatement: 'Raw transactional exports produce conflicting KPI definitions across finance and product teams.',
    whyItMatters: 'Proves dimensional modeling fluency, SQL window-function mastery, and executive metric storytelling.',
    architecture: 'Raw CSV/Operational Tables -> SQL/Python Cleaning & Star Schema (Fact/Dim Tables) -> Power BI/Tableau Dashboard + KPI Glossary.',
    technologies: ['SQL', 'PostgreSQL', 'Python', 'Pandas', 'Power BI', 'Tableau'],
    developmentPhases: [
      'Phase 1: Clean raw data and model fact_orders, dim_users, and dim_dates star schema.',
      'Phase 2: Write cohort retention, LTV, and funnel SQL queries using CTEs and window functions.',
      'Phase 3: Build interactive BI dashboard with drill-downs and documented KPI definitions.',
    ],
    expectedDeliverables: ['SQL transformation scripts', 'Interactive BI dashboard file/screenshots', 'Data dictionary & executive summary'],
    testingStrategy: 'Automated SQL reconciliation checks verifying row counts and metric totals match raw sources.',
    evaluationMetrics: ['0% discrepancy between raw revenue totals and dashboard KPIs', 'Query runtime < 1s'],
    deploymentRequirements: 'Reproducible local SQL setup or published BI link.',
    githubDocumentation: 'Star-schema diagram, KPI formulas, and 3 actionable business insights.',
    resumePresentation: 'Modeled a star-schema analytics database in SQL and built an interactive Power BI/Tableau cohort retention dashboard with automated data-reconciliation checks.',
  },
  {
    id: 'cloud-iac-ci-platform',
    targetSkills: ['aws', 'docker', 'kubernetes', 'terraform', 'ci/cd', 'linux'],
    title: 'Infrastructure-as-Code Containerized Service with Automated CI/CD & Observability',
    difficulty: 'Advanced',
    problemStatement: 'Manual cloud console deployments cause configuration drift, insecure IAM permissions, and brittle rollbacks.',
    whyItMatters: 'Demonstrates practical cloud/MLOps discipline—reproducible Terraform modules, hardened containers, and CI/CD gates.',
    architecture: 'GitHub Actions CI (Lint + Test + Container Scan) -> Terraform IaC (VPC, Least-Privilege IAM, Registry) -> Containerized Runtime + Healthchecks.',
    technologies: ['Docker', 'Terraform', 'AWS', 'CI/CD', 'Linux', 'Kubernetes'],
    developmentPhases: [
      'Phase 1: Harden multi-stage Dockerfile (non-root user, healthcheck, minimal base image).',
      'Phase 2: Write modular Terraform templates with least-privilege IAM policies and state locking.',
      'Phase 3: Configure GitHub Actions pipeline running tests, image scan, and plan validation.',
    ],
    expectedDeliverables: ['Terraform modules', 'Hardened Dockerfile', 'CI/CD workflow YAML + architecture diagram'],
    testingStrategy: '`terraform validate`, container smoke test, and automated CI security/lint checks.',
    evaluationMetrics: ['Reproducible cold provision/destroy cycle', 'Zero high-severity secrets or root container issues'],
    deploymentRequirements: 'Reproducible locally via LocalStack/Docker or cloud sandbox.',
    githubDocumentation: 'Architecture diagram, IAM security rationale, and rollback runbook.',
    resumePresentation: 'Automated containerized service provisioning using modular Terraform and GitHub Actions CI/CD with least-privilege IAM and healthcheck monitoring.',
  },
];

/**
 * Recommends 3 projects specifically targeting the user's highest-priority competency gaps.
 */
export const recommendGapClosingProjects = (dna, competencyRecords = [], targetCareer, jdFrequencies = {}) => {
  const roles = CAREER_ROLES_SEED;
  const targetRole =
    roles.find((r) => r.title.toLowerCase() === String(targetCareer || dna?.careerGoal || '').toLowerCase() || r.slug === canonicalizeSkill(targetCareer || '')) ||
    roles[0];

  const gapMatrix = computeSkillGapMatrix(dna, competencyRecords, targetRole, jdFrequencies);
  const gapKeys = new Set(gapMatrix.matrix.filter((m) => m.gap > 0).map((m) => m.canonicalKey));
  const priorityMap = new Map(gapMatrix.matrix.map((m) => [m.canonicalKey, m.priorityScore]));
  const roleKeys = new Set([
    ...targetRole.coreCompetencies.map((c) => c.canonicalKey),
    ...targetRole.supportingCompetencies.map((c) => c.canonicalKey),
  ]);

  const scored = PROJECT_BLUEPRINTS.map((bp) => {
    let relevanceScore = 0;
    const gapsClosed = [];
    for (const sk of bp.targetSkills) {
      if (gapKeys.has(sk)) {
        relevanceScore += (priorityMap.get(sk) || 25);
        const matchedRow = gapMatrix.matrix.find((m) => m.canonicalKey === sk);
        if (matchedRow) {
          gapsClosed.push({
            skillName: matchedRow.skillName,
            currentLevel: matchedRow.currentLevel,
            targetLevel: matchedRow.targetLevel,
          });
        }
      } else if (roleKeys.has(sk)) {
        relevanceScore += 10;
      }
    }

    return {
      ...bp,
      targetRole: targetRole.title,
      relevanceScore,
      requiredCompetencies: gapsClosed.length > 0
        ? gapsClosed
        : bp.targetSkills.slice(0, 4).map((sk) => ({ skillName: sk, currentLevel: 0, targetLevel: 3 })),
    };
  }).sort((a, b) => b.relevanceScore - a.relevanceScore);

  return scored.slice(0, 3);
};

/**
 * Evaluates a submitted project across 8 engineering dimensions (0-10 each, total 0-100).
 * Never awards proficiency merely because a project title contains a skill name.
 */
export const evaluateProjectSubmission = ({
  title = '',
  problemStatement = '',
  architectureNotes = '',
  technologies = [],
  githubUrl = '',
  liveUrl = '',
  testingNotes = '',
  documentationNotes = '',
  measurableResults = '',
}) => {
  const cleanTitle = String(title).trim();
  const probLen = String(problemStatement).trim().length;
  const archLen = String(architectureNotes).trim().length;
  const testLen = String(testingNotes).trim().length;
  const docLen = String(documentationNotes).trim().length;
  const metricsLen = String(measurableResults).trim().length;
  const hasDigitsInMetrics = /\d/.test(measurableResults);
  const hasValidRepo = /^https?:\/\/.+/i.test(githubUrl.trim());
  const hasValidLive = /^https?:\/\/.+/i.test(liveUrl.trim());

  const rubric = {
    technicalComplexity: Math.min(10, 3 + Math.min(4, technologies.length) + (archLen >= 80 ? 3 : archLen >= 30 ? 1 : 0)),
    problemSolving: probLen >= 80 ? 9 : probLen >= 40 ? 6 : probLen >= 15 ? 3 : 1,
    codeQuality: hasValidRepo ? (testLen >= 25 ? 8 : 6) : 2,
    architecture: archLen >= 100 ? 9 : archLen >= 45 ? 6 : archLen > 0 ? 3 : 1,
    testing: testLen >= 60 ? 9 : testLen >= 25 ? 6 : testLen > 0 ? 3 : 0,
    documentation: (hasValidRepo ? 3 : 0) + (docLen >= 60 ? 6 : docLen >= 20 ? 3 : 1),
    deployment: hasValidLive ? 9 : /docker|compose|ci|deploy/i.test(`${architectureNotes} ${documentationNotes}`) ? 5 : 1,
    measurableResults: metricsLen >= 30 && hasDigitsInMetrics ? 9 : metricsLen >= 15 ? 5 : 1,
  };

  const sumOutOf80 = Object.values(rubric).reduce((a, b) => a + b, 0);
  const overallScore = Math.round((sumOutOf80 / 80) * 100);

  const strengths = [];
  const gaps = [];
  if (rubric.problemSolving >= 6) strengths.push('Clear problem statement and motivation.');
  else gaps.push('Strengthen the problem statement with concrete user/system pain points.');

  if (rubric.architecture >= 6) strengths.push('Architecture and component boundaries are described.');
  else gaps.push('Document system architecture, data flow, and trade-offs.');

  if (rubric.testing >= 6) strengths.push('Includes concrete testing strategy.');
  else gaps.push('Add unit/integration tests and describe coverage.');

  if (rubric.measurableResults >= 6) strengths.push('Reports measurable quantitative results.');
  else gaps.push('Add measurable evaluation metrics (latency, accuracy, throughput, error rate).');

  if (rubric.deployment >= 5) strengths.push('Covers deployment or containerized reproducibility.');
  else gaps.push('Add containerization (Dockerfile/Compose) or live deployment.');

  if (!hasValidRepo) {
    gaps.push('Provide a verifiable GitHub/repository URL.');
  }

  return {
    title: cleanTitle,
    overallScore,
    rubric,
    verificationStatus: overallScore >= 65 && hasValidRepo ? 'evaluated' : 'unverified',
    strengths,
    gaps,
    integrityNote:
      'Evaluation is based on verifiable engineering artifacts (repository link, architecture, testing, deployment, and metrics). Skill proficiency levels are never increased solely from skill keywords in a project title.',
  };
};
