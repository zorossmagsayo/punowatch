import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, LayoutDashboard, MapPin, Plus, Sprout, Leaf, Percent, TriangleAlert, Trophy } from 'lucide-react'
import { api } from '../api.js'
import { useAuth } from '../AuthContext.jsx'
import PageHeader from '../Components/PageHeader.jsx'
import StatusBadge from '../Components/StatusBadge.jsx'
import { BarCompare, LineChart } from '../Components/Charts.jsx'
import { getStatus, HEALTHY_MIN } from '../healthStatus.js'

function Stat({ icon: Icon, label, value, tone, rate }) {
  return (
    <div className={`stat tone-${tone}`}>
      <div className="stat-top">
        <span className="stat-icon"><Icon size={18} aria-hidden="true" /></span>
        <span className="stat-label">{label}</span>
      </div>
      <div className="stat-value">{value}</div>
      {rate !== undefined && rate !== null && (
        <>
          <div className="bar"><div className={`bar-fill bar-${getStatus(rate).key}`} style={{ width: `${rate}%` }} /></div>
          <div className="stat-badge"><StatusBadge rate={rate} /></div>
        </>
      )}
    </div>
  )
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const monthLabel = (ym) => `${MONTHS[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}`

function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading dashboard">
      <div className="skeleton sk-title" />
      <div className="stats">
        {[0, 1, 2, 3].map((i) => <div key={i} className="stat skeleton sk-stat" />)}
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const isOfficer = user?.role === 'officer'

  useEffect(() => {
    api.get('summary.php').then(setData).catch((e) => setError(e.message))
  }, [])

  if (error) return <p className="alert">⚠ {error}</p>
  if (!data) return <DashboardSkeleton />

  const topSites = [...data.by_site]
    .sort((a, b) => b.planted - a.planted)
    .slice(0, 5)

  return (
    <div>
      <PageHeader
        icon={LayoutDashboard}
        tone="green"
        title="Dashboard"
        subtitle={`Welcome back, ${user?.name}. Here is how your seedlings are doing.`}
      />

      <nav className="dashboard-actions" aria-label="Quick actions">
        <Link to="/planting-activities" className="dashboard-action">
          <Plus size={16} aria-hidden="true" />
          Log Planting
        </Link>
        <Link to="/monitoring-visits" className="dashboard-action">
          <Plus size={16} aria-hidden="true" />
          Record Visit
        </Link>
        {isOfficer && (
          <Link to="/survival-ranking" className="dashboard-action secondary">
            <Trophy size={16} aria-hidden="true" />
            View Rankings
          </Link>
        )}
      </nav>

      <div className="stats">
        <Stat icon={Sprout} tone="green" label="Seedlings planted" value={data.planted.toLocaleString()} />
        <Stat icon={Leaf} tone="teal" label="Still alive" value={data.alive.toLocaleString()} />
        <Stat icon={Percent} tone="amber" label="Survival rate" value={data.survival_rate === null ? '—' : `${data.survival_rate}%`} rate={data.survival_rate} />
        <Stat icon={MapPin} tone="blue" label="Planting sites" value={data.sites} />
      </div>
      <p className="muted small">
        {data.activities} plantings · {data.visits} visits. Survival is based on each planting's latest visit.
      </p>

      {data.needs_monitoring_count > 0 && (
        <section className="monitoring-alert" aria-labelledby="needs-monitoring-title">
          <div className="monitoring-alert-header">
            <TriangleAlert size={22} aria-hidden="true" />
            <div className="monitoring-alert-copy">
              <h2 id="needs-monitoring-title">Needs monitoring</h2>
              <p>
                {data.needs_monitoring_count} planting {data.needs_monitoring_count === 1 ? 'activity needs' : 'activities need'} a follow-up:
                {' '}never monitored or not visited in over 30 days.
              </p>
            </div>
            <Link to="/monitoring-visits" className="monitoring-alert-link">
              Open visits <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
          {data.needs_monitoring_plantings.length > 0 && (
            <ul className="monitoring-alert-list">
              {data.needs_monitoring_plantings.map((planting) => (
                <li key={planting.id}>
                  <strong>{planting.species_name}</strong>
                  <span>at {planting.site_name}</span>
                  <span>
                    {planting.last_visit_date
                      ? `Last visited ${planting.last_visit_date}`
                      : 'Never monitored'}
                    {' · '}Planted {planting.date_planted}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {data.trend.length > 0 && (
        <section className="chart-card">
          <h2>Survival over time</h2>
          <p className="muted small">Alive ÷ planted across all visits made in each month.</p>
          <LineChart
            data={data.trend.map((m) => ({ label: monthLabel(m.month), value: m.survival_rate, note: `${m.visits} visit${m.visits === 1 ? '' : 's'}` }))}
            yMax={100}
            unit="%"
            reference={{ value: HEALTHY_MIN, label: `Healthy from ${HEALTHY_MIN}%` }}
            seriesName="Survival rate"
            ariaLabel="Line chart of the survival rate for each month of visits"
            maxVisiblePoints={3}
            desktopMaxVisiblePoints={4}
          />
        </section>
      )}

      {topSites.length > 0 && (
        <section className="chart-card">
          <h2>Planted vs. Surviving by Site</h2>
          <p className="muted small">Top sites by seedlings planted, compared with seedlings alive at their latest visit.</p>
          <BarCompare
            rows={topSites.map((site) => ({ label: site.name, values: [site.planted, site.alive] }))}
            series={[
              { name: 'Planted', color: '#8da79b' },
              { name: 'Alive', color: '#1f6f5c' },
            ]}
            ariaLabel="Top planting sites compared by seedlings planted and alive"
          />
        </section>
      )}

    </div>
  )
}
