from uuid import uuid4

from fastapi.testclient import TestClient

from app.main import app


def test_underwriting_workflow_end_to_end():
    with TestClient(app) as client:
        health = client.get("/health")
        assert health.status_code == 200
        assert health.json()["status"] == "healthy"

        created = client.post(
            "/api/v1/borrowers",
            json={
                "legal_name": f"Integration Test {uuid4().hex[:8]}",
                "industry": "Business Services",
                "years_in_business": 12,
                "requested_amount": 750000,
                "loan_purpose": "Working capital expansion",
                "financials": {
                    "year": 2025,
                    "revenue": 4200000,
                    "ebitda": 840000,
                    "total_debt": 1300000,
                    "annual_debt_service": 400000,
                    "current_assets": 1500000,
                    "current_liabilities": 800000,
                },
            },
        )
        assert created.status_code == 201
        borrower = created.json()
        assert borrower["assessment"]["grade"] in {"A", "B"}
        assert len(borrower["assessment"]["metrics"]) == 5

        scenario = client.post(
            f"/api/v1/borrowers/{borrower['id']}/stress-test",
            json={
                "revenue_decline_pct": 15,
                "margin_compression_pct": 3,
                "rate_increase_bps": 250,
            },
        )
        assert scenario.status_code == 200
        assert scenario.json()["stressed_dscr"] < scenario.json()["base_dscr"]

        portfolio = client.get("/api/v1/portfolio/summary")
        assert portfolio.status_code == 200
        assert portfolio.json()["borrower_count"] >= 4

