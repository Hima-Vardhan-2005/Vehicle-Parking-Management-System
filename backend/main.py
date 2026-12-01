from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import init_db
from routes.auth import router as auth_router
from routes.parking import router as parking_router
import uvicorn
import os

# Create database tables, apply lightweight migrations, and ensure admin user exists
init_db()

app = FastAPI(
    title="Smart Vehicle Parking Management System API",
    description="FastAPI + SQLAlchemy backend for vehicle parking operations",
    version="1.0.0"
)

# Enable CORS for frontend applications
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers
app.include_router(auth_router)
app.include_router(parking_router)

@app.get("/api/health")
def health_check():
    return {
        "status": "online",
        "framework": "FastAPI",
        "system": "Smart Vehicle Parking Management System"
    }

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)
