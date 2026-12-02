import { TreeDeciduous } from 'lucide-react'

export default function Splash() {
  return (
    <div className="splash" role="status" aria-live="polite">
      <div className="splash-logo"><TreeDeciduous size={28} aria-hidden="true" /></div>
      <span className="muted">Loading PunoWatch…</span>
    </div>
  )
}