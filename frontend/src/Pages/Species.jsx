import { useEffect, useRef, useState } from 'react'
import { Leaf, Plus, Save, X, Pencil, Trash2 } from 'lucide-react'
import { api } from '../api.js'
import PageHeader from '../Components/PageHeader.jsx'
import NotificationBar from '../Components/NotificationBar.jsx'

const empty = { common_name: '', scientific_name: '' }

export default function Species() {
  const [species, setSpecies] = useState([])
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
      setSpecies(await api.get('species.php'))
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

  function fields(values, setValues) {
    const onChange = (e) => setValues((v) => ({ ...v, [e.target.name]: e.target.value }))
    return (
      <>
        <input name="common_name" value={values.common_name} onChange={onChange} placeholder="Common name (e.g. Narra)" maxLength={100} />
        <input name="scientific_name" value={values.scientific_name} onChange={onChange} placeholder="Scientific name (optional)" maxLength={150} />
      </>
    )
  }

  async function submitAdd(e) {
    e.preventDefault()
    try {
      setError('')
      setNotification(null)
      await api.post('species.php', form)
      setForm(empty)
      setNotification({ type: 'success', message: 'Species added successfully.' })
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
      await api.put(`species.php?id=${editingId}`, editForm)
      setEditingId(null)
      setNotification({ type: 'success', message: 'Species updated successfully.' })
      load()
    } catch (e) {
      setEditError(e.message)
    }
  }

  function startEdit(s) {
    setEditError('')
    setEditingId(s.id)
    setEditForm({ common_name: s.common_name, scientific_name: s.scientific_name || '' })
  }

  function cancelEdit() {
    setEditingId(null)
    setEditError('')
  }

  async function remove(s) {
    if (!confirm(`Archive "${s.common_name}"? You can restore it from History.`)) return
    try {
      setError('')
      setNotification(null)
      await api.del(`species.php?id=${s.id}`)
      setNotification({ type: 'delete', message: `Species "${s.common_name}" archived.` })
      load()
    } catch (e) {
      setError(e.message)
    }
  }

  const shown = species.filter((s) =>
    `${s.common_name} ${s.scientific_name || ''}`.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <section>
      <NotificationBar notification={notification} onDismiss={() => setNotification(null)} />
      <PageHeader icon={Leaf} tone="teal" title="Species" subtitle="The kinds of seedlings you plant." />
      <form onSubmit={submitAdd} className="site-form">
        {fields(form, setForm)}
        <div className="actions">
          <button><Plus size={16} aria-hidden="true" />Add species</button>
        </div>
      </form>

      <div className="filters">
        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search species…" />
      </div>

      {error && <p className="error">⚠ {error}</p>}
      {loading ? <p className="muted">Loading…</p> : (
        <ul className="list">
          {shown.map((s) => (
            <li key={s.id} className={editingId === s.id ? 'editing' : undefined}>
              <div className="item">
                <span className="item-icon tone-teal"><Leaf size={20} aria-hidden="true" /></span>
                <div className="item-body">
                  <strong>{s.common_name}</strong>
                  {s.scientific_name && <div className="muted"><em>{s.scientific_name}</em></div>}
                </div>
              </div>
              <span className="actions">
                <button className="ghost" onClick={() => startEdit(s)}><Pencil size={14} aria-hidden="true" />Edit</button>
                <button className="ghost danger" onClick={() => remove(s)}><Trash2 size={14} aria-hidden="true" />Delete</button>
              </span>

              {editingId === s.id && (
                <form ref={editRef} onSubmit={submitEdit} className="site-form inline-edit">
                  <strong className="edit-title">Editing {s.common_name}</strong>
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
          {shown.length === 0 && <li className="muted">{species.length === 0 ? 'No species yet.' : 'No species match your search.'}</li>}
        </ul>
      )}
    </section>
  )
}
