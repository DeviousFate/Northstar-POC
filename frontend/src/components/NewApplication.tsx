import { useState, type FormEvent } from 'react'
import { ArrowRight, Building2, X } from 'lucide-react'
import type { BorrowerInput } from '../types'

interface Props {
  open: boolean
  saving: boolean
  onClose: () => void
  onCreate: (input: BorrowerInput) => Promise<void>
}

const initial = {
  legal_name: '', industry: '', years_in_business: '5', requested_amount: '', loan_purpose: '',
  year: '2025', revenue: '', ebitda: '', total_debt: '', annual_debt_service: '',
  current_assets: '', current_liabilities: '',
}

export function NewApplication({ open, saving, onClose, onCreate }: Props) {
  const [form, setForm] = useState(initial)
  const update = (key: string, value: string) => setForm((current) => ({ ...current, [key]: value }))

  async function submit(event: FormEvent) {
    event.preventDefault()
    await onCreate({
      legal_name: form.legal_name,
      industry: form.industry,
      years_in_business: Number(form.years_in_business),
      requested_amount: Number(form.requested_amount),
      loan_purpose: form.loan_purpose,
      financials: {
        year: Number(form.year), revenue: Number(form.revenue), ebitda: Number(form.ebitda),
        total_debt: Number(form.total_debt), annual_debt_service: Number(form.annual_debt_service),
        current_assets: Number(form.current_assets), current_liabilities: Number(form.current_liabilities),
      },
    })
    setForm(initial)
  }

  if (!open) return null
  const fields = [
    ['Legal name', 'legal_name', 'text'], ['Industry', 'industry', 'text'],
    ['Years in business', 'years_in_business', 'number'], ['Requested amount', 'requested_amount', 'number'],
  ]
  const financialFields = [
    ['Fiscal year', 'year'], ['Revenue', 'revenue'], ['EBITDA', 'ebitda'], ['Total debt', 'total_debt'],
    ['Annual debt service', 'annual_debt_service'], ['Current assets', 'current_assets'], ['Current liabilities', 'current_liabilities'],
  ]
  return (
    <div className="overlay" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <form className="application-modal" onSubmit={submit}>
        <div className="modal-head">
          <div className="title-lockup"><span className="brand-mark small"><Building2 size={17} /></span><div><span>New application</span><small>Start an explainable credit review</small></div></div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close"><X size={19} /></button>
        </div>
        <div className="form-section">
          <div className="section-label"><span>01</span><div><strong>Borrower</strong><small>Company and facility details</small></div></div>
          <div className="form-grid">
            {fields.map(([label, key, type]) => <label key={key}>{label}<input required min={type === 'number' ? 0 : undefined} type={type} value={form[key as keyof typeof form]} onChange={(e) => update(key, e.target.value)} /></label>)}
            <label className="wide">Loan purpose<textarea required rows={2} value={form.loan_purpose} onChange={(e) => update('loan_purpose', e.target.value)} /></label>
          </div>
        </div>
        <div className="form-section">
          <div className="section-label"><span>02</span><div><strong>Financials</strong><small>Latest fiscal year, whole dollars</small></div></div>
          <div className="form-grid three">
            {financialFields.map(([label, key]) => <label key={key}>{label}<input required type="number" min={['ebitda'].includes(key) ? undefined : 0} value={form[key as keyof typeof form]} onChange={(e) => update(key, e.target.value)} /></label>)}
          </div>
        </div>
        <div className="modal-actions"><button type="button" className="button secondary" onClick={onClose}>Cancel</button><button className="button primary" disabled={saving}>{saving ? 'Analyzing…' : 'Create analysis'}<ArrowRight size={16} /></button></div>
      </form>
    </div>
  )
}

