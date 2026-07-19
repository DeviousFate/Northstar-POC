from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class FinancialInput(BaseModel):
    year: int = Field(ge=2000, le=2100)
    revenue: Decimal = Field(gt=0)
    ebitda: Decimal
    total_debt: Decimal = Field(ge=0)
    annual_debt_service: Decimal = Field(gt=0)
    current_assets: Decimal = Field(ge=0)
    current_liabilities: Decimal = Field(gt=0)


class FinancialRead(FinancialInput):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime


class BorrowerCreate(BaseModel):
    legal_name: str = Field(min_length=2, max_length=160)
    industry: str = Field(min_length=2, max_length=100)
    years_in_business: int = Field(ge=0, le=250)
    requested_amount: Decimal = Field(gt=0)
    loan_purpose: str = Field(min_length=3, max_length=300)
    financials: FinancialInput


class RiskMetric(BaseModel):
    label: str
    value: float
    display_value: str
    assessment: str
    score_impact: int


class RiskAssessment(BaseModel):
    score: int
    grade: str
    recommendation: str
    summary: str
    metrics: list[RiskMetric]


class DocumentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    filename: str
    content_type: str
    storage_uri: str
    created_at: datetime


class BorrowerRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    legal_name: str
    industry: str
    years_in_business: int
    requested_amount: Decimal
    loan_purpose: str
    status: str
    created_at: datetime
    updated_at: datetime
    financials: list[FinancialRead]
    documents: list[DocumentRead]
    assessment: RiskAssessment


class StressTestRequest(BaseModel):
    revenue_decline_pct: float = Field(default=10, ge=0, le=80)
    margin_compression_pct: float = Field(default=2, ge=0, le=50)
    rate_increase_bps: int = Field(default=200, ge=0, le=2000)


class StressTestResult(BaseModel):
    base_dscr: float
    stressed_revenue: float
    stressed_ebitda: float
    stressed_debt_service: float
    stressed_dscr: float
    dscr_change_pct: float
    outcome: str


class PortfolioSummary(BaseModel):
    total_exposure: float
    borrower_count: int
    average_risk_score: float
    weighted_average_dscr: float
    review_count: int
    industry_exposure: dict[str, float]
    risk_distribution: dict[str, int]


class CloudStatus(BaseModel):
    provider: str = "Google Cloud Platform"
    project_configured: bool
    document_storage: str
    event_bus: str

