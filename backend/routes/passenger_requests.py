from fastapi import APIRouter, HTTPException
from models.passenger import PassengerRequest
from database import passenger_requests_collection

router = APIRouter(
    prefix = "/passenger-requests",
    tags=["Passenger Requests"]
)

@router.post("/")
def create_passenger_request(request: PassengerRequest):
    try:
        request_data = request.model_dump()
        request_data["status"] = "pending"
        result = passenger_requests_collection.insert_one(request_data)
        return{
            "message": "Ride request submitted successfully!",
            "request_id": str(result.inserted_id),
            "status": "pending"

        }

    except Exception as error:
        print(f"Databaseerror: {error}")
        raise HTTPException(
            status_code = 500,
            detail = "Unable to save passenger request"
    )

@router.get("/")
def get_passenger_requests():
    requests = list(
    passenger_requests_collection.find().sort("departure_time", 1)
)

    for request in requests:
        request["_id"] = str(request["_id"])

    return {
        "total_requests": len(requests),
        "requests": requests
    }