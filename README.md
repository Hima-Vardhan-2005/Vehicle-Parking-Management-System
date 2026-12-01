# Smart Vehicle Parking Management System

Full-stack application built with **React (Vite)** on the frontend and **FastAPI + SQLAlchemy** on the backend.

---

## Project Structure

```
Vehicle Parking Managemnet System/
├── backend/                        # FastAPI REST API & SQLAlchemy Database
│   ├── main.py                     # FastAPI app entrypoint & CORS configuration
│   ├── config.py                   # App & database settings
│   ├── database.py                 # SQLAlchemy engine, session maker & get_db dependency
│   ├── models.py                   # SQLAlchemy declarative models (User, etc.)
│   ├── schemas.py                  # Pydantic schemas for request validation & response serialization
│   ├── requirements.txt            # Python dependencies (FastAPI, Uvicorn, SQLAlchemy, Pydantic)
│   ├── parking_system.db           # SQLite database
│   └── routes/
│       └── auth.py                 # FastAPI APIRouter for /api/auth/register & /api/auth/login
│
└── frontend/                       # React (Vite) Single Page Application
    ├── src/
    │   ├── App.jsx                 # Routing / screen container
    │   ├── index.css               # Design system & dark glassmorphic styling
    │   ├── pages/                  # Scalable pages directory
    │   │   ├── login/
    │   │   │   └── LoginPage.jsx
    │   │   └── register/
    │   │       └── RegisterPage.jsx
    │   └── services/
    │       └── authService.js      # API client for FastAPI endpoints
    └── package.json
```

---

## How to Run

### 1. Start the FastAPI Backend
In a terminal:
```bash
cd backend
python main.py
```
*Or using uvicorn directly:*
```bash
uvicorn main:app --reload --port 5000
```
> - API runs on: `http://localhost:5000`
> - Interactive OpenAPI docs (Swagger UI): `http://localhost:5000/docs`
> - Alternative docs (Redoc): `http://localhost:5000/redoc`

### 2. Start the React Frontend
In a separate terminal:
```bash
cd frontend
npm run dev
```
> Open your browser to `http://localhost:5173`.
