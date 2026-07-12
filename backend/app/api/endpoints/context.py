from fastapi import APIRouter, UploadFile, File, Depends
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.db.models import InterviewSession
from app.services.document_parser import DocumentParser
import uuid

router = APIRouter()

@router.post("/context")
async def upload_context(resume: UploadFile = File(None), jd: UploadFile = File(None), db: Session = Depends(get_db)):
    resume_text = ""
    jd_text = ""
    
    if resume:
        resume_text = await DocumentParser.extract_text(resume)
        
    if jd:
        jd_text = await DocumentParser.extract_text(jd)
        
    context_id = str(uuid.uuid4())
    
    # Store these parsed texts in the DB associated with the context_id
    new_session = InterviewSession(
        id=context_id,
        resume_text=resume_text,
        jd_text=jd_text,
        status="created"
    )
    db.add(new_session)
    db.commit()
    
    return {
        "context_id": context_id,
        "resume_text": resume_text[:10000], # limit length to prevent massive prompt
        "jd_text": jd_text[:10000]
    }
