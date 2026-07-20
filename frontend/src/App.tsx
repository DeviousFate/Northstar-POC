import { useEffect, useMemo, useState } from 'react'
import { Activity, AlertTriangle, ArrowRight, BarChart3, Bell, Building2, CheckCircle2, ChevronDown, CircleAlert, CircleDollarSign, Cloud, Command, Database, Eye, FileSearch, HardDrive, KeyRound, LayoutDashboard, Menu, Plus, Radio, Search, Settings, ShieldCheck, TrendingUp, Users } from 'lucide-react'
import { api } from './api'
import type { Borrower, BorrowerInput, CloudStatus, PortfolioSummary } from './types'
import { BorrowerDetail } from './components/BorrowerDetail'
import { MetricCard } from './components/MetricCard'
import { NewApplication } from './components/NewApplication'
import { RiskBadge } from './components/RiskBadge'

const money = (value: string | number, compact = false) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: compact ? 1 : 0, notation: compact ? 'compact' : 'standard' }).format(Number(value))
const pct = (value: number, total: number) => total ? `${Math.round(value / total * 100)}%` : '0%'
type View = 'overview' | 'borrowers' | 'analytics' | 'monitoring' | 'integrations' | 'settings'

const metricValue = (borrower: Borrower, label: string) => borrower.assessment.metrics.find((metric) => metric.label === label)?.display_value || '—'

function BorrowersView({ borrowers, summary, onSelect }: { borrowers: Borrower[]; summary: PortfolioSummary | null; onSelect: (borrower: Borrower) => void }) {
  const established = borrowers.filter((borrower) => borrower.years_in_business >= 10).length
  const approved = borrowers.filter((borrower) => borrower.status === 'Approved').length
  const sorted = [...borrowers].sort((a, b) => a.legal_name.localeCompare(b.legal_name))

  return (
    <div className="content view-content" id="borrowers">
      <div className="page-heading"><div><p>WORKSPACE / BORROWERS</p><h1>Borrower directory</h1><span>Review every company, facility request, and current credit assessment.</span></div><div className="as-of"><span className="live-dot" />{borrowers.length} records shown</div></div>
      <section className="metrics-grid">
        <MetricCard icon={Users} label="Total borrowers" value={String(summary?.borrower_count || 0)} detail="Active portfolio records" accent="teal" />
        <MetricCard icon={CircleDollarSign} label="Requested exposure" value={money(summary?.total_exposure || 0, true)} detail="Across all applications" accent="blue" />
        <MetricCard icon={Building2} label="Established firms" value={String(established)} detail="10+ years in operation" accent="violet" />
        <MetricCard icon={CheckCircle2} label="Approved" value={String(approved)} detail="Current approved status" accent="amber" />
      </section>
      <section className="panel borrower-directory">
        <div className="panel-head"><div><small>Portfolio records</small><h2>All borrowers</h2></div><span className="panel-note">Select a row for full analysis</span></div>
        <div className="directory-head"><span>Company</span><span>Operating history</span><span>Latest revenue</span><span>Request</span><span>Status</span><span>Risk</span><span /></div>
        {sorted.map((borrower) => {
          const latest = [...borrower.financials].sort((a, b) => b.year - a.year)[0]
          return <button className="directory-row" key={borrower.id} onClick={() => onSelect(borrower)}><span className="borrower-name"><i>{borrower.legal_name.slice(0, 2).toUpperCase()}</i><span><strong>{borrower.legal_name}</strong><small>{borrower.industry}</small></span></span><span>{borrower.years_in_business} years</span><span>{latest ? money(latest.revenue, true) : '—'}</span><strong>{money(borrower.requested_amount, true)}</strong><span className={`status ${borrower.status.toLowerCase().replaceAll(' ', '-')}`}>{borrower.status}</span><RiskBadge grade={borrower.assessment.grade} score={borrower.assessment.score} /><ArrowRight size={15} /></button>
        })}
        {sorted.length === 0 && <div className="empty"><Users size={25} /><strong>No borrowers found</strong><span>Clear the search or create a new application.</span></div>}
      </section>
    </div>
  )
}

