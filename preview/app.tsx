import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react"
import { createPortal } from "react-dom"
import { createRoot } from "react-dom/client"
import { Icons, ROLES } from "../templates/react/src/components"
import { COMPOSITIONS, DEMO_ROLES } from "./compositions"
import { contract, CSS, cssVars, fontContract, fontFaces, iconContract, parse, resolve, type Docs, type Err, type Font, type Token } from "./dtcg"
import type { IconData } from "./icons"
import { IconSet, PRIMITIVES, Surfaces } from "./primitives"

const GROUPS = [["primitives", PRIMITIVES], ["compositions", COMPOSITIONS]] as const

// components render in shadow roots: the page chrome can't leak in, and they see nothing but the token vars
const sheet = new CSSStyleSheet()
function Shadow({ children }: { children: ReactNode }) {
  const [root, setRoot] = useState<ShadowRoot>()
  const host = useCallback((el: HTMLDivElement | null) => void (el && setRoot(el.shadowRoot ?? el.attachShadow({ mode: "open" }))), [])
  useEffect(() => void (root && (root.adoptedStyleSheets = [sheet])), [root])
  return <div ref={host}>{root && createPortal(children, root)}</div>
}
// a shadow root ignores @font-face: the fonts are the document's, & the shadow roots use them from there
const faces = new CSSStyleSheet()
document.adoptedStyleSheets = [...document.adoptedStyleSheets, faces]

const PANGRAM = "Sphinx of black quartz, judge my vow"
const TILES = new Set(["color", "gradient", "shadow", "border", "strokeStyle", "radius"])

// dimension tokens all share one $type, so the specimen is picked from the name
function kind(t: Token) {
  if (t.type !== "dimension") return t.type
  if (/radi|corner|round/i.test(t.name)) return "radius"
  if (/size/i.test(t.name) && /font|text|type/i.test(t.name)) return "fontSize"
  return "dimension"
}

const Track = ({ style }: { style: CSSProperties }) => (
  <div className="track">
    <i style={style} />
  </div>
)

function Specimen({ t, k }: { t: Token; k: string }) {
  const v = t.css, x = t.value
  if (!v) return null
  switch (k) {
    case "color":
    case "gradient":
      return (
        <div className="swatch">
          <i style={{ background: v }} />
        </div>
      )
    case "shadow":
      return <div className="box" style={{ boxShadow: v }} />
    case "border":
      return <div className="box" style={{ border: v }} />
    case "strokeStyle":
      return <div className="box" style={{ border: `2px ${v}` }} />
    case "radius":
      return <div className="box fill" style={{ borderRadius: v }} />
    case "dimension":
      return <div className="bar" style={{ width: v }} />
    case "fontSize":
      return <div className="text" style={{ fontSize: v }}>Ag</div>
    case "fontFamily":
      return <div className="text" style={{ fontFamily: v }}>{PANGRAM}</div>
    case "fontWeight":
      return <div className="text" style={{ fontWeight: v }}>{PANGRAM}</div>
    case "typography":
      return <div className="text" style={{ font: v, letterSpacing: CSS.dimension!(x.letterSpacing) }}>{PANGRAM}</div>
    case "duration":
      return <Track style={{ animationDuration: v }} />
    case "cubicBezier":
      return <Track style={{ animationTimingFunction: v }} />
    case "transition":
      return (
        <Track
          style={{
            animationDuration: CSS.duration!(x.duration),
            animationDelay: CSS.duration!(x.delay),
            animationTimingFunction: CSS.cubicBezier!(x.timingFunction),
          }}
        />
      )
  }
  return null
}

function Tok({ t, changed }: { t: Token; changed: boolean }) {
  const k = kind(t)
  const cls = ["tok", TILES.has(k) ? "tile" : "row", changed && "changed", t.deprecated && "deprecated"]
  return (
    <div className={cls.filter(Boolean).join(" ")} title={t.name}>
      <div className="spec">
        <Specimen t={t} k={k} />
      </div>
      <div className="meta">
        <b>{t.path.at(-1)}</b>
        <code>{t.css || "unresolved"}</code>
        {t.alias && <code className="alias">→ {t.alias}</code>}
        {t.description && <small>{t.description}</small>}
        {typeof t.deprecated === "string" && <small>deprecated: {t.deprecated}</small>}
      </div>
    </div>
  )
}

