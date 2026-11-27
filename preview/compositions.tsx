// compositions: the primitives working together. sample content only.
import { useState, type CSSProperties, type FC } from "react"
import { BarChart, LineChart, Ring } from "./charts"
import { Btn, Choice, clock, dateLabel, Field, Icon, Month, Orders, REVENUE, SIGNUPS, SLOTS } from "./primitives"

// --- form ----------------------------------------------------------------------------

const SignIn = () => (
  <form className="card" onSubmit={e => e.preventDefault()}>
    <header>Sign in</header>
    <div className="body">
      <Field label="Email">
        <input className="input" type="email" placeholder="you@example.com" autoComplete="off" />
      </Field>
      <Field label="Password" hint="At least 12 characters">
        <input className="input" type="password" autoComplete="off" />
      </Field>
      <Choice type="checkbox" label="Keep me signed in" checked />
      <Btn block>Sign in</Btn>
      <Btn kind="quiet" block type="button">Forgot password?</Btn>
    </div>
  </form>
)

const BasicInfo = () => (
  <form className="card" style={{ width: "22rem" }} onSubmit={e => e.preventDefault()}>
    <header>
      About you <small className="muted">Step 1 of 3</small>
    </header>
    <div className="body">
      <Field label="Full name">
        <input className="input" defaultValue="Ada Lovelace" />
      </Field>
      <Field label="Role">
        <select className="input" defaultValue="Design">
          {["Design", "Engineering", "Product", "Other"].map(r => (
            <option key={r}>{r}</option>
          ))}
        </select>
      </Field>
      <Field label="Team size">
        <div className="row" style={{ gap: "var(--space-4)" }}>
          {["Just me", "2 to 10", "11 to 50", "51+"].map((s, i) => (
            <Choice key={s} type="radio" name="team" label={s} checked={i === 1} />
          ))}
        </div>
      </Field>
      <Field label="What are you building?" hint="A sentence is plenty">
        <textarea className="input" rows={2} />
      </Field>
      <Choice type="toggle" label="Email me product updates" />
    </div>
    <footer>
      <Btn kind="quiet" type="button">Back</Btn>
      <Btn>Continue</Btn>
    </footer>
  </form>
)

function Scheduler() {
  const [day, setDay] = useState(27), [slot, setSlot] = useState(10.5)
  return (
    <form className="card" style={{ width: "34rem" }} onSubmit={e => e.preventDefault()}>
      <header>
        Book a session <small className="muted">30 min</small>
      </header>
      <div className="body cols">
        <Month compact day={day} onDay={setDay} />
        <div className="stack">
          <h5>{dateLabel(day)}</h5>
          <div className="slots">
            {SLOTS.filter(s => s >= 9 && s < 13).map(s => (
              <button key={s} type="button" aria-pressed={s === slot} onClick={() => setSlot(s)}>{clock(s)}</button>
            ))}
          </div>
        </div>
      </div>
      <footer>
        <small className="muted grow">{dateLabel(day)} at {clock(slot)}</small>
        <Btn>Confirm</Btn>
      </footer>
    </form>
  )
}

const Form = () => (
  <div className="row">
    <figure><figcaption>email + password</figcaption><SignIn /></figure>
    <figure><figcaption>basic info</figcaption><BasicInfo /></figure>
    <figure><figcaption>scheduler</figcaption><Scheduler /></figure>
  </div>
)

// --- dashboard -----------------------------------------------------------------------

const STATS: [label: string, value: string, delta: string, good: boolean][] = [
  ["Revenue", "$41.2K", "▲ 13.2% vs Oct", true],
  ["Signups", "375", "▲ 4.1% vs last week", true],
  ["Churn", "2.4%", "▲ 0.3 pts vs Oct", false],
  ["Open tickets", "18", "▼ 6 vs last week", true],
]
function Dashboard() {
  const [page, setPage] = useState("Overview")
  return (
    <div className="app">
      <header>
        <h5>Acme</h5>
        <div className="input"><Icon name="search" /><span className="muted">Search</span></div>
        <span className="grow" />
        <Btn kind="secondary">Export</Btn>
        <span className="avatar">AL</span>
      </header>
      <nav>
        {["Overview", "Reports", "Customers", "Settings"].map(p => (
          <button key={p} aria-current={p === page ? "page" : undefined} onClick={() => setPage(p)}>{p}</button>
        ))}
      </nav>
      <main>
        <div className="cols" style={{ "--_n": 4 } as CSSProperties}>
          {STATS.map(([label, value, delta, good]) => (
            <div key={label} className="card fluid stat">
              <small className="muted">{label}</small>
              <b>{value}</b>
              <span className={`delta ${good ? "success" : "error"}`}>{delta}</span>
            </div>
          ))}
        </div>
        <div className="cols">
          <div className="card fluid"><header>Revenue, last 12 months</header><div className="body"><LineChart title="Revenue, last 12 months" data={REVENUE} max={50000} unit=" USD" w={440} /></div></div>
          <div className="card fluid"><header>Signups by weekday</header><div className="body"><BarChart title="Signups by weekday" data={SIGNUPS} max={100} w={440} /></div></div>
        </div>
        <div className="card fluid"><header>Recent orders</header><Orders /></div>
      </main>
    </div>
  )
}

