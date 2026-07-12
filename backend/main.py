from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.endpoints import token, context, evaluate, evaluate_sync

app = FastAPI(title="AI Interview Voice Assistant API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # For development; restrict in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(token.router, prefix="/api")
app.include_router(context.router, prefix="/api")
app.include_router(evaluate.router, prefix="/api")
app.include_router(evaluate_sync.router, prefix="/api")

@app.get("/health")
def health_check():
    return {"status": "ok"}
