from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.db.models import EvaluationReport, InterviewSession
from app.worker import evaluate_interview_task

router = APIRouter()

class EvaluationRequest(BaseModel):
    session_id: str
    transcript: str

@router.post("/evaluate")
async def evaluate_interview(request: EvaluationRequest, db: Session = Depends(get_db)):
    # Verify session exists
    session = db.query(InterviewSession).filter(InterviewSession.id == request.session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
        
    # Enqueue the background task
    task = evaluate_interview_task.delay(request.session_id, request.transcript)
    
    return {
        "message": "Evaluation task enqueued successfully", 
        "task_id": task.id
    }

@router.get("/evaluate/{session_id}")
async def get_evaluation_report(session_id: str, db: Session = Depends(get_db)):
    report = db.query(EvaluationReport).filter(EvaluationReport.session_id == session_id).first()
    
    if not report:
        raise HTTPException(status_code=404, detail="Report not found or evaluation still in progress")
        
    return {
        "session_id": report.session_id,
        "score_data": report.score_data,
        "created_at": report.created_at
    }
