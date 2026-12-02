import { useState } from 'react'
import { Camera, X } from 'lucide-react'
import { uploadPhoto, photoUrl } from '../uploadPhoto.js'

// value = saved photo name (or ''), onChange(newName), onBusy(true/false) while uploading
export default function PhotoField({ value, onChange, onBusy }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function pick(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setError('')
    setBusy(true)
    onBusy?.(true)
    try {
      onChange(await uploadPhoto(file))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
      onBusy?.(false)
    }
  }

  return (
    <div className="photo-field">
      {value ? (
        <div className="photo-preview">
          <img src={photoUrl(value)} alt="Selected" />
          <button type="button" className="ghost" onClick={() => onChange('')}>
            <X size={14} aria-hidden="true" />Remove photo
          </button>
        </div>
      ) : (
        <label className="photo-pick">
          <Camera size={16} aria-hidden="true" />
          <span>{busy ? 'Uploading…' : 'Add photo (optional)'}</span>
          <input type="file" accept="image/*" onChange={pick} disabled={busy} />
        </label>
      )}
      {error && <p className="error">⚠ {error}</p>}
    </div>
  )
}