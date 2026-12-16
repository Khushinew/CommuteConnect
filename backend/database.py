
import os

from dotenv import load_dotenv
from pymongo import MongoClient
from pymongo.errors import PyMongoError

load_dotenv()

MONGODB_URL = os.getenv("MONGODB_URL")
DATABASE_NAME = os.getenv("DATABASE_NAME", "commuteconnect")

if not MONGODB_URL:
    raise RuntimeError("MONGODB_URL is missing from .env")

client = MongoClient(
    MONGODB_URL,
    serverSelectionTimeoutMS=5000
)

database = client[DATABASE_NAME]

# Existing collections
users_collection = database["users"]
passenger_requests_collection = database["passenger_requests"]
driver_journeys_collection = database["driver_journeys"]

# Driver live GPS collection
driver_locations_collection = database["driver_locations"]


def connect_database():
    try:
        client.admin.command("ping")
        print("MongoDB connected successfully!")

    except PyMongoError as error:
        raise RuntimeError(
            f"MongoDB connection failed: {error}"
        ) from error
