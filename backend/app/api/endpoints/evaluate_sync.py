import os
import json
import time
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv()
genai.configure(api_key=os.getenv("GEMINI_API_KEY"))

router = APIRouter()

class EvaluateSyncRequest(BaseModel):
    transcript: str

@router.post("/evaluate-sync")
async def evaluate_sync(request: EvaluateSyncRequest):
    """
    Synchronous evaluation endpoint — calls Gemini directly and returns the report.
    No Celery/Redis dependency needed.
    """
    model = genai.GenerativeModel("gemini-3.5-flash")

    prompt = f"""
    You are an expert technical and HR interviewer. Please evaluate the following interview transcript.
    
    Transcript:
    {request.transcript}
    
    Provide a detailed JSON response evaluating the candidate based on these exact criteria. The output MUST be valid JSON only.
    {{
        "Overall Score": (0-100),
        "Section-wise Scores": {{
            "Technical Skills": (0-100, worth 35%),
            "Communication": (0-100, worth 15%),
            "Problem Solving": (0-100, worth 20%),
            "Behavioral": (0-100, worth 10%),
            "Confidence": (0-100, worth 10%),
            "Domain Knowledge": (0-100, worth 10%)
        }},
        "Strengths": ["List of strings"],
        "Weaknesses": ["List of strings"],
        "Improvement Suggestions": ["List of actionable items"],
        "Recommended Learning Areas": ["List of topics/skills"],
        "Interview Summary": "A detailed paragraph summarizing the candidate's performance",
        "Hiring Readiness Estimate": "Not Ready / Needs Practice / Ready / Strong Hire"
    }}
    """

    # Retry up to 3 times for rate limit errors
    max_retries = 3
    for attempt in range(max_retries):
        try:
            response = model.generate_content(prompt)
            clean_text = response.text.replace("```json", "").replace("```", "").strip()
            report = json.loads(clean_text)
            return {"report": report}
        except json.JSONDecodeError:
            report = {
                "Overall Score": 0,
                "Section-wise Scores": {},
                "Strengths": [],
                "Weaknesses": ["Could not parse evaluation"],
                "Improvement Suggestions": [],
                "Recommended Learning Areas": [],
                "Interview Summary": response.text if response else "Evaluation failed",
                "Hiring Readiness Estimate": "N/A"
            }
            return {"report": report}
        except Exception as e:
            error_msg = str(e)
            if "429" in error_msg and attempt < max_retries - 1:
                wait_time = (attempt + 1) * 15
                time.sleep(wait_time)
                continue
            raise HTTPException(status_code=500, detail=f"Evaluation failed: {error_msg}")

