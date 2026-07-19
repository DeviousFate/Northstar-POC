import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, ArrowRight, BarChart3, Bell, Building2, ChevronDown, CircleDollarSign, Cloud, Command, FileSearch, LayoutDashboard, Menu, Plus, Search, Settings, ShieldCheck, Users } from 'lucide-react'
import { api } from './api'
import type { Borrower, BorrowerInput, PortfolioSummary } from './types'
import { BorrowerDetail } from './components/BorrowerDetail'
import { MetricCard } from './components/MetricCard'
import { NewApplication } from './components/NewApplication'
import { RiskBadge } from './components/RiskBadge'

const money = (value: string | number, compact = false) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: compact ? 1 : 0, notation: compact ? 'compact' : 'standard' }).format(Number(value))
const pct = (value: number, total: number) => total ? `${Math.round(value / total * 100)}%` : '0%'

function App() {
  const [borrowers, setBorrowers] = useState<Borrower[]>([])
  const [summary, setSummary] = useState<PortfolioSummary | null>(null)
  const [selected, setSelected] = useState<Borrower | null>(null)
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [newOpen, setNewOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [mobileNav, setMobileNav] = useState(false)

  async function load() {
    setLoading(true)
    try {
      const [borrowerData, portfolioData] = await Promise.all([api.borrowers(), api.portfolio()])
      setBorrowers(borrowerData); setSummary(portfolioData); setError('')
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to connect to the API') }
    finally { setLoading(false) }
  }
  useEffect(() => { void load() }, [])

  const filtered = useMemo(() => borrowers.filter((item) => `${item.legal_name} ${item.industry}`.toLowerCase().includes(query.toLowerCase())), [borrowers, query])
  const industries = Object.entries(summary?.industry_exposure || {}).sort((a, b) => b[1] - a[1])
  const total = summary?.total_exposure || 0

  async function createBorrower(input: BorrowerInput) {
    setSaving(true)
    try { const created = await api.createBorrower(input); setNewOpen(false); await load(); setSelected(created) }
    catch (err) { setError(err instanceof Error ? err.message : 'Unable to create application') }
    finally { setSaving(false) }
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? 'open' : ''}`}>
        <div className="brand"><span className="brand-mark"><Command size={19} /></span><div><strong>Northstar</strong><small>Credit intelligence</small></div></div>
        <nav>
          <small>Workspace</small>
          <a className="active" href="#overview"><LayoutDashboard size={18} /> Overview</a>
          <a href="#pipeline"><FileSearch size={18} /> Applications <span>{borrowers.length}</span></a>
          <a href="#borrowers"><Users size={18} /> Borrowers</a>
          <small>Portfolio</small>
          <a href="#analytics"><BarChart3 size={18} /> Analytics</a>
          <a href="#monitoring"><ShieldCheck size={18} /> Monitoring <i>{summary?.review_count || 0}</i></a>
          <a href="#integrations"><Cloud size={18} /> Integrations</a>
        </nav>
        <div className="sidebar-foot"><a href="#settings"><Settings size={18} /> Settings</a><div className="user"><span>SC</span><div><strong>Sarah Chen</strong><small>Senior credit officer</small></div><ChevronDown size={15} /></div></div>
      </aside>
      {mobileNav && <div className="nav-backdrop" onClick={() => setMobileNav(false)} />}
      <main>
        <header className="topbar">
          <button className="mobile-menu" onClick={() => setMobileNav(true)}><Menu size={20} /></button>
          <div className="search"><Search size={17} /><input aria-label="Search" placeholder="Search borrowers, applications…" value={query} onChange={(e) => setQuery(e.target.value)} /><kbd>⌘ K</kbd></div>
          <button className="icon-button notification"><Bell size={19} /><span /></button>
          <button className="button primary" onClick={() => setNewOpen(true)}><Plus size={17} /> New application</button>
        </header>
        <div className="content" id="overview">
          <div className="page-heading"><div><p>PORTFOLIO / OVERVIEW</p><h1>Good morning, Sarah.</h1><span>Here’s what needs your attention across the credit portfolio.</span></div><div className="as-of"><span className="live-dot" />Live portfolio data</div></div>
          {error && <div className="error-banner"><AlertTriangle size={18} /><div><strong>Could not load portfolio</strong><span>{error}. Is the Python API running?</span></div><button onClick={load}>Retry</button></div>}
          <section className="metrics-grid">
            <MetricCard icon={CircleDollarSign} label="Total exposure" value={money(summary?.total_exposure || 0, true)} detail={`${summary?.borrower_count || 0} active borrowers`} accent="teal" />
            <MetricCard icon={ShieldCheck} label="Avg. risk score" value={`${summary?.average_risk_score || 0} / 100`} detail="Explainable weighted factors" accent="blue" />
            <MetricCard icon={BarChart3} label="Weighted DSCR" value={`${summary?.weighted_average_dscr || 0}x`} detail="Across requested exposure" accent="violet" />
            <MetricCard icon={AlertTriangle} label="Needs review" value={String(summary?.review_count || 0)} detail="Outside approval policy" accent="amber" />
          </section>
          <div className="dashboard-grid">
            <section className="panel pipeline" id="pipeline">
              <div className="panel-head"><div><small>Underwriting queue</small><h2>Applications</h2></div><button className="text-button">View all <ArrowRight size={15} /></button></div>
              <div className="table-head"><span>Borrower</span><span>Request</span><span>Risk</span><span>Status</span><span /></div>
              <div className="borrower-list">
                {loading && [1,2,3].map((key) => <div className="skeleton-row" key={key} />)}
                {!loading && filtered.map((borrower) => (
                  <button className="borrower-row" key={borrower.id} onClick={() => setSelected(borrower)}>
                    <span className="borrower-name"><i>{borrower.legal_name.slice(0, 2).toUpperCase()}</i><span><strong>{borrower.legal_name}</strong><small>{borrower.industry}</small></span></span>
                    <span className="amount"><strong>{money(borrower.requested_amount, true)}</strong><small>{borrower.loan_purpose}</small></span>
                    <RiskBadge grade={borrower.assessment.grade} score={borrower.assessment.score} />
                    <span className={`status ${borrower.status.toLowerCase().replaceAll(' ', '-')}`}>{borrower.status}</span>
                    <ArrowRight size={16} />
                  </button>
                ))}
                {!loading && filtered.length === 0 && <div className="empty"><Building2 size={25} /><strong>No applications found</strong><span>Try a different search or start a new application.</span></div>}
              </div>
            </section>
            <section className="panel exposure">
              <div className="panel-head"><div><small>Concentration</small><h2>Industry exposure</h2></div><button className="icon-button"><ChevronDown size={17} /></button></div>
              <div className="exposure-total"><span>Committed + requested</span><strong>{money(total, true)}</strong></div>
              <div className="exposure-bars">
                {industries.map(([industry, value], index) => <div className="exposure-item" key={industry}><div><span><i className={`bar-color color-${index % 4}`} />{industry}</span><strong>{money(value, true)}</strong></div><div className="bar-track"><span className={`color-${index % 4}`} style={{ width: pct(value, total) }} /></div><small>{pct(value, total)} of portfolio</small></div>)}
              </div>
            </section>
          </div>
          <section className="panel attention">
            <div className="attention-icon"><AlertTriangle size={20} /></div><div><small>POLICY ALERT</small><strong>{summary?.review_count || 0} application{summary?.review_count === 1 ? '' : 's'} require manual review</strong><span>One or more risk factors fall outside standard approval thresholds.</span></div><button className="button secondary">Review exceptions <ArrowRight size={15} /></button>
          </section>
        </div>
      </main>
      <BorrowerDetail borrower={selected} onClose={() => setSelected(null)} />
      <NewApplication open={newOpen} saving={saving} onClose={() => setNewOpen(false)} onCreate={createBorrower} />
    </div>
  )
}

export default App

