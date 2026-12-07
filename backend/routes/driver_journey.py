from fastapi import APIRouter, HTTPException
from models.driver import DriverJourney
from database import driver_journeys_collection

router = APIRouter(
    prefix="/driver-journeys",
    tags=["Driver Journeys"]
)

@router.post("/")
def create_driver_journey(journey: DriverJourney):
    try:
        journey_data = journey.model_dump()
        journey_data["status"] = "active"
        result = driver_journeys_collection.insert_one(journey_data)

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

    @router.get("/")
    def get_driver_journeys():
        journeys = list(
            driver_journeys_collection.find(
                {"status": "active"}
            ).sort("departure_time", 1)
        )

        for journey in journeys:
            journey["_id"] = str(journey["_id"])

        return {
            "total_journeys": len(journeys),
            "journeys": journeys
        }