function IntegrationsView({ cloudStatus }: { cloudStatus: CloudStatus | null }) {
  const connections = [
    { icon: Cloud, name: 'Google Cloud project', description: 'Foundation for managed cloud services', configured: Boolean(cloudStatus?.project_configured), value: cloudStatus?.project_configured ? 'Configured' : 'GCP_PROJECT_ID required' },
    { icon: HardDrive, name: 'Cloud Storage', description: 'Private borrower document storage', configured: cloudStatus?.document_storage === 'Cloud Storage', value: cloudStatus?.document_storage || 'Checking…' },
    { icon: Radio, name: 'Pub/Sub', description: 'Asynchronous underwriting lifecycle events', configured: cloudStatus?.event_bus === 'Pub/Sub', value: cloudStatus?.event_bus || 'Checking…' },
    { icon: KeyRound, name: 'Workload Identity', description: 'Keyless GKE service authentication', configured: Boolean(cloudStatus?.project_configured), value: cloudStatus?.project_configured ? 'Manifest ready' : 'Configure with GKE' },
  ]
  const connected = connections.filter((connection) => connection.configured).length

  return (
    <div className="content view-content" id="integrations">
      <div className="page-heading"><div><p>WORKSPACE / INTEGRATIONS</p><h1>Cloud integrations</h1><span>Connection readiness for the Google Cloud production architecture.</span></div><div className="as-of"><span className={connected ? 'live-dot' : 'offline-dot'} />{connected} of {connections.length} configured</div></div>
      <section className="integration-hero panel">
        <div className="integration-logo"><Cloud size={27} /></div><div><small>CLOUD PROVIDER</small><h2>{cloudStatus?.provider || 'Google Cloud Platform'}</h2><p>The API reads these states from its active environment configuration. Credentials are provided through Application Default Credentials and are never returned to the browser.</p></div><span className={cloudStatus?.project_configured ? 'connection-pill connected' : 'connection-pill'}>{cloudStatus?.project_configured ? 'Project connected' : 'Local mode'}</span>
      </section>
      <div className="connection-grid">
        {connections.map(({ icon: Icon, name, description, configured, value }) => <article className="connection-card panel" key={name}><div className={`connection-icon ${configured ? 'connected' : ''}`}><Icon size={19} /></div><div className="connection-state"><span className={configured ? 'state-dot connected' : 'state-dot'} />{configured ? 'Ready' : 'Not configured'}</div><h3>{name}</h3><p>{description}</p><strong>{value}</strong></article>)}
      </div>
      <div className="integration-bottom">
        <section className="panel configuration-panel"><div className="panel-head"><div><small>Environment</small><h2>Required configuration</h2></div><Database size={19} /></div><div className="config-list"><div><code>GCP_PROJECT_ID</code><span>Google Cloud project identifier</span></div><div><code>GCS_DOCUMENT_BUCKET</code><span>Private document bucket name</span></div><div><code>PUBSUB_UNDERWRITING_TOPIC</code><span>Underwriting event topic</span></div><div><code>DATABASE_URL</code><span>Cloud SQL PostgreSQL connection</span></div></div></section>
        <section className="panel readiness-panel"><div className="panel-head"><div><small>Deployment readiness</small><h2>Production path</h2></div><ShieldCheck size={19} /></div><ol><li><span>1</span><div><strong>Provision services</strong><small>Cloud SQL, Storage, Pub/Sub, and GKE</small></div></li><li><span>2</span><div><strong>Bind identity</strong><small>Map the Kubernetes service account with Workload Identity</small></div></li><li><span>3</span><div><strong>Deploy safely</strong><small>Inject secrets and run the Cloud Build pipeline</small></div></li></ol></section>
      </div>
    </div>
  )
}

