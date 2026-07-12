from celery import Celery
from app.core.config import settings

celery_app = Celery(
    "ai_interview_worker",
    broker=settings.CELERY_BROKER_URL,
    backend=settings.CELERY_RESULT_BACKEND
)

celery_app.conf.task_routes = {
    "app.worker.evaluate_interview_task": "main-queue"
}
