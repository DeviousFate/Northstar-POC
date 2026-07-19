export function RiskBadge({ grade, score }: { grade: string; score?: number }) {
  const tone = grade === 'A' ? 'safe' : grade === 'B' ? 'good' : grade === 'C' ? 'watch' : 'risk'
  return (
    <span className={`risk-badge ${tone}`}>
      <span>{grade}</span>
      {score !== undefined && <small>{score}</small>}
    </span>
  )
}

