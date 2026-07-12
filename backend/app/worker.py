import os
import json
import google.generativeai as genai
from app.core.celery_app import celery_app
from app.db.session import SessionLocal
from app.db.models import EvaluationReport, InterviewSession

# Ensure API key is configured
genai.configure(api_key=os.getenv("GEMINI_API_KEY"))

@celery_app.task(name="app.worker.evaluate_interview_task")
def evaluate_interview_task(session_id: str, transcript: str):
    db = SessionLocal()
    try:
        # Check if a report already exists to prevent duplicate processing
        existing_report = db.query(EvaluationReport).filter(EvaluationReport.session_id == session_id).first()
        if existing_report:
            return {"status": "already evaluated"}

        # Use Gemini 1.5 Pro for rigorous evaluation
        model = genai.GenerativeModel("gemini-1.5-pro")
        
        prompt = f"""
        You are an expert technical and HR interviewer. Please evaluate the following interview transcript.
        
        Transcript:
        {transcript}
        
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

        response = model.generate_content(prompt)
        
        try:
            # Simple cleanup in case the model wraps JSON in markdown blocks
            clean_text = response.text.replace("```json", "").replace("```", "").strip()
            score_data = json.loads(clean_text)
        except json.JSONDecodeError:
            score_data = {"error": "Failed to parse model output", "raw": response.text}

        report = EvaluationReport(
            session_id=session_id,
            transcript=transcript,
            score_data=score_data
        )
        db.add(report)
        
        # Update session status
        session = db.query(InterviewSession).filter(InterviewSession.id == session_id).first()
        if session:
            session.status = "evaluated"
            
        db.commit()
        return {"status": "success", "session_id": session_id}

    except Exception as e:
        db.rollback()
        return {"status": "failed", "error": str(e)}
    finally:
        db.close()
