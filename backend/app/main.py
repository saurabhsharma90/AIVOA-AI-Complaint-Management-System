from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.complaints import router as complaints_router
from app.api.ai import router as ai_router
from app.api.upload import router as upload_router

app = FastAPI(
    title="AIVOA Customer Complaint Management System",
    description="AI-powered customer complaint management API",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(complaints_router)
app.include_router(ai_router)
app.include_router(upload_router)


@app.get("/")
def root():
    return {
        "message": "AIVOA Complaint Management API is running",
        "status": "success",
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "AIVOA Backend",
    }
