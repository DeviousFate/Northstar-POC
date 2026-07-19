import uuid
from datetime import UTC, datetime
from decimal import Decimal

from sqlalchemy import DateTime, ForeignKey, Integer, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base


def utc_now() -> datetime:
    return datetime.now(UTC)


class Borrower(Base):
    __tablename__ = "borrowers"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    legal_name: Mapped[str] = mapped_column(String(160), index=True)
    industry: Mapped[str] = mapped_column(String(100), index=True)
    years_in_business: Mapped[int] = mapped_column(Integer)
    requested_amount: Mapped[Decimal] = mapped_column(Numeric(16, 2))
    loan_purpose: Mapped[str] = mapped_column(String(300))
    status: Mapped[str] = mapped_column(String(30), default="In review", index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, onupdate=utc_now
    )

    financials: Mapped[list["FinancialSnapshot"]] = relationship(
        back_populates="borrower", cascade="all, delete-orphan", order_by="FinancialSnapshot.year"
    )
    documents: Mapped[list["Document"]] = relationship(
        back_populates="borrower", cascade="all, delete-orphan"
    )


class FinancialSnapshot(Base):
    __tablename__ = "financial_snapshots"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    borrower_id: Mapped[str] = mapped_column(ForeignKey("borrowers.id"), index=True)
    year: Mapped[int] = mapped_column(Integer)
    revenue: Mapped[Decimal] = mapped_column(Numeric(16, 2))
    ebitda: Mapped[Decimal] = mapped_column(Numeric(16, 2))
    total_debt: Mapped[Decimal] = mapped_column(Numeric(16, 2))
    annual_debt_service: Mapped[Decimal] = mapped_column(Numeric(16, 2))
    current_assets: Mapped[Decimal] = mapped_column(Numeric(16, 2))
    current_liabilities: Mapped[Decimal] = mapped_column(Numeric(16, 2))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)

    borrower: Mapped[Borrower] = relationship(back_populates="financials")


class Document(Base):
    __tablename__ = "documents"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    borrower_id: Mapped[str] = mapped_column(ForeignKey("borrowers.id"), index=True)
    filename: Mapped[str] = mapped_column(String(255))
    content_type: Mapped[str] = mapped_column(String(100))
    storage_uri: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)

    borrower: Mapped[Borrower] = relationship(back_populates="documents")
