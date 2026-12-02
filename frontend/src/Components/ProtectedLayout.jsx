import { useEffect, useState } from 'react'
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom'
import { Menu, TreeDeciduous } from 'lucide-react'
import { useAuth } from '../AuthContext.jsx'
import Navbar from './Navbar.jsx'
import Splash from './Splash.jsx'

const isStaging = window.location.hostname.includes('-dev.')
const MOBILE_QUERY = '(max-width: 900px)'
const isMobile = () => window.matchMedia(MOBILE_QUERY).matches

export default function ProtectedLayout() {
  const { user, checking } = useAuth()
  const location = useLocation()
  // Desktop starts with the sidebar open, mobile starts with it hidden.
  const [open, setOpen] = useState(() => !isMobile())

  // Crossing the breakpoint (rotate phone, resize window): reset to that size's default.
  useEffect(() => {
    const mq = window.matchMedia(MOBILE_QUERY)
    const onChange = (e) => setOpen(!e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  // On mobile, close the drawer after navigating to a page.
  useEffect(() => {
    if (isMobile()) setOpen(false)
  }, [location.pathname])

  // On mobile, Esc closes the drawer and the page behind it doesn't scroll.
  useEffect(() => {
    if (!open || !isMobile()) return
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open])

  // Still asking the server "who am I?": don't flash the login page yet.
  if (checking) return <Splash />

  // Not logged in: go to the login page, and remember where they wanted to go.
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />

  return (
    <div className={`app${open ? ' sidebar-open' : ''}`}>
      <Navbar open={open} onClose={() => setOpen(false)} />
      <div className="scrim" onClick={() => setOpen(false)} aria-hidden="true" />

      <div className="main-area">
        <header className="appbar">
          <button
            type="button"
            className="menu-btn"
            onClick={() => setOpen((o) => !o)}
            aria-label={open ? 'Hide menu' : 'Show menu'}
            aria-expanded={open}
            aria-controls="sidebar"
          >
            <Menu size={20} aria-hidden="true" />
          </button>
          <Link to="/" className="brand">
            <span className="brand-logo"><TreeDeciduous size={18} aria-hidden="true" /></span>
            PunoWatch
          </Link>
        </header>

        <main className="wrap">
          {isStaging && <div className="staging">STAGING: this is your dev branch, not the released version</div>}
          {/* key = re-run the fade-in animation on every page change */}
          <div key={location.pathname} className="page">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}