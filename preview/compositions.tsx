// compositions: the components working together. sample content only.
import { useState, type FC } from "react"
import { BarChart, Button, Calendar, Card, Checkbox, Field, Grid, IconButton, Input, LineChart, Radio, Ring, Row, Select, Stack, Text, Textarea, TimeSlots, Toggle, formatTime } from "../templates/react/src/components"
import { at, dateLabel, EVENTS, Orders, REVENUE, SIGNUPS, TODAY } from "./primitives"

// icon roles only this file uses; the components' own are ROLES in the template's Icon.tsx
export const DEMO_ROLES = ["search", "send"] as const

// --- form ----------------------------------------------------------------------------

const SignIn = () => (
  <Card as="form" header="Sign in" onSubmit={e => e.preventDefault()}>
    <Field label="Email">
      <Input type="email" placeholder="you@example.com" autoComplete="off" />
    </Field>
    <Field label="Password" hint="At least 12 characters">
      <Input type="password" autoComplete="off" />
    </Field>
    <Checkbox label="Keep me signed in" defaultChecked />
    <Button block>Sign in</Button>
    <Button kind="quiet" block type="button">Forgot password?</Button>
  </Card>
)

const BasicInfo = () => (
  <Card
    as="form"
    style={{ width: "22rem" }}
    onSubmit={e => e.preventDefault()}
    header={<>About you <Text as="small" variant="small" muted>Step 1 of 3</Text></>}
    footer={<><Button kind="quiet" type="button">Back</Button><Button>Continue</Button></>}
  >
    <Field label="Full name">
      <Input defaultValue="Ada Lovelace" />
    </Field>
    <Field label="Role">
      <Select defaultValue="Design">
        {["Design", "Engineering", "Product", "Other"].map(r => (
          <option key={r}>{r}</option>
        ))}
      </Select>
    </Field>
    <Field group label="Team size">
      <Row gap={4}>
        {["Just me", "2 to 10", "11 to 50", "51+"].map((s, i) => (
          <Radio key={s} name="team" label={s} defaultChecked={i === 1} />
        ))}
      </Row>
    </Field>
    <Field label="What are you building?" hint="A sentence is plenty">
      <Textarea rows={2} />
    </Field>
    <Toggle label="Email me product updates" />
  </Card>
)

const MORNING = Array.from({ length: 8 }, (_, i) => 540 + i * 30) // 9:00 to 12:30

function Scheduler() {
  const [day, setDay] = useState(TODAY), [month, setMonth] = useState(at(1)), [slot, setSlot] = useState(630)
  return (
    <Card
      as="form"
      style={{ width: "34rem" }}
      onSubmit={e => e.preventDefault()}
      header={<>Book a session <Text as="small" variant="small" muted>30 min</Text></>}
      footer={<><Text as="small" variant="small" muted className="grow">{dateLabel(day)} at {formatTime(slot)}</Text><Button>Confirm</Button></>}
    >
      <Grid>
        <Calendar compact month={month} onMonth={setMonth} value={day} onChange={setDay} events={EVENTS} today={TODAY} />
        <Stack>
          <Text as="h5" variant="label">{dateLabel(day)}</Text>
          <TimeSlots slots={MORNING} value={slot} onChange={setSlot} />
        </Stack>
      </Grid>
    </Card>
  )
}

const Form = () => (
  <Row>
    <figure><figcaption>email + password</figcaption><SignIn /></figure>
    <figure><figcaption>basic info</figcaption><BasicInfo /></figure>
    <figure><figcaption>scheduler</figcaption><Scheduler /></figure>
  </Row>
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
        <Text as="h5" variant="label">Acme</Text>
        <Input icon="search" placeholder="Search" aria-label="Search" className="search" />
        <span className="grow" />
        <Button kind="secondary">Export</Button>
        <span className="avatar">AL</span>
      </header>
      <nav>
        {["Overview", "Reports", "Customers", "Settings"].map(p => (
          <button key={p} aria-current={p === page ? "page" : undefined} onClick={() => setPage(p)}>{p}</button>
        ))}
      </nav>
      <main>
        <Grid cols={4}>
          {STATS.map(([label, value, delta, good]) => (
            <Card key={label} fluid flush className="stat">
              <Text as="small" variant="small" muted>{label}</Text>
              <Text as="b" variant="heading">{value}</Text>
              <Text variant="small" className={good ? "good" : "bad"}>{delta}</Text>
            </Card>
          ))}
        </Grid>
        <Grid>
          <Card fluid header="Revenue, last 12 months"><LineChart title="Revenue, last 12 months" data={REVENUE} max={50000} unit=" USD" w={440} /></Card>
          <Card fluid header="Signups by weekday"><BarChart title="Signups by weekday" data={SIGNUPS} max={100} w={440} /></Card>
        </Grid>
        <Card fluid flush header="Recent orders"><Orders /></Card>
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
        <div className="grow"><Text as="h5" variant="label">Today</Text><Text as="small" variant="small" muted>{dateLabel(TODAY)}</Text></div>
        <span className="avatar">AL</span>
      </header>
      <div className="scroll">
        <div className="hero">
          <Ring title="7,482 of 10,000 steps" value={7482} max={10000} />
          <div><Text as="b" variant="display">7,482</Text><Text as="small" variant="small" muted>of 10,000 steps</Text></div>
        </div>
        <Grid cols={3} gap={2}>
          {[["Energy", "412 kcal"], ["Distance", "5.6 km"], ["Active", "48 min"]].map(([label, value]) => (
            <Card key={label} fluid flush className="stat" style={{ padding: "var(--space-3)" }}>
              <Text as="small" variant="small" muted>{label}</Text>
              <span>{value}</span>
            </Card>
          ))}
        </Grid>
        <Card fluid header="Steps this week"><BarChart title="Steps this week" data={STEPS} max={10000} w={256} h={150} unit=" steps" /></Card>
        <Card fluid flush header="Recent">
          <ul className="rows">
            {ACTIVITIES.map(([name, detail, time]) => (
              <li key={name}>
                <div className="grow">{name}<br /><Text as="small" variant="small" muted>{detail}</Text></div>
                <Text as="small" variant="small" muted>{time}</Text>
              </li>
            ))}
          </ul>
        </Card>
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
        <div className="grow"><Text as="h5" variant="label">Grace Hopper</Text><Text as="small" variant="small" muted>Active now</Text></div>
      </header>
      <div className="scroll thread">
        <span className="stamp">Today, 1:42 PM</span>
        {thread.map(([me, text], i) => (
          <div key={i} className={`msg${me ? " me" : ""}`}>{text}</div>
        ))}
      </div>
      <div className="composer">
        <Input className="pill" placeholder="Message" aria-label="Message" value={draft} onChange={e => setDraft(e.target.value)} />
        <IconButton icon="send" label="Send" kind="primary" />
      </div>
    </form>
  )
}

const Mobile = () => (
  <Row>
    <figure><figcaption>fitness tracker</figcaption><Fitness /></figure>
    <figure><figcaption>messenger</figcaption><Messenger /></figure>
  </Row>
)

export const COMPOSITIONS: [string, FC][] = [
  ["form", Form],
  ["dashboard", Dashboard],
  ["mobile", Mobile],
]
