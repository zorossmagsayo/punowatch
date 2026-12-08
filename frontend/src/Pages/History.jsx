import { useEffect, useState } from 'react'
import { History as HistoryIcon, RotateCcw, Trash2 } from 'lucide-react'
import { api } from '../api.js'
import { useAuth } from '../AuthContext.jsx'
import PageHeader from '../Components/PageHeader.jsx'

function formatDate(value) {
  const date = new Date(String(value).replace(' ', 'T'))
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString()
}

export default function HistoryPage() {
  const { user } = useAuth()
  const [rows, setRows] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [searchDate, setSearchDate] = useState('')
  const officer = user?.role === 'officer'
  const filteredRows = searchDate
    ? rows.filter((row) => String(row.occurred_at ?? '').slice(0, 10) === searchDate)
    : rows

  async function load() {
    try { setRows(await api.get('history.php')); setError('') }
    catch (e) { setError(e.message) }
    finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  async function act(row, action) {
    const prompt = action === 'restore' ? `Restore "${row.entity_label}"?` : `Permanently delete "${row.entity_label}"? This cannot be undone.`
    if (!confirm(prompt)) return
    try {
      await api.post('history.php', { id: row.id, action })
      await load()
    } catch (e) { setError(e.message) }
  }

  return <section>
    <PageHeader icon={HistoryIcon} tone="green" title="History" subtitle="A clear record of system changes, newest first." />
    {!loading && rows.length > 0 && <div className="history-date-search">
      <label htmlFor="history-date">Search by date</label>
      <input id="history-date" type="date" value={searchDate} onChange={(event) => setSearchDate(event.target.value)} />
      {searchDate && <button type="button" className="ghost" onClick={() => setSearchDate('')}>Clear date</button>}
    </div>}
    {error && <p className="error">⚠ {error}</p>}
    {loading ? <p className="muted">Loading…</p> : rows.length === 0 ? <p className="muted">No history yet.</p> : (
      <div className="history-table-wrap">
        <table className="history-table">
          <thead><tr>
            <th scope="col">Date and time</th><th scope="col">Action</th><th scope="col">Record</th><th scope="col">Section</th><th scope="col">Changed by</th>
            {officer && <th scope="col">Manage</th>}
          </tr></thead>
          <tbody>{filteredRows.map((row) => <tr key={row.id}>
            <td data-label="Date and time"><time dateTime={String(row.occurred_at).replace(' ', 'T')}>{formatDate(row.occurred_at)}</time></td>
            <td data-label="Action"><span className={`history-action action-${String(row.action).toLowerCase().replace(/[^a-z]+/g, '-')}`}>{row.action}</span></td>
            <td data-label="Record" className="history-record">{row.entity_label}</td>
            <td data-label="Section">{row.page_name}</td>
            <td data-label="Changed by">{row.user_name}</td>
            {officer && <td data-label="Manage">{row.action === 'Archive/Delete' && Number(row.is_archived) === 1 ? <span className="actions history-actions">
              <button type="button" className="ghost" onClick={() => act(row, 'restore')}><RotateCcw size={14} aria-hidden="true" />Restore</button>
              <button type="button" className="ghost danger" onClick={() => act(row, 'permanent-delete')}><Trash2 size={14} aria-hidden="true" />Delete</button>
            </span> : <span className="muted">—</span>}</td>}
          </tr>)}</tbody>
        </table>
      </div>
    )}
  </section>
}
