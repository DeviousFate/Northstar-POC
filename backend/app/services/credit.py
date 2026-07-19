from dataclasses import dataclass
from decimal import Decimal

from ..models import Borrower, FinancialSnapshot
from ..schemas import RiskAssessment, RiskMetric, StressTestRequest, StressTestResult


def safe_ratio(numerator: Decimal, denominator: Decimal) -> float:
    return float(numerator / denominator) if denominator else 0.0


@dataclass(frozen=True)
class MetricRule:
    label: str
    value: float
    display: str
    assessment: str
    impact: int


def latest_financial(borrower: Borrower) -> FinancialSnapshot:
    if not borrower.financials:
        raise ValueError("Borrower has no financial statements")
    return max(borrower.financials, key=lambda item: item.year)


def _dscr_rule(value: float) -> MetricRule:
    if value >= 1.5:
        return MetricRule("Debt service coverage", value, f"{value:.2f}x", "Strong", 16)
    if value >= 1.25:
        return MetricRule("Debt service coverage", value, f"{value:.2f}x", "Acceptable", 9)
    if value >= 1.0:
        return MetricRule("Debt service coverage", value, f"{value:.2f}x", "Thin", -8)
    return MetricRule("Debt service coverage", value, f"{value:.2f}x", "Insufficient", -24)


def _leverage_rule(value: float) -> MetricRule:
    if value <= 2.0:
        return MetricRule("Debt / EBITDA", value, f"{value:.2f}x", "Conservative", 14)
    if value <= 3.5:
        return MetricRule("Debt / EBITDA", value, f"{value:.2f}x", "Moderate", 6)
    if value <= 5.0:
        return MetricRule("Debt / EBITDA", value, f"{value:.2f}x", "Elevated", -10)
    return MetricRule("Debt / EBITDA", value, f"{value:.2f}x", "High", -20)


def _liquidity_rule(value: float) -> MetricRule:
    if value >= 1.5:
        return MetricRule("Current ratio", value, f"{value:.2f}x", "Strong", 10)
    if value >= 1.2:
        return MetricRule("Current ratio", value, f"{value:.2f}x", "Adequate", 5)
    if value >= 1.0:
        return MetricRule("Current ratio", value, f"{value:.2f}x", "Tight", -5)
    return MetricRule("Current ratio", value, f"{value:.2f}x", "Deficit", -14)


def _margin_rule(value: float) -> MetricRule:
    if value >= 0.20:
        return MetricRule("EBITDA margin", value, f"{value * 100:.1f}%", "Strong", 10)
    if value >= 0.12:
        return MetricRule("EBITDA margin", value, f"{value * 100:.1f}%", "Healthy", 6)
    if value >= 0.06:
        return MetricRule("EBITDA margin", value, f"{value * 100:.1f}%", "Narrow", -4)
    return MetricRule("EBITDA margin", value, f"{value * 100:.1f}%", "Weak", -12)


def assess_borrower(borrower: Borrower) -> RiskAssessment:
    financials = latest_financial(borrower)
    rules = [
        _dscr_rule(safe_ratio(financials.ebitda, financials.annual_debt_service)),
        _leverage_rule(safe_ratio(financials.total_debt, financials.ebitda)),
        _liquidity_rule(safe_ratio(financials.current_assets, financials.current_liabilities)),
        _margin_rule(safe_ratio(financials.ebitda, financials.revenue)),
    ]
    history_impact = (
        6
        if borrower.years_in_business >= 10
        else 2
        if borrower.years_in_business >= 3
        else -8
    )
    history_assessment = (
        "Established" if history_impact == 6 else "Developing" if history_impact == 2 else "Limited"
    )
    rules.append(
        MetricRule(
            "Operating history",
            float(borrower.years_in_business),
            f"{borrower.years_in_business} years",
            history_assessment,
            history_impact,
        )
    )

    score = max(0, min(100, 50 + sum(rule.impact for rule in rules)))
    if score >= 80:
        grade, recommendation = "A", "Approve"
    elif score >= 65:
        grade, recommendation = "B", "Approve with standard covenants"
    elif score >= 50:
        grade, recommendation = "C", "Manual review"
    elif score >= 35:
        grade, recommendation = "D", "Escalate or restructure"
    else:
        grade, recommendation = "E", "Decline"

    strongest = max(rules, key=lambda rule: rule.impact)
    weakest = min(rules, key=lambda rule: rule.impact)
    summary = (
        f"{strongest.label} is the primary strength; "
        f"{weakest.label.lower()} is the principal risk."
    )
    return RiskAssessment(
        score=score,
        grade=grade,
        recommendation=recommendation,
        summary=summary,
        metrics=[
            RiskMetric(
                label=rule.label,
                value=round(rule.value, 4),
                display_value=rule.display,
                assessment=rule.assessment,
                score_impact=rule.impact,
            )
            for rule in rules
        ],
    )


def run_stress_test(borrower: Borrower, scenario: StressTestRequest) -> StressTestResult:
    financials = latest_financial(borrower)
    revenue = float(financials.revenue)
    ebitda = float(financials.ebitda)
    debt_service = float(financials.annual_debt_service)
    debt = float(financials.total_debt)
    base_margin = ebitda / revenue

    stressed_revenue = revenue * (1 - scenario.revenue_decline_pct / 100)
    stressed_margin = max(-1.0, base_margin - scenario.margin_compression_pct / 100)
    stressed_ebitda = stressed_revenue * stressed_margin
    stressed_debt_service = debt_service + debt * scenario.rate_increase_bps / 10_000
    base_dscr = ebitda / debt_service
    stressed_dscr = stressed_ebitda / stressed_debt_service if stressed_debt_service else 0
    change = ((stressed_dscr / base_dscr) - 1) * 100 if base_dscr else -100

    outcome = "Pass" if stressed_dscr >= 1.25 else "Watch" if stressed_dscr >= 1.0 else "Fail"
    return StressTestResult(
        base_dscr=round(base_dscr, 2),
        stressed_revenue=round(stressed_revenue, 2),
        stressed_ebitda=round(stressed_ebitda, 2),
        stressed_debt_service=round(stressed_debt_service, 2),
        stressed_dscr=round(stressed_dscr, 2),
        dscr_change_pct=round(change, 1),
        outcome=outcome,
    )
