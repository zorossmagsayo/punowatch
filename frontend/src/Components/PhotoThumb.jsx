import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { photoUrl } from '../uploadPhoto.js'

// A small photo that opens a full-screen viewer when tapped.
export default function PhotoThumb({ name, alt }) {
  const [open, setOpen] = useState(false)

  // Esc closes the viewer, and the page behind it doesn't scroll while it is open.
  useEffect(() => {
    if (!open) return
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open])

  return (
    <>
      <button type="button" className="thumb-btn" onClick={() => setOpen(true)} aria-label={`View ${alt} larger`}>
        <img className="thumb" src={photoUrl(name)} alt={alt} loading="lazy" />
      </button>

      {open && createPortal(
        <div className="lightbox" role="dialog" aria-modal="true" aria-label={alt} onClick={() => setOpen(false)}>
          <button type="button" className="lightbox-close" onClick={() => setOpen(false)} aria-label="Close photo">
            <X size={20} aria-hidden="true" />
            Close
          </button>
          <img src={photoUrl(name)} alt={alt} onClick={(e) => e.stopPropagation()} />
        </div>,
        document.body
      )}
    </>
  )
}