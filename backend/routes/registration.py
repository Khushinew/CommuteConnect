import secrets
import bcrypt

from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException
from pymongo.errors import DuplicateKeyError

from database import users_collection
from models import RegistrationRequest

router = APIRouter(
    prefix="/api",
    tags=["Registration"]
)


def generate_shareway_id(role: str):
    prefix = "SW-P" if role == "passenger" else "SW-D"

    return f"{prefix}-{secrets.token_hex(4).upper()}"


def hash_password(password: str):
    password_bytes = password.encode("utf-8")

    hashed = bcrypt.hashpw(
        password_bytes,
        bcrypt.gensalt()
    )

    return hashed.decode("utf-8")


@router.post("/register", status_code=201)
def register_user(user: RegistrationRequest):

    # Driver must provide all vehicle details
    if user.role == "driver":
        if (
            not user.vehicle_type
            or not user.vehicle_number
            or user.passenger_capacity is None
        ):
            raise HTTPException(
                status_code=400,
                detail="Please provide all vehicle details."
            )

    # Passengers do not register vehicle information
    existing_email = users_collection.find_one({
        "email": user.email
    })

    if existing_email:
        raise HTTPException(
            status_code=409,
            detail="This email address is already registered."
        )

    existing_mobile = users_collection.find_one({
        "mobile": user.mobile
    })

    if existing_mobile:
        raise HTTPException(
            status_code=409,
            detail="This mobile number is already registered."
        )

    # Check vehicle registration number for drivers
    if user.role == "driver":
        existing_vehicle = users_collection.find_one({
            "role": "driver",
            "vehicle_number": user.vehicle_number
        })

        if existing_vehicle:
            raise HTTPException(
                status_code=409,
                detail="This vehicle is already registered."
            )

    # Generate a unique public ShareWay ID
    for _ in range(5):
        shareway_id = generate_shareway_id(user.role)

        if not users_collection.find_one({
            "shareway_id": shareway_id
        }):
            break
    else:
        raise HTTPException(
            status_code=500,
            detail="Could not generate a unique ShareWay ID."
        )

    # Hash the password before saving
    password_hash = hash_password(user.password)

    account = {
        "shareway_id": shareway_id,
        "full_name": user.full_name,
        "email": user.email,
        "mobile": user.mobile,
        "password_hash": password_hash,
        "role": user.role,
        "created_at": datetime.now(timezone.utc),
    }

    if user.role == "driver":
        account.update({
            "vehicle_type": user.vehicle_type,
            "vehicle_number": user.vehicle_number,
            "passenger_capacity": user.passenger_capacity,
        })

    try:
        users_collection.insert_one(account)

    except DuplicateKeyError:
        raise HTTPException(
            status_code=409,
            detail="Email, mobile number, vehicle number or ShareWay ID already exists."
        )

    return {
        "message": "Registration successful.",
        "shareway_id": shareway_id,
        "role": user.role
    }