function SettingsView() {
  return (
    <div className="content view-content" id="settings">
      <div className="page-heading"><div><p>WORKSPACE / SETTINGS</p><h1>Platform settings</h1><span>Current underwriting policy and environment behavior for this proof of concept.</span></div></div>
      <div className="settings-grid">
        <section className="panel settings-panel"><div className="panel-head"><div><small>Credit policy</small><h2>Decision thresholds</h2></div><ShieldCheck size={19} /></div><div className="setting-list"><div><span><strong>Standard approval</strong><small>Strong borrower profile</small></span><b>80–100</b></div><div><span><strong>Approval with covenants</strong><small>Acceptable risk with standard controls</small></span><b>65–79</b></div><div><span><strong>Manual review</strong><small>Analyst judgment required</small></span><b>50–64</b></div><div><span><strong>Escalate or decline</strong><small>Outside standard policy</small></span><b>0–49</b></div></div></section>
        <section className="panel settings-panel"><div className="panel-head"><div><small>Application</small><h2>Runtime behavior</h2></div><Settings size={19} /></div><div className="setting-list"><div><span><strong>Explainable scoring</strong><small>Show each factor and score impact</small></span><em>Enabled</em></div><div><span><strong>Demo portfolio</strong><small>Seed sample borrowers in development</small></span><em>Environment controlled</em></div><div><span><strong>Cloud event delivery</strong><small>Publish lifecycle events when configured</small></span><em>Non-blocking</em></div><div><span><strong>Document storage</strong><small>Require a configured private GCS bucket</small></span><em>Secure by default</em></div></div></section>
      </div>
      <section className="panel settings-notice"><CircleAlert size={19} /><div><strong>Proof-of-concept policy</strong><span>Values are code-managed and read-only. Production configuration should use versioned policy records, approval controls, and a complete audit trail.</span></div></section>
    </div>
  )
}

function AnalyticsView({ borrowers, summary, onSelect }: { borrowers: Borrower[]; summary: PortfolioSummary | null; onSelect: (borrower: Borrower) => void }) {
  const distribution = ['A', 'B', 'C', 'D', 'E'].map((grade) => ({ grade, count: summary?.risk_distribution[grade] || 0 }))
  const maxCount = Math.max(1, ...distribution.map((item) => item.count))
  const ranked = [...borrowers].sort((a, b) => a.assessment.score - b.assessment.score)
  const industries = Object.entries(summary?.industry_exposure || {}).sort((a, b) => b[1] - a[1])
  const total = summary?.total_exposure || 0
  const topIndustry = industries[0]

  return (
    <div className="content view-content" id="analytics">
      <div className="page-heading"><div><p>PORTFOLIO / ANALYTICS</p><h1>Portfolio analytics</h1><span>Risk quality, coverage, and concentration across the current book.</span></div><div className="as-of"><span className="live-dot" />Live portfolio data</div></div>
      <section className="metrics-grid">
        <MetricCard icon={CircleDollarSign} label="Analyzed exposure" value={money(total, true)} detail={`${summary?.borrower_count || 0} borrowers`} accent="teal" />
        <MetricCard icon={TrendingUp} label="Average risk score" value={`${summary?.average_risk_score || 0} / 100`} detail="Unweighted borrower average" accent="blue" />
        <MetricCard icon={Activity} label="Weighted DSCR" value={`${summary?.weighted_average_dscr || 0}x`} detail="Weighted by requested amount" accent="violet" />
        <MetricCard icon={Building2} label="Largest concentration" value={topIndustry ? pct(topIndustry[1], total) : '0%'} detail={topIndustry?.[0] || 'No exposure'} accent="amber" />
      </section>
      <div className="analytics-grid">
        <section className="panel risk-distribution">
          <div className="panel-head"><div><small>Credit quality</small><h2>Risk-grade distribution</h2></div><span className="panel-note">{summary?.borrower_count || 0} total</span></div>
          <div className="grade-chart">
            {distribution.map(({ grade, count }) => <div className="grade-column" key={grade}><div className="grade-track"><span className={`grade-fill grade-${grade.toLowerCase()}`} style={{ height: `${Math.max(count ? 12 : 0, count / maxCount * 100)}%` }}><b>{count}</b></span></div><RiskBadge grade={grade} /></div>)}
          </div>
        </section>
        <section className="panel analytics-concentration">
          <div className="panel-head"><div><small>Portfolio mix</small><h2>Industry concentration</h2></div><span className="panel-note">{money(total, true)}</span></div>
          <div className="exposure-bars analytics-bars">
            {industries.map(([industry, value], index) => <div className="exposure-item" key={industry}><div><span><i className={`bar-color color-${index % 4}`} />{industry}</span><strong>{money(value, true)}</strong></div><div className="bar-track"><span className={`color-${index % 4}`} style={{ width: pct(value, total) }} /></div><small>{pct(value, total)} of portfolio</small></div>)}
          </div>
        </section>
      </div>
      <section className="panel risk-ranking">
        <div className="panel-head"><div><small>Borrower comparison</small><h2>Risk and coverage ranking</h2></div><span className="panel-note">Lowest score first</span></div>
        <div className="analytics-table-head"><span>Borrower</span><span>Exposure</span><span>DSCR</span><span>Leverage</span><span>Score</span><span /></div>
        {ranked.map((borrower) => <button className="analytics-row" key={borrower.id} onClick={() => onSelect(borrower)}><span className="borrower-name"><i>{borrower.legal_name.slice(0, 2).toUpperCase()}</i><span><strong>{borrower.legal_name}</strong><small>{borrower.industry}</small></span></span><strong>{money(borrower.requested_amount, true)}</strong><span>{metricValue(borrower, 'Debt service coverage')}</span><span>{metricValue(borrower, 'Debt / EBITDA')}</span><RiskBadge grade={borrower.assessment.grade} score={borrower.assessment.score} /><ArrowRight size={15} /></button>)}
      </section>
    </div>
  )
}

