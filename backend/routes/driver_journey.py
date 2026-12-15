
from datetime import datetime, timezone

from bson import ObjectId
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
        journey_data["available_since"] = datetime.now(timezone.utc)

        result = driver_journeys_collection.insert_one(journey_data)

        return {
            "message": "Driver journey published successfully!",
            "journey_id": str(result.inserted_id),
            "status": "active",
            "available_since": journey_data["available_since"]
        }

    except Exception as error:
        print("Database error:", error)
        raise HTTPException(
            status_code=500,
            detail="Unable to save driver journey"
        )


@router.get("/")
def get_driver_journeys():
    journeys = list(
        driver_journeys_collection.find(
            {"status": "active"}
        ).sort("available_since", 1)
    )

    for journey in journeys:
        journey["_id"] = str(journey["_id"])

    return {
        "total_journeys": len(journeys),
        "journeys": journeys
    }


@router.patch("/{journey_id}/offline")
def take_driver_offline(journey_id: str):
    if not ObjectId.is_valid(journey_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid journey ID"
        )

    result = driver_journeys_collection.update_one(
        {
            "_id": ObjectId(journey_id),
            "status": "active"
        },
        {
            "$set": {
                "status": "offline",
                "offline_at": datetime.now(timezone.utc)
            }
        }
    )

    if result.matched_count == 0:
        raise HTTPException(
            status_code=404,
            detail="Active driver journey not found"
        )

    return {
        "message": "Driver is now offline",
        "status": "offline"
    }
