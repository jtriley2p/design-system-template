// svg charts. all color comes from the classes in Charts.css.
import { useMemo } from "react"

export type Series = [label: string, value: number][]
type ChartProps = {
  /** the accessible name */
  title: string
  data: Series
  /** top of the scale, default the largest value */
  max?: number
  w?: number
  h?: number
  /** appended to the value in each mark's tooltip */
  unit?: string
  format?: (value: number) => string
}

const short = (v: number) => (v >= 10_000 ? `${Math.round(v / 100) / 10}K` : v.toLocaleString("en-US"))
const top = (data: Series, max?: number) => (max && max > 0 ? max : Math.max(1, ...data.map(d => d[1])))
const PAD = { l: 36, r: 12, t: 18, b: 22 }

function Ticks({ max, w, y, format }: { max: number; w: number; y: (v: number) => number; format: (v: number) => string }) {
  return [0, max / 2, max].map(v => (
    <g key={v} className="ui-tick">
      <line x1={PAD.l} x2={w - PAD.r} y1={y(v)} y2={y(v)} />
      <text x={PAD.l - 6} y={y(v)} dy="0.32em" textAnchor="end">
        {format(v)}
      </text>
    </g>
  ))
}

/** columns: capped at 24px, 4px rounded data-end, square on the baseline, peak labelled. */
export function BarChart({ title, data, w = 340, h = 200, unit = "", format = short, ...p }: ChartProps) {
  const { l, r, t, b } = PAD, max = top(data, p.max)
  const band = (w - l - r) / Math.max(1, data.length), bw = Math.min(24, band * 0.6)
  const y = (v: number) => t + (h - t - b) * (1 - v / max)
  const peak = Math.max(...data.map(d => d[1]))
  return (
    <svg className="ui-chart" viewBox={`0 0 ${w} ${h}`} style={{ maxWidth: w }} role="img" aria-label={title}>
      <Ticks max={max} w={w} y={y} format={format} />
      {data.map(([label, v], i) => {
        const x = l + band * i + (band - bw) / 2, peakY = y(v), c = Math.max(0, Math.min(4, bw / 2, y(0) - peakY))
        return (
          <g key={i} className="ui-mark">
            <path className="ui-bar" d={`M${x},${y(0)}V${peakY + c}q0,${-c} ${c},${-c}h${bw - 2 * c}q${c},0 ${c},${c}V${y(0)}z`} />
            {v === peak && (
              <text className="ui-value" x={x + bw / 2} y={peakY - 6} textAnchor="middle">
                {format(v)}
              </text>
            )}
            <text x={x + bw / 2} y={h - 6} textAnchor="middle">
              {label}
            </text>
            <rect className="ui-hit" x={l + band * i} y={t} width={band} height={h - t - b}>
              <title>{`${label}: ${format(v)}${unit}`}</title>
            </rect>
          </g>
        )
      })}
    </svg>
  )
}

/** one series: 2px line over a 10% wash, end dot + value, crosshair & dot on hover. */
export function LineChart({ title, data, w = 340, h = 200, unit = "", format = short, ...p }: ChartProps) {
  const { l, t, b } = PAD, r = 44, max = top(data, p.max)
  const n = data.length, step = (w - l - r) / Math.max(1, n - 1), every = Math.ceil(n / 4)
  const x = (i: number) => l + step * i
  const y = (v: number) => t + (h - t - b) * (1 - v / max)
  const pts = data.map(([, v], i) => `${x(i)},${y(v)}`).join(" ")
  const last = data[n - 1]?.[1]
  return (
    <svg className="ui-chart" viewBox={`0 0 ${w} ${h}`} style={{ maxWidth: w }} role="img" aria-label={title}>
      <Ticks max={max} w={w - r + PAD.r} y={y} format={format} />
      {last !== undefined && (
        <>
          <polygon className="ui-area" points={`${x(0)},${y(0)} ${pts} ${x(n - 1)},${y(0)}`} />
          <polyline className="ui-line" points={pts} />
          <circle className="ui-dot" cx={x(n - 1)} cy={y(last)} r="5" />
          <text className="ui-value" x={x(n - 1) + 9} y={y(last)} dy="0.32em">
            {format(last)}
          </text>
        </>
      )}
      {data.map(([label, v], i) => (
        <g key={i} className="ui-pt">
          <line className="ui-cross" x1={x(i)} x2={x(i)} y1={t} y2={y(0)} />
          <circle className="ui-dot" cx={x(i)} cy={y(v)} r="5" />
          {i % every === 0 && (
            <text x={x(i)} y={h - 6} textAnchor="middle">
              {label}
            </text>
          )}
          <rect className="ui-hit" x={x(i) - step / 2} y={t} width={step} height={h - t - b}>
            <title>{`${label}: ${format(v)}${unit}`}</title>
          </rect>
        </g>
      ))}
    </svg>
  )
}

