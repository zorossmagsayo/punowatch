import { useEffect, useState } from 'react'
import { Hash, Leaf, MapPin, Minus, Trophy } from 'lucide-react'
import { api } from '../api.js'
import PageHeader from '../Components/PageHeader.jsx'
import StatusBadge from '../Components/StatusBadge.jsx'
import { getStatus } from '../healthStatus.js'

function rankRows(rows) {
  const sorted = [...rows].sort((a, b) => {
    if (a.survival_rate === null && b.survival_rate === null) return a.name.localeCompare(b.name)
    if (a.survival_rate === null) return 1
    if (b.survival_rate === null) return -1
    return b.survival_rate - a.survival_rate
  })

  let position = 0
  let rank = 0
  let previousRate = null
  return sorted.map((row) => {
    if (row.survival_rate === null) return { ...row, rank: null }
    position += 1
    if (row.survival_rate !== previousRate) {
      rank = position
      previousRate = row.survival_rate
    }
    return { ...row, rank }
  })
}

export default function SurvivalRanking() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [category, setCategory] = useState('site')

  useEffect(() => {
    api.get('summary.php')
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  const rows = category === 'site' ? data?.ranking ?? [] : rankRows(data?.by_species ?? [])

  return (
    <section>
      <PageHeader
        icon={Trophy}
        tone="amber"
        title="Survival Ranking"
        subtitle={`${category === 'site' ? 'Planting sites' : 'Species'} are ranked by survival rate, based on each planting's latest visit.`}
      />

      <div className="ranking-switch" role="group" aria-label="Choose ranking category">
        <button
          type="button"
          className={category === 'site' ? '' : 'ghost'}
          aria-pressed={category === 'site'}
          onClick={() => setCategory('site')}
        >
          <MapPin size={16} aria-hidden="true" />
          Survival by site
        </button>
        <button
          type="button"
          className={category === 'species' ? '' : 'ghost'}
          aria-pressed={category === 'species'}
          onClick={() => setCategory('species')}
        >
          <Leaf size={16} aria-hidden="true" />
          Survival by species
        </button>
      </div>

      {error && <p className="error">⚠ {error}</p>}
      {loading ? <p className="muted">Loading…</p> : (
        <ul className="list">
          {rows.map((r) => (
            <li key={r.id} className="breakdown-item">
              <div className="breakdown-head">
                <span className="breakdown-name">
                  <span
                    className={`ranking-place${r.rank !== null && r.rank <= 3 ? ` ranking-place-${r.rank}` : ''}`}
                    role="img"
                    aria-label={r.rank === null ? 'Not ranked yet' : `Rank ${r.rank}`}
                    title={r.rank === null ? 'Not ranked yet' : `Rank ${r.rank}`}
                  >
                    {r.rank === null
                      ? <Minus size={19} aria-hidden="true" />
                      : r.rank <= 3
                        ? <span className="ranking-medal-icon" aria-hidden="true">
                            <span className="ranking-medal-disc">{r.rank}</span>
                          </span>
                        : <><Hash size={14} aria-hidden="true" /><b>{r.rank}</b></>}
                  </span>
                  <strong>{r.name}</strong>
                </span>
                <span className="breakdown-rate">
                  {r.survival_rate !== null && <b>{r.survival_rate}%</b>}
                  <StatusBadge rate={r.survival_rate} />
                </span>
              </div>
              <div className="bar">
                <div className={`bar-fill bar-${getStatus(r.survival_rate).key}`} style={{ width: `${r.survival_rate ?? 0}%` }} />
              </div>
              <div className="muted small">
                {r.rank === null
                  ? `Not ranked yet: no visits. ${r.planted} planted in ${r.activities} ${r.activities === 1 ? 'planting' : 'plantings'}.`
                  : `${r.alive}/${r.visited_planted} alive · ${r.planted} planted in ${r.activities} ${r.activities === 1 ? 'planting' : 'plantings'}`}
              </div>
            </li>
          ))}
          {rows.length === 0 && <li className="empty">{category === 'site' ? 'No sites yet.' : 'No species yet.'}</li>}
        </ul>
      )}
    </section>
  )
}