from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from database import initialize_database
from routes.registration import router as registration_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    initialize_database()
    yield


app = FastAPI(
    title="ShareWay API",
    description="Backend API for ShareWay shared transportation platform",
    version="1.0.0",
    lifespan=lifespan
)

# Allow the React frontend to communicate with FastAPI
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Registration API
app.include_router(registration_router)

from database import client, db
from routes.passenger_requests import router as passenger_router
from routes.driver_journey import router as driver_router

app = FastAPI(
    title="ShareWay API",
    description = "Intelligence Shared Commute Network1",
    version = "1.0"
)

app.include_router(passenger_router)

@app.get("/")
def home():
    return {
        "message": "Welcome to ShareWay API"
    }
  
@app.get("/health")
def health():
    return {
        "status": "healthy"
    }
def health_check():
    return{
        "status": "running"
    }

@app.get("/database-health")
def database_health():
    try:
        client.admin.command("ping")

        return {
            "status": "connected",
            "database": db.name
        }

    except Exception:
        return{
            "status": "disconnected"
        }
