from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

from .models import Borrower, FinancialSnapshot


def seed_demo_data(db: Session) -> None:
    if db.scalar(select(Borrower.id).limit(1)):
        return
    borrowers = [
        Borrower(
            legal_name="Atlas Manufacturing Co.",
            industry="Industrial Manufacturing",
            years_in_business=18,
            requested_amount=Decimal("2500000"),
            loan_purpose="New production line and working capital",
            status="In review",
            financials=[
                FinancialSnapshot(
                    year=2025,
                    revenue=Decimal("12400000"),
                    ebitda=Decimal("2232000"),
                    total_debt=Decimal("5100000"),
                    annual_debt_service=Decimal("1280000"),
                    current_assets=Decimal("3600000"),
                    current_liabilities=Decimal("2200000"),
                )
            ],
        ),
        Borrower(
            legal_name="Juniper Health Partners",
            industry="Healthcare Services",
            years_in_business=9,
            requested_amount=Decimal("1200000"),
            loan_purpose="Acquire two outpatient clinics",
            status="Approved",
            financials=[
                FinancialSnapshot(
                    year=2025,
                    revenue=Decimal("7800000"),
                    ebitda=Decimal("1560000"),
                    total_debt=Decimal("2300000"),
                    annual_debt_service=Decimal("720000"),
                    current_assets=Decimal("1900000"),
                    current_liabilities=Decimal("1050000"),
                )
            ],
        ),
        Borrower(
            legal_name="Northwind Logistics LLC",
            industry="Transportation & Logistics",
            years_in_business=4,
            requested_amount=Decimal("3100000"),
            loan_purpose="Fleet expansion and refinancing",
            status="Needs attention",
            financials=[
                FinancialSnapshot(
                    year=2025,
                    revenue=Decimal("9600000"),
                    ebitda=Decimal("720000"),
                    total_debt=Decimal("3900000"),
                    annual_debt_service=Decimal("810000"),
                    current_assets=Decimal("1450000"),
                    current_liabilities=Decimal("1520000"),
                )
            ],
        ),
    ]
    db.add_all(borrowers)
    db.commit()
