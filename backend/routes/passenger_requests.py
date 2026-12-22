
from bson import ObjectId
from datetime import datetime, timezone
from typing import Optional
from demand.zones import identify_zone
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from database import (
    passenger_requests_collection,
    users_collection,
    driver_locations_collection
)


router = APIRouter(
    prefix="/passenger-requests",
    tags=["Passenger Requests"]
)

LOCATION_MAX_AGE_SECONDS = 60


# -----------------------------------------
# REQUEST MODELS
# -----------------------------------------

class SelectedVehicle(BaseModel):
    id: str
    name: str
    driver: Optional[str] = None
    fare: Optional[float] = None
    arrival: Optional[str] = None
    available_seats: Optional[int] = None


class PassengerFeedback(BaseModel):
    passenger_id: str
    rating: int = Field(ge=1, le=5)
    comment: str = Field(default="", max_length=1000)


class PassengerRideRequest(BaseModel):
    passenger_id: str
    pickup: str
    destination: str
    passenger_count: int = Field(ge=1, le=4)

    # Optional because the driver ID can also be
    # obtained from selected_vehicle.
    selected_driver_id: Optional[str] = None

    selected_vehicle: Optional[SelectedVehicle] = None


# -----------------------------------------
# COMMON HELPERS
# -----------------------------------------

def resolve_driver(driver_id):
    """
    Find a driver using either:
    1. ShareWay ID, e.g. SW-D-A1B2C3D4
    2. MongoDB ObjectId
    Returns the driver document.
    """

    if not driver_id:
        return None

    driver_id = str(driver_id).strip()

    # First search by ShareWay ID.
    driver = users_collection.find_one({
        "shareway_id": driver_id.upper(),
        "role": "driver"
    })

    if driver:
        return driver

    # If the frontend sent MongoDB _id, resolve it.
    if ObjectId.is_valid(driver_id):
        driver = users_collection.find_one({
            "_id": ObjectId(driver_id),
            "role": "driver"
        })

        if driver:
            return driver

    return None


def get_selected_driver(request):
    """
    Resolve the selected driver from the request.
    Accepts selected_driver_id or selected_vehicle fields.
    """

    possible_ids = []

    if request.selected_driver_id:
        possible_ids.append(request.selected_driver_id)

    if request.selected_vehicle:

        if request.selected_vehicle.driver:
            possible_ids.append(
                request.selected_vehicle.driver
            )

        if request.selected_vehicle.id:
            possible_ids.append(
                request.selected_vehicle.id
            )

    for candidate in possible_ids:

        driver = resolve_driver(candidate)

        if driver:
            return driver

    raise HTTPException(
        status_code=404,
        detail=(
            "Selected driver account not found. "
            "Please select an available driver again."
        )
    )


def calculate_driver_capacity(driver_id):

    driver = users_collection.find_one({
        "shareway_id": driver_id,
        "role": "driver"
    })

    if not driver:
        return 0, 0, 0

    try:
        total_capacity = int(
            driver.get("passenger_capacity", 0)
        )
    except (TypeError, ValueError):
        total_capacity = 0

    active_rides = passenger_requests_collection.find({
        "accepted_driver_id": driver_id,
        "status": "accepted"
    })

    occupied_seats = sum(
        int(ride.get("passenger_count", 1))
        for ride in active_rides
    )

    available_seats = max(
        0,
        total_capacity - occupied_seats
    )

    return total_capacity, occupied_seats, available_seats


def format_request(request):

    if not request:
        return None

    request["_id"] = str(request["_id"])

    return request


