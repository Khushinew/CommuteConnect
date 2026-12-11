
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
import bcrypt

from database import users_collection

router = APIRouter(
    prefix="/api/profile",
    tags=["Profile"]
)


class UpdateProfileRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    mobile: str = Field(min_length=10, max_length=15)


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str = Field(min_length=8)


@router.put("/{shareway_id}")
def update_profile(shareway_id: str, data: UpdateProfileRequest):

    user = users_collection.find_one({
        "shareway_id": shareway_id
    })

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User account not found."
        )

    full_name = data.full_name.strip()
    mobile = data.mobile.strip()

    if not full_name:
        raise HTTPException(
            status_code=400,
            detail="Please enter your full name."
        )

    if not mobile:
        raise HTTPException(
            status_code=400,
            detail="Please enter your mobile number."
        )

    existing_mobile = users_collection.find_one({
        "mobile": mobile,
        "shareway_id": {"$ne": shareway_id}
    })

    if existing_mobile:
        raise HTTPException(
            status_code=409,
            detail="This mobile number is already registered."
        )

    users_collection.update_one(
        {"shareway_id": shareway_id},
        {
            "$set": {
                "full_name": full_name,
                "mobile": mobile
            }
        }
    )

    updated_user = users_collection.find_one({
        "shareway_id": shareway_id
    })

    return {
        "success": True,
        "message": "Profile updated successfully.",
        "user": {
            "shareway_id": updated_user.get("shareway_id"),
            "full_name": updated_user.get("full_name"),
            "email": updated_user.get("email"),
            "mobile": updated_user.get("mobile"),
            "role": updated_user.get("role")
        }
    }


@router.put("/{shareway_id}/change-password")
def change_password(
    shareway_id: str,
    data: ChangePasswordRequest
):

    user = users_collection.find_one({
        "shareway_id": shareway_id
    })

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User account not found."
        )

    stored_password = user.get("password_hash")

    if not stored_password:
        raise HTTPException(
            status_code=500,
            detail="Password information is missing."
        )

    stored_password_bytes = (
        stored_password.encode("utf-8")
        if isinstance(stored_password, str)
        else stored_password
    )

    password_valid = bcrypt.checkpw(
        data.current_password.encode("utf-8"),
        stored_password_bytes
    )

    if not password_valid:
        raise HTTPException(
            status_code=400,
            detail="Your current password is incorrect."
        )

    if data.current_password == data.new_password:
        raise HTTPException(
            status_code=400,
            detail="Your new password must be different from your current password."
        )

    new_password_hash = bcrypt.hashpw(
        data.new_password.encode("utf-8"),
        bcrypt.gensalt()
    ).decode("utf-8")

    users_collection.update_one(
        {"shareway_id": shareway_id},
        {
            "$set": {
                "password_hash": new_password_hash
            }
        }
    )

    return {
        "success": True,
        "message": "Password changed successfully."
    }
