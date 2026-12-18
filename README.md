# LearnSync AI – Personalized AI-Powered Learning Platform

## Project Overview

LearnSync AI is an AI-powered personalized learning platform designed to make learning more structured, adaptive, and effective.

Users can upload their study materials, extract important topics, generate personalized study roadmaps, learn concepts, practice quizzes, monitor their progress, and interact with an AI Study Assistant.

## Problem Statement

Traditional learning methods often provide:
- No structured learning roadmap.
- The same learning approach for everyone.
- Difficulty identifying knowledge gaps.
- Limited personalized practice and feedback.

## Key Features

- **Document Upload:** Upload PDF and DOCX study materials.
- **Knowledge Hub:** Extract and organize topics from uploaded documents.
- **Personalized Roadmap:** Generate structured study plans.
- **Learn:** Study topics with AI-assisted learning content.
- **Practice & Quiz:** Generate quizzes and evaluate answers.
- **Progress Tracking:** Monitor completed topics, quiz scores, and learning activity.
- **AI Study Assistant:** Ask questions about uploaded study materials.
- **Chat History:** Retain AI assistant conversations.

## Technologies Used

### Frontend
- React.js
- JavaScript
- HTML5
- CSS3
- Vite

### Backend
- Python
- FastAPI
- REST API

### AI Integration
- Google Gemini API

### Data and Storage
- JSON-based local storage
- Browser Local Storage

## Project Structure

```text
LearnSync AI/
│
├── frontend/
│   ├── src/
│   ├── public/
│   └── README.md
│
├── backend/
│   ├── main.py
│   ├── .env
│   └── README.md
│
├── .gitignore
└── README.md
```

## Installation and Execution

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd "LearnSync AI"
```

### 2. Start the Backend

Open a terminal:

```bash
cd backend
python -m uvicorn main:app --reload
```

Backend URL: http://127.0.0.1:8000

API Documentation: http://127.0.0.1:8000/docs

### 3. Start the Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend URL: http://localhost:5173

Configure your Gemini API key in the backend environment file before using AI-powered features. Never commit API keys to GitHub.

## Application Workflow

1. Upload study materials.
2. Extract and explore topics.
3. Generate a personalized learning roadmap.
4. Learn topics individually.
5. Practice through AI-generated quizzes.
6. Track learning progress.
7. Ask questions using the AI Study Assistant.

## Project Objective

The objective of LearnSync AI is to provide a personalized learning experience that helps students organize study materials, understand concepts, practice effectively, and monitor their learning progress.

## Future Enhancements

- Multi-user authentication and cloud-based storage.
- Advanced learning analytics.
- Improved adaptive recommendations.
- Real-time AI voice interaction.
- Enhanced assessment and mastery prediction.

## Author

B.Tech – Artificial Intelligence and Data Science

LearnSync AI – Academic Mini Project