// Generated landscape "photos" for the login background (no downloads, works offline).
// To use REAL photos instead, drop .jpg files in frontend/public/login/ and list them in PHOTOS below.

export const PHOTOS = [
  // '/login/forest-1.jpg',
  // '/login/nursery-2.jpg',
  // '/login/hills-3.jpg',
]

function rng(seed) {
  let s = seed
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}

function hillY(x, base, amp, phase) {
  return base + Math.sin(x / 210 + phase) * amp + Math.sin(x / 90 + phase * 2) * (amp / 3)
}

function scene({ top, bottom, sun, sunX, sunY, hills, seed }) {
  const r = rng(seed)
  let body = ''
  hills.forEach((color, i) => {
    const base = 520 + i * 120
    const amp = 70 - i * 10
    const phase = seed + i * 1.7
    let d = `M0 900 L0 ${hillY(0, base, amp, phase).toFixed(1)}`
    for (let x = 20; x <= 1620; x += 20) d += ` L${x} ${hillY(x, base, amp, phase).toFixed(1)}`
    body += `<path d="${d} L1620 900 Z" fill="${color}"/>`
    // trees along this ridge
    const count = 26 + i * 8
    for (let t = 0; t < count; t++) {
      const x = r() * 1600
      const y = hillY(x, base, amp, phase) + 6
      const h = 40 + r() * 60 + i * 14
      const w = h * 0.34
      if (r() > 0.45) {
        body += `<polygon points="${x},${y - h} ${x - w},${y} ${x + w},${y}" fill="${color}"/>`
      } else {
        body += `<rect x="${x - 2}" y="${y - h * 0.4}" width="4" height="${h * 0.4}" fill="${color}"/>` +
                `<circle cx="${x}" cy="${y - h * 0.6}" r="${w * 1.2}" fill="${color}"/>`
      }
    }
  })
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">` +
    `<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>` +
    `<radialGradient id="g"><stop offset="0" stop-color="${sun}" stop-opacity=".85"/><stop offset="1" stop-color="${sun}" stop-opacity="0"/></radialGradient></defs>` +
    `<rect width="1600" height="900" fill="url(#s)"/>` +
    `<circle cx="${sunX}" cy="${sunY}" r="300" fill="url(#g)"/><circle cx="${sunX}" cy="${sunY}" r="58" fill="${sun}"/>` +
    body + `</svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

export const SCENES = [
  scene({ top: '#1d4f6b', bottom: '#f4c98a', sun: '#ffe2a8', sunX: 1150, sunY: 330, hills: ['#4f8f6b', '#2f6f55', '#1b4d3d', '#0f3329'], seed: 7 }),   // sunrise
  scene({ top: '#3c8fb5', bottom: '#cfeee0', sun: '#fffbe6', sunX: 420, sunY: 240, hills: ['#6fb487', '#3f9168', '#256b4e', '#134536'], seed: 19 }),    // midday
  scene({ top: '#3a2c5c', bottom: '#f08a5d', sun: '#ffd1a0', sunX: 1250, sunY: 420, hills: ['#6b7d5a', '#3f5f4a', '#25443a', '#10281f'], seed: 31 }),   // dusk
]

// Seamless horizontal tiles, drifted forever with CSS (background-position).
function tile(fill, opacity, wave) {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 200" preserveAspectRatio="none">` +
    `<path d="M0 ${wave[0]} C240 ${wave[1]} 480 ${wave[1]} 720 ${wave[0]} S1200 ${wave[2]} 1440 ${wave[0]} V200 H0Z" fill="${fill}" fill-opacity="${opacity}"/></svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}
export const HILLS_FAR = tile('#8fd3b0', 0.35, [110, 40, 190])
export const HILLS_NEAR = tile('#0f3d31', 0.85, [140, 70, 200])