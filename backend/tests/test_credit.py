from decimal import Decimal

from app.models import Borrower, FinancialSnapshot
from app.schemas import StressTestRequest
from app.services.credit import assess_borrower, run_stress_test


def borrower_with(financials: FinancialSnapshot, years: int = 10) -> Borrower:
    return Borrower(
        legal_name="Test Company",
        industry="Services",
        years_in_business=years,
        requested_amount=Decimal("1000000"),
        loan_purpose="Growth",
        financials=[financials],
    )


def test_strong_borrower_receives_approval():
    borrower = borrower_with(
        FinancialSnapshot(
            year=2025,
            revenue=Decimal("5000000"),
            ebitda=Decimal("1250000"),
            total_debt=Decimal("1500000"),
            annual_debt_service=Decimal("500000"),
            current_assets=Decimal("2000000"),
            current_liabilities=Decimal("1000000"),
        )
    )
    result = assess_borrower(borrower)
    assert result.grade == "A"
    assert result.recommendation == "Approve"
    assert result.score == 100


def test_stress_scenario_reduces_dscr_and_can_fail():
    borrower = borrower_with(
        FinancialSnapshot(
            year=2025,
            revenue=Decimal("5000000"),
            ebitda=Decimal("750000"),
            total_debt=Decimal("3000000"),
            annual_debt_service=Decimal("500000"),
            current_assets=Decimal("1000000"),
            current_liabilities=Decimal("800000"),
        )
    )
    result = run_stress_test(
        borrower,
        StressTestRequest(revenue_decline_pct=20, margin_compression_pct=4, rate_increase_bps=300),
    )
    assert result.stressed_dscr < result.base_dscr
    assert result.outcome == "Fail"

