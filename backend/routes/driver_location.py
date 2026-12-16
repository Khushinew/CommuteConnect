
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from database import users_collection, driver_locations_collection

router = APIRouter(
    prefix="/driver-location",
    tags=["Driver Live Location"]
)


# -----------------------------------------
# REQUEST MODELS
# -----------------------------------------

class DriverLocationRequest(BaseModel):
    driver_id: str = Field(min_length=1)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    accuracy: float | None = Field(default=None, ge=0)


class DriverStatusRequest(BaseModel):
    driver_id: str = Field(min_length=1)


# -----------------------------------------
# FIND DRIVER USING ACTUAL SHAREWAY ID
# -----------------------------------------

def get_driver(driver_id: str):

    driver_id = driver_id.strip().upper()

    if not driver_id:
        raise HTTPException(
            status_code=400,
            detail="Driver ShareWay ID is required."
        )

    driver = users_collection.find_one({
        "shareway_id": driver_id,
        "role": "driver"
    })

    if driver is None:
        raise HTTPException(
            status_code=404,
            detail={
                "message": "Driver account not found.",
                "received_driver_id": driver_id,
                "hint": "Send the actual shareway_id returned during login."
            }
        )

    return driver


# -----------------------------------------
# 1. GO ONLINE
# -----------------------------------------

@router.post("/go-online")
def go_online(data: DriverLocationRequest):

    driver = get_driver(data.driver_id)

    now = datetime.now(timezone.utc)
    driver_id = driver["shareway_id"]

    location_data = {
        "driver_id": driver_id,
        "driver_name": driver.get("full_name", ""),
        "latitude": data.latitude,
        "longitude": data.longitude,
        "accuracy": data.accuracy,
        "status": "online",
        "last_seen": now
    }

    driver_locations_collection.update_one(
        {"driver_id": driver_id},
        {
            "$set": location_data,
            "$setOnInsert": {
                "online_since": now
            }
        },
        upsert=True
    )

    return {
        "success": True,
        "message": "Driver is now online!",
        "driver_id": driver_id,
        "status": "online",
        "location": {
            "latitude": data.latitude,
            "longitude": data.longitude
        },
        "last_seen": now
    }


# -----------------------------------------
# 2. UPDATE LIVE LOCATION
# -----------------------------------------

@router.post("/update")
def update_location(data: DriverLocationRequest):

    driver = get_driver(data.driver_id)
    driver_id = driver["shareway_id"]

    now = datetime.now(timezone.utc)

    result = driver_locations_collection.update_one(
        {
            "driver_id": driver_id,
            "status": "online"
        },
        {
            "$set": {
                "latitude": data.latitude,
                "longitude": data.longitude,
                "accuracy": data.accuracy,
                "last_seen": now
            }
        }
    )

    if result.matched_count == 0:
        raise HTTPException(
            status_code=409,
            detail="Driver is offline. Click Go Online first."
        )

    return {
        "success": True,
        "message": "Live location updated.",
        "status": "online",
        "latitude": data.latitude,
        "longitude": data.longitude
    }


# -----------------------------------------
# 3. GO OFFLINE
# -----------------------------------------

@router.post("/go-offline")
def go_offline(data: DriverStatusRequest):

    driver = get_driver(data.driver_id)
    driver_id = driver["shareway_id"]

    result = driver_locations_collection.update_one(
        {"driver_id": driver_id},
        {
            "$set": {
                "status": "offline",
                "offline_at": datetime.now(timezone.utc)
            },
            "$unset": {
                "latitude": "",
                "longitude": "",
                "accuracy": ""
            }
        }
    )

    if result.matched_count == 0:
        return {
            "success": True,
            "message": "Driver is already offline.",
            "status": "offline"
        }

    return {
        "success": True,
        "message": "Driver is now offline.",
        "status": "offline"
    }


# -----------------------------------------
# 4. GET DRIVER STATUS
# -----------------------------------------

@router.get("/status/{driver_id}")
def get_status(driver_id: str):

    driver = get_driver(driver_id)
    driver_id = driver["shareway_id"]

    location = driver_locations_collection.find_one({
        "driver_id": driver_id
    })

    if not location:
        return {
            "driver_id": driver_id,
            "status": "offline",
            "location": None
        }

    return {
        "driver_id": driver_id,
        "status": location.get("status", "offline"),
        "location": {
            "latitude": location.get("latitude"),
            "longitude": location.get("longitude"),
            "accuracy": location.get("accuracy")
        },
        "last_seen": location.get("last_seen")
    }
