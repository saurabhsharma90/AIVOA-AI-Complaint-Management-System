from datetime import date, datetime

from pydantic import BaseModel, ConfigDict


class ComplaintBase(BaseModel):
    complaint_source: str | None = None
    customer_name: str | None = None

    product_name: str | None = None
    product_strength: str | None = None
    batch_number: str | None = None

    manufacturing_date: date | None = None
    expiry_date: date | None = None

    quantity_affected: int | None = None

    complaint_type: str | None = None
    complaint_date: date | None = None

    description: str | None = None

    severity: str | None = None
    priority: str | None = None

    ai_summary: str | None = None
    ai_risk_assessment: str | None = None

    status: str = "Pending Triage"


class ComplaintCreate(ComplaintBase):
    pass


class ComplaintResponse(ComplaintBase):
    id: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)