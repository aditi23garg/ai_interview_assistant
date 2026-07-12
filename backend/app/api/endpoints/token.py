from fastapi import APIRouter
import os
from dotenv import load_dotenv

load_dotenv()

router = APIRouter()

@router.post("/token")
async def generate_ephemeral_token():
    # Return the API key for direct connection from the frontend.
    return {"token": os.getenv("GEMINI_API_KEY")}
