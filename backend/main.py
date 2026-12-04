from fastapi import FastAPI
from database import client, db
from routes.passenger_requests import router as passenger_router
app = FastAPI(
    title="ShareWay API",
    description = "Intelligence Shared Commute Network1",
    version = "1.0"
)

app.include_router(passenger_router)

@app.get("/")
def home():
    return{
        "message": "Welcome to CommuteConnect!"
    }
print("Starting FastAPI server...")
@app.get("/health")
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