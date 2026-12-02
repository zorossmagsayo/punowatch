import { useEffect, useRef, useState } from 'react'
import { MapPin, Plus, Save, X, Pencil, Trash2 } from 'lucide-react'
import { api } from '../api.js'
import PageHeader from '../Components/PageHeader.jsx'
import NotificationBar from '../Components/NotificationBar.jsx'

const empty = { name: '', location: '', description: '' }

export default function Sites() {
  const [sites, setSites] = useState([])
  const [form, setForm] = useState(empty)          // the "add" form at the top
  const [editForm, setEditForm] = useState(empty)  // the "edit" form under the row
  const [editingId, setEditingId] = useState(null)
  const [error, setError] = useState('')
  const [notification, setNotification] = useState(null)
  const [editError, setEditError] = useState('')
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const editRef = useRef(null)

  async function load() {
    try {
      setError('')
      setSites(await api.get('sites.php'))
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => { load() }, [])

  // When an edit form opens, scroll just enough to see it.
  useEffect(() => {
    if (editingId) editRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [editingId])

  // The input fields, shared by the add form and the edit form.
  function fields(values, setValues) {
    const onChange = (e) => setValues((v) => ({ ...v, [e.target.name]: e.target.value }))
    return (
      <>
        <input name="name" value={values.name} onChange={onChange} placeholder="Site name" maxLength={100} />
        <input name="location" value={values.location} onChange={onChange} placeholder="Location" maxLength={255} />
        <input name="description" value={values.description} onChange={onChange} placeholder="Description (optional)" />
      </>
    )
  }

  async function submitAdd(e) {
    e.preventDefault()
    try {
      setError('')
      setNotification(null)
      await api.post('sites.php', form)
      setForm(empty)
      setNotification({ type: 'success', message: 'Site added successfully.' })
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
      await api.put(`sites.php?id=${editingId}`, editForm)
      setEditingId(null)
      setNotification({ type: 'success', message: 'Site updated successfully.' })
      load()
    } catch (e) {
      setEditError(e.message)
    }
  }

  function startEdit(site) {
    setEditError('')
    setEditingId(site.id)
    setEditForm({ name: site.name, location: site.location, description: site.description || '' })
  }

  function cancelEdit() {
    setEditingId(null)
    setEditError('')
  }

  async function remove(site) {
      if (!confirm(`Delete "${site.name}"? Its plantings and visits will be deleted too.`)) return
      try {
      setError('')
      setNotification(null)
      await api.del(`sites.php?id=${site.id}`)
      setNotification({ type: 'delete', message: `Site "${site.name}" deleted.` })
      load()
    } catch (e) {
      setError(e.message)
    }
  }

  const shown = sites.filter((s) =>
    `${s.name} ${s.location} ${s.description || ''}`.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <section>
      <NotificationBar notification={notification} onDismiss={() => setNotification(null)} />
      <PageHeader icon={MapPin} tone="blue" title="Planting Sites" subtitle="Where your seedlings are planted." />
      <form onSubmit={submitAdd} className="site-form">
        {fields(form, setForm)}
        <div className="actions">
          <button><Plus size={16} aria-hidden="true" />Add site</button>
        </div>
      </form>

      <div className="filters">
        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search sites…" />
      </div>

      {error && <p className="error">⚠ {error}</p>}
      {loading ? <p className="muted">Loading…</p> : (
        <ul className="list">
          {shown.map((s) => (
            <li key={s.id} className={editingId === s.id ? 'editing' : undefined}>
              <div className="item">
                <span className="item-icon tone-blue"><MapPin size={20} aria-hidden="true" /></span>
                <div className="item-body">
                  <strong>{s.name}</strong>
                  <div className="muted">{s.location}</div>
                  {s.description && <div className="muted">{s.description}</div>}
                </div>
              </div>
              <span className="actions">
                <button className="ghost" onClick={() => startEdit(s)}><Pencil size={14} aria-hidden="true" />Edit</button>
                <button className="ghost danger" onClick={() => remove(s)}><Trash2 size={14} aria-hidden="true" />Delete</button>
              </span>

              {editingId === s.id && (
                <form ref={editRef} onSubmit={submitEdit} className="site-form inline-edit">
                  <strong className="edit-title">Editing {s.name}</strong>
                  {fields(editForm, setEditForm)}
                  {editError && <p className="error edit-title">⚠ {editError}</p>}
                  <div className="actions">
                    <button><Save size={16} aria-hidden="true" />Save changes</button>
                    <button type="button" className="ghost" onClick={cancelEdit}><X size={14} aria-hidden="true" />Cancel</button>
                  </div>
                </form>
              )}
            </li>
          ))}
          {shown.length === 0 && <li className="muted">{sites.length === 0 ? 'No sites yet.' : 'No sites match your search.'}</li>}
        </ul>
      )}
    </section>
  )
}