def get_driver_information(driver_id):

    driver = users_collection.find_one({
        "shareway_id": driver_id,
        "role": "driver"
    })

    if not driver:
        return None

    total_capacity, occupied_seats, available_seats = (
        calculate_driver_capacity(driver_id)
    )

    location = driver_locations_collection.find_one({
        "driver_id": driver_id,
        "status": "online"
    })

    coordinates = None
    current_location = None

    if location:

        last_seen = location.get("last_seen")

        if last_seen:

            if last_seen.tzinfo is None:
                last_seen = last_seen.replace(
                    tzinfo=timezone.utc
                )

            age = (
                datetime.now(timezone.utc) - last_seen
            ).total_seconds()

            if age <= LOCATION_MAX_AGE_SECONDS:

                latitude = location.get("latitude")
                longitude = location.get("longitude")

                if latitude is not None and longitude is not None:

                    coordinates = {
                        "latitude": float(latitude),
                        "longitude": float(longitude),
                        "accuracy": location.get("accuracy")
                    }

    return {
        "id": driver["shareway_id"],
        "name": (
            driver.get("full_name")
            or driver.get("name")
            or "Driver"
        ),
        "vehicle": driver.get("vehicle_type", "Vehicle"),
        "vehicleNumber": driver.get("vehicle_number", ""),
        "phone": (
            driver.get("mobile")
            or driver.get("phone")
            or driver.get("phone_number")
        ),
        "capacity": total_capacity,
        "occupiedSeats": occupied_seats,
        "availableSeats": available_seats,
        "coordinates": coordinates,
        "distance": None,
        "eta": None,
        "location": current_location
    }


# -----------------------------------------
# 1. CREATE PASSENGER REQUEST
# -----------------------------------------

@router.post("/")
def create_passenger_request(request: PassengerRideRequest):

    try:

        existing_request = passenger_requests_collection.find_one({
            "passenger_id": request.passenger_id,
            "status": {
                "$in": ["pending", "accepted"]
            }
        })

        if existing_request:

            raise HTTPException(
                status_code=409,
                detail=(
                    "You already have an active ride request. "
                    "Cancel your current request before booking another ride."
                )
            )

        # Resolve driver using ShareWay ID or MongoDB _id.
        selected_driver = get_selected_driver(request)

        # Always use the canonical ShareWay ID internally.
        selected_driver_id = selected_driver["shareway_id"]

        # Check if the selected driver is online.
        driver_location = driver_locations_collection.find_one({
            "driver_id": selected_driver_id,
            "status": "online"
        })

        if not driver_location:

            raise HTTPException(
                status_code=409,
                detail="Selected driver is no longer online."
            )

        # Check driver's location freshness.
        last_seen = driver_location.get("last_seen")

        if last_seen:

            if last_seen.tzinfo is None:
                last_seen = last_seen.replace(
                    tzinfo=timezone.utc
                )

            age = (
                datetime.now(timezone.utc) - last_seen
            ).total_seconds()

            if age > LOCATION_MAX_AGE_SECONDS:

                raise HTTPException(
                    status_code=409,
                    detail="Selected driver's location is no longer fresh."
                )

        # Calculate capacity.
        total_capacity, occupied_seats, available_seats = (
            calculate_driver_capacity(selected_driver_id)
        )

        if total_capacity <= 0:

            raise HTTPException(
                status_code=400,
                detail="Driver passenger capacity is not configured."
            )

        if available_seats < request.passenger_count:

            raise HTTPException(
                status_code=409,
                detail=(
                    f"Not enough available seats. "
                    f"Total capacity: {total_capacity}, "
                    f"Occupied seats: {occupied_seats}, "
                    f"Available seats: {available_seats}, "
                    f"Requested seats: {request.passenger_count}."
                )
            )

        now = datetime.now(timezone.utc)

        request_data = request.model_dump()
        request_data["pickup_zone"] = identify_zone(
    request_data["pickup"]
)

        # Save canonical driver ID.
        request_data["selected_driver_id"] = selected_driver_id

        # Keep selected vehicle information, but normalize its ID.
        if request_data.get("selected_vehicle"):
            request_data["selected_vehicle"]["id"] = selected_driver_id
            request_data["selected_vehicle"]["driver"] = selected_driver_id

        request_data["status"] = "pending"
        request_data["driver"] = None
        request_data["requested_at"] = now
        request_data["departure_time"] = now

        result = passenger_requests_collection.insert_one(
            request_data
        )
        print("INSERTED DOCUMENT ID:", result.inserted_id)
        print("DATABASE:", passenger_requests_collection.database.name)
        print("COLLECTION:", passenger_requests_collection.name)

        request_data["_id"] = str(result.inserted_id)

        return {
            "message": "Ride request submitted successfully!",
            "request_id": str(result.inserted_id),
            "status": "pending",
            "request": request_data
        }

    except HTTPException:
        raise

    except Exception as error:

        print("Create passenger request error:", error)

        raise HTTPException(
            status_code=500,
            detail="Unable to save passenger request."
        )


# -----------------------------------------
# 2. GET ACTIVE PASSENGER REQUEST
# -----------------------------------------

