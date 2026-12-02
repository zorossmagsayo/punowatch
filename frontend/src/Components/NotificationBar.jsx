import { CheckCircle2, Trash2, X } from 'lucide-react'

export default function NotificationBar({ notification, onDismiss }) {
  if (!notification) return null
  const isDelete = notification.type === 'delete'
  const Icon = isDelete ? Trash2 : CheckCircle2

  return (
    <div className={`notification-bar${isDelete ? ' notification-delete' : ''}`} role="status" aria-live="polite">
      <Icon size={18} aria-hidden="true" />
      <span>{notification.message}</span>
      <button type="button" className="ghost" onClick={onDismiss} aria-label="Dismiss notification">
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  )
}
