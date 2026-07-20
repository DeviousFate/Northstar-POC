import type { Borrower, BorrowerInput, CloudStatus, PortfolioSummary, StressResult } from './types'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1'

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  })
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Request failed' }))
    throw new Error(error.detail || 'Request failed')
  }
  return response.json() as Promise<T>
}

export const api = {
  borrowers: () => request<Borrower[]>('/borrowers'),
  portfolio: () => request<PortfolioSummary>('/portfolio/summary'),
  cloudStatus: () => request<CloudStatus>('/cloud/status'),
  createBorrower: (payload: BorrowerInput) =>
    request<Borrower>('/borrowers', { method: 'POST', body: JSON.stringify(payload) }),
  stressTest: (
    id: string,
    payload: { revenue_decline_pct: number; margin_compression_pct: number; rate_increase_bps: number },
  ) => request<StressResult>(`/borrowers/${id}/stress-test`, { method: 'POST', body: JSON.stringify(payload) }),
}
