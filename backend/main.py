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