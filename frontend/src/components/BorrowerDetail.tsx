import { useEffect, useState } from 'react'
import { Activity, ArrowDownRight, FileText, Gauge, X } from 'lucide-react'
import { api } from '../api'
import type { Borrower, StressResult } from '../types'
import { RiskBadge } from './RiskBadge'

const money = (value: string | number, compact = false) => new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', maximumFractionDigits: compact ? 1 : 0, notation: compact ? 'compact' : 'standard',
}).format(Number(value))

export function BorrowerDetail({ borrower, onClose }: { borrower: Borrower | null; onClose: () => void }) {
  const [scenario, setScenario] = useState({ revenue_decline_pct: 10, margin_compression_pct: 2, rate_increase_bps: 200 })
  const [result, setResult] = useState<StressResult | null>(null)
  const [running, setRunning] = useState(false)
  useEffect(() => { setResult(null) }, [borrower?.id])
  if (!borrower) return null
  const financials = [...borrower.financials].sort((a, b) => b.year - a.year)[0]

  async function run() {
    setRunning(true)
    try { setResult(await api.stressTest(borrower!.id, scenario)) } finally { setRunning(false) }
  }

  return (
    <div className="detail-shell">
      <div className="detail-backdrop" onClick={onClose} />
      <aside className="detail-panel">
        <div className="detail-head">
          <button className="icon-button" onClick={onClose} aria-label="Close"><X size={19} /></button>
          <span>Credit analysis</span><button className="button secondary compact"><FileText size={15} /> Memo</button>
        </div>
        <div className="borrower-hero">
          <div><small>{borrower.industry}</small><h2>{borrower.legal_name}</h2><p>{borrower.loan_purpose}</p></div>
          <RiskBadge grade={borrower.assessment.grade} score={borrower.assessment.score} />
        </div>
        <div className="recommendation"><Gauge size={18} /><div><small>Recommendation</small><strong>{borrower.assessment.recommendation}</strong><p>{borrower.assessment.summary}</p></div></div>
        <section className="detail-section">
          <div className="section-title"><div><small>Latest financials</small><h3>{financials.year} performance</h3></div><span>{borrower.years_in_business} yrs operating</span></div>
          <div className="financial-grid">
            <div><small>Revenue</small><strong>{money(financials.revenue, true)}</strong></div>
            <div><small>EBITDA</small><strong>{money(financials.ebitda, true)}</strong></div>
            <div><small>Total debt</small><strong>{money(financials.total_debt, true)}</strong></div>
            <div><small>Request</small><strong>{money(borrower.requested_amount, true)}</strong></div>
          </div>
        </section>
        <section className="detail-section">
          <div className="section-title"><div><small>Explainable model</small><h3>Risk factors</h3></div><span>Score {borrower.assessment.score}/100</span></div>
          <div className="factor-list">
            {borrower.assessment.metrics.map((metric) => (
              <div className="factor" key={metric.label}>
                <div><strong>{metric.label}</strong><small>{metric.assessment}</small></div>
                <b>{metric.display_value}</b>
                <span className={metric.score_impact >= 0 ? 'positive' : 'negative'}>{metric.score_impact > 0 ? '+' : ''}{metric.score_impact}</span>
              </div>
            ))}
          </div>
        </section>
        <section className="detail-section stress-section">
          <div className="section-title"><div><small>Downside analysis</small><h3>Stress scenario</h3></div><Activity size={20} /></div>
          <div className="sliders">
            <label><span>Revenue decline <b>{scenario.revenue_decline_pct}%</b></span><input type="range" min="0" max="40" value={scenario.revenue_decline_pct} onChange={(e) => setScenario({ ...scenario, revenue_decline_pct: Number(e.target.value) })} /></label>
            <label><span>Margin compression <b>{scenario.margin_compression_pct}%</b></span><input type="range" min="0" max="10" step="0.5" value={scenario.margin_compression_pct} onChange={(e) => setScenario({ ...scenario, margin_compression_pct: Number(e.target.value) })} /></label>
            <label><span>Rate increase <b>{scenario.rate_increase_bps} bps</b></span><input type="range" min="0" max="800" step="50" value={scenario.rate_increase_bps} onChange={(e) => setScenario({ ...scenario, rate_increase_bps: Number(e.target.value) })} /></label>
          </div>
          <button className="button dark full" onClick={run} disabled={running}>{running ? 'Running scenario…' : 'Run downside scenario'}</button>
          {result && <div className={`stress-result ${result.outcome.toLowerCase()}`}><div><small>Stressed DSCR</small><strong>{result.stressed_dscr.toFixed(2)}x</strong></div><div><small>Change from base</small><strong><ArrowDownRight size={15} />{result.dscr_change_pct}%</strong></div><span>{result.outcome}</span></div>}
        </section>
      </aside>
    </div>
  )
}

