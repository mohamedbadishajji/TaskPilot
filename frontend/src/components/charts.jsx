import React, { useMemo, useRef, useState, useId } from "react"
import { useCountUp } from "../lib/hooks.js"

/** One value out of a whole (e.g. % done), as a ring that fills in. */
export function Ring({ value, size = 56, stroke = 6, label, color }) {
  const r = (size - stroke) / 2
  const circumference = 2 * Math.PI * r
  const pct = Math.max(0, Math.min(1, value || 0))
  return (
    <svg className="ring" width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img"
         aria-label={label ?? `${Math.round(pct * 100)}% done`}>
      <circle className="ring-track" cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} />
      <circle className="ring-value" cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke}
              style={color ? { stroke: color } : undefined}
              strokeDasharray={circumference} strokeDashoffset={circumference * (1 - pct)}
              transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      {size >= 48 && <text className="ring-text" x="50%" y="50%" dominantBaseline="central" textAnchor="middle"
                           style={{ fontSize: size / 4.2 }}>{Math.round(pct * 100)}%</text>}
    </svg>
  )
}

/** Small trend line without axes, for a KPI tile. */
export function Sparkline({ values, color = "var(--series-done)", label }) {
  const w = 84, h = 30
  const max = Math.max(1, ...values)
  const step = values.length > 1 ? w / (values.length - 1) : w
  const points = values.map((v, i) => [i * step, h - 2 - (v / max) * (h - 6)])
  const d = points.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ")
  const last = points[points.length - 1]
  return (
    <svg className="kpi-spark" viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label}>
      <path d={d} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      {last && <circle cx={last[0]} cy={last[1]} r="3" fill={color} />}
    </svg>
  )
}

/** A number that counts up to its value. */
export function CountUp({ value, suffix = "", decimals = 0 }) {
  const shown = useCountUp(value)
  return <>{shown.toFixed(decimals)}{suffix}</>
}

const fmtDay = (d) => d.toLocaleDateString(undefined, { day: "numeric", month: "short" })

/**
 * Created vs completed per day: two lines on one axis, a crosshair tooltip on hover,
 * names at the line ends (plus a legend), and a table view for screen readers and exact values.
 */
export function TrendChart({ data, series }) {
  const width = 640, height = 220
  const pad = { top: 14, right: 86, bottom: 26, left: 28 }
  const innerW = width - pad.left - pad.right
  const innerH = height - pad.top - pad.bottom
  const wrap = useRef(null)
  const [hover, setHover] = useState(null)
  const gradientId = useId().replace(/:/g, "")

  const max = Math.max(4, ...data.flatMap((d) => series.map((s) => d[s.key])))
  const niceMax = Math.ceil(max / 2) * 2
  const x = (i) => pad.left + (data.length > 1 ? (i / (data.length - 1)) * innerW : innerW / 2)
  const y = (v) => pad.top + innerH - (v / niceMax) * innerH
  const ticks = [0, niceMax / 2, niceMax]

  const paths = useMemo(() => series.map((s) => {
    const pts = data.map((d, i) => [x(i), y(d[s.key])])
    const line = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ")
    let len = 0
    for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
    const area = `${line} L${x(data.length - 1)},${y(0)} L${x(0)},${y(0)} Z`
    return { ...s, line, area, len: Math.ceil(len) + 2, end: pts[pts.length - 1] }
  }), [data, series]) // eslint-disable-line react-hooks/exhaustive-deps

  // Keep the two end labels apart when the lines finish close together.
  const ends = paths.map((p) => p.end[1])
  if (ends.length === 2 && Math.abs(ends[0] - ends[1]) < 14) {
    const mid = (ends[0] + ends[1]) / 2
    const up = ends[0] <= ends[1] ? 0 : 1
    ends[up] = mid - 8
    ends[1 - up] = mid + 8
  }

  const onMove = (e) => {
    const box = wrap.current.getBoundingClientRect()
    const px = ((e.clientX - box.left) / box.width) * width
    const i = Math.round(((px - pad.left) / innerW) * (data.length - 1))
    setHover(Math.max(0, Math.min(data.length - 1, i)))
  }

  const labelEvery = data.length > 10 ? Math.ceil(data.length / 7) : 1

  return (
    <div className="chart" ref={wrap}>
      <svg viewBox={`0 0 ${width} ${height}`} onMouseMove={onMove} onMouseLeave={() => setHover(null)}
           role="img" aria-label={`${series.map((s) => s.label).join(" and ")} per day, last ${data.length} days`}>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={series[series.length - 1].color} stopOpacity="0.22" />
            <stop offset="100%" stopColor={series[series.length - 1].color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line className="gridline" x1={pad.left} x2={pad.left + innerW} y1={y(t)} y2={y(t)} />
            <text className="axis-label" x={pad.left - 8} y={y(t)} textAnchor="end" dominantBaseline="central">{t}</text>
          </g>
        ))}
        {data.map((d, i) => (i % labelEvery === 0 || i === data.length - 1) && (
          <text key={i} className="axis-label" x={x(i)} y={height - 6} textAnchor="middle">
            {i === data.length - 1 ? "Today" : fmtDay(d.date)}
          </text>
        ))}
        <path className="area" d={paths[paths.length - 1].area} fill={`url(#${gradientId})`} />
        {paths.map((p, idx) => (
          <g key={p.key}>
            <path className="line draw" d={p.line} stroke={p.color} style={{ "--len": p.len, animationDelay: `${idx * 150}ms` }} />
            <circle cx={p.end[0]} cy={p.end[1]} r="4" fill={p.color} className="dot" />
            <text className="end-label" x={p.end[0] + 10} y={ends[idx]} dominantBaseline="central">{p.label}</text>
          </g>
        ))}
        {hover != null && (
          <g>
            <line className="crosshair" x1={x(hover)} x2={x(hover)} y1={pad.top} y2={pad.top + innerH} />
            {series.map((s) => <circle key={s.key} className="dot" cx={x(hover)} cy={y(data[hover][s.key])} r="5" fill={s.color} />)}
          </g>
        )}
        {/* Hit area bigger than the marks */}
        <rect x={pad.left} y={pad.top} width={innerW} height={innerH} fill="transparent" />
      </svg>
      {hover != null && (
        <div className="tooltip" style={{
          left: `${(x(hover) / width) * 100}%`,
          top: `${(Math.min(...series.map((s) => y(data[hover][s.key]))) / height) * 100}%`
        }}>
          <strong>{hover === data.length - 1 ? "Today" : fmtDay(data[hover].date)}</strong>
          {series.map((s) => (
            <div className="row" key={s.key}><i style={{ background: s.color }} />{s.label}<b>{data[hover][s.key]}</b></div>
          ))}
        </div>
      )}
      <div className="legend">
        {series.map((s) => (
          <span key={s.key}><i style={{ background: s.color }} />{s.label}<b>{data.reduce((n, d) => n + d[s.key], 0)}</b></span>
        ))}
      </div>
      <details className="table-toggle">
        <summary>Show as a table</summary>
        <table className="data-table">
          <thead><tr><th>Day</th>{series.map((s) => <th key={s.key}>{s.label}</th>)}</tr></thead>
          <tbody>{data.map((d, i) => <tr key={i}><td>{fmtDay(d.date)}</td>{series.map((s) => <td key={s.key}>{d[s.key]}</td>)}</tr>)}</tbody>
        </table>
      </details>
    </div>
  )
}

/** Parts of a whole in order (status), as one segmented bar with a hover tooltip per segment. */
export function StackBar({ segments, height, showLegend = true, label }) {
  const total = segments.reduce((n, s) => n + s.value, 0)
  const [hover, setHover] = useState(null)
  const visible = segments.filter((s) => s.value > 0)
  return (
    <div className="chart">
      {total === 0 ? <div className="stack-empty" style={height ? { height } : undefined} /> : (
        <div className="stack" style={height ? { height } : undefined} role="img"
             aria-label={`${label ?? "Breakdown"}: ${visible.map((s) => `${s.label} ${s.value}`).join(", ")}`}
             onMouseLeave={() => setHover(null)}>
          {visible.map((s, i) => (
            <span key={s.label} style={{ flexGrow: s.value, flexBasis: 0, background: s.color, animationDelay: `${i * 80}ms` }}
                  onMouseEnter={() => setHover(s)} />
          ))}
        </div>
      )}
      {hover && (
        <div className="tooltip" style={{ left: "50%", top: 0 }}>
          <div className="row"><i style={{ background: hover.color }} />{hover.label}<b>{hover.value} ({Math.round((hover.value / total) * 100)}%)</b></div>
        </div>
      )}
      {showLegend && (
        <div className="legend">
          {segments.map((s) => <span key={s.label}><i style={{ background: s.color }} />{s.label}<b>{s.value}</b></span>)}
        </div>
      )}
    </div>
  )
}

/** Counts per ordered category (priority), as labeled horizontal bars from a shared baseline. */
export function HBars({ rows }) {
  const max = Math.max(1, ...rows.map((r) => r.value))
  return (
    <div className="hbars">
      {rows.map((r, i) => (
        <div className="hbar" key={r.key}>
          <span>{r.label}</span>
          <div className="hbar-track">
            <div className={`hbar-fill ${r.key}`} title={`${r.label}: ${r.value}`}
                 style={{ width: `${(r.value / max) * 100}%`, backgroundColor: r.color, animationDelay: `${i * 90}ms` }} />
          </div>
          <span className="num">{r.value}</span>
        </div>
      ))}
    </div>
  )
}
