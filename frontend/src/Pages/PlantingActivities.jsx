import { useEffect, useRef, useState } from 'react'
import { Sprout, Plus, Save, X, Pencil, Trash2 } from 'lucide-react'
import { api } from '../api.js'
import { useAuth } from '../AuthContext.jsx'
import PageHeader from '../Components/PageHeader.jsx'
import NotificationBar from '../Components/NotificationBar.jsx'
import PhotoField from '../Components/PhotoField.jsx'
import PhotoThumb from '../Components/PhotoThumb.jsx'
import SearchableSelect from '../Components/SearchableSelect.jsx'
import StatusBadge from '../Components/StatusBadge.jsx'

const empty = { site_id: '', species_id: '', group_name: '', quantity_planted: '', date_planted: '', photo_path: '', notes: '' }
const noFilters = { search: '', site_id: '', species_id: '' }

export default function PlantingActivities() {
  const { user } = useAuth()
  const isOfficer = user?.role === 'officer'

  const [activities, setActivities] = useState([])
  const [sites, setSites] = useState([])
  const [species, setSpecies] = useState([])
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
      const [b, s, sp] = await Promise.all([
        api.get('planting_activities.php'),
        api.get('sites.php'),
        api.get('species.php'),
      ])
      setActivities(b)
      setSites(s)
      setSpecies(sp)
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
          value={values.site_id}
          options={sites.map((site) => ({ value: site.id, label: site.name }))}
          onChange={(siteId) => setValues((v) => ({ ...v, site_id: siteId }))}
          placeholder="Search sites…"
          searchLabel="Search and choose a site"
        />
        <SearchableSelect
          value={values.species_id}
          options={species.map((item) => ({ value: item.id, label: item.common_name }))}
          onChange={(speciesId) => setValues((v) => ({ ...v, species_id: speciesId }))}
          placeholder="Search species…"
          searchLabel="Search and choose a species"
        />
        <input name="group_name" value={values.group_name} onChange={onChange} placeholder="Group or school" maxLength={100} />
        <input name="quantity_planted" type="number" min="1" value={values.quantity_planted} onChange={onChange} placeholder="Quantity planted" />
        <input name="date_planted" type="date" value={values.date_planted} onChange={onChange} />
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
      await api.post('planting_activities.php', form)
      setForm(empty)
      setNotification({ type: 'success', message: 'Planting added successfully.' })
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
      await api.put(`planting_activities.php?id=${editingId}`, editForm)
      setEditingId(null)
      setNotification({ type: 'success', message: 'Planting updated successfully.' })
      load()
    } catch (e) {
      setEditError(e.message)
    }
  }

  function startEdit(b) {
    setEditError('')
    setEditingId(b.id)
    setEditForm({
      site_id: String(b.site_id),
      species_id: String(b.species_id),
      group_name: b.group_name || '',
      quantity_planted: String(b.quantity_planted),
      date_planted: b.date_planted,
      photo_path: b.photo_path || '',
      notes: b.notes || '',
    })
  }

  function cancelEdit() {
    setEditingId(null)
    setEditError('')
  }

  async function remove(b) {
    if (!confirm(`Archive this planting of ${b.species_name} at ${b.site_name}? You can restore it from History.`)) return
    try {
      setError('')
      setNotification(null)
      await api.del(`planting_activities.php?id=${b.id}`)
      setNotification({ type: 'delete', message: `Planting at ${b.site_name} archived.` })
      load()
    } catch (e) {
      setError(e.message)
    }
  }

  function changeFilter(e) {
    setFilters({ ...filters, [e.target.name]: e.target.value })
  }

  const shown = activities.filter((b) =>
    (filters.site_id === '' || String(b.site_id) === filters.site_id) &&
    (filters.species_id === '' || String(b.species_id) === filters.species_id) &&
    `${b.species_name} ${b.site_name} ${b.group_name || ''} ${b.notes || ''}`.toLowerCase().includes(filters.search.toLowerCase())
  )

  return (
    <section>
      <NotificationBar notification={notification} onDismiss={() => setNotification(null)} />
      <PageHeader icon={Sprout} tone="green" title="Plantings" subtitle="Each planting event: what, where and when." />
      <form onSubmit={submitAdd} className="site-form">
        {fields(form, setForm)}
        <div className="actions">
          <button disabled={uploading}><Plus size={16} aria-hidden="true" />Add planting</button>
        </div>
      </form>

      <div className="filters">
        <input type="search" name="search" value={filters.search} onChange={changeFilter} placeholder="Search plantings…" />
        <select name="site_id" value={filters.site_id} onChange={changeFilter}>
          <option value="">All sites</option>
          {sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <select name="species_id" value={filters.species_id} onChange={changeFilter}>
          <option value="">All species</option>
          {species.map((s) => <option key={s.id} value={s.id}>{s.common_name}</option>)}
        </select>
        <button type="button" className="ghost" onClick={() => setFilters(noFilters)}>Clear</button>
      </div>
      <p className="muted">Showing {shown.length} of {activities.length}</p>

      {error && <p className="error">⚠ {error}</p>}
      {loading ? <p className="muted">Loading…</p> : (
        <ul className="list">
          {shown.map((b) => (
            <li key={b.id} className={editingId === b.id ? 'editing' : undefined}>
              <div className="item">
                <span className="item-icon tone-green"><Sprout size={20} aria-hidden="true" /></span>
                <div className="item-body">
                  <strong>{b.quantity_planted} × {b.species_name}</strong>
                  <div className="muted">{b.site_name} · planted {b.date_planted}</div>
                  {b.group_name && <div className="muted">Planted by {b.group_name}</div>}
                  <div>
                    {b.latest_alive === null
                      ? <span className="muted">No visits yet</span>
                      : <>
                          <span>Survival: {b.latest_alive}/{b.quantity_planted} alive ({Math.round((b.latest_alive / b.quantity_planted) * 100)}%)</span>{' '}
                          <StatusBadge rate={(b.latest_alive / b.quantity_planted) * 100} />
                        </>}
                  </div>
                  {b.notes && <div className="muted">{b.notes}</div>}
                  {b.photo_path && <PhotoThumb name={b.photo_path} alt="Planting photo" />}
                </div>
              </div>
              {isOfficer && (
                <span className="actions">
                  <button className="ghost" onClick={() => startEdit(b)}><Pencil size={14} aria-hidden="true" />Edit</button>
                  <button className="ghost danger" onClick={() => remove(b)}><Trash2 size={14} aria-hidden="true" />Delete</button>
                </span>
              )}

              {isOfficer && editingId === b.id && (
                <form ref={editRef} onSubmit={submitEdit} className="site-form inline-edit">
                  <strong className="edit-title">Editing {b.species_name} at {b.site_name}</strong>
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
          {shown.length === 0 && <li className="muted">{activities.length === 0 ? 'No plantings yet.' : 'No plantings match your filters.'}</li>}
        </ul>
      )}
    </section>
  )
}
