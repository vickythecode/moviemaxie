MERN Movie Application (RBAC)

A MERN Stack Movie Application built as per the assignment requirements with JWT authentication, Role-Based Access Control, and IMDb Top 250 movies using lazy insertion.

Tech Stack

Frontend: React.js, Material UI

Backend: Node.js, Express.js

Database: MongoDB

Authentication: JWT

Authorization: Role-Based Access Control (Admin/User)

Queue: MongoDB-based background worker 

Features
User

View movie list

Search movies by title or description

Sort movies by:

Rating

Title

Release Date

Duration

Pagination

Movie details page

Admin

Login with admin role

Add new movies

Edit existing movies

Delete movies

Search movies in admin dashboard

Trigger IMDb Top 250 bootstrap

Authentication & RBAC

JWT-based login and register

Protected admin routes (frontend & backend)

Only admins can create, update, or delete movies

Lazy IMDb Data Insertion

IMDb Top 250 movies are inserted only when required

Background worker processes movie insertion

MongoDB used for job tracking 

Project Structure
backend/   → Express API, MongoDB, worker
frontend/  → React + Material UI

Backend Setup
cd backend
cp .env.example .env
npm install
npm run dev


Backend API:

http://localhost:5000/api

Start Worker (required for IMDb data)
npm run worker

Create Admin User
npm run seed:admin


(Admin credentials are read from .env)

Frontend Setup
cd frontend
cp .env.example .env
npm install
npm run dev


Frontend:

http://localhost:5173
