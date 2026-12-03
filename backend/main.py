from fastapi import FastAPI
app = FastAPI(
    title="CommuteConnect API1",
    description = "Intelligence Shared Commute Network1",
    version = "1.0"
)

@app.get("/")
def home():
    return{
        "message": "Welcome to CommuteConnect!"
    }

@app.get("/health")
def health_check():
    return{
        "status": "running"
    }