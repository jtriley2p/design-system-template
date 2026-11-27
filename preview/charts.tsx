// svg charts for the preview. sample data only; all color comes from classes in components.css.

type Series = [label: string, value: number][]
type Props = { title: string; data: Series; max: number; w?: number; h?: number; unit?: string }

const fmt = (v: number) => (v >= 10_000 ? `${Math.round(v / 100) / 10}K` : v.toLocaleString("en-US"))
const PAD = { l: 36, r: 12, t: 18, b: 22 }

function Ticks({ max, w, y }: { max: number; w: number; y: (v: number) => number }) {
  return [0, max / 2, max].map(v => (
    <g key={v} className="tick">
      <line x1={PAD.l} x2={w - PAD.r} y1={y(v)} y2={y(v)} />
      <text x={PAD.l - 6} y={y(v)} dy="0.32em" textAnchor="end">
        {fmt(v)}
      </text>
    </g>
  ))
}

/** columns: capped at 24px, 4px rounded data-end, square on the baseline, peak labelled. */
export function BarChart({ title, data, max, w = 340, h = 200, unit = "" }: Props) {
  const { l, r, t, b } = PAD
  const band = (w - l - r) / data.length, bw = Math.min(24, band * 0.6)
  const y = (v: number) => t + (h - t - b) * (1 - v / max)
  const peak = Math.max(...data.map(d => d[1]))
  return (
    <svg className="chart" viewBox={`0 0 ${w} ${h}`} style={{ maxWidth: w }} role="img" aria-label={title}>
      <Ticks max={max} w={w} y={y} />
      {data.map(([label, v], i) => {
        const x = l + band * i + (band - bw) / 2, top = y(v), c = Math.min(4, y(0) - top)
        return (
          <g key={i} className="mark">
            <path className="bar" d={`M${x},${y(0)}V${top + c}q0,${-c} ${c},${-c}h${bw - 2 * c}q${c},0 ${c},${c}V${y(0)}z`} />
            {v === peak && (
              <text className="value" x={x + bw / 2} y={top - 6} textAnchor="middle">
                {fmt(v)}
              </text>
            )}
            <text x={x + bw / 2} y={h - 6} textAnchor="middle">
              {label}
            </text>
            <rect className="hit" x={l + band * i} y={t} width={band} height={h - t - b}>
              <title>{`${label}: ${fmt(v)}${unit}`}</title>
            </rect>
          </g>
        )
      })}
    </svg>
  )
}

/** one series: 2px line over a 10% wash, end dot + value, crosshair & dot on hover. */
export function LineChart({ title, data, max, w = 340, h = 200, unit = "" }: Props) {
  const { l, t, b } = PAD, r = 44
  const n = data.length, step = (w - l - r) / (n - 1)
  const x = (i: number) => l + step * i
  const y = (v: number) => t + (h - t - b) * (1 - v / max)
  const pts = data.map(([, v], i) => `${x(i)},${y(v)}`).join(" ")
  const last = data[n - 1]![1]
  return (
    <svg className="chart" viewBox={`0 0 ${w} ${h}`} style={{ maxWidth: w }} role="img" aria-label={title}>
      <Ticks max={max} w={w - r + PAD.r} y={y} />
      <polygon className="area" points={`${x(0)},${y(0)} ${pts} ${x(n - 1)},${y(0)}`} />
      <polyline className="line" points={pts} />
      <circle className="dot" cx={x(n - 1)} cy={y(last)} r="5" />
      <text className="value" x={x(n - 1) + 9} y={y(last)} dy="0.32em">
        {fmt(last)}
      </text>
      {data.map(([label, v], i) => (
        <g key={i} className="pt">
          <line className="cross" x1={x(i)} x2={x(i)} y1={t} y2={y(0)} />
          <circle className="dot" cx={x(i)} cy={y(v)} r="5" />
          {i % 3 === 0 && (
            <text x={x(i)} y={h - 6} textAnchor="middle">
              {label}
            </text>
          )}
          <rect className="hit" x={x(i) - step / 2} y={t} width={step} height={h - t - b}>
            <title>{`${label}: ${fmt(v)}${unit}`}</title>
          </rect>
        </g>
      ))}
    </svg>
  )
}

// --- force-directed graph, laid out once at load -----------------------------------

const HUBS: Record<number, string> = { 0: "api", 6: "db", 11: "web" }
const LINKS: [number, number][] = [
  [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [6, 7], [6, 8], [6, 9], [6, 10],
  [11, 12], [11, 13], [11, 14], [11, 15], [0, 6], [6, 11], [0, 11], [3, 8], [13, 9],
]
const GW = 340, GH = 200

/** repulsion + link springs + gravity, cooled over a fixed number of steps. no randomness, so it never moves. */
function layout(n: number) {
  const p = Array.from({ length: n }, (_, i) => ({ x: GW / 2 + Math.cos(i * 2.4) * (20 + i * 6), y: GH / 2 + Math.sin(i * 2.4) * (20 + i * 6), fx: 0, fy: 0 }))
  for (let step = 0; step < 400; step++) {
    for (const a of p) {
      a.fx = (GW / 2 - a.x) * 0.05
      a.fy = (GH / 2 - a.y) * 0.1
    }
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        const a = p[i]!, b = p[j]!, dx = b.x - a.x, dy = b.y - a.y, d2 = Math.max(dx * dx + dy * dy, 1), f = 120 / d2
        a.fx -= dx * f; a.fy -= dy * f; b.fx += dx * f; b.fy += dy * f
      }
    for (const [i, j] of LINKS) {
      const a = p[i]!, b = p[j]!, dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = ((d - 30) / d) * 0.15
      a.fx += dx * f; a.fy += dy * f; b.fx -= dx * f; b.fy -= dy * f
    }
    const cool = 1 - step / 400
    for (const a of p) {
      a.x = Math.min(GW - 12, Math.max(12, a.x + a.fx * cool))
      a.y = Math.min(GH - 12, Math.max(12, a.y + a.fy * cool))
    }
  }
  return p
}
const NODES = layout(16)

export function Graph({ title }: { title: string }) {
  return (
    <svg className="chart" viewBox={`0 0 ${GW} ${GH}`} style={{ maxWidth: GW }} role="img" aria-label={title}>
      {LINKS.map(([a, b]) => (
        <line key={`${a}-${b}`} className="link" x1={NODES[a]!.x} y1={NODES[a]!.y} x2={NODES[b]!.x} y2={NODES[b]!.y} />
      ))}
      {NODES.map((p, i) => (
        <g key={i}>
          <circle className={HUBS[i] ? "node" : "node leaf"} cx={p.x} cy={p.y} r={HUBS[i] ? 8 : 5}>
            <title>{HUBS[i] ?? `service ${i}`}</title>
          </circle>
          {HUBS[i] && (
            <text className="value" x={p.x + 12} y={p.y} dy="0.32em">
              {HUBS[i]}
            </text>
          )}
        </g>
      ))}
    </svg>
  )
}

/** progress ring: the unfilled track is the accent's own subtle step. */
export function Ring({ title, value, max, size = 168 }: { title: string; value: number; max: number; size?: number }) {
  const r = size / 2 - 8, c = 2 * Math.PI * r
  return (
    <svg className="chart" viewBox={`0 0 ${size} ${size}`} style={{ width: size }} role="img" aria-label={title}>
      <circle className="track" cx={size / 2} cy={size / 2} r={r} />
      <circle className="meter" cx={size / 2} cy={size / 2} r={r} strokeDasharray={`${(c * value) / max} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
    </svg>
  )
}
