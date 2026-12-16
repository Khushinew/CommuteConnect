
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# -----------------------------------------
# DATABASE
# -----------------------------------------

from database import connect_database, client, database


# -----------------------------------------
# EXISTING ROUTERS
# -----------------------------------------

from routes.profile import router as profile_router
from routes.login import router as login_router
from routes.registration import router as registration_router
from routes.passenger_requests import router as passenger_router
from routes.driver_journey import router as driver_router
from routes.matches import router as matches_router


# -----------------------------------------
# DRIVER ROUTERS
# -----------------------------------------

from routes.driver_location import router as driver_location_router
from routes.driver_requests import router as driver_requests_router


# -----------------------------------------
# DATABASE LIFECYCLE
# -----------------------------------------

@asynccontextmanager
async def lifespan(app: FastAPI):

    connect_database()

    print("ShareWay database connection initialized!")

    yield

    client.close()

    print("MongoDB connection closed.")


# -----------------------------------------
# FASTAPI APPLICATION
# -----------------------------------------

app = FastAPI(
    title="ShareWay API",
    description="Backend API for ShareWay",
    version="1.0.0",
    lifespan=lifespan
)


# -----------------------------------------
# CORS CONFIGURATION
# -----------------------------------------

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


# -----------------------------------------
# REGISTER API ROUTERS
# -----------------------------------------

# User APIs
app.include_router(registration_router)
app.include_router(login_router)
app.include_router(profile_router)

# Passenger APIs
app.include_router(passenger_router)

# Driver journey APIs
app.include_router(driver_router)

# Matching APIs
app.include_router(matches_router)

# Driver live GPS APIs
app.include_router(driver_location_router)

# Driver passenger request APIs
app.include_router(driver_requests_router)


# -----------------------------------------
# HOME API
# -----------------------------------------

@app.get("/")
def home():

    return {
        "message": "Welcome to ShareWay API",
        "status": "running"
    }


# -----------------------------------------
# HEALTH CHECK
# -----------------------------------------

@app.get("/health")
def health_check():

    return {
        "status": "healthy"
    }


# -----------------------------------------
# DATABASE HEALTH CHECK
# -----------------------------------------

@app.get("/database-health")
def database_health():

    try:

        client.admin.command("ping")

        return {
            "status": "connected",
            "database": database.name
        }

    except Exception as error:

        return {
            "status": "disconnected",
            "error": str(error)
        }
