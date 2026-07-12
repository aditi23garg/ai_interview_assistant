from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text, JSON
from sqlalchemy.sql import func
from app.db.session import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class InterviewSession(Base):
    __tablename__ = "interview_sessions"

    id = Column(String, primary_key=True, index=True) # context_id / session_id
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    resume_uri = Column(String, nullable=True)
    jd_uri = Column(String, nullable=True)
    resume_text = Column(Text, nullable=True)
    jd_text = Column(Text, nullable=True)
    status = Column(String, default="created")
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class EvaluationReport(Base):
    __tablename__ = "evaluation_reports"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(String, ForeignKey("interview_sessions.id"))
    transcript = Column(Text, nullable=True)
    score_data = Column(JSON, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
