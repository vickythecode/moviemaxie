# MERN Movie Application (RBAC)

This project follows the assignment requirements:
- React (Material UI) frontend
- Node/Express backend
- MongoDB database
- JWT authentication + Role Based Access Control (admin only create/update/delete)
- Lazy insertion of IMDb Top 250 via a **MongoDB-based distributed job queue** (no Redis / no Docker)

## Folder structure
- `backend/` (Express + MongoDB + worker)
- `frontend/` (React + MUI)

## 1) Backend setup

### Install
```bash
cd backend
cp .env.example .env
npm i
```

### Start API
```bash
npm run dev
```

API: http://localhost:5000/api/health

### Start Worker (required for IMDb bootstrap)
Open another terminal:
```bash
cd backend
npm run worker
```

### Create an Admin
```bash
cd backend
npm run seed:admin
```

Admin credentials come from `backend/.env`.

## 2) Frontend setup
```bash
cd frontend
cp .env.example .env
npm i
npm run dev
```

Frontend: http://localhost:5173

## Notes
- When the database is empty, `GET /api/movies` enqueues a bootstrap job and returns HTTP 202 with bootstrap status.
- Run the worker to process the bootstrap job and insert movies into MongoDB.
