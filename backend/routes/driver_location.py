
from datetime import datetime, timezone, timedelta
from zoneinfo import ZoneInfo
from math import radians, sin, cos, sqrt, atan2

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from database import (
    users_collection,
    driver_locations_collection,
    passenger_requests_collection
)

from demand.zones import ZONE_COORDINATES
from demand.distance_utils import calculate_distance_km
from demand.recommend_driver import recommend_zones


router = APIRouter(
    prefix="/driver-location",
    tags=["Driver Live Location"]
)

SEARCH_RADIUS_KM = 5
LOCATION_MAX_AGE_SECONDS = 60
INDIA_TIMEZONE = ZoneInfo("Asia/Kolkata")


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


class NearbyDriversRequest(BaseModel):
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    passenger_count: int = Field(default=1, ge=1, le=4)


# -----------------------------------------
# HELPERS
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
            detail="Driver account not found."
        )

    return driver


def calculate_distance(lat1, lon1, lat2, lon2):

    earth_radius = 6371

    lat1 = radians(lat1)
    lon1 = radians(lon1)
    lat2 = radians(lat2)
    lon2 = radians(lon2)

    dlat = lat2 - lat1
    dlon = lon2 - lon1

    a = (
        sin(dlat / 2) ** 2
        + cos(lat1) * cos(lat2) * sin(dlon / 2) ** 2
    )

    c = 2 * atan2(sqrt(a), sqrt(1 - a))

    return earth_radius * c


def get_available_seats(driver):

    driver_id = driver.get("shareway_id")

    capacity = int(driver.get("passenger_capacity", 0) or 0)

    occupied_seats = 0

    requests = passenger_requests_collection.find({
        "accepted_driver_id": driver_id,
        "status": "accepted"
    })

    for request in requests:
        occupied_seats += int(
            request.get("passenger_count", 1) or 1
        )

    return max(0, capacity - occupied_seats)


def identify_nearest_zone(latitude, longitude):

    nearest_zone = None
    minimum_distance = float("inf")

    for zone, coordinates in ZONE_COORDINATES.items():

        zone_latitude, zone_longitude = coordinates

        distance = calculate_distance_km(
            (latitude, longitude),
            (zone_latitude, zone_longitude)
        )

        if distance < minimum_distance:
            minimum_distance = distance
            nearest_zone = zone

    return nearest_zone, round(minimum_distance, 2)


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


# -----------------------------------------
# 5. FIND NEARBY DRIVERS
# -----------------------------------------

@router.post("/nearby")
def find_nearby_drivers(data: NearbyDriversRequest):

    now = datetime.now(timezone.utc)

    minimum_time = now - timedelta(
        seconds=LOCATION_MAX_AGE_SECONDS
    )

    locations = driver_locations_collection.find({
        "status": "online",
        "latitude": {"$exists": True},
        "longitude": {"$exists": True},
        "last_seen": {"$gte": minimum_time}
    })

    nearby_drivers = []

    for location in locations:

        driver_id = location.get("driver_id")

        if not driver_id:
            continue

        driver = users_collection.find_one({
            "shareway_id": driver_id,
            "role": "driver"
        })

        if not driver:
            continue

        try:
            latitude = float(location["latitude"])
            longitude = float(location["longitude"])
        except (TypeError, ValueError, KeyError):
            continue

        distance = calculate_distance(
            data.latitude,
            data.longitude,
            latitude,
            longitude
        )

        if distance > SEARCH_RADIUS_KM:
            continue

        available_seats = get_available_seats(driver)

        if available_seats < data.passenger_count:
            continue

        nearby_drivers.append({
            "id": driver_id,
            "driver_id": driver_id,
            "driver": driver.get("full_name", "Driver"),
            "driver_name": driver.get("full_name", "Driver"),
            "vehicle_type": driver.get("vehicle_type", "Vehicle"),
            "vehicle_number": driver.get("vehicle_number", ""),
            "latitude": latitude,
            "longitude": longitude,
            "available_seats": available_seats,
            "availableSeats": available_seats,
            "distance_km": round(distance, 2),
            "last_seen": location.get("last_seen")
        })

    nearby_drivers.sort(
        key=lambda item: item["distance_km"]
    )

    return {
        "success": True,
        "count": len(nearby_drivers),
        "search_radius_km": SEARCH_RADIUS_KM,
        "drivers": nearby_drivers
    }


# -----------------------------------------
# 6. DRIVER POSITIONING RECOMMENDATIONS
# -----------------------------------------

@router.get("/recommendations/{driver_id}")
def get_driver_recommendations(driver_id: str):

    # Verify that the driver exists.
    driver = get_driver(driver_id)

    driver_id = driver["shareway_id"]

    # Get the driver's latest fresh location.
    now = datetime.now(timezone.utc)

    minimum_time = now - timedelta(
        seconds=LOCATION_MAX_AGE_SECONDS
    )

    location = driver_locations_collection.find_one({
        "driver_id": driver_id,
        "status": "online",
        "latitude": {"$exists": True},
        "longitude": {"$exists": True},
        "last_seen": {"$gte": minimum_time}
    })

    if location is None:
        raise HTTPException(
            status_code=409,
            detail=(
                "Driver must be online with a recently "
                "updated GPS location to receive recommendations."
            )
        )

    # Read current GPS coordinates.
    try:
        latitude = float(location["latitude"])
        longitude = float(location["longitude"])

    except (TypeError, ValueError, KeyError):
        raise HTTPException(
            status_code=400,
            detail="Driver GPS coordinates are invalid."
        )

    # Identify the nearest Vadodara zone.
    current_zone, zone_distance = identify_nearest_zone(
        latitude,
        longitude
    )

    if current_zone is None:
        raise HTTPException(
            status_code=500,
            detail="Could not identify the driver's current zone."
        )

    # Get current date and hour in Indian Standard Time.
    current_time = datetime.now(INDIA_TIMEZONE)

    current_date = current_time.date().isoformat()
    current_hour = current_time.hour

    # Call the existing recommendation engine.
    try:
        recommendations = recommend_zones(
            current_zone,
            current_date,
            current_hour
        )

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Could not generate recommendations: {str(error)}"
        )

    # Identify the best recommendation.
    best_recommendation = (
        recommendations[0]
        if recommendations
        else None
    )

    if best_recommendation is None:

        recommendation_message = (
            "No eligible zones found within the relocation distance."
        )

    elif best_recommendation["zone"] == current_zone:

        recommendation_message = (
            f"Stay in {current_zone}. "
            "It currently has the highest predicted demand "
            "among the eligible zones."
        )

    else:

        recommendation_message = (
            f"Move towards {best_recommendation['zone']}. "
            "It has the highest predicted demand "
            "among the eligible zones."
        )

    return {
        "success": True,
        "driver_id": driver_id,
        "current_zone": current_zone,
        "distance_to_zone_center_km": zone_distance,
        "date": current_date,
        "hour": current_hour,
        "maximum_relocation_distance_km": 5.0,
        "recommendation_message": recommendation_message,
        "best_recommendation": best_recommendation,
        "recommendations": recommendations
    }
