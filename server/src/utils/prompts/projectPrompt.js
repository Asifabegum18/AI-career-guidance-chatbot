export const getProjectPrompt = (careerTarget, skills, skillGaps) => {
  return `Recommend 3 highly practical resume-worthy projects tailored to the user's career path.
Target Career: ${careerTarget}
Current Skills: ${skills.join(', ') || 'None'}
Skill Gaps: ${skillGaps.join(', ') || 'None'}

Return a structured JSON array (no markdown code blocks or wrappers):
[
  {
    "title": "Project Title",
    "problemStatement": "Detailed description of the problem this project solves.",
    "whyItMatters": "Why this is valuable to put on a resume / build.",
    "technologies": ["Tech 1", "Tech 2"],
    "difficulty": "Intermediate", // "Beginner", "Intermediate", "Advanced"
    "skillsDeveloped": ["Skill 1", "Skill 2"],
    "expectedOutcome": "What the completed application / dashboard / model should do."
  }
]
Output only the JSON.`;
};
