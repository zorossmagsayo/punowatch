

import { useEffect, useState } from 'react'
import { PHOTOS, SCENES, HILLS_FAR, HILLS_NEAR } from '../loginScenes.js'

const SLIDES = PHOTOS.length ? PHOTOS : SCENES
const INTERVAL_MS = 7000

// Soft greens (plus a little sun-glow gold) taken from the landscape colors, so the leaves belong to the scene.
const COLORS = ['#bfe8c9', '#8fd3b0', '#6fb487', '#4f9f78', '#a9d98f', '#ffe2a8']

// 32 leaves, all blown the SAME way: down and to the right, spinning clockwise.
// Small leaves = far away (slower, softer, fainter). Big leaves = close (faster, sharper).
// Values come from the index, so each leaf differs but nothing is random per render.
// Negative delays mean the leaves are already mid-air when the page opens.
const LEAVES = Array.from({ length: 32 }, (_, i) => {
  const size = 14 + ((i * 9) % 28)             // 14-41px
  const depth = size / 41                       // 0.34 (far) .. 1 (near)
  const far = size < 26
  const fall = far ? 20 + ((i * 3) % 9) : 11 + ((i * 5) % 6)
  return {
    x: `${((i * 37) % 130) - 30}%`,             // starts left of the screen too, so the whole page gets covered
    size: `${size}px`,
    fall: `${fall}s`,
    delay: `-${((i * 4.7) % fall).toFixed(1)}s`,
    drift: `${Math.round(18 + depth * 22)}vw`,  // how far right it is blown while falling
    spinDur: `${6 + ((i * 7) % 9)}s`,
    spinDelay: `-${(i * 1.3) % 6}s`,
    color: COLORS[i % COLORS.length],
    blur: far ? '1px' : '0px',
    opacity: far ? 0.7 : 0.92,
  }
})

function Leaf() {
  return (
    <svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true">
      <path d="M12 1C20 7 20 17 12 23 4 17 4 7 12 1Z" fill="currentColor" />
      <path d="M12 6V22" stroke="rgba(5,26,20,.2)" strokeWidth="1.2" strokeLinecap="round" fill="none" />
    </svg>
  )
}

export default function LoginBackdrop() {
  const [active, setActive] = useState(0)

  useEffect(() => {
    if (SLIDES.length < 2) return
    const id = setInterval(() => setActive((i) => (i + 1) % SLIDES.length), INTERVAL_MS)
    return () => clearInterval(id)
  }, [])

  return (
    <div className="backdrop" aria-hidden="true">
      {SLIDES.map((src, i) => (
        <div
          key={i}
          className={`backdrop-slide${i === active ? ' is-active' : ''}`}
          style={{ backgroundImage: `url("${src}")` }}
        />
      ))}
      <div className="backdrop-shade" />

      <div className="leaves">
        {LEAVES.map((l, i) => (
          <span
            key={i}
            className="leaf"
            style={{
              '--x': l.x, '--s': l.size, '--fall': l.fall, '--delay': l.delay, '--drift': l.drift,
              '--spin-dur': l.spinDur, '--spin-delay': l.spinDelay,
              '--blur': l.blur, '--op': l.opacity, color: l.color,
            }}
          >
            <span className="leaf-spin"><Leaf /></span>
          </span>
        ))}
      </div>

      <div className="hills hills-far" style={{ backgroundImage: `url("${HILLS_FAR}")` }} />
      <div className="hills hills-near" style={{ backgroundImage: `url("${HILLS_NEAR}")` }} />
    </div>
  )
}