// --- mobile --------------------------------------------------------------------------

const STEPS: [string, number][] = [["M", 8200], ["T", 6400], ["W", 9100], ["T", 7300], ["F", 7482], ["S", 0], ["S", 0]]
const ACTIVITIES = [["Morning run", "5.2 km", "31 min"], ["Cycling", "12.4 km", "42 min"], ["Yoga", "Flexibility", "20 min"]]

function Fitness() {
  const [tab, setTab] = useState("Today")
  return (
    <div className="phone">
      <header>
        <div className="grow"><h5>Today</h5><small className="muted">Fri, Nov 27</small></div>
        <span className="avatar">AL</span>
      </header>
      <div className="scroll">
        <div className="hero">
          <Ring title="7,482 of 10,000 steps" value={7482} max={10000} />
          <div><b>7,482</b><small className="muted">of 10,000 steps</small></div>
        </div>
        <div className="cols" style={{ "--_n": 3, gap: "var(--space-2)" } as CSSProperties}>
          {[["Energy", "412 kcal"], ["Distance", "5.6 km"], ["Active", "48 min"]].map(([label, value]) => (
            <div key={label} className="card fluid stat" style={{ padding: "var(--space-3)" }}>
              <small className="muted">{label}</small>
              <span>{value}</span>
            </div>
          ))}
        </div>
        <div className="card fluid"><header>Steps this week</header><div className="body"><BarChart title="Steps this week" data={STEPS} max={10000} w={256} h={150} unit=" steps" /></div></div>
        <div className="card fluid">
          <header>Recent</header>
          <ul className="rows" style={{ padding: "0 var(--space-4)" }}>
            {ACTIVITIES.map(([name, detail, time]) => (
              <li key={name}>
                <div className="grow">{name}<br /><small className="muted">{detail}</small></div>
                <small className="muted">{time}</small>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="tabbar">
        {["Today", "Activity", "Profile"].map(t => (
          <button key={t} aria-current={t === tab ? "page" : undefined} onClick={() => setTab(t)}>{t}</button>
        ))}
      </div>
    </div>
  )
}

function Messenger() {
  const [thread, setThread] = useState<[me: boolean, text: string][]>([
    [false, "Are we still on for the review at 2?"],
    [true, "Yes. I just pushed the new tokens."],
    [false, "Nice, the dark theme looks much calmer."],
    [true, "Agreed. Shadows still need a pass though."],
  ])
  const [draft, setDraft] = useState("")
  const send = () => {
    if (!draft.trim()) return
    setThread([...thread, [true, draft.trim()]])
    setDraft("")
  }
  return (
    <form className="phone" onSubmit={e => (e.preventDefault(), send())}>
      <header>
        <span className="avatar">GH</span>
        <div className="grow"><h5>Grace Hopper</h5><small className="muted">Active now</small></div>
      </header>
      <div className="scroll thread">
        <span className="stamp">Today, 1:42 PM</span>
        {thread.map(([me, text], i) => (
          <div key={i} className={`msg${me ? " me" : ""}`}>{text}</div>
        ))}
      </div>
      <div className="composer">
        <input className="input" placeholder="Message" aria-label="Message" value={draft} onChange={e => setDraft(e.target.value)} />
        <button className="icon-btn primary" aria-label="Send"><Icon name="send" /></button>
      </div>
    </form>
  )
}

const Mobile = () => (
  <div className="row">
    <figure><figcaption>fitness tracker</figcaption><Fitness /></figure>
    <figure><figcaption>messenger</figcaption><Messenger /></figure>
  </div>
)

export const COMPOSITIONS: [string, FC][] = [
  ["form", Form],
  ["dashboard", Dashboard],
  ["mobile", Mobile],
]
