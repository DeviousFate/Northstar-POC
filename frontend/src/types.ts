export interface RiskMetric {
  label: string
  value: number
  display_value: string
  assessment: string
  score_impact: number
}

export interface RiskAssessment {
  score: number
  grade: string
  recommendation: string
  summary: string
  metrics: RiskMetric[]
}

export interface Financials {
  id: string
  year: number
  revenue: string
  ebitda: string
  total_debt: string
  annual_debt_service: string
  current_assets: string
  current_liabilities: string
  created_at: string
}

export interface Borrower {
  id: string
  legal_name: string
  industry: string
  years_in_business: number
  requested_amount: string
  loan_purpose: string
  status: string
  created_at: string
  updated_at: string
  financials: Financials[]
  documents: Array<{
    id: string
    filename: string
    content_type: string
    storage_uri: string
    created_at: string
  }>
  assessment: RiskAssessment
}

export interface PortfolioSummary {
  total_exposure: number
  borrower_count: number
  average_risk_score: number
  weighted_average_dscr: number
  review_count: number
  industry_exposure: Record<string, number>
  risk_distribution: Record<string, number>
}

export interface StressResult {
  base_dscr: number
  stressed_revenue: number
  stressed_ebitda: number
  stressed_debt_service: number
  stressed_dscr: number
  dscr_change_pct: number
  outcome: 'Pass' | 'Watch' | 'Fail'
}

export interface CloudStatus {
  provider: string
  project_configured: boolean
  document_storage: string
  event_bus: string
}

export interface BorrowerInput {
  legal_name: string
  industry: string
  years_in_business: number
  requested_amount: number
  loan_purpose: string
  financials: {
    year: number
    revenue: number
    ebitda: number
    total_debt: number
    annual_debt_service: number
    current_assets: number
    current_liabilities: number
  }
}
