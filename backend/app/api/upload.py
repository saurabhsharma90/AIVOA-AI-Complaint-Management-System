from io import BytesIO

from fastapi import APIRouter, File, HTTPException, UploadFile
from pypdf import PdfReader

from app.ai.complaint_agent import complaint_graph

router = APIRouter(
    prefix="/api/upload",
    tags=["Upload"],
)


@router.post("/pdf")
async def upload_pdf(file: UploadFile = File(...)):
    if file.content_type != "application/pdf":
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are supported.",
        )

    file_content = await file.read()

    try:
        reader = PdfReader(BytesIO(file_content))

        extracted_text = "\n".join(
            page.extract_text() or ""
            for page in reader.pages
        ).strip()

    except Exception as exc:
        raise HTTPException(
            status_code=400,
            detail=f"Could not read PDF: {exc}",
        )

    if not extracted_text:
        raise HTTPException(
            status_code=400,
            detail="No readable text found in the PDF.",
        )

    try:
        result = complaint_graph.invoke(
            {
                "complaint_text": extracted_text,
                "ai_summary": "",
                "severity": "",
                "priority": "",
                "risk_assessment": "",
            }
        )

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"AI analysis failed: {exc}",
        )

    return {
        "filename": file.filename,
        "extracted_text": extracted_text,
        "ai_analysis": {
            "summary": result["ai_summary"],
            "severity": result["severity"],
            "priority": result["priority"],
            "risk_assessment": result["risk_assessment"],
        },
    }