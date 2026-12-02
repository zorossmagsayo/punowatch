export default function PageHeader({ icon: Icon, title, subtitle, tone = 'green' }) {
  return (
    <header className="page-head page-head-icon">
      <span className={`page-icon tone-${tone}`}><Icon size={24} aria-hidden="true" /></span>
      <div>
        <h2>{title}</h2>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
    </header>
  )
}