export const getResumePrompt = (resumeText) => {
  return `Analyze the following resume text and provide a structured JSON analysis.
Resume Content:
"""
${resumeText}
"""

You must return a raw JSON object (no wrappers, no markdown formatting other than valid JSON).
The JSON object must contain the following keys exactly:
{
  "score": 75, // integer 0-100
  "categories": {
    "atsCompatibility": 80, // integer 0-100
    "skills": 70,
    "experience": 75,
    "projects": 60,
    "education": 90,
    "formatting": 80,
    "impact": 70
  },
  "recommendations": {
    "weakBulletPoints": ["Example of weak bullet point and why", "Another one"],
    "missingKeywords": ["Keyword1", "Keyword2"],
    "skillGaps": ["Skill gap 1", "Skill gap 2"],
    "improvementSuggestions": ["Suggestions for impact/formatting"]
  }
}
Provide honest, constructive suggestions. Never fabricate experience. Just return the JSON object.`;
};
