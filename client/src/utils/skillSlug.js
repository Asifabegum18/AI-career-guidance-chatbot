export const toSkillSlug = (name = '') =>
  String(name)
    .trim()
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const SLUG_TO_DISPLAY = {
  python: 'Python',
  sql: 'SQL',
  javascript: 'JavaScript',
  react: 'React',
  'rest-apis': 'REST APIs',
  'machine-learning': 'Machine Learning',
  'large-language-models': 'Large Language Models',
  llms: 'Large Language Models',
  'data-structures-and-algorithms': 'Data Structures & Algorithms',
  dsa: 'Data Structures & Algorithms',
};

export const resolveSkillFromMatrixOrSlug = (skillId = '', matrix = []) => {
  const targetSlug = toSkillSlug(skillId);
  const foundRow = (matrix || []).find(
    (r) => toSkillSlug(r.skillName) === targetSlug || toSkillSlug(r.canonicalKey) === targetSlug
  );
  if (foundRow) return foundRow;

  const fallbackName = SLUG_TO_DISPLAY[targetSlug]
    || targetSlug
      .split('-')
      .filter(Boolean)
      .map((part) => (part === 'and' ? '&' : part.charAt(0).toUpperCase() + part.slice(1)))
      .join(' ');

  return {
    skillName: fallbackName,
    canonicalKey: fallbackName.toLowerCase(),
    currentLevel: 0,
    verifiedLevel: null,
    selfReportedLevel: 0,
    targetLevel: 3,
    gap: 3,
    confidence: 'none',
  };
};