function MonitoringView({ borrowers, summary, onSelect }: { borrowers: Borrower[]; summary: PortfolioSummary | null; onSelect: (borrower: Borrower) => void }) {
  const exceptions = borrowers.filter((borrower) => !['A', 'B'].includes(borrower.assessment.grade))
  const alerts = borrowers.flatMap((borrower) => borrower.assessment.metrics.filter((metric) => metric.score_impact < 0).map((metric) => ({ borrower, metric }))).sort((a, b) => a.metric.score_impact - b.metric.score_impact)
  const critical = exceptions.filter((borrower) => ['D', 'E'].includes(borrower.assessment.grade)).length
  const watchExposure = exceptions.reduce((sum, borrower) => sum + Number(borrower.requested_amount), 0)

  return (
    <div className="content view-content" id="monitoring">
      <div className="page-heading"><div><p>PORTFOLIO / MONITORING</p><h1>Risk monitoring</h1><span>Policy exceptions and deteriorating financial indicators requiring attention.</span></div><div className="as-of"><span className="live-dot" />Rules evaluated live</div></div>
      <section className="metrics-grid">
        <MetricCard icon={AlertTriangle} label="Policy exceptions" value={String(exceptions.length)} detail="Grades C through E" accent="amber" />
        <MetricCard icon={CircleAlert} label="Critical reviews" value={String(critical)} detail="Grades D and E" accent="amber" />
        <MetricCard icon={CircleDollarSign} label="Watch exposure" value={money(watchExposure, true)} detail="Exposure outside approval policy" accent="violet" />
        <MetricCard icon={ShieldCheck} label="Portfolio quality" value={`${summary?.average_risk_score || 0} / 100`} detail="Current average score" accent="blue" />
      </section>
      <div className="monitor-grid">
        <section className="panel exception-panel">
          <div className="panel-head"><div><small>Action queue</small><h2>Borrowers requiring review</h2></div><span className="panel-note">{exceptions.length} open</span></div>
          {exceptions.length === 0 && <div className="empty"><ShieldCheck size={25} /><strong>No open exceptions</strong><span>All borrowers are within standard approval policy.</span></div>}
          {exceptions.map((borrower) => <button className="exception-row" key={borrower.id} onClick={() => onSelect(borrower)}><span className={`alert-dot grade-${borrower.assessment.grade.toLowerCase()}`} /><div><strong>{borrower.legal_name}</strong><small>{borrower.assessment.summary}</small></div><RiskBadge grade={borrower.assessment.grade} score={borrower.assessment.score} /><Eye size={16} /></button>)}
        </section>
        <section className="panel signal-panel">
          <div className="panel-head"><div><small>Risk signals</small><h2>Negative score factors</h2></div><span className="panel-note">{alerts.length} signals</span></div>
          <div className="signal-list">
            {alerts.map(({ borrower, metric }) => <button key={`${borrower.id}-${metric.label}`} onClick={() => onSelect(borrower)}><span className={metric.score_impact <= -10 ? 'signal-icon severe' : 'signal-icon'}><AlertTriangle size={14} /></span><div><strong>{metric.label}: {metric.assessment}</strong><small>{borrower.legal_name} · {metric.display_value}</small></div><b>{metric.score_impact}</b></button>)}
            {alerts.length === 0 && <div className="empty compact-empty"><ShieldCheck size={23} /><strong>No negative signals</strong></div>}
          </div>
        </section>
      </div>
      <section className="panel policy-strip"><div><ShieldCheck size={19} /><span><strong>Monitoring policy</strong><small>Manual review begins below score 65. Critical escalation begins below score 35.</small></span></div><span>Last evaluated just now</span></section>
    </div>
  )
}

