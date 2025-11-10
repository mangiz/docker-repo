# Job Swipe Application

A simple Tinder-style experience for discovering engineering roles. The project is split into an Express backend that serves mock job data and records swipe decisions, and a Vite + React frontend that provides the interactive swipe UI.

## Project Structure

```
backend/   Express API with mock job listings and swipe state
frontend/  React client built with Vite
```

## Prerequisites

- Node.js 18+ and npm

## Backend Setup

```bash
cd backend
npm install
npm run dev
```

The server listens on `http://localhost:4000` by default. Override with a custom port if needed:

```bash
PORT=5000 npm run start
```

## Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The app expects the backend at `http://localhost:4000`. When using a different backend origin, define it via Vite config:

```bash
VITE_API_BASE_URL=http://localhost:5000 npm run dev
```

For a production bundle run `npm run build`.

## API Overview

| Method | Endpoint             | Description                                   |
| ------ | -------------------- | --------------------------------------------- |
| GET    | `/api/jobs`          | Fetch unseen jobs (`?limit=` optional)        |
| GET    | `/api/jobs/all`      | Fetch all jobs with their swipe status        |
| POST   | `/api/swipes`        | Record a swipe (`{ jobId, direction }`)       |
| GET    | `/api/swipes`        | Retrieve liked and disliked job summaries     |
| DELETE | `/api/swipes/:jobId` | Remove a single swipe                         |
| DELETE | `/api/swipes`        | Clear all recorded swipes                     |

All data is stored in-memory and resets when the backend restarts.

## Development Notes

- The frontend fetches jobs five at a time and automatically refreshes when the queue is low.
- The backend response includes swipe summaries so the UI can keep liked and skipped lists in sync.
- Because the API uses in-memory storage, the app is meant for demos and can be extended with a real database later.