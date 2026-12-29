export const getSkillGapPrompt = (currentSkills, targetCareer) => {
  return `Perform a detailed skill gap analysis between the user's current skills and the target career.
Current Skills: ${currentSkills.join(', ') || 'None listed'}
Target Career: ${targetCareer}

You must return a structured JSON response (no markdown blocks or wrappers) matching the following:
{
  "skillsAnalysis": [
    {
      "name": "Skill Name",
      "status": "Strong" // "Strong", "Developing", or "Missing"
      "priority": "High" // "High", "Medium", or "Low"
    }
  ],
  "learningRecommendations": [
    "Actionable recommendation 1",
    "Actionable recommendation 2"
  ]
}
Ensure the list includes both strong skills from the user's list that match, and critical missing/developing technical skills for a ${targetCareer}. Just output the JSON.`;
};

export const getCareerDiscoveryPrompt = (profile) => {
  return `Based on the user's profile, recommend 3 suitable career paths.
User Details:
- Education: ${profile.education ? `${profile.education.degree} in ${profile.education.department}` : 'None'}
- Current Skills: ${profile.skills.join(', ')}
- Interests: ${profile.interests.join(', ')}
- Experience Level: ${profile.experienceLevel}

You must return a structured JSON response (no markdown blocks or wrappers) matching the following array format:
[
  {
    "careerName": "Career Title",
    "whyItFits": "Brief explanation of why it suits their education, interests, or skills.",
    "requiredSkills": ["Skill 1", "Skill 2"],
    "currentSkillMatch": 80, // percentage of required skills they have
    "missingSkills": ["Missing Skill 1", "Missing Skill 2"],
    "difficulty": "Easy" // "Easy", "Medium", "Hard", "Very Hard"
    "typicalResponsibilities": ["Responsibility 1", "Responsibility 2"]
  }
]
Recommend highly relevant roles. Just output the JSON.`;
};
