# CIVICCONNECT – Your City. Your Voice.

**CivicConnect** is an AI-powered civic issue reporting and management platform designed to connect citizens with local authorities. It enables people to report public infrastructure problems, track complaint progress, and contribute towards building cleaner, safer and better-managed communities.

The platform provides an interactive map, real-time issue tracking, AI-powered assistance and an administrative dashboard to simplify civic issue management.

## Project Overview

Many communities face problems such as damaged roads, garbage accumulation, broken streetlights, water leakage and drainage issues. Reporting these problems and tracking their resolution can often be difficult.

CivicConnect provides a centralized digital platform where citizens can report these issues, monitor their status and stay informed about updates.

## Features

### 1. Citizen Dashboard
- View submitted complaints.
- Track pending and resolved issues.
- Monitor recent activities.
- Receive notifications and updates.

### 2. Report an Issue
- Submit civic complaints with descriptions.
- Upload photographs as evidence.
- Select issue categories.
- Provide issue locations.
- Generate unique complaint IDs.

### 3. Interactive Issue Map
- View reported issues on an interactive map.
- Explore issues based on location.
- Filter reports by category and status.
- View detailed information about reported issues.

### 4. Issue Tracking
- Track complaints from submission to resolution.
- View complaint status updates.
- Monitor the progress timeline.
- Access previous reports.

### 5. Admin Dashboard
- View and manage reported issues.
- Update complaint statuses.
- Assign complaints to departments.
- Monitor issue statistics.
- View analytics and reports.

### 6. AI-Powered Features
- Suggest complaint categories using AI.
- Improve complaint descriptions.
- Identify potentially duplicate reports.
- Generate complaint summaries.
- Provide assistance through an AI chatbot.

## Technologies Used

| Technology | Purpose |
|---|---|
| React.js | Frontend development |
| TypeScript | Type-safe development |
| Tailwind CSS | Styling and responsive design |
| Framer Motion | Animations and transitions |
| Lucide React | Icons |
| Recharts | Data visualization |
| Leaflet | Interactive maps |
| OpenStreetMap | Map data |
| Supabase | Database and authentication |
| Google Gemini API | AI-powered features |
| Git & GitHub | Version control |

*Only retain technologies that are actually implemented in your project.*

##  Project Structure

```text
CivicConnect/
│
├── public/
│
├── src/
│   ├── components/
│   │   ├── Navbar.tsx
│   │   ├── Sidebar.tsx
│   │   ├── IssueCard.tsx
│   │   └── MapView.tsx
│   │
│   ├── pages/
│   │   ├── Home.tsx
│   │   ├── Login.tsx
│   │   ├── Register.tsx
│   │   ├── Dashboard.tsx
│   │   ├── ReportIssue.tsx
│   │   ├── ExploreIssues.tsx
│   │   └── AdminDashboard.tsx
│   │
│   ├── services/
│   ├── hooks/
│   ├── assets/
│   ├── App.tsx
│   └── main.tsx
│
├── .env.example
├── package.json
├── index.html
└── README.md
```

*The structure above is an example. Update it to match your actual generated project.*

## ⚙️ Installation and Execution

Follow these steps to run CivicConnect locally.

### Prerequisites

- Node.js
- npm
- Git

### Step 1: Clone the repository

```bash
https://github.com/adithiajay06/CivicConnect
```

### Step 2: Navigate to the project directory

```bash
cd CivicConnect
```

### Step 3: Install dependencies

```bash
npm install
```

### Step 4: Configure environment variables

Create a `.env` file in the root directory and add the required API credentials.

```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
GEMINI_API_KEY=your_gemini_api_key
```

Keep secret API credentials on the server side. Never expose private keys in frontend code or upload your `.env` file to GitHub.

### Step 5: Start the development server

```bash
npm run dev
```

Open the local URL displayed in your terminal (usually http://localhost:5173).

## 🔮 Future Enhancements

- Mobile application for easier access.
- Multilingual support for regional languages.
- Advanced AI-based issue classification.
- Integration with municipal complaint systems.
- Automated notifications for complaint updates.
- Geographic analytics for identifying frequently reported areas.

##  Project Objective

The main objective of CivicConnect is to encourage citizen participation, improve communication between communities and authorities, and make civic issue reporting more accessible and transparent through technology.

## Developed By

**Adithi A.**

Computer Science and Engineering – Artificial Intelligence and Machine Learning

Academic Project

##  License

This project is developed for academic and educational purposes.
