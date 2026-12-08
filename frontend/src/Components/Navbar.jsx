import { Link, NavLink } from 'react-router-dom'
import { LayoutDashboard, MapPin, Leaf, Sprout, CalendarCheck, Trophy, TreeDeciduous, LogOut, X, Settings, History } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../AuthContext.jsx'

// roles: who can see this link. The server still checks the role too.
const links = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, roles: ['officer'] },
  { to: '/sites', label: 'Sites', icon: MapPin, roles: ['officer'] },
  { to: '/species', label: 'Species', icon: Leaf, roles: ['officer'] },
  { to: '/planting-activities', label: 'Plantings', icon: Sprout, roles: ['officer', 'volunteer'] },
  { to: '/monitoring-visits', label: 'Visits', icon: CalendarCheck, roles: ['officer', 'volunteer'] },
  { to: '/survival-ranking', label: 'Survival Ranking', icon: Trophy, roles: ['officer'] },
]

export default function Navbar({ open, onClose }) {
  const { user, logout } = useAuth()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const initial = (user?.name || '?').charAt(0).toUpperCase()
  const visibleLinks = links.filter((l) => l.roles.includes(user?.role))
  const roleLabel = user?.role === 'officer' ? 'Environment Officer' : 'Volunteer'

  return (
    <aside id="sidebar" className="sidebar" aria-label="Sidebar" inert={!open}>
      <div className="sidebar-head">
        <Link to="/" className="brand">
          <span className="brand-logo"><TreeDeciduous size={18} aria-hidden="true" /></span>
          PunoWatch
        </Link>
        <button type="button" className="sidebar-close" onClick={onClose} aria-label="Close menu">
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <p className="nav-label">Menu</p>
      <nav className="nav" aria-label="Main">
        {visibleLinks.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/'}>
            <Icon size={18} aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-foot">
        <div className="profile-settings-row">
          <div className="userbox">
            <span className="avatar" aria-hidden="true">{initial}</span>
            <span className="username">
              {user?.name}
              <small style={{ display: 'block', opacity: 0.7, fontSize: '0.75em' }}>{roleLabel}</small>
            </span>
          </div>
          <button type="button" className="settings-toggle" onClick={() => setSettingsOpen((v) => !v)} aria-expanded={settingsOpen} aria-label="Settings">
            <Settings size={18} aria-hidden="true" />
          </button>
        </div>
        {settingsOpen && <div className="settings-menu">
          <NavLink to="/history"><History size={16} aria-hidden="true" />History</NavLink>
          <button type="button" onClick={logout}><LogOut size={16} aria-hidden="true" />Logout</button>
        </div>}
      </div>
    </aside>
  )
}
