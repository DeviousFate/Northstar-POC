# Northstar Credit

Northstar is an explainable commercial credit-analysis and portfolio-monitoring application. It combines a React analyst workspace with a Python API, deterministic underwriting rules, interactive stress testing, PostgreSQL persistence, container packaging, and Google Cloud adapters.

## What is included

- Borrower and credit-request intake
- Financial spreading for the latest fiscal period
- Transparent scoring for DSCR, leverage, liquidity, margin, and operating history
- Approval recommendations with visible score impacts
- Interactive revenue, margin, and interest-rate stress scenarios
- Portfolio exposure, risk distribution, concentration, and exception summaries
- Cloud Storage document uploads and Pub/Sub underwriting events when configured
- Docker Compose for local containers and GKE manifests with Cloud SQL Proxy

## Architecture

```text
React + nginx                 FastAPI services
Analyst dashboard  ───────▶  underwriting, stress tests, portfolio API
                                  │          │             │
                              PostgreSQL  Cloud Storage  Pub/Sub
                                  │
                             Cloud SQL Proxy

Both application containers run on GKE and scale independently.
```

## Run locally

### Without Docker

Python 3.11+ and Node 22+ are recommended.

```powershell
python -m venv .venv
.\.venv\Scripts\python -m pip install -r backend\requirements-dev.txt
Push-Location backend
..\.venv\Scripts\python -m uvicorn app.main:app --reload
```

In a second terminal:

```powershell
Push-Location frontend
npm.cmd install
npm.cmd run dev
```

Open `http://localhost:5173`. API documentation is available at `http://localhost:8000/docs`. The default development configuration creates a SQLite database and three demo borrowers.

### With Docker Compose

```powershell
docker compose up --build
```

Open `http://localhost:8080`. Compose uses PostgreSQL and persists it in a named volume.

## Configuration

Copy `.env.example` to `.env`. The GCP variables are optional locally:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | SQLAlchemy SQLite or PostgreSQL connection URL |
| `CORS_ORIGINS` | Comma-separated trusted UI origins |
| `SEED_DEMO_DATA` | Add sample applications when the database is empty |
| `GCP_PROJECT_ID` | Google Cloud project used by client libraries |
| `GCS_DOCUMENT_BUCKET` | Private bucket for borrower documents |
| `PUBSUB_UNDERWRITING_TOPIC` | Topic receiving underwriting lifecycle events |

GCP clients use Application Default Credentials. No service-account keys are stored in the repository.

## Deploy to Google Kubernetes Engine

1. Create an Artifact Registry repository, GKE cluster, private Cloud SQL for PostgreSQL instance, private Cloud Storage bucket, and Pub/Sub topic.
2. Create the Google service account `northstar-api`, grant only Cloud SQL Client, Storage Object User on the document bucket, and Pub/Sub Publisher on the topic.
3. Bind that account to the Kubernetes service account with GKE Workload Identity.
4. Replace placeholders in `k8s/configmap.yaml` and configure the production web origin.
5. Copy `k8s/secret.example.yaml` to `k8s/secret.yaml`, inject the database URL through your secret-management workflow, and apply it separately.
6. Apply the manifests and build images with `gcloud builds submit --config cloudbuild.yaml`.

The checked-in Cloud Build pipeline builds both images, pushes them to Artifact Registry, deploys the manifests, and updates the web image. Production teams should add an approval gate and vulnerability policy before promotion.

## Verification

```powershell
Push-Location backend
..\.venv\Scripts\python -m pytest
..\.venv\Scripts\python -m ruff check .

Push-Location ..\frontend
npm.cmd run build
```

## Credit and security controls

Disclaimer for legal reasons:
The current scorecard is a transparent demonstration policy, not a validated lending model. Before real credit decisions, add identity and role-based access, encryption and retention policies, model governance, adverse-action reason mapping, fair-lending testing, data lineage, immutable audit events, approval authorities, migrations, backups, and institution-specific policy validation. Keep a human decision-maker in the approval workflow.

