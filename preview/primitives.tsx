// component primitives for the preview. markup + classes only; every style lives in components.css.
import { createContext, useContext, useState, type ButtonHTMLAttributes, type CSSProperties, type FC, type ReactNode } from "react"
import { BarChart, Graph, LineChart } from "./charts"
import type { Err } from "./dtcg"
import type { IconData } from "./icons"

// --- atoms (shared w compositions) ---------------------------------------------------

// roles the components use. design-system/assets/ resolves each to an svg (see icons.ts)
export const ICONS = ["info", "warning", "error", "close", "left", "right", "search", "send", "clock"] as const
export const Icons = createContext<Record<string, IconData>>({})
/** roles the components use that no icon resolves to */
export const iconContract = (icons: Record<string, IconData>): Err[] =>
  ICONS.filter(n => !icons[n]).map(n => ({ code: "contract", at: "preview/primitives.tsx", msg: `no icon resolves to ${n}` }))

const Svg = ({ icon }: { icon?: IconData }) => (
  <svg className="icon" viewBox={icon?.viewBox ?? "0 0 16 16"} width="16" height="16" aria-hidden dangerouslySetInnerHTML={{ __html: icon?.body ?? "" }} />
)
export const Icon = ({ name }: { name: (typeof ICONS)[number] }) => <Svg icon={useContext(Icons)[name]} />

type Kind = "primary" | "secondary" | "quiet" | "warning" | "danger"
export const Btn = ({ kind = "primary", block, ...p }: { kind?: Kind; block?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button className={`btn ${kind}${block ? " wide" : ""}`} {...p} />
)

export const Field = ({ label, hint, error, children }: { label?: string; hint?: string; error?: string | false; children: ReactNode }) => (
  <label className={`field${error ? " invalid" : ""}`}>
    {label && <span>{label}</span>}
    {children}
    {(error || hint) && <small>{error || hint}</small>}
  </label>
)

type ChoiceProps = { type: "checkbox" | "radio" | "toggle"; label: string; name?: string; checked?: boolean; disabled?: boolean }
export const Choice = ({ type, label, checked, ...p }: ChoiceProps) => (
  <label className="check">
    <input type={type === "toggle" ? "checkbox" : type} className={type === "toggle" ? "toggle" : undefined} role={type === "toggle" ? "switch" : undefined} defaultChecked={checked} {...p} />
    {label}
  </label>
)

export function Range({ value = 60, disabled }: { value?: number; disabled?: boolean }) {
  const [v, setV] = useState(value)
  return <input type="range" className="range" value={v} disabled={disabled} onChange={e => setV(+e.target.value)} style={{ "--_p": `${v}%` } as CSSProperties} />
}

// --- temporal: one fixed sample month, so the preview never shifts under you ---------

const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] // nov 1 2026 is a sunday
const TODAY = 27
const WEEK = [22, 23, 24, 25, 26, 27, 28]
const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17]
export const SLOTS = HOURS.flatMap(h => [h, h + 0.5])
const EVENTS: Record<number, [start: number, hours: number, title: string][]> = {
  3: [[10, 1, "Kickoff"]],
  9: [[9, 1, "Standup"], [14, 1, "Interview"]],
  12: [[11, 2, "Offsite"]],
  18: [[15, 1, "Retro"]],
  23: [[9, 1, "Standup"], [13, 1.5, "Design review"]],
  24: [[10, 2, "Workshop"]],
  25: [[9, 1, "Standup"], [15, 1, "1:1"]],
  26: [[11, 1.5, "Lunch & learn"]],
  27: [[9, 1, "Standup"], [10.5, 1.5, "Roadmap"], [14, 2, "Focus time"]],
}
export const clock = (h: number) => `${((Math.floor(h) + 11) % 12) + 1}:${h % 1 ? "30" : "00"} ${h < 12 ? "AM" : "PM"}`
export const dateLabel = (d: number) => `${DOW[(d - 1) % 7]}, Nov ${d}`

