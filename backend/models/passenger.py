
from pydantic import BaseModel, Field
from typing import Optional


class Location(BaseModel):
    name: str
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)


class SelectedVehicle(BaseModel):
    id: str
    name: str
    driver: Optional[str] = None
    fare: Optional[float] = None
    arrival: Optional[str] = None
    available_seats: Optional[int] = None


class PassengerRequest(BaseModel):
    passenger_id: str
    pickup: str
    destination: str
    passenger_count: int = Field(ge=1, le=4)
    selected_vehicle: Optional[SelectedVehicle] = None
