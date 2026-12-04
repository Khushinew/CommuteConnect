import os
from dotenv import load_dotenv
from pymongo import MongoClient

load_dotenv()

MONGODB_URI = os.getenv("MONGO_URI")

client = MongoClient(
    MONGODB_URI,
    serverSelectionTimeoutMS = 5000

)

db = client["commuteconnect"]

if __name__ == "__main__":
    try:
        client.admin.command("ping")
        print("MongoDB connected successfully!")
    except Exception as error:
        print("Connection failed:", error)