type DayProps = { day: number; onDay: (d: number) => void }

export function Month({ compact, day, onDay }: DayProps & { compact?: boolean }) {
  return (
    <div className={`cal${compact ? " compact" : ""}`}>
      <div className="cal-head">
        November 2026
        <span>
          <button className="icon-btn" aria-label="Previous month"><Icon name="left" /></button>
          <button className="icon-btn" aria-label="Next month"><Icon name="right" /></button>
        </span>
      </div>
      <div className="month">
        {DOW.map(d => (
          <span key={d} className="dow">{compact ? d[0] : d}</span>
        ))}
        {Array.from({ length: 35 }, (_, i) => {
          const d = i + 1, out = d > 30, events = out ? [] : (EVENTS[d] ?? [])
          return (
            <button key={d} className={`day${out ? " out" : ""}${d === TODAY ? " today" : ""}`} aria-pressed={d === day} disabled={out} onClick={() => onDay(d)}>
              <span className="n">{out ? d - 30 : d}</span>
              {compact ? events.length > 0 && <i className="pip" /> : events.slice(0, 2).map(e => <span key={e[2]} className="ev">{e[2]}</span>)}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function TimeGrid({ days }: { days: number[] }) {
  return (
    <div className="cal">
      <div className="timegrid" style={{ "--_n": days.length } as CSSProperties}>
        <span />
        {days.map(d => (
          <span key={d} className={`dow${d === TODAY ? " today" : ""}`}>{DOW[(d - 1) % 7]} {d}</span>
        ))}
        <div className="hours">
          {HOURS.map(h => (
            <span key={h}>{clock(h).replace(":00", "")}</span>
          ))}
        </div>
        {days.map(d => (
          <div key={d} className="daycol">
            {(EVENTS[d] ?? []).map(([start, hours, title]) => (
              <div key={title} className="block" style={{ top: `calc(var(--_h) * ${start - 8} + 1px)`, height: `calc(var(--_h) * ${hours} - 2px)` }}>
                <b>{title}</b>
                <span>{clock(start)}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

function Agenda({ day, onDay }: DayProps) {
  const events = EVENTS[day] ?? []
  return (
    <div className="cal">
      <div className="strip">
        {WEEK.map(d => (
          <button key={d} className={`day${d === TODAY ? " today" : ""}`} aria-pressed={d === day} onClick={() => onDay(d)}>
            <span className="dow">{DOW[(d - 1) % 7]![0]}</span>
            <span className="n">{d}</span>
          </button>
        ))}
      </div>
      <ul className="agenda">
        {events.map(([start, , title]) => (
          <li key={title}><span>{clock(start)}</span>{title}</li>
        ))}
        {!events.length && <li className="muted">Nothing scheduled</li>}
      </ul>
    </div>
  )
}

function TimeMenu() {
  const [t, setT] = useState(9.5)
  return (
    <div className="timepick">
      <Field label="Start time">
        <div className="input"><Icon name="clock" />{clock(t)}</div>
      </Field>
      <div className="menu" role="listbox" aria-label="Start time">
        {SLOTS.map(s => (
          <button key={s} role="option" aria-selected={s === t} onClick={() => setT(s)}>{clock(s)}</button>
        ))}
      </div>
    </div>
  )
}

const HH = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"], MM = ["00", "05", "10", "15", "20", "25", "30", "35", "40", "45", "50", "55"]

function TimeWheel() {
  const [h, setH] = useState("9"), [m, setM] = useState("30"), [ap, setAp] = useState("AM")
  // a window of 5 around the pick; tap a neighbour to roll to it
  const col = (items: string[], v: string, set: (v: string) => void, label: string) => (
    <div role="group" aria-label={label}>
      {(items.length < 5 ? items.map((_, i) => i) : [-2, -1, 0, 1, 2]).map(o => {
        const item = items.length < 5 ? items[o]! : items[(items.indexOf(v) + o + items.length) % items.length]!
        return (
          <button key={o} className={items.length >= 5 && Math.abs(o) === 2 ? "far" : undefined} aria-pressed={item === v} onClick={() => set(item)}>{item}</button>
        )
      })}
    </div>
  )
  return (
    <div className="cal wheel">
      {col(HH, h, setH, "hour")}
      <b>:</b>
      {col(MM, m, setM, "minute")}
      {col(["AM", "PM"], ap, setAp, "period")}
    </div>
  )
}

// --- sections ------------------------------------------------------------------------

export const Surfaces = () => (
  <div className="row">
    {["flat", "sm", "md", "lg"].map((name, i) => (
      <figure key={name}>
        <div className={`surface e${i}`} />
        <figcaption>{name}</figcaption>
      </figure>
    ))}
  </div>
)

const Cards = () => (
  <div className="row">
    <div className="card">
      <div className="body"><p>A card holds one idea. This one is body only.</p></div>
    </div>
    <div className="card">
      <header>Weekly summary</header>
      <div className="body"><p>A header names what the body is about.</p></div>
    </div>
    <div className="card">
      <header>Invite teammates</header>
      <div className="body"><p>A footer carries the actions for the card.</p></div>
      <footer>
        <Btn kind="quiet">Cancel</Btn>
        <Btn>Send invites</Btn>
      </footer>
    </div>
  </div>
)

const BUTTONS: [Kind, string, string][] = [
  ["primary", "primary", "Save changes"],
  ["secondary", "secondary", "Export"],
  ["quiet", "de-emphasized", "Skip for now"],
  ["warning", "warning", "Override limit"],
  ["danger", "destructive", "Delete project"],
]
const Buttons = () => (
  <div className="matrix" style={{ "--_rows": 2 } as CSSProperties}>
    {BUTTONS.map(([kind, name, label]) => [
      <span key={`${kind}-cap`} className="cap">{name}</span>,
      <Btn key={kind} kind={kind}>{label}</Btn>,
      <Btn key={`${kind}-off`} kind={kind} disabled>{label}</Btn>,
    ])}
  </div>
)

const STATES = ["default", "disabled", "error"] as const
type State = (typeof STATES)[number]
type Row = [string, (s: State, off: boolean, bad: boolean) => ReactNode]
const INPUTS: Row[] = [
  ["text", (s, off, bad) => (
    <Field label="Name" error={bad && "Enter your name"}>
      <input className="input" placeholder="Full name" defaultValue={bad ? "" : "Ada Lovelace"} disabled={off} aria-invalid={bad} />
    </Field>
  )],
  ["textfield", (s, off, bad) => (
    <Field label="Notes" error={bad && "Keep it under 80 characters"}>
      <textarea className="input" rows={2} defaultValue="Ships Friday." disabled={off} aria-invalid={bad} />
    </Field>
  )],
  ["number", (s, off, bad) => (
    <Field label="Seats" error={bad && "At least 1 seat"}>
      <input className="input" type="number" defaultValue={bad ? 0 : 5} disabled={off} aria-invalid={bad} />
    </Field>
  )],
]
const INTERACTIVE: Row[] = [
  ["checkbox", (s, off, bad) => (
    <Field error={bad && "Accept to continue"}>
      <Choice type="checkbox" label="Accept terms" checked={!bad} disabled={off} />
    </Field>
  )],
  ["radio", (s, off, bad) => (
    <Field error={bad && "Pick a plan"}>
      <Choice type="radio" name={`plan-${s}`} label="Monthly" checked={!bad} disabled={off} />
      <Choice type="radio" name={`plan-${s}`} label="Yearly" disabled={off} />
    </Field>
  )],
  ["range slider", (s, off, bad) => (
    <Field label="Volume" error={bad && "Too loud for this room"}>
      <Range value={bad ? 95 : 60} disabled={off} />
    </Field>
  )],
  ["toggle", (s, off, bad) => (
    <Field error={bad && "Required for alerts"}>
      <Choice type="toggle" label="Notifications" checked={!bad} disabled={off} />
    </Field>
  )],
]
const StateMatrix = ({ rows }: { rows: Row[] }) => (
  <div className="matrix" style={{ "--_rows": 3 } as CSSProperties}>
    <span />
    {STATES.map(s => (
      <span key={s} className="cap">{s}</span>
    ))}
    {rows.map(([name, render]) => [
      <span key={name} className="cap">{name}</span>,
      ...STATES.map(s => <div key={`${name}-${s}`}>{render(s, s === "disabled", s === "error")}</div>),
    ])}
  </div>
)
const Inputs = () => <StateMatrix rows={INPUTS} />
const Interactive = () => <StateMatrix rows={INTERACTIVE} />

const TOASTS = [
  ["info", "", "Changes saved", "Your profile is up to date."],
  ["warning", "warning", "Storage almost full", "You have used 92% of your plan."],
  ["error", "error", "Upload failed", "The file is larger than 25 MB."],
] as const
const Toasts = () => (
  <div className="row">
    {TOASTS.map(([icon, tone, title, body]) => (
      <div key={title} className={`toast ${tone}`} role={tone === "error" ? "alert" : "status"}>
        <Icon name={icon} />
        <div className="grow">
          <b>{title}</b>
          <small className="muted">{body}</small>
        </div>
        <button className="icon-btn" aria-label="Dismiss"><Icon name="close" /></button>
      </div>
    ))}
  </div>
)

// every resolved icon, incl. roles no component uses yet. shown under details
export const IconSet = () => (
  <div className="row">
    {Object.entries(useContext(Icons)).map(([role, icon]) => (
      <figure key={role} title={icon.from}>
        <Svg icon={icon} />
        <figcaption>{role}</figcaption>
      </figure>
    ))}
  </div>
)

const TABS: [string, string][] = [
  ["Overview", "A summary of what changed this week."],
  ["Activity", "Every edit, newest first."],
  ["Settings", "Who can see and change this project."],
]
const STEPS: [string, string[]][] = [
  ["Create a workspace", ["Name it", "Pick a region"]],
  ["Invite your team", ["Add emails", "Set roles"]],
  ["Connect a repo", ["Authorize", "Choose a branch"]],
]
function Lists() {
  const [tab, setTab] = useState(0)
  const nested = (List: "ol" | "ul") => (
    <List>
      {STEPS.map(([step, subs], i) => (
        <li key={step}>
          <details open={i === 0}>
            <summary>{step}</summary>
            <List>{subs.map(s => <li key={s}>{s}</li>)}</List>
          </details>
        </li>
      ))}
    </List>
  )
  return (
    <div className="stack">
      <div className="row">
        <figure className="list">
          <figcaption>tabs</figcaption>
          <div>
            <div className="tabs" role="tablist">
              {TABS.map(([name], i) => (
                <button key={name} role="tab" aria-selected={i === tab} onClick={() => setTab(i)}>{name}</button>
              ))}
            </div>
            <div className="panel" role="tabpanel">{TABS[tab]![1]}</div>
          </div>
        </figure>
        <figure className="list">
          <figcaption>ordered</figcaption>
          <ol>{STEPS.map(([s]) => <li key={s}>{s}</li>)}</ol>
        </figure>
        <figure className="list">
          <figcaption>unordered</figcaption>
          <ul>{STEPS.map(([s]) => <li key={s}>{s}</li>)}</ul>
        </figure>
      </div>
      <div className="row">
        <figure className="list">
          <figcaption>tabs, collapsible</figcaption>
          <div className="accordion">
            {TABS.map(([name, body], i) => (
              <details key={name} name="tabs" open={i === 0}>
                <summary>{name}</summary>
                <div className="panel">{body}</div>
              </details>
            ))}
          </div>
        </figure>
        <figure className="list">
          <figcaption>ordered, collapsible</figcaption>
          {nested("ol")}
        </figure>
        <figure className="list">
          <figcaption>unordered, collapsible</figcaption>
          {nested("ul")}
        </figure>
      </div>
    </div>
  )
}

function Temporal() {
  const [day, setDay] = useState(TODAY)
  return (
    <div className="stack">
      <div className="pair">
        <figure><figcaption>monthly, desktop</figcaption><Month day={day} onDay={setDay} /></figure>
        <figure><figcaption>monthly, mobile</figcaption><Month compact day={day} onDay={setDay} /></figure>
      </div>
      <div className="pair">
        <figure><figcaption>weekly, desktop</figcaption><TimeGrid days={WEEK} /></figure>
        <figure><figcaption>weekly, mobile</figcaption><Agenda day={day} onDay={setDay} /></figure>
      </div>
      <div className="pair">
        <figure><figcaption>daily, desktop</figcaption><TimeGrid days={[TODAY]} /></figure>
        <figure><figcaption>daily, mobile</figcaption><Agenda day={TODAY} onDay={() => {}} /></figure>
      </div>
      <div className="pair">
        <figure><figcaption>time picker, desktop</figcaption><TimeMenu /></figure>
        <figure><figcaption>time picker, mobile</figcaption><TimeWheel /></figure>
      </div>
    </div>
  )
}

export const ORDERS: [id: string, customer: string, status: "Paid" | "Pending", amount: string][] = [
  ["#1042", "Ada Lovelace", "Paid", "$1,280.00"],
  ["#1041", "Grace Hopper", "Pending", "$420.00"],
  ["#1040", "Alan Turing", "Paid", "$96.50"],
  ["#1039", "Katherine Johnson", "Paid", "$2,310.00"],
]
export const Orders = () => (
  <table>
    <thead>
      <tr><th>Order</th><th>Customer</th><th>Status</th><th className="num">Amount</th></tr>
    </thead>
    <tbody>
      {ORDERS.map(([id, customer, status, amount]) => (
        <tr key={id}>
          <td>{id}</td>
          <td>{customer}</td>
          <td><span className={`badge${status === "Paid" ? " success" : ""}`}>{status}</span></td>
          <td className="num">{amount}</td>
        </tr>
      ))}
    </tbody>
  </table>
)
export const SIGNUPS: [string, number][] = [["Mon", 42], ["Tue", 58], ["Wed", 71], ["Thu", 64], ["Fri", 86], ["Sat", 30], ["Sun", 24]]
export const REVENUE: [string, number][] = [
  ["Dec", 21400], ["Jan", 19800], ["Feb", 23100], ["Mar", 26500], ["Apr", 25200], ["May", 29800],
  ["Jun", 31200], ["Jul", 30100], ["Aug", 34600], ["Sep", 37900], ["Oct", 36400], ["Nov", 41200],
]

const Data = () => (
  <div className="stack">
    <figure>
      <figcaption>table</figcaption>
      <div className="card fluid"><Orders /></div>
    </figure>
    <div className="row">
      <figure className="grow">
        <figcaption>bar chart</figcaption>
        <div className="card fluid"><header>Signups by weekday</header><div className="body"><BarChart title="Signups by weekday" data={SIGNUPS} max={100} /></div></div>
      </figure>
      <figure className="grow">
        <figcaption>line chart</figcaption>
        <div className="card fluid"><header>Revenue, last 12 months</header><div className="body"><LineChart title="Revenue, last 12 months" data={REVENUE} max={50000} unit=" USD" /></div></div>
      </figure>
      <figure className="grow">
        <figcaption>force-directed graph</figcaption>
        <div className="card fluid"><header>Service dependencies</header><div className="body"><Graph title="Service dependencies" /></div></div>
      </figure>
    </div>
  </div>
)

export const PRIMITIVES: [string, FC][] = [
  ["cards", Cards],
  ["buttons", Buttons],
  ["inputs", Inputs],
  ["interactive", Interactive],
  ["toast", Toasts],
  ["lists", Lists],
  ["temporal", Temporal],
  ["data", Data],
]
