
from fastapi import APIRouter, HTTPException
from bson import ObjectId

from database import (
    passenger_requests_collection,
    driver_journeys_collection
)

from models.passenger import PassengerRequest
from models.driver import DriverJourney

from matching.route_matching import check_basic_compatibility


router = APIRouter(
    prefix="/matches",
    tags=["Matching"]
)


@router.get("/passenger/{request_id}")
def find_matching_drivers(request_id: str):

    # 1. Validate MongoDB ID
    if not ObjectId.is_valid(request_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid passenger request ID"
        )

    # 2. Retrieve passenger request from MongoDB
    passenger_data = passenger_requests_collection.find_one(
        {"_id": ObjectId(request_id)}
    )

    # 3. Check whether passenger request exists
    if passenger_data is None:
        raise HTTPException(
            status_code=404,
            detail="Passenger request not found"
        )

    # 4. Remove MongoDB internal ID
    passenger_data.pop("_id", None)

    # 5. Convert passenger data into Pydantic object
    passenger = PassengerRequest(**passenger_data)

    # 6. Retrieve all active driver journeys
    driver_documents = list(
        driver_journeys_collection.find(
            {"status": "active"}
        )
    )

    # 7. Create an empty list for matching drivers
    matching_drivers = []

    # 8. Compare each active driver with passenger
    for driver_data in driver_documents:

        # Remove MongoDB internal ID
        driver_data.pop("_id", None)

        # Convert database document into DriverJourney object
        driver = DriverJourney(**driver_data)

        # Check compatibility
        if check_basic_compatibility(passenger, driver):

            matching_drivers.append(
                driver.model_dump()
            )

    # 9. Return matching drivers
    return {
        "passenger_request_id": request_id,
        "total_matches": len(matching_drivers),
        "matching_drivers": matching_drivers
    }
