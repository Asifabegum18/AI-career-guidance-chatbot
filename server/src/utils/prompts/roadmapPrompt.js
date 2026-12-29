export const getRoadmapPrompt = (targetCareer, currentSkillLevel, availableHours, duration) => {
  return `Generate a detailed, structured learning roadmap for becoming a "${targetCareer}".
Current user details:
- Current Skill Level: ${currentSkillLevel}
- Available Hours/Week: ${availableHours} hours
- Target Duration: ${duration}

You must return a JSON array of milestones. Each milestone must represent a step/month or target block of weeks.
Do not output markdown code blocks other than a raw JSON array. The JSON schema must strictly match:
[
  {
    "topic": "Month/Phase Topic (e.g. Month 1: Python & Statistics)",
    "learningObjectives": ["Objective 1", "Objective 2"],
    "recommendedPractice": "Practical exercises details",
    "project": "Recommended hands-on mini project with description",
    "estimatedTime": "Estimated hours/weeks"
  }
]

Provide 4 to 8 milestones based on the duration. Make the goals highly realistic and practical. No filler text or wrappers, just output the JSON array.`;
};
