from pydantic import BaseModel, Field  #Pydantic library, BaseModel class
from datetime import datetime

class Location(BaseModel):  # Creating a class that inherits BaseModel class checks incoming data to its specific needed format or type while during runtime
    name: str
#Field fujnction is used to add validation, default behavious, of individual attributes inside the BaseModel
    latitude: float = Field(ge=-90, le=90) #Field function 
    longitude: float = Field(ge=-180, le=180)


class PassengerRequest(BaseModel):
    passenger_id: str
    pickup: Location
    destination: Location
    departure_time: datetime
    passenger_count: int = Field(ge=1, le=8)
