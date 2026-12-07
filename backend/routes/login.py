
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, EmailStr
from database import users_collection
import bcrypt


router = APIRouter(
    prefix="/api/auth",
    tags=["Authentication"]
)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


@router.post("/login")
def login_user(data: LoginRequest):

    email = str(data.email).strip().lower()

    user = users_collection.find_one({
        "email": email
    })

    print("USER FOUND:", bool(user))

    if not user:
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    stored_password = user.get("password_hash")

    print("HASH TYPE:", type(stored_password).__name__)

    if not stored_password:
        raise HTTPException(
            status_code=500,
            detail="Password information is missing"
        )

    password_valid = bcrypt.checkpw(
        data.password.encode("utf-8"),
        stored_password.encode("utf-8")
        if isinstance(stored_password, str)
        else stored_password
    )

    print("PASSWORD MATCH:", password_valid)

    if not password_valid:
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    return {
        "success": True,
        "message": "Login successful",
        "user": {
            "shareway_id": user.get("shareway_id"),
            "full_name": user.get("full_name"),
            "email": user.get("email"),
            "role": user.get("role")
        }
    }

