import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { TreeDeciduous, LogIn, User, Lock, Eye, EyeOff, TriangleAlert, Sprout, MapPin, CalendarCheck, Leaf } from 'lucide-react'
import { useAuth } from '../AuthContext.jsx'
import LoginBackdrop from '../Components/LoginBackdrop.jsx'
import Splash from '../Components/Splash.jsx'

const FEATURES = [
  { icon: MapPin, text: 'Map every planting site in one place' },
  { icon: Sprout, text: 'Record each planting' },
  { icon: CalendarCheck, text: 'Log visits and see survival at a glance' },
]
const TREES = ['Narra', 'Mahogany', 'Molave', 'Bamboo', 'Acacia', 'Mangrove', 'Kamagong', 'Dao', 'Lauan', 'Banaba']

export default function Login() {
  const { user, checking, login } = useAuth()
  const location = useLocation()
  const [form, setForm] = useState({ name: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [showPw, setShowPw] = useState(false)

  // If someone was sent here from a page (like /sites), go back to it after logging in.
  const from = location.state?.from || '/'

  function change(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function submit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await login(form.name.trim(), form.password)
      // On success the logged-in user is saved, and the redirect below runs by itself.
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  if (checking) return <Splash />
  if (user) return <Navigate to={from} replace />

  return (
    <main className="login">
      <LoginBackdrop />

      <div className="login-grid">
        <section className="login-hero">
          <div className="hero-mark"><TreeDeciduous size={22} aria-hidden="true" /> PunoWatch</div>
          <h1>Every seedling<br />counts.</h1>
          <p>The seedling survival monitor for reforestation teams. Know what you planted, what survived, and where to act next.</p>
          <ul>
            {FEATURES.map(({ icon: Icon, text }) => (
              <li key={text}><span><Icon size={16} aria-hidden="true" /></span>{text}</li>
            ))}
          </ul>
        </section>

        <form className="login-card" onSubmit={submit} noValidate>
          <div className="login-brand">
            <span className="login-logo"><TreeDeciduous size={22} aria-hidden="true" /></span>
            PunoWatch
          </div>
          <div>
            <h2>Welcome back</h2>
            <p className="muted">Log in to continue monitoring your seedlings.</p>
          </div>

          <label className="field">
            <span>Name</span>
            <div className="input-wrap">
              <User size={16} aria-hidden="true" />
              <input name="name" value={form.name} onChange={change} autoComplete="username" autoFocus placeholder="Your name" aria-invalid={!!error} />
            </div>
          </label>

          <label className="field">
            <span>Password</span>
            <div className="input-wrap">
              <Lock size={16} aria-hidden="true" />
              <input
                name="password"
                type={showPw ? 'text' : 'password'}
                value={form.password}
                onChange={change}
                autoComplete="current-password"
                placeholder="••••••••"
                aria-invalid={!!error}
              />
              <button type="button" className="icon-btn" onClick={() => setShowPw(!showPw)} aria-label={showPw ? 'Hide password' : 'Show password'}>
                {showPw ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
              </button>
            </div>
          </label>

          {error && <p className="alert" role="alert"><TriangleAlert size={16} aria-hidden="true" />{error}</p>}

          <button className="btn-block" disabled={busy}>
            {busy ? <span className="spinner" aria-hidden="true" /> : <LogIn size={16} aria-hidden="true" />}
            {busy ? 'Logging in…' : 'Log in'}
          </button>

          <div className="demo-accounts">
            <strong>Demo accounts</strong>
            <span>Officer: officer1 / officer@123</span>
            <span>Volunteer: volunteer1 / volunteer@123</span>
          </div>
        </form>
      </div>

      <div className="marquee" aria-hidden="true">
        <div className="marquee-track">
          {[...TREES, ...TREES].map((t, i) => (
            <span key={i}><Leaf size={14} />{t}</span>
          ))}
        </div>
      </div>
    </main>
  )
}