function App() {
  const [borrowers, setBorrowers] = useState<Borrower[]>([])
  const [summary, setSummary] = useState<PortfolioSummary | null>(null)
  const [cloudStatus, setCloudStatus] = useState<CloudStatus | null>(null)
  const [selected, setSelected] = useState<Borrower | null>(null)
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [newOpen, setNewOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [mobileNav, setMobileNav] = useState(false)
  const [activeView, setActiveView] = useState<View>('overview')

  const navigate = (view: View) => {
    setActiveView(view)
    setMobileNav(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const openOverviewSection = (sectionId: string) => {
    setActiveView('overview')
    setMobileNav(false)
    window.setTimeout(() => document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0)
  }

  async function load() {
    setLoading(true)
    try {
      const [borrowerData, portfolioData, cloudData] = await Promise.all([api.borrowers(), api.portfolio(), api.cloudStatus()])
      setBorrowers(borrowerData); setSummary(portfolioData); setCloudStatus(cloudData); setError('')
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
          <button className={activeView === 'overview' ? 'active' : ''} onClick={() => navigate('overview')}><LayoutDashboard size={18} /> Overview</button>
          <button onClick={() => openOverviewSection('pipeline')}><FileSearch size={18} /> Applications <span>{borrowers.length}</span></button>
          <button className={activeView === 'borrowers' ? 'active' : ''} onClick={() => navigate('borrowers')}><Users size={18} /> Borrowers</button>
          <small>Portfolio</small>
          <button className={activeView === 'analytics' ? 'active' : ''} onClick={() => navigate('analytics')}><BarChart3 size={18} /> Analytics</button>
          <button className={activeView === 'monitoring' ? 'active' : ''} onClick={() => navigate('monitoring')}><ShieldCheck size={18} /> Monitoring <i>{summary?.review_count || 0}</i></button>
          <button className={activeView === 'integrations' ? 'active' : ''} onClick={() => navigate('integrations')}><Cloud size={18} /> Integrations</button>
        </nav>
        <div className="sidebar-foot"><button className={activeView === 'settings' ? 'active' : ''} onClick={() => navigate('settings')}><Settings size={18} /> Settings</button><div className="user"><span>SC</span><div><strong>Sarah Chen</strong><small>Senior credit officer</small></div><ChevronDown size={15} /></div></div>
      </aside>
      {mobileNav && <div className="nav-backdrop" onClick={() => setMobileNav(false)} />}
      <main>
        <header className="topbar">
          <button className="mobile-menu" onClick={() => setMobileNav(true)}><Menu size={20} /></button>
          <div className="search"><Search size={17} /><input aria-label="Search" placeholder="Search borrowers, applications…" value={query} onChange={(e) => setQuery(e.target.value)} /><kbd>⌘ K</kbd></div>
          <button className="icon-button notification"><Bell size={19} /><span /></button>
          <button className="button primary" onClick={() => setNewOpen(true)}><Plus size={17} /> New application</button>
        </header>
        {activeView === 'overview' && <div className="content" id="overview">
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
        </div>}
        {activeView === 'borrowers' && <BorrowersView borrowers={filtered} summary={summary} onSelect={setSelected} />}
        {activeView === 'analytics' && <AnalyticsView borrowers={filtered} summary={summary} onSelect={setSelected} />}
        {activeView === 'monitoring' && <MonitoringView borrowers={filtered} summary={summary} onSelect={setSelected} />}
        {activeView === 'integrations' && <IntegrationsView cloudStatus={cloudStatus} />}
        {activeView === 'settings' && <SettingsView />}
      </main>
      <BorrowerDetail borrower={selected} onClose={() => setSelected(null)} />
      <NewApplication open={newOpen} saving={saving} onClose={() => setNewOpen(false)} onCreate={createBorrower} />
    </div>
  )
}

export default App
