
from pydantic import BaseModel, Field
from models.passenger import Location


class DriverJourney(BaseModel):
    driver_id: str

    starting_location: Location
    destination: Location

    available_seats: int = Field(ge=1, le=8)

    vehicle_name: str
    maximum_detour_km: float = Field(ge=0, le=50)
