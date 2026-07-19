import type { LucideIcon } from 'lucide-react'

interface Props {
  icon: LucideIcon
  label: string
  value: string
  detail: string
  accent?: 'teal' | 'amber' | 'blue' | 'violet'
}

export function MetricCard({ icon: Icon, label, value, detail, accent = 'teal' }: Props) {
  return (
    <article className="metric-card">
      <div className={`metric-icon ${accent}`}><Icon size={18} /></div>
      <div className="metric-copy">
        <span>{label}</span>
        <strong>{value}</strong>
        <small>{detail}</small>
      </div>
    </article>
  )
}

