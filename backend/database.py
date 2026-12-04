import os
from dotenv import load_dotenv
from pymongo import MongoClient, ASCENDING

load_dotenv()

MONGO_URI = os.getenv("MONGO_URI")
DATABASE_NAME = os.getenv("DATABASE_NAME", "shareway")

if not MONGO_URI:
    raise ValueError("MONGO_URI is missing from the .env file")

client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=5000)

database = client[DATABASE_NAME]

users_collection = database["users"]


def initialize_database():
    # Check that MongoDB is reachable
    client.admin.command("ping")

    # Prevent duplicate email addresses
    users_collection.create_index(
        [("email", ASCENDING)],
        unique=True
    )

    # Prevent duplicate mobile numbers
    users_collection.create_index(
        [("mobile", ASCENDING)],
        unique=True
    )

    # Prevent duplicate ShareWay IDs
    users_collection.create_index(
        [("shareway_id", ASCENDING)],
        unique=True
    )

    # Prevent duplicate vehicle registrations for drivers
    users_collection.create_index(
        [("vehicle_number", ASCENDING)],
        unique=True,
        partialFilterExpression={"role": "driver"}
    )

    print("MongoDB connected and indexes initialized.")