# CareerPilot AI – Intelligent Career Guidance Platform

An AI-powered career guidance platform designed to help students, fresh graduates, working professionals, and career switchers discover suitable career paths, identify skill gaps, and build personalized learning roadmaps.

## Overview

CareerPilot AI provides personalized career guidance through an interactive platform that combines user profiling, AI-powered recommendations, skill assessment, and career readiness tracking.

The platform aims to help users understand their current competencies, identify areas for improvement, and make informed career decisions through structured learning and assessment.

## Key Features

### 1. Career DNA – Personalized User Profiling
- Supports multiple user personas:
  - College Students
  - Recent Graduates / Freshers
  - Working Professionals
  - Career Switchers
  - Self-Taught Learners
- Collects relevant educational, professional, and skill-related information.
- Builds a personalized career profile.

### 2. AI-Powered Career Guidance
- Provides AI-assisted career recommendations.
- Helps users explore career paths aligned with their interests and skills.
- Offers personalized career-related guidance through an AI chatbot.

### 3. Skill Gap Analysis
- Identifies the difference between current and target skill levels.
- Organizes skills based on proficiency and priority.
- Helps users identify critical areas for improvement.

### 4. Skill Verification and Assessment
Provides dedicated assessment experiences:

- **Quiz:** Tests technical knowledge through objective and scenario-based questions.
- **Concept:** Helps users learn concepts through structured explanations and knowledge checks.
- **Code:** Provides coding challenges to evaluate practical programming skills.

### 5. Career Readiness Dashboard
- Displays career readiness indicators.
- Tracks skill proficiency and career alignment.
- Helps users monitor their progress and improvement areas.

### 6. Assessment History and Reports
- Maintains assessment records.
- Tracks assessment performance.
- Provides access to individual assessment reports.

### 7. Personalized Learning Roadmap
- Helps users plan skill development.
- Organizes learning activities based on identified skill gaps.
- Supports continuous progress tracking.

## Tech Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, Vite |
| Styling | CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB |
| AI Integration | Google Gemini API |
| API Communication | REST APIs |
| Development Tools | VS Code, MongoDB Compass, Git, GitHub |

## Project Structure

```text
CareerPilot-AI/
│
├── client/
│   ├── public/
│   └── src/
│       ├── assets/
│       ├── components/
│       ├── pages/
│       ├── services/
│       ├── hooks/
│       ├── context/
│       ├── App.jsx
│       └── main.jsx
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── middleware/
│   │   ├── services/
│   │   └── server.js
│   │
│   ├── .env.example
│   └── package.json
│
├── .gitignore
└── README.md
```

*Note: Update the folder structure if your actual implementation differs.*

## Installation and Setup

### Prerequisites

Make sure the following are installed:

- Node.js
- npm
- MongoDB Community Server
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/CareerPilot-AI.git
cd CareerPilot-AI
```

### 2. Backend Setup

```bash
cd server
npm install
```

Create a `.env` file inside the `server` directory and configure:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/careerpilot
GEMINI_API_KEY=your_gemini_api_key
```

Add any other environment variables required by your implementation.

Start the backend:

```bash
npm run dev
```

The backend should run at:

```text
http://localhost:5000
```

### 3. Frontend Setup

Open another terminal:

```bash
cd client
npm install
npm run dev
```

Open the application in your browser:

```text
http://localhost:5173
```

### 4. Database Setup

1. Start your local MongoDB server.
2. Open MongoDB Compass.
3. Connect using:

```text
mongodb://127.0.0.1:27017
```

4. The application uses the `careerpilot` database configured in the backend environment variables.

## Environment Variables

Never commit your actual `.env` file or API keys to GitHub.

Use `.env.example` to document the required configuration:

```env
PORT=5000
MONGO_URI=
GEMINI_API_KEY=
```

## Application Workflow

1. User registers or accesses the platform.
2. User completes the Career DNA onboarding process.
3. The platform builds a personalized career profile.
4. User explores AI-assisted career recommendations.
5. The skill-gap analysis identifies improvement areas.
6. User completes Quiz, Concept, or Code assessments.
7. Assessment results contribute to competency tracking.
8. User monitors career readiness and learning progress.

## Project Objectives

- Make career guidance more personalized and accessible.
- Help users identify relevant technical skill gaps.
- Encourage evidence-based skill assessment.
- Provide structured learning and career development paths.
- Track progress toward career goals.

## Future Enhancements

- Integration with additional AI models.
- More comprehensive coding assessments.
- Advanced skill verification and competency scoring.
- Resume analysis and job description matching.
- Job recommendation and application tracking.
- Exportable career readiness reports.
- Integration with external learning platforms.

