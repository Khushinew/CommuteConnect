from fastapi import APIRouter, HTTPException
from models.driver import DriverJourney
from database import db

router = APIRouter(
    prefix="/driver-journeys",
    tags=["Driver Journeys"]
)

@router.post("/")
def create_driver_journey(journey: DriverJourney):
    try:
        journey_data = journey.model_dump()
        journey_data["status"] = "active"
        result = db.driver_journeys.insert_one(journey_data)

        return{
            "message": "Driver jouney published successfully!",
            "journey_id": str(result.inserted_id),
            "status": "active"
        }

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Unable to save driver journey"
        )