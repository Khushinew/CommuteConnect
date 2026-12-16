
from datetime import datetime, timezone

from bson import ObjectId
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from pymongo import ReturnDocument

from database import (
    users_collection,
    passenger_requests_collection,
    driver_locations_collection,
)


router = APIRouter(
    prefix="/driver-requests",
    tags=["Driver Requests"]
)


# -----------------------------------------
# REQUEST MODELS
# -----------------------------------------

class DriverActionRequest(BaseModel):
    driver_id: str = Field(min_length=1)


# -----------------------------------------
# COMMON HELPERS
# -----------------------------------------

def get_driver(driver_id: str):

    driver_id = driver_id.strip().upper()

    driver = users_collection.find_one({
        "shareway_id": driver_id,
        "role": "driver"
    })

    if not driver:
        raise HTTPException(
            status_code=404,
            detail="Driver account not found."
        )

    return driver


def check_driver_online(driver_id: str):

    location = driver_locations_collection.find_one({
        "driver_id": driver_id,
        "status": "online"
    })

    if not location:
        raise HTTPException(
            status_code=409,
            detail="You must be online to manage ride requests."
        )


def validate_request_id(request_id: str):

    if not ObjectId.is_valid(request_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid passenger request ID."
        )


def get_driver_occupied_seats(driver_id: str):

    active_rides = passenger_requests_collection.find({
        "accepted_driver_id": driver_id,
        "status": "accepted"
    })

    return sum(
        int(ride.get("passenger_count", 0))
        for ride in active_rides
    )


# -----------------------------------------
# 1. GET AVAILABLE PASSENGER REQUESTS
# -----------------------------------------

@router.get("/{driver_id}/available")
def get_available_requests(driver_id: str):

    try:
        driver = get_driver(driver_id)
        driver_id = driver["shareway_id"]

        check_driver_online(driver_id)

        requests = list(
            passenger_requests_collection.find({
                "status": "pending",
                "selected_driver_id": driver_id,
                "rejected_by": {
                    "$nin": [driver_id]
                }
            }).sort("requested_at", -1)
        )

        for request in requests:
            request["_id"] = str(request["_id"])

        return {
            "success": True,
            "driver_id": driver_id,
            "total_requests": len(requests),
            "requests": requests
        }

    except HTTPException:
        raise

    except Exception as error:
        print("Available requests error:", error)

        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve passenger requests."
        )


# -----------------------------------------
# 2. ACCEPT PASSENGER REQUEST
# -----------------------------------------

@router.post("/{request_id}/accept")
def accept_passenger_request(
    request_id: str,
    data: DriverActionRequest
):

    try:
        validate_request_id(request_id)

        driver = get_driver(data.driver_id)
        driver_id = driver["shareway_id"]

        check_driver_online(driver_id)

        passenger_request = passenger_requests_collection.find_one({
            "_id": ObjectId(request_id),
            "status": "pending",
            "selected_driver_id": driver_id,
            "rejected_by": {
                "$nin": [driver_id]
            }
        })

        if not passenger_request:
            raise HTTPException(
                status_code=409,
                detail="This request is no longer available for you."
            )

        passenger_count = int(
            passenger_request.get("passenger_count", 1)
        )

        driver_capacity = int(
            driver.get("passenger_capacity", 0)
        )

        occupied_seats = get_driver_occupied_seats(driver_id)

        available_seats = max(
            0,
            driver_capacity - occupied_seats
        )

        if available_seats < passenger_count:
            raise HTTPException(
                status_code=409,
                detail=(
                    f"Only {available_seats} seats are available. "
                    f"This request needs {passenger_count} seats."
                )
            )

        now = datetime.now(timezone.utc)

        driver_name = (
            driver.get("full_name")
            or driver.get("name")
            or "Driver"
        )

        accepted_request = (
            passenger_requests_collection.find_one_and_update(
                {
                    "_id": ObjectId(request_id),
                    "status": "pending",
                    "selected_driver_id": driver_id,
                    "rejected_by": {
                        "$nin": [driver_id]
                    }
                },
                {
                    "$set": {
                        "status": "accepted",
                        "driver": driver_id,
                        "accepted_driver_id": driver_id,
                        "driver_name": driver_name,
                        "accepted_at": now
                    }
                },
                return_document=ReturnDocument.AFTER
            )
        )

        if not accepted_request:
            raise HTTPException(
                status_code=409,
                detail="Another action has already changed this request."
            )

        accepted_request["_id"] = str(
            accepted_request["_id"]
        )

        return {
            "success": True,
            "message": "Passenger request accepted successfully.",
            "request": accepted_request
        }

    except HTTPException:
        raise

    except Exception as error:
        print("Accept request error:", error)

        raise HTTPException(
            status_code=500,
            detail="Unable to accept passenger request."
        )


# -----------------------------------------
# 3. REJECT PASSENGER REQUEST
# -----------------------------------------

@router.post("/{request_id}/reject")
def reject_passenger_request(
    request_id: str,
    data: DriverActionRequest
):

    try:
        validate_request_id(request_id)

        driver = get_driver(data.driver_id)
        driver_id = driver["shareway_id"]

        check_driver_online(driver_id)

        result = passenger_requests_collection.update_one(
            {
                "_id": ObjectId(request_id),
                "status": "pending",
                "selected_driver_id": driver_id,
                "rejected_by": {
                    "$nin": [driver_id]
                }
            },
            {
                "$addToSet": {
                    "rejected_by": driver_id
                }
            }
        )

        if result.matched_count == 0:
            raise HTTPException(
                status_code=404,
                detail="This passenger request is no longer available."
            )

        return {
            "success": True,
            "message": "Passenger request dismissed.",
            "request_id": request_id
        }

    except HTTPException:
        raise

    except Exception as error:
        print("Reject request error:", error)

        raise HTTPException(
            status_code=500,
            detail="Unable to reject passenger request."
        )


# -----------------------------------------
# 4. GET DRIVER RIDE HISTORY
# -----------------------------------------

@router.get("/{driver_id}/history")
def get_driver_ride_history(driver_id: str):

    try:
        driver = get_driver(driver_id)
        driver_id = driver["shareway_id"]

        journeys = list(
            passenger_requests_collection.find({
                "$or": [

                    # Accepted and completed rides
                    {
                        "accepted_driver_id": driver_id,
                        "status": {
                            "$in": ["accepted", "completed"]
                        }
                    },

                    # Requests rejected by this driver
                    {
                        "selected_driver_id": driver_id,
                        "rejected_by": driver_id
                    }
                ]
            }).sort("requested_at", -1)
        )

        for journey in journeys:
            journey["_id"] = str(journey["_id"])

        return {
            "success": True,
            "driver_id": driver_id,
            "total_journeys": len(journeys),
            "journeys": journeys
        }

    except HTTPException:
        raise

    except Exception as error:
        print("Driver history error:", error)

        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve driver journey history."
        )


# -----------------------------------------
# 5. COMPLETE A RIDE
# -----------------------------------------

@router.patch("/{request_id}/complete")
def complete_driver_ride(
    request_id: str,
    data: DriverActionRequest
):

    try:
        validate_request_id(request_id)

        driver = get_driver(data.driver_id)
        driver_id = driver["shareway_id"]

        now = datetime.now(timezone.utc)

        result = passenger_requests_collection.update_one(
            {
                "_id": ObjectId(request_id),
                "accepted_driver_id": driver_id,
                "status": "accepted"
            },
            {
                "$set": {
                    "status": "completed",
                    "completed_at": now
                }
            }
        )

        if result.matched_count == 0:
            raise HTTPException(
                status_code=404,
                detail="Accepted ride not found for this driver."
            )

        return {
            "success": True,
            "message": "Ride marked as completed.",
            "request_id": request_id,
            "status": "completed",
            "completed_at": now
        }

    except HTTPException:
        raise

    except Exception as error:
        print("Complete ride error:", error)

        raise HTTPException(
            status_code=500,
            detail="Unable to complete this ride."
        )
