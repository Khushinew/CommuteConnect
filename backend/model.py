from typing import Literal, Optional
from pydantic import BaseModel, EmailStr, Field, field_validator
import re


class RegistrationRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    mobile: str
    password: str = Field(min_length=8, max_length=72)

    role: Literal["passenger", "driver"]

    vehicle_type: Optional[
        Literal["Auto Rickshaw", "Car", "Taxi"]
    ] = None

    vehicle_number: Optional[str] = None

    passenger_capacity: Optional[int] = Field(
        default=None,
        ge=1,
        le=20
    )

    @field_validator("full_name")
    @classmethod
    def validate_name(cls, value):
        value = value.strip()

        if not value:
            raise ValueError("Full name cannot be empty")

        return value

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value):
        return value.lower().strip()

    @field_validator("mobile")
    @classmethod
    def validate_mobile(cls, value):
        value = value.strip()

        if not re.fullmatch(r"\d{10}", value):
            raise ValueError("Mobile number must contain 10 digits")

        return value

    @field_validator("password")
    @classmethod
    def validate_password_bytes(cls, value):
        if len(value.encode("utf-8")) > 72:
            raise ValueError("Password must not exceed 72 bytes")

        return value

    @field_validator("vehicle_number")
    @classmethod
    def normalize_vehicle_number(cls, value):
        if value is not None:
            return value.strip().upper()

        return value