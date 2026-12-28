<div align="center">

# Intervista AI

### AI-Powered Interview Preparation Platform

[![React](https://img.shields.io/badge/Frontend-React%2019-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Build-Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Node.js](https://img.shields.io/badge/Backend-Node.js%2024-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/API-Express%205-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)

**[Live Demo](https://intervista-ai.vercel.app/) · [GitHub Repository](https://github.com/zaid786-collab/Intervista-AI)**

</div>

---

## About the Project

**Intervista AI** is my personal semester project, developed as part of my B.Tech Computer Science and Engineering coursework. It is an AI-powered interview preparation platform designed to help students and job seekers practise technical and behavioural interviews, assess their preparation, and identify areas for improvement.

The project gave me practical experience in designing and developing a full-stack application, integrating frontend and backend services, working with databases, and deploying a web application.

## Student Details

| Detail | Information |
|---|---|
| **Student Name** | Mohammad Zaid Khan |
| **Roll Number** | 2500320100718 |
| **Course** | B.Tech – Computer Science and Engineering |
| **Project Type** | Personal Semester Project |
| **Project Name** | Intervista AI |
| **Live Deployment** | [https://intervista-ai.vercel.app/](https://intervista-ai.vercel.app/) |

## Key Features

- **AI Interview Preparation:** Practise technical and behavioural interview questions.
- **Interactive Interview Experience:** Work through structured interview sessions.
- **Resume Analysis:** Review resume-related insights to support interview preparation.
- **Performance Tracking:** View interview performance and identify areas that need improvement.
- **Authentication:** User account and session management.
- **Responsive Interface:** Access the platform through a modern web interface.

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, JavaScript, Vite, HTML, CSS |
| **Backend** | Node.js 24, Express 5, JavaScript |
| **Database** | SQLite (`node:sqlite`), PostgreSQL (`pg`) |
| **Deployment** | Vercel (Frontend) |
| **Development Tools** | Git, GitHub, Docker |

## System Overview

The application uses a frontend-backend architecture. The React frontend provides the user interface and communicates with the Node.js / Express backend through REST API endpoints. The backend handles application logic, data operations, and integration with the AI functionality, supporting both SQLite (`node:sqlite`) and PostgreSQL (`pg`).

## Project Structure

```text
Intervista-AI/
├── frontend/          # React + Vite application
│   ├── public/
│   └── src/
├── Backend/           # Node.js / Express backend
│   ├── server.js
│   └── src/
├── assets/            # Project images and visual assets
├── package.json
└── README.md
```

## Run Locally

### Prerequisites

- Node.js 22.13+ (24 recommended) and npm
- Git

### 1. Clone the repository

```bash
git clone https://github.com/zaid786-collab/Intervista-AI.git
cd Intervista-AI
```

### 2. Install frontend dependencies

```bash
cd frontend
npm install
```

### 3. Set up the backend

Open a new terminal:

```bash
cd Backend
npm install
```

Configure the environment variables required by the backend in a `.env` file (see `Backend/.env.example`). Add your own API keys and credentials where applicable; do not commit secrets to GitHub.

### 4. Start the application

From the repository root, run both frontend and backend together:

```bash
npm run dev:all
```

Or run them separately:

```bash
# Frontend
npm run dev

# Backend (http://localhost:8000)
npm run backend
```

## Learning Outcomes

Through this project, I gained hands-on experience with:

- Building a full-stack JavaScript application using React and Node.js / Express.
- Designing and consuming REST APIs.
- Managing application data using SQLite (`node:sqlite`) and PostgreSQL (`pg`).
- Implementing authentication and application workflows.
- Integrating AI-powered functionality into a web application.
- Using Git and GitHub for version control.
- Deploying and maintaining a live web application.

## Project Links

- **Live Application:** https://intervista-ai.vercel.app/
- **GitHub Repository:** https://github.com/zaid786-collab/Intervista-AI

---

<div align="center">

Developed by **Mohammad Zaid Khan**  
Roll No. **2500320100718**  
*Personal Semester Project · B.Tech CSE*

</div>
