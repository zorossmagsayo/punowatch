import { CircleCheck, TriangleAlert, OctagonAlert, Minus } from 'lucide-react'
import { getStatus } from '../healthStatus.js'

const icons = {
  healthy: CircleCheck,
  risk: TriangleAlert,
  critical: OctagonAlert,
  unknown: Minus,
}

export default function StatusBadge({ rate }) {
  const { key, label } = getStatus(rate)
  const Icon = icons[key]
  return (
    <span className={`badge badge-${key}`}>
      <Icon size={14} aria-hidden="true" />
      {label}
    </span>
  )
}
