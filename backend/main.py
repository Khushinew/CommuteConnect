
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from database import connect_database, client, database

from routes.login import router as login_router
from routes.registration import router as registration_router

from routes.passenger_requests import router as passenger_router
from routes.driver_journey import router as driver_router

from routes.login import router as login_router
from routes.registration import router as registration_router
from routes.matches import router as matches_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    connect_database()
    yield
    client.close()


app = FastAPI(
    title="ShareWay API",
    description="Backend API for ShareWay",
    version="1.0.0",
    lifespan=lifespan
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


# Registration and Login APIs
app.include_router(registration_router)
app.include_router(login_router)

# Passenger and Driver APIs
app.include_router(passenger_router)
app.include_router(driver_router)

app.include_router(matches_router)


@app.get("/")
def home():
    return {
        "message": "Welcome to ShareWay API"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy"
    }


@app.get("/database-health")
def database_health():
    try:
        client.admin.command("ping")

        return {
            "status": "connected",
            "database": database.name
        }

    except Exception:
        return {
            "status": "disconnected"
        }
