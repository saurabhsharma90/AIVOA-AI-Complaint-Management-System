from fastapi import APIRouter
from pydantic import BaseModel

from app.ai.complaint_agent import complaint_graph

router = APIRouter(
    prefix="/api/ai",
    tags=["AI"],
)


class ComplaintAnalysisRequest(BaseModel):
    complaint_text: str


class ComplaintAnalysisResponse(BaseModel):
    summary: str
    severity: str
    priority: str
    risk_assessment: str


@router.post("/analyze", response_model=ComplaintAnalysisResponse)
def analyze_complaint(request: ComplaintAnalysisRequest):
    result = complaint_graph.invoke(
        {
            "complaint_text": request.complaint_text,
            "ai_summary": "",
            "severity": "",
            "priority": "",
            "risk_assessment": "",
        }
    )

    return ComplaintAnalysisResponse(
        summary=result["ai_summary"],
        severity=result["severity"],
        priority=result["priority"],
        risk_assessment=result["risk_assessment"],
    )