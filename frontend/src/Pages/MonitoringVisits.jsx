import { useEffect, useRef, useState } from 'react'
import { CalendarCheck, Plus, Save, X, Pencil, Trash2 } from 'lucide-react'
import { api } from '../api.js'
import { useAuth } from '../AuthContext.jsx'
import PageHeader from '../Components/PageHeader.jsx'
import NotificationBar from '../Components/NotificationBar.jsx'
import PhotoField from '../Components/PhotoField.jsx'
import PhotoThumb from '../Components/PhotoThumb.jsx'
import SearchableSelect from '../Components/SearchableSelect.jsx'
import StatusBadge from '../Components/StatusBadge.jsx'
import { LineChart } from '../Components/Charts.jsx'

const empty = { activity_id: '', visit_date: '', alive_count: '', photo_path: '', notes: '' }
const noFilters = { search: '', activity_id: '', from: '', to: '' }

export default function MonitoringVisits() {
  const { user } = useAuth()
  const isOfficer = user?.role === 'officer'

  const [visits, setVisits] = useState([])
  const [activities, setActivities] = useState([])
  const [form, setForm] = useState(empty)          // the "add" form at the top
  const [editForm, setEditForm] = useState(empty)  // the "edit" form under the row
  const [editingId, setEditingId] = useState(null)
  const [error, setError] = useState('')
  const [notification, setNotification] = useState(null)
  const [editError, setEditError] = useState('')
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [filters, setFilters] = useState(noFilters)
  const editRef = useRef(null)

  async function load() {
    try {
      setError('')
      const [c, b] = await Promise.all([api.get('monitoring_visits.php'), api.get('planting_activities.php')])
      setVisits(c)
      setActivities(b)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => { load() }, [])

  useEffect(() => {
    if (editingId) editRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [editingId])

  // The input fields, shared by the add form and the edit form.
  function fields(values, setValues) {
    const onChange = (e) => setValues((v) => ({ ...v, [e.target.name]: e.target.value }))
    return (
      <>
        <SearchableSelect
          value={values.activity_id}
          options={activities.map((activity) => ({
            value: activity.id,
            label: `${activity.species_name} at ${activity.site_name} (${activity.quantity_planted} planted ${activity.date_planted})`,
          }))}
          onChange={(activityId) => setValues((v) => ({ ...v, activity_id: activityId }))}
          placeholder="Search plantings…"
          searchLabel="Search and choose a planting"
        />
        <input name="visit_date" type="date" value={values.visit_date} onChange={onChange} />
        <input name="alive_count" type="number" min="0" value={values.alive_count} onChange={onChange} placeholder="How many are still alive?" />
        <input name="notes" value={values.notes} onChange={onChange} placeholder="Notes (optional)" />
        <PhotoField
          value={values.photo_path}
          onChange={(name) => setValues((v) => ({ ...v, photo_path: name }))}
          onBusy={setUploading}
        />
      </>
    )
  }

  async function submitAdd(e) {
    e.preventDefault()
    try {
      setError('')
      setNotification(null)
      await api.post('monitoring_visits.php', form)
      setForm(empty)
      setNotification({ type: 'success', message: 'Visit added successfully.' })
      load()
    } catch (e) {
      setError(e.message)
    }
  }

  async function submitEdit(e) {
    e.preventDefault()
    try {
      setEditError('')
      setNotification(null)
      await api.put(`monitoring_visits.php?id=${editingId}`, editForm)
      setEditingId(null)
      setNotification({ type: 'success', message: 'Visit updated successfully.' })
      load()
    } catch (e) {
      setEditError(e.message)
    }
  }

  function startEdit(c) {
    setEditError('')
    setEditingId(c.id)
    setEditForm({
      activity_id: String(c.activity_id),
      visit_date: c.visit_date,
      alive_count: String(c.alive_count),
      photo_path: c.photo_path || '',
      notes: c.notes || '',
    })
  }

  function cancelEdit() {
    setEditingId(null)
    setEditError('')
  }

  async function remove(c) {
    if (!confirm('Archive this visit? You can restore it from History.')) return
    try {
      setError('')
      setNotification(null)
      await api.del(`monitoring_visits.php?id=${c.id}`)
      setNotification({ type: 'delete', message: `Visit for ${c.species_name} archived.` })
      load()
    } catch (e) {
      setError(e.message)
    }
  }

  function changeFilter(e) {
    setFilters({ ...filters, [e.target.name]: e.target.value })
  }

  const shown = visits.filter((c) =>
    (filters.activity_id === '' || String(c.activity_id) === filters.activity_id) &&
    (filters.from === '' || c.visit_date >= filters.from) &&
    (filters.to === '' || c.visit_date <= filters.to) &&
    `${c.species_name} ${c.site_name} ${c.notes || ''}`.toLowerCase().includes(filters.search.toLowerCase())
  )

  // Chart: only when one planting activity is picked in the filter, so the line means "one planting over time".
  const picked = activities.find((a) => String(a.id) === filters.activity_id)
  const chartVisits = filters.activity_id === '' ? [] : [...shown].sort((a, b) => a.visit_date.localeCompare(b.visit_date))

  return (
    <section>
      <NotificationBar notification={notification} onDismiss={() => setNotification(null)} />
      <PageHeader icon={CalendarCheck} tone="amber" title="Visits" subtitle="Follow-up visits: how many seedlings are still alive." />
      <form onSubmit={submitAdd} className="site-form">
        {fields(form, setForm)}
        <div className="actions">
          <button disabled={uploading}><Plus size={16} aria-hidden="true" />Add visit</button>
        </div>
      </form>

      <div className="filters">
        <input type="search" name="search" value={filters.search} onChange={changeFilter} placeholder="Search visits…" />
        <select name="activity_id" value={filters.activity_id} onChange={changeFilter}>
          <option value="">All plantings</option>
          {activities.map((b) => (
            <option key={b.id} value={b.id}>
              {b.species_name} at {b.site_name} ({b.date_planted})
            </option>
          ))}
        </select>
        <label>From <input type="date" name="from" value={filters.from} onChange={changeFilter} /></label>
        <label>To <input type="date" name="to" value={filters.to} onChange={changeFilter} /></label>
        <button type="button" className="ghost" onClick={() => setFilters(noFilters)}>Clear</button>
      </div>
      <p className="muted">Showing {shown.length} of {visits.length}</p>

      {picked && chartVisits.length > 0 && (
        <section className="chart-card">
          <h2>{picked.species_name} at {picked.site_name}</h2>
          <p className="muted small">Seedlings still alive at each visit, against the {picked.quantity_planted} planted.</p>
          <LineChart
            data={chartVisits.map((v) => ({
              label: new Date(`${v.visit_date}T00:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
              t: new Date(`${v.visit_date}T00:00:00`).getTime(),
              value: v.alive_count,
              note: `${Math.round((v.alive_count / v.quantity_planted) * 100)}% of planted`,
            }))}
            yMax={picked.quantity_planted}
            reference={{ value: picked.quantity_planted, label: `Planted: ${picked.quantity_planted}` }}
            seriesName="Still alive"
            ariaLabel={`Line chart of seedlings still alive over time for ${picked.species_name} at ${picked.site_name}`}
          />
        </section>
      )}
      {filters.activity_id === '' && visits.length > 0 && (
        <p className="muted small">Tip: choose a planting in the filter above to see its survival over time.</p>
      )}

      {error && <p className="error">⚠ {error}</p>}
      {loading ? <p className="muted">Loading…</p> : (
        <ul className="list">
          {shown.map((c) => (
            <li key={c.id} className={editingId === c.id ? 'editing' : undefined}>
              <div className="item">
                <span className="item-icon tone-amber"><CalendarCheck size={20} aria-hidden="true" /></span>
                <div className="item-body">
                  <strong>{c.species_name} at {c.site_name}</strong>
                  <div>
                    {c.alive_count}/{c.quantity_planted} alive ({Math.round((c.alive_count / c.quantity_planted) * 100)}%){' '}
                    <StatusBadge rate={(c.alive_count / c.quantity_planted) * 100} />
                  </div>
                  <div className="muted">Visited {c.visit_date}</div>
                  {c.notes && <div className="muted">{c.notes}</div>}
                  {c.photo_path && <PhotoThumb name={c.photo_path} alt="Visit photo" />}
                </div>
              </div>
              {isOfficer && (
                <span className="actions">
                  <button className="ghost" onClick={() => startEdit(c)}><Pencil size={14} aria-hidden="true" />Edit</button>
                  <button className="ghost danger" onClick={() => remove(c)}><Trash2 size={14} aria-hidden="true" />Delete</button>
                </span>
              )}

              {isOfficer && editingId === c.id && (
                <form ref={editRef} onSubmit={submitEdit} className="site-form inline-edit">
                  <strong className="edit-title">Editing visit for {c.species_name} at {c.site_name}</strong>
                  {fields(editForm, setEditForm)}
                  {editError && <p className="error edit-title">⚠ {editError}</p>}
                  <div className="actions">
                    <button disabled={uploading}><Save size={16} aria-hidden="true" />Save changes</button>
                    <button type="button" className="ghost" onClick={cancelEdit}><X size={14} aria-hidden="true" />Cancel</button>
                  </div>
                </form>
              )}
            </li>
          ))}
          {shown.length === 0 && <li className="muted">{visits.length === 0 ? 'No visits yet.' : 'No visits match your filters.'}</li>}
        </ul>
      )}
    </section>
  )
}
