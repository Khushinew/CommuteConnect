from bson import ObjectId
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from database import passenger_requests_collection

router = APIRouter(
    prefix="/passenger-requests",
    tags=["Passenger Requests"]
)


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
    selected_vehicle: Optional[SelectedVehicle] = None


def format_request(request):
    if not request:
        return None

    request["_id"] = str(request["_id"])
    return request


@router.post("/")
def create_passenger_request(request: PassengerRideRequest):
    try:
        existing_request = passenger_requests_collection.find_one({
            "passenger_id": request.passenger_id,
            "status": {"$in": ["pending", "accepted"]}
        })

        if existing_request:
            raise HTTPException(
                status_code=409,
                detail="You already have an active ride request. Cancel your current request before booking another ride."
            )

        request_data = request.model_dump()

        request_data["status"] = "pending"
        request_data["driver"] = None
        request_data["requested_at"] = datetime.utcnow()
        request_data["departure_time"] = datetime.utcnow()

        result = passenger_requests_collection.insert_one(request_data)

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
        print("Database error:", error)
        raise HTTPException(
            status_code=500,
            detail="Unable to save passenger request."
        )


@router.get("/passenger/{passenger_id}")
def get_passenger_request(passenger_id: str):
    try:
        request = passenger_requests_collection.find_one(
            {
                "passenger_id": passenger_id,
                "status": {"$in": ["pending", "accepted"]}
            },
            sort=[("requested_at", -1)]
        )

        return {
            "request": format_request(request)
        }

    except Exception as error:
        print("Database error:", error)
        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve passenger request."
        )


@router.patch("/cancel/{passenger_id}")
def cancel_passenger_request(passenger_id: str):
    try:
        existing_request = passenger_requests_collection.find_one(
            {
                "passenger_id": passenger_id,
                "status": {"$in": ["pending", "accepted"]}
            },
            sort=[("requested_at", -1)]
        )

        if not existing_request:
            raise HTTPException(
                status_code=404,
                detail="No active ride request found."
            )

        passenger_requests_collection.update_one(
            {"_id": existing_request["_id"]},
            {
                "$set": {
                    "status": "cancelled",
                    "cancelled_at": datetime.utcnow()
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
        print("Database error:", error)
        raise HTTPException(
            status_code=500,
            detail="Unable to cancel ride request."
        )

@router.get("/history/{passenger_id}")
def get_passenger_journey_history(passenger_id: str):
    try:
        journeys = list(
            passenger_requests_collection.find(
                {"passenger_id": passenger_id}
            ).sort("requested_at", -1)
        )

        for journey in journeys:
            journey["_id"] = str(journey["_id"])

        return {"journeys": journeys}

    except Exception as error:
        print("Database error:", error)
        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve passenger journey history."
        )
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
                detail="Feedback has already been submitted for this ride."
            )

        feedback_data = {
            "rating": feedback.rating,
            "comment": feedback.comment.strip(),
            "submitted_at": datetime.utcnow()
        }

        result = passenger_requests_collection.update_one(
            {
                "_id": ObjectId(journey_id),
                "passenger_id": feedback.passenger_id,
                "status": "completed",
                "feedback": {"$exists": False}
            },
            {
                "$set": {"feedback": feedback_data}
            }
        )

        if result.modified_count == 0:
            raise HTTPException(
                status_code=409,
                detail="Feedback has already been submitted or the ride is no longer completed."
            )

        return {
            "message": "Feedback submitted successfully!",
            "feedback": feedback_data
        }

    except HTTPException:
        raise

from bson import ObjectId
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from database import passenger_requests_collection

router = APIRouter(
    prefix="/passenger-requests",
    tags=["Passenger Requests"]
)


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
    selected_vehicle: Optional[SelectedVehicle] = None


def format_request(request):
    if not request:
        return None

    request["_id"] = str(request["_id"])
    return request


@router.post("/")
def create_passenger_request(request: PassengerRideRequest):
    try:
        existing_request = passenger_requests_collection.find_one({
            "passenger_id": request.passenger_id,
            "status": {"$in": ["pending", "accepted"]}
        })

        if existing_request:
            raise HTTPException(
                status_code=409,
                detail="You already have an active ride request. Cancel your current request before booking another ride."
            )

        request_data = request.model_dump()

        request_data["status"] = "pending"
        request_data["driver"] = None
        request_data["requested_at"] = datetime.utcnow()
        request_data["departure_time"] = datetime.utcnow()

        result = passenger_requests_collection.insert_one(request_data)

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
        print("Database error:", error)
        raise HTTPException(
            status_code=500,
            detail="Unable to save passenger request."
        )


@router.get("/passenger/{passenger_id}")
def get_passenger_request(passenger_id: str):
    try:
        request = passenger_requests_collection.find_one(
            {
                "passenger_id": passenger_id,
                "status": {"$in": ["pending", "accepted"]}
            },
            sort=[("requested_at", -1)]
        )

        return {
            "request": format_request(request)
        }

    except Exception as error:
        print("Database error:", error)
        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve passenger request."
        )


@router.patch("/cancel/{passenger_id}")
def cancel_passenger_request(passenger_id: str):
    try:
        existing_request = passenger_requests_collection.find_one(
            {
                "passenger_id": passenger_id,
                "status": {"$in": ["pending", "accepted"]}
            },
            sort=[("requested_at", -1)]
        )

        if not existing_request:
            raise HTTPException(
                status_code=404,
                detail="No active ride request found."
            )

        passenger_requests_collection.update_one(
            {"_id": existing_request["_id"]},
            {
                "$set": {
                    "status": "cancelled",
                    "cancelled_at": datetime.utcnow(),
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
        print("Database error:", error)
        raise HTTPException(
            status_code=500,
            detail="Unable to cancel ride request."
        )


@router.get("/history/{passenger_id}")
def get_passenger_journey_history(passenger_id: str):
    try:
        journeys = list(
            passenger_requests_collection.find(
                {"passenger_id": passenger_id}
            ).sort("requested_at", -1)
        )

        for journey in journeys:
            journey["_id"] = str(journey["_id"])

        return {"journeys": journeys}

    except Exception as error:
        print("Database error:", error)
        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve passenger journey history."
        )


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
                detail="Feedback has already been submitted for this ride."
            )

        feedback_data = {
            "rating": feedback.rating,
            "comment": feedback.comment.strip(),
            "submitted_at": datetime.utcnow()
        }

        result = passenger_requests_collection.update_one(
            {
                "_id": ObjectId(journey_id),
                "passenger_id": feedback.passenger_id,
                "status": "completed",
                "feedback": {"$exists": False}
            },
            {
                "$set": {"feedback": feedback_data}
            }
        )

        if result.modified_count == 0:
            raise HTTPException(
                status_code=409,
                detail="Feedback has already been submitted or the ride is no longer completed."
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
    


    except Exception as error:
        print("Feedback error:", error)
        raise HTTPException(
            status_code=500,
            detail="Unable to save feedback."
        )