/** progress ring: the unfilled track is the accent's own subtle step. */
export function Ring({ title, value, max, size = 168 }: { title: string; value: number; max: number; size?: number }) {
  const r = size / 2 - 8, c = 2 * Math.PI * r, part = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0
  return (
    <svg className="ui-chart" viewBox={`0 0 ${size} ${size}`} style={{ width: size }} role="img" aria-label={title}>
      <circle className="ui-track" cx={size / 2} cy={size / 2} r={r} />
      <circle className="ui-meter" cx={size / 2} cy={size / 2} r={r} strokeDasharray={`${c * part} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
    </svg>
  )
}

export type GraphNode = { name: string; hub?: boolean }
export type GraphLink = [from: number, to: number]

/** repulsion + link springs + gravity, cooled over a fixed number of steps. no randomness, so it never moves. */
function layout(n: number, links: GraphLink[], w: number, h: number) {
  const p = Array.from({ length: n }, (_, i) => ({ x: w / 2 + Math.cos(i * 2.4) * (20 + i * 6), y: h / 2 + Math.sin(i * 2.4) * (20 + i * 6), fx: 0, fy: 0 }))
  for (let step = 0; step < 400; step++) {
    for (const a of p) {
      a.fx = (w / 2 - a.x) * 0.05
      a.fy = (h / 2 - a.y) * 0.1
    }
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        const a = p[i]!, b = p[j]!, dx = b.x - a.x, dy = b.y - a.y, d2 = Math.max(dx * dx + dy * dy, 1), f = 120 / d2
        a.fx -= dx * f; a.fy -= dy * f; b.fx += dx * f; b.fy += dy * f
      }
    for (const [i, j] of links) {
      const a = p[i], b = p[j]
      if (!a || !b) continue
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = ((d - 30) / d) * 0.15
      a.fx += dx * f; a.fy += dy * f; b.fx -= dx * f; b.fy -= dy * f
    }
    const cool = 1 - step / 400
    for (const a of p) {
      a.x = Math.min(w - 12, Math.max(12, a.x + a.fx * cool))
      a.y = Math.min(h - 12, Math.max(12, a.y + a.fy * cool))
    }
  }
  return p
}

/** a force-directed graph, laid out once per set of `links` (indexes into `nodes`). a `hub` is drawn larger & labelled */
export function Graph({ title, nodes, links, w = 340, h = 200 }: { title: string; nodes: GraphNode[]; links: GraphLink[]; w?: number; h?: number }) {
  const at = useMemo(() => layout(nodes.length, links, w, h), [nodes.length, links, w, h])
  return (
    <svg className="ui-chart" viewBox={`0 0 ${w} ${h}`} style={{ maxWidth: w }} role="img" aria-label={title}>
      {links.map(([a, b]) => at[a] && at[b] && <line key={`${a}-${b}`} className="ui-link" x1={at[a].x} y1={at[a].y} x2={at[b].x} y2={at[b].y} />)}
      {nodes.map((node, i) => {
        const p = at[i]!
        return (
          <g key={i}>
            <circle className={node.hub ? "ui-node" : "ui-node ui-leaf"} cx={p.x} cy={p.y} r={node.hub ? 8 : 5}>
              <title>{node.name}</title>
            </circle>
            {node.hub && (
              <text className="ui-value" x={p.x + 12} y={p.y} dy="0.32em">
                {node.name}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}