@router.get("/passenger/{passenger_id}")
def get_passenger_request(passenger_id: str):

    try:

        request = passenger_requests_collection.find_one(
            {
                "passenger_id": passenger_id,
                "status": {
                    "$in": ["pending", "accepted"]
                }
            },
            sort=[("requested_at", -1)]
        )

        if not request:

            return {
                "request": None
            }

        driver_info = None

        if request.get("status") == "accepted":

            driver_id = (
                request.get("accepted_driver_id")
                or request.get("driver")
            )

            if driver_id:
                driver_info = get_driver_information(driver_id)

        request["driver"] = driver_info

        request = format_request(request)

        return {
            "request": request
        }

    except Exception as error:

        print("Get passenger request error:", error)

        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve passenger request."
        )


# -----------------------------------------
# 3. CANCEL PASSENGER REQUEST
# -----------------------------------------

@router.patch("/cancel/{passenger_id}")
def cancel_passenger_request(passenger_id: str):

    try:

        existing_request = passenger_requests_collection.find_one(
            {
                "passenger_id": passenger_id,
                "status": {
                    "$in": ["pending", "accepted"]
                }
            },
            sort=[("requested_at", -1)]
        )

        if not existing_request:

            raise HTTPException(
                status_code=404,
                detail="No active ride request found."
            )

        passenger_requests_collection.update_one(
            {
                "_id": existing_request["_id"]
            },
            {
                "$set": {
                    "status": "cancelled",
                    "cancelled_at": datetime.now(timezone.utc),
                    "cancelled_by": "Passenger",
                    "cancellation_reason": "No reason provided"
                }
            }
        )

        return {
            "message": "Your ride request has been cancelled successfully.",
            "status": "cancelled"
        }

    except HTTPException:
        raise

    except Exception as error:

        print("Cancel passenger request error:", error)

        raise HTTPException(
            status_code=500,
            detail="Unable to cancel ride request."
        )


# -----------------------------------------
# 4. GET PASSENGER JOURNEY HISTORY
# -----------------------------------------

@router.get("/history/{passenger_id}")
def get_passenger_journey_history(passenger_id: str):

    try:

        journeys = list(
            passenger_requests_collection.find(
                {
                    "passenger_id": passenger_id
                }
            ).sort("requested_at", -1)
        )

        for journey in journeys:
            journey["_id"] = str(journey["_id"])

        return {
            "journeys": journeys
        }

    except Exception as error:

        print("Passenger history error:", error)

        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve passenger journey history."
        )


# -----------------------------------------
# 5. SUBMIT PASSENGER FEEDBACK
# -----------------------------------------

@router.post("/feedback/{journey_id}")
def submit_passenger_feedback(
    journey_id: str,
    feedback: PassengerFeedback
):

    try:

        if not ObjectId.is_valid(journey_id):

            raise HTTPException(
                status_code=400,
                detail="Invalid journey ID."
            )

        journey = passenger_requests_collection.find_one({
            "_id": ObjectId(journey_id),
            "passenger_id": feedback.passenger_id
        })

        if not journey:

            raise HTTPException(
                status_code=404,
                detail="Journey not found."
            )

        if journey.get("status", "").lower() != "completed":

            raise HTTPException(
                status_code=400,
                detail="Feedback can only be submitted for completed rides."
            )

        if journey.get("feedback"):

            raise HTTPException(
                status_code=409,
                detail="Feedback has already been submitted."
            )

        feedback_data = {
            "rating": feedback.rating,
            "comment": feedback.comment.strip(),
            "submitted_at": datetime.now(timezone.utc)
        }

        result = passenger_requests_collection.update_one(
            {
                "_id": ObjectId(journey_id),
                "passenger_id": feedback.passenger_id,
                "status": "completed",
                "feedback": {
                    "$exists": False
                }
            },
            {
                "$set": {
                    "feedback": feedback_data
                }
            }
        )

        if result.modified_count == 0:

            raise HTTPException(
                status_code=409,
                detail="Feedback has already been submitted."
            )

        return {
            "message": "Feedback submitted successfully!",
            "feedback": feedback_data
        }

    except HTTPException:
        raise

    except Exception as error:

        print("Feedback error:", error)

        raise HTTPException(
            status_code=500,
            detail="Unable to save feedback."
        )