function Section({ id, level: H, title, closed, children }: { id: string; level: "h2" | "h3" | "h4"; title: string; closed?: boolean; children: ReactNode }) {
  return (
    <details id={id} open={!closed}>
      <summary>
        <H>{title}</H>
      </summary>
      {children}
    </details>
  )
}

// opens the target & everything around it, so there's something to scroll to
function reveal(el: Element | null | undefined) {
  for (let d = el?.closest("details"); d; d = d.parentElement?.closest("details")) d.open = true
}

function App() {
  const [frame, setFrame] = useState<{ files: Record<string, string>; css: Record<string, string>; fonts?: Font[]; icons?: Record<string, IconData>; errors?: Err[] }>()
  const texts = frame?.files, icons = frame?.icons ?? {}, count = Object.keys(icons).length
  // the components' stylesheets then the preview's own, keyed by repo path
  const sheets = useMemo(() => Object.entries(frame?.css ?? {}), [frame])
  const [live, setLive] = useState(false)
  const [inputs, setInputs] = useState<Record<string, string>>({})

  useEffect(() => {
    const es = new EventSource("/events") // reconnects on its own
    es.onopen = () => setLive(true)
    es.onerror = () => setLive(false)
    es.onmessage = e => {
      try {
        setFrame(JSON.parse(e.data))
      } catch {}
    }
    return () => es.close()
  }, [])

  const last = useRef<Docs>({})
  const parsed = useMemo(() => {
    const errors: Err[] = []
    last.current = parse(texts ?? {}, last.current, errors)
    return { docs: last.current, errors }
  }, [texts])
  const sys = useMemo(() => resolve(parsed.docs, inputs), [parsed, inputs])
  const vars = useMemo(() => cssVars(sys.tokens), [sys])
  const fonts = fontFaces(frame?.fonts ?? [], f => `/fonts/${encodeURIComponent(f)}`)
  useEffect(() => faces.replaceSync(fonts), [fonts])
  useEffect(() => sheet.replaceSync(`:host{${vars.map(([k, v]) => `${k}:${v}`).join(";")}}\n${sheets.map(s => s[1]).join("\n")}`), [vars, sheets])
  // font errors against every context, as `bun check` has them: a family any one context names is named. one per token
  const fontErrors = useMemo(() => {
    const base = resolve(parsed.docs)
    const all = [base, ...base.modifiers.flatMap(m => m.contexts.map(c => resolve(parsed.docs, { [m.name]: c })))]
    return [...new Map(fontContract(frame?.fonts ?? [], all.flatMap(s => s.tokens)).map(e => [e.at + e.msg, e])).values()]
  }, [parsed, frame])
  const errors = [...parsed.errors, ...sys.errors, ...(frame?.errors ?? []), ...fontErrors]
  if (texts) {
    for (const [at, css] of sheets) errors.push(...contract(css, vars, at))
    errors.push(...iconContract(ROLES, icons, "templates/react/src/components/Icon.tsx"), ...iconContract(DEMO_ROLES, icons, "preview/compositions.tsx"))
  }

  // a hash from a reload points at markup that only exists once the first frame is in
  const loaded = texts !== undefined
  useEffect(() => {
    const el = loaded ? document.getElementById(location.hash.slice(1)) : null
    reveal(el)
    el?.scrollIntoView()
  }, [loaded])

  // tokens whose value moved in the latest file change (not on first load or a context switch)
  const prev = useRef({ texts, tick: 0, values: new Map<string, string>() })
  const changed = useMemo(() => {
    const values = new Map(sys.tokens.map(t => [t.name, JSON.stringify(t.value)]))
    const p = prev.current
    const edited = p.texts !== undefined && p.texts !== texts
    const names = edited ? sys.tokens.filter(t => p.values.get(t.name) !== values.get(t.name)).map(t => t.name) : []
    prev.current = { texts, tick: p.tick + 1, values }
    return new Set(names)
  }, [sys])
  const tick = prev.current.tick

  // top group → sub group → tokens
  const sections = useMemo(() => {
    const out = new Map<string, Map<string, Token[]>>()
    for (const t of sys.tokens) {
      const top = t.path.length > 1 ? t.path[0]! : "ungrouped"
      const sub = t.path.slice(1, -1).join(" / ")
      const subs = out.get(top) ?? out.set(top, new Map()).get(top)!
      subs.set(sub, [...(subs.get(sub) ?? []), t])
    }
    return [...out]
  }, [sys])

  // the page chrome follows a light/dark context when the system has one
  const picks = sys.modifiers.map(m => inputs[m.name] ?? m.default ?? m.contexts[0])
  const scheme = picks.includes("dark") ? "dark" : picks.includes("light") ? "light" : ""
  useEffect(() => void (document.documentElement.style.colorScheme = scheme), [scheme])
  useEffect(() => void (document.title = sys.name ?? "design system"), [sys.name])

  return (
    <Icons value={icons}>
      <header>
        <h1>{sys.name ?? "design system"}</h1>
        {sys.modifiers.map((m, i) => (
          <div className="seg" key={m.name}>
            <span>{m.name}</span>
            {m.contexts.map(c => (
              <button key={c} aria-pressed={picks[i] === c} onClick={() => setInputs({ ...inputs, [m.name]: c })}>
                {c}
              </button>
            ))}
          </div>
        ))}
        <span className="grow" />
        {changed.size > 0 && (
          <button
            className="chip"
            onClick={() => {
              const el = document.querySelector(".changed")
              reveal(el)
              el?.scrollIntoView({ block: "center", behavior: "smooth" })
            }}
          >
            {changed.size} changed
          </button>
        )}
        <span>{sys.tokens.length} tokens</span>
        <span className="status" data-live={live}>
          {live ? "live" : "offline"}
        </span>
      </header>

      {errors.length > 0 && (
        <ul className="errors">
          {errors.map((e, i) => (
            <li key={i}>
              <b>{e.code}</b> <code>{e.at}</code> {e.msg}
            </li>
          ))}
        </ul>
      )}

      <div className="layout">
        <nav onClick={e => reveal(document.getElementById((e.target as Element).closest("a")?.hash.slice(1) ?? ""))}>
          {GROUPS.map(([group, items]) => (
            <Fragment key={group}>
              <a className="l1" href={`#${group}`}>{group}</a>
              {items.map(([name]) => (
                <a key={name} href={`#c-${name}`}>{name}</a>
              ))}
            </Fragment>
          ))}
          <a className="l1" href="#details">details</a>
          <a href="#d-surfaces">surfaces</a>
          {count > 0 && (
            <a href="#d-icons">
              icons <span>{count}</span>
            </a>
          )}
          {sections.map(([top, subs]) => (
            <a key={top} href={`#d-${top}`}>
              {top} <span>{[...subs.values()].reduce((n, l) => n + l.length, 0)}</span>
            </a>
          ))}
        </nav>
        <main>
          {GROUPS.map(([group, items]) => (
            <Section key={group} id={group} level="h2" title={group}>
              {items.map(([name, Component]) => (
                <Section key={name} id={`c-${name}`} level="h4" title={name}>
                  <Shadow>
                    <Component />
                  </Shadow>
                </Section>
              ))}
            </Section>
          ))}
          <Section id="details" level="h2" title="details" closed>
            {texts && !sys.tokens.length && (
              <p className="empty">
                no tokens yet. add <code>design-system/tokens/*.tokens.json</code>
              </p>
            )}
            <Section id="d-surfaces" level="h3" title="surfaces">
              <Shadow>
                <Surfaces />
              </Shadow>
            </Section>
            {count > 0 && (
              <Section id="d-icons" level="h3" title="icons">
                <Shadow>
                  <IconSet icons={icons} />
                </Shadow>
              </Section>
            )}
            {sections.map(([top, subs]) => (
              <Section key={top} id={`d-${top}`} level="h3" title={top}>
                {[...subs].map(([sub, tokens]) => (
                  <div key={sub}>
                    {sub && <h4>{sub}</h4>}
                    <div className="toks">
                      {tokens.map(t => (
                        <Tok key={changed.has(t.name) ? `${t.name}@${tick}` : t.name} t={t} changed={changed.has(t.name)} />
                      ))}
                    </div>
                  </div>
                ))}
              </Section>
            ))}
          </Section>
        </main>
      </div>
    </Icons>
  )
}

createRoot(document.getElementById("root")!).render(<App />)
