import { useEffect, useRef, useState } from 'react'

// Two small charts drawn with plain SVG/HTML, so no chart library is needed.
//   LineChart: one line over time, with an optional reference line (e.g. the "Healthy" level)
//   BarCompare: horizontal bars per row, two series side by side (e.g. planted vs alive)
// Both have a hover/focus tooltip and a "View as table" fallback.

// Keeps the chart as wide as the box it sits in.
function useWidth() {
  const ref = useRef(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    setWidth(el.clientWidth)
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, width]
}

// Round tick step: 1, 2, 5, 10, 20, 25, 50, 100 ... so the axis shows clean numbers.
function niceStep(raw) {
  const mag = 10 ** Math.floor(Math.log10(raw || 1))
  for (const m of [1, 2, 2.5, 5, 10]) if (m * mag >= raw) return m * mag
  return 10 * mag
}

const fmt = (n) => Number(n).toLocaleString()

export function LineChart({
  data,                 // [{ label, value, t?, note? }]  t = number used for the x position (e.g. a date)
  yMax,                 // top of the y axis (100 for percentages)
  unit = '',            // '%' or ''
  reference,            // { value, label }  optional flat line
  seriesName,           // used in the tooltip and the table
  ariaLabel,
  height = 240,
  maxVisiblePoints,
  desktopMaxVisiblePoints,
}) {
  const [boxRef, width] = useWidth()
  const [active, setActive] = useState(null)
  const visiblePointLimit = desktopMaxVisiblePoints && width > 600
    ? desktopMaxVisiblePoints
    : maxVisiblePoints

  const m = { top: 24, right: 20, bottom: 30, left: 44 }
  const plotViewportWidth = Math.max((width || 600) - m.left - m.right, 40)
  const minChartWidth = visiblePointLimit && data.length > visiblePointLimit
    ? m.left + m.right + (data.length - 1) * plotViewportWidth / (visiblePointLimit - 1)
    : data.length > 6 ? data.length * 56 + m.left + m.right : 0
  const w = Math.max(width || 600, minChartWidth)
  const plotW = Math.max(w - m.left - m.right, 40)
  const plotH = height - m.top - m.bottom

  useEffect(() => {
    if (visiblePointLimit && boxRef.current) {
      boxRef.current.scrollLeft = boxRef.current.scrollWidth
    }
  }, [width, visiblePointLimit, data.length])

  const top = yMax ?? Math.max(...data.map((d) => d.value), reference?.value ?? 0, 1)
  const step = niceStep(top / 4)
  const axisMax = unit === '%' ? yMax ?? 100 : Math.ceil(top / step) * step
  const ticks = []
  for (let v = 0; v <= axisMax + 0.0001; v += unit === '%' ? 25 : step) ticks.push(v)

  const y = (v) => m.top + plotH - (v / axisMax) * plotH
  const hasT = data.length > 1 && data.every((d) => typeof d.t === 'number')
  const tMin = hasT ? Math.min(...data.map((d) => d.t)) : 0
  const tMax = hasT ? Math.max(...data.map((d) => d.t)) : 0
  const x = (d, i) => {
    if (data.length === 1) return m.left + plotW / 2
    if (hasT && tMax > tMin) return m.left + ((d.t - tMin) / (tMax - tMin)) * plotW
    return m.left + (i / (data.length - 1)) * plotW
  }
  const pts = data.map((d, i) => ({ ...d, px: x(d, i), py: y(d.value) }))
  const path = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.px.toFixed(1)},${p.py.toFixed(1)}`).join(' ')

  // Only as many x labels as fit side by side.
  const maxLabels = Math.max(Math.floor(plotW / 80), 1)
  const every = Math.ceil(pts.length / maxLabels)

  function onMove(e) {
    const rect = e.currentTarget.getBoundingClientRect()
    const px = e.clientX - rect.left
    let best = 0
    pts.forEach((p, i) => { if (Math.abs(p.px - px) < Math.abs(pts[best].px - px)) best = i })
    setActive(best)
  }

  const a = active !== null ? pts[active] : null
  const last = pts[pts.length - 1]
  const tooltipPosition = a && a.px < m.left + 60
    ? { left: a.px + 12, transform: '' }
    : a && a.px > w - 60
      ? { left: a.px - 12, transform: 'translateX(-100%)' }
      : a
        ? { left: a.px, transform: 'translateX(-50%)' }
        : null

  return (
    <div className="cv">
      <div className="cv-scroll" ref={boxRef}>
        <div className="cv-line-canvas" style={{ width: w }}>
          {width > 0 && (
            <>
              <svg className="cv-fixed-yaxis" width={m.left} height={height} aria-hidden="true">
                {ticks.map((t) => (
                  <text key={t} x={m.left - 8} y={y(t) + 4} textAnchor="end" className="cv-tick">{fmt(t)}{unit}</text>
                ))}
              </svg>
              <svg width={w} height={height} role="group" aria-label={ariaLabel}>
                {ticks.map((t) => (
                  <g key={t}>
                    <line x1={m.left} x2={m.left + plotW} y1={y(t)} y2={y(t)} className={t === 0 ? 'cv-axis' : 'cv-grid'} />
                    <text x={m.left - 8} y={y(t) + 4} textAnchor="end" className="cv-tick">{fmt(t)}{unit}</text>
                  </g>
                ))}

                {reference && (
                  <g>
                    <line x1={m.left} x2={m.left + plotW} y1={y(reference.value)} y2={y(reference.value)} className="cv-ref" />
                    <text x={m.left + plotW} y={y(reference.value) - 6} textAnchor="end" className="cv-ref-label">{reference.label}</text>
                  </g>
                )}

                {pts.map((p, i) => (i % every === 0 || i === pts.length - 1) && (
                  <text key={i} x={p.px} y={height - 8} textAnchor="middle" className="cv-tick">{p.label}</text>
                ))}

                {a && <line x1={a.px} x2={a.px} y1={m.top} y2={m.top + plotH} className="cv-cross" />}

                {pts.length > 1 && <path d={path} className="cv-line" />}

                {pts.map((p, i) => (
                  <circle key={i} cx={p.px} cy={p.py} r={active === i ? 6 : 4.5} className="cv-dot" />
                ))}

                {/* Label only the latest point; the tooltip and table carry the rest. */}
                <text x={last.px} y={last.py - 12} textAnchor={last.px > w - 50 ? 'end' : 'middle'} className="cv-end">
                  {fmt(last.value)}{unit}
                </text>

                {/* Big invisible targets so nobody has to land exactly on a dot. */}
                <rect x={m.left} y={m.top} width={plotW} height={plotH} fill="transparent"
                      onPointerMove={onMove} onPointerLeave={() => setActive(null)} />
                {pts.map((p, i) => (
                  <circle key={i} cx={p.px} cy={p.py} r={14} fill="transparent" tabIndex={0}
                          aria-label={`${p.label}: ${fmt(p.value)}${unit}`}
                          onFocus={() => setActive(i)} onBlur={() => setActive(null)}
                          onPointerEnter={() => setActive(i)} />
                ))}
              </svg>
            </>
          )}

          {a && (
            <div className="cv-tip" style={{
              left: tooltipPosition.left,
              top: a.py < 70 ? a.py + 16 : a.py - 12,
              transform: a.py < 70
                ? tooltipPosition.transform || 'none'
                : `${tooltipPosition.transform} translateY(-100%)`,
            }}>
              <strong>{fmt(a.value)}{unit}</strong>
              <span>{seriesName}</span>
              <span>{a.label}</span>
              {a.note && <span>{a.note}</span>}
            </div>
          )}
        </div>
      </div>
      {width > 0 && w > width && <p className="cv-scroll-hint">Scroll horizontally to view all dates.</p>}

      <details className="cv-table">
        <summary>View as table</summary>
        <table>
          <thead><tr><th>When</th><th>{seriesName}</th></tr></thead>
          <tbody>
            {data.map((d, i) => <tr key={i}><td>{d.label}</td><td>{fmt(d.value)}{unit}</td></tr>)}
          </tbody>
        </table>
      </details>
    </div>
  )
}

export function BarCompare({
  rows,       // [{ label, values: [first, second] }]
  series,     // [{ name, color }]  first = context (gray), second = the point (green)
  ariaLabel,
}) {
  const [boxRef] = useWidth()
  const [tip, setTip] = useState(null)
  const max = Math.max(...rows.flatMap((r) => r.values), 1)

  function show(e, row, s, v) {
    const box = boxRef.current.getBoundingClientRect()
    const bar = e.currentTarget.getBoundingClientRect()
    setTip({
      left: Math.min(bar.left - box.left + Math.min(bar.width, 120), box.width - 150),
      top: bar.top - box.top - 8,
      text: `${fmt(v)} ${s.name.toLowerCase()}`,
      row: row.label,
    })
  }

  return (
    <div className="cv cv-bars" ref={boxRef} role="group" aria-label={ariaLabel}>
      <ul className="cv-legend">
        {series.map((s) => (
          <li key={s.name}><span className="cv-swatch" style={{ background: s.color }} />{s.name}</li>
        ))}
      </ul>

      {rows.map((row) => (
        <div className="cv-row" key={row.label}>
          <div className="cv-row-name">{row.label}</div>
          {row.values.map((v, i) => (
            <div className="cv-track" key={i}>
              <div
                className="cv-bar"
                tabIndex={0}
                style={{ width: `${(v / max) * 88}%`, background: series[i].color }}
                aria-label={`${row.label}: ${fmt(v)} ${series[i].name.toLowerCase()}`}
                onPointerEnter={(e) => show(e, row, series[i], v)}
                onPointerLeave={() => setTip(null)}
                onFocus={(e) => show(e, row, series[i], v)}
                onBlur={() => setTip(null)}
              />
              <span className="cv-val" style={{ left: `calc(${(v / max) * 88}% + 6px)` }}>{fmt(v)}</span>
            </div>
          ))}
        </div>
      ))}

      {tip && (
        <div className="cv-tip" style={{ left: tip.left, top: tip.top, transform: 'translateY(-100%)' }}>
          <strong>{tip.text}</strong>
          <span>{tip.row}</span>
        </div>
      )}

      <details className="cv-table">
        <summary>View as table</summary>
        <table>
          <thead><tr><th>Site</th>{series.map((s) => <th key={s.name}>{s.name}</th>)}</tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label}><td>{r.label}</td>{r.values.map((v, i) => <td key={i}>{fmt(v)}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  )
}
