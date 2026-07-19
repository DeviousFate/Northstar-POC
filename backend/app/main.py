from contextlib import asynccontextmanager
from pathlib import Path
from typing import Annotated

from fastapi import Depends, FastAPI, File, HTTPException, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from .config import get_settings
from .database import Base, SessionLocal, engine, get_db
from .models import Borrower, Document, FinancialSnapshot
from .schemas import (
    BorrowerCreate,
    BorrowerRead,
    CloudStatus,
    DocumentRead,
    PortfolioSummary,
    StressTestRequest,
    StressTestResult,
)
from .seed import seed_demo_data
from .services.cloud import CloudConnections
from .services.credit import assess_borrower, latest_financial, run_stress_test

settings = get_settings()
cloud = CloudConnections(settings)
DatabaseSession = Annotated[Session, Depends(get_db)]
UploadedFile = Annotated[UploadFile, File()]


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(engine)
    if settings.seed_demo_data:
        with SessionLocal() as db:
            seed_demo_data(db)
    yield


app = FastAPI(
    title=settings.app_name,
    version="0.1.0",
    description="Explainable commercial underwriting and portfolio monitoring API.",
    lifespan=lifespan,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def borrower_query():
    return select(Borrower).options(
        selectinload(Borrower.financials), selectinload(Borrower.documents)
    )


def serialize_borrower(borrower: Borrower) -> BorrowerRead:
    data = BorrowerRead.model_validate(
        {**borrower.__dict__, "assessment": assess_borrower(borrower)}
    )
    return data


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "healthy", "environment": settings.app_env}


@app.get("/api/v1/cloud/status", response_model=CloudStatus)
def cloud_status() -> CloudStatus:
    return CloudStatus(
        project_configured=bool(settings.gcp_project_id),
        document_storage="Cloud Storage" if settings.gcs_document_bucket else "Not configured",
        event_bus="Pub/Sub" if settings.pubsub_underwriting_topic else "Not configured",
    )


@app.get("/api/v1/borrowers", response_model=list[BorrowerRead])
def list_borrowers(db: DatabaseSession) -> list[BorrowerRead]:
    borrowers = db.scalars(borrower_query().order_by(Borrower.updated_at.desc())).all()
    return [serialize_borrower(borrower) for borrower in borrowers]


@app.get("/api/v1/borrowers/{borrower_id}", response_model=BorrowerRead)
def get_borrower(borrower_id: str, db: DatabaseSession) -> BorrowerRead:
    borrower = db.scalar(borrower_query().where(Borrower.id == borrower_id))
    if not borrower:
        raise HTTPException(status_code=404, detail="Borrower not found")
    return serialize_borrower(borrower)


@app.post("/api/v1/borrowers", response_model=BorrowerRead, status_code=status.HTTP_201_CREATED)
def create_borrower(payload: BorrowerCreate, db: DatabaseSession) -> BorrowerRead:
    borrower_data = payload.model_dump(exclude={"financials"})
    borrower = Borrower(**borrower_data)
    borrower.financials.append(FinancialSnapshot(**payload.financials.model_dump()))
    db.add(borrower)
    db.commit()
    borrower = db.scalar(borrower_query().where(Borrower.id == borrower.id))
    assert borrower is not None
    assessment = serialize_borrower(borrower)
    try:
        cloud.publish(
            "borrower.created",
            {"borrower_id": borrower.id, "risk_score": assessment.assessment.score},
        )
    except Exception:
        # Cloud event delivery is non-blocking; production should route this to structured logging.
        pass
    return assessment


@app.post("/api/v1/borrowers/{borrower_id}/stress-test", response_model=StressTestResult)
def stress_test(
    borrower_id: str, payload: StressTestRequest, db: DatabaseSession
) -> StressTestResult:
    borrower = db.scalar(borrower_query().where(Borrower.id == borrower_id))
    if not borrower:
        raise HTTPException(status_code=404, detail="Borrower not found")
    return run_stress_test(borrower, payload)


@app.post("/api/v1/borrowers/{borrower_id}/documents", response_model=DocumentRead)
def upload_document(
    borrower_id: str,
    file: UploadedFile,
    db: DatabaseSession,
) -> Document:
    borrower = db.get(Borrower, borrower_id)
    if not borrower:
        raise HTTPException(status_code=404, detail="Borrower not found")
    safe_name = Path(file.filename or "document").name
    try:
        uri = cloud.upload_document(
            borrower_id, safe_name, file.content_type or "application/octet-stream", file.file
        )
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    document = Document(
        borrower_id=borrower_id,
        filename=safe_name,
        content_type=file.content_type or "application/octet-stream",
        storage_uri=uri,
    )
    db.add(document)
    db.commit()
    db.refresh(document)
    return document


@app.get("/api/v1/portfolio/summary", response_model=PortfolioSummary)
def portfolio_summary(db: DatabaseSession) -> PortfolioSummary:
    borrowers = db.scalars(borrower_query()).all()
    if not borrowers:
        return PortfolioSummary(
            total_exposure=0,
            borrower_count=0,
            average_risk_score=0,
            weighted_average_dscr=0,
            review_count=0,
            industry_exposure={},
            risk_distribution={},
        )
    total_exposure = sum(float(item.requested_amount) for item in borrowers)
    industry_exposure: dict[str, float] = {}
    risk_distribution: dict[str, int] = {}
    weighted_dscr = 0.0
    scores = []
    review_count = 0
    for borrower in borrowers:
        amount = float(borrower.requested_amount)
        assessment = assess_borrower(borrower)
        financials = latest_financial(borrower)
        dscr = float(financials.ebitda / financials.annual_debt_service)
        weighted_dscr += dscr * amount
        scores.append(assessment.score)
        industry_exposure[borrower.industry] = industry_exposure.get(borrower.industry, 0) + amount
        risk_distribution[assessment.grade] = risk_distribution.get(assessment.grade, 0) + 1
        if assessment.recommendation not in {"Approve", "Approve with standard covenants"}:
            review_count += 1
    return PortfolioSummary(
        total_exposure=round(total_exposure, 2),
        borrower_count=len(borrowers),
        average_risk_score=round(sum(scores) / len(scores), 1),
        weighted_average_dscr=round(weighted_dscr / total_exposure, 2) if total_exposure else 0,
        review_count=review_count,
        industry_exposure=industry_exposure,
        risk_distribution=risk_distribution,
    )
