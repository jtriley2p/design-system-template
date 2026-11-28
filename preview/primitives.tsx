// the react template's components (templates/react/src/components) w sample content. markup only: a component's
// styles live beside it, the demo layout's in components.css.
import { useState, type CSSProperties, type FC, type ReactNode } from "react"
import {
  Accordion, Agenda, Badge, BarChart, Button, Calendar, Card, Checkbox, Disclosure, Field, Graph, Icon, Input, LineChart, List, Radio, Range, Row, Stack,
  Table, Tabs, Text, Textarea, TimeGrid, TimeMenu, TimeWheel, Toast, Toggle,
  type ButtonKind, type CalEvent, type GraphLink, type GraphNode, type Series,
} from "../templates/react/src/components"
import type { IconData } from "./icons"

// --- temporal sample: one fixed month, so the preview never shifts under you ---------

/** a day of november 2026, at an hour of it (10.5 is 10:30) */
export const at = (day: number, hour = 0) => new Date(2026, 10, day, Math.floor(hour), (hour % 1) * 60)
export const TODAY = at(27)
const WEEK = [22, 23, 24, 25, 26, 27, 28].map(d => at(d))
const SAMPLE: [day: number, start: number, hours: number, title: string][] = [
  [3, 10, 1, "Kickoff"], [9, 9, 1, "Standup"], [9, 14, 1, "Interview"], [12, 11, 2, "Offsite"], [18, 15, 1, "Retro"],
  [23, 9, 1, "Standup"], [23, 13, 1.5, "Design review"], [24, 10, 2, "Workshop"], [25, 9, 1, "Standup"], [25, 15, 1, "1:1"],
  [26, 11, 1.5, "Lunch & learn"], [27, 9, 1, "Standup"], [27, 10.5, 1.5, "Roadmap"], [27, 14, 2, "Focus time"],
]
export const EVENTS: CalEvent[] = SAMPLE.map(([day, start, hours, title]) => ({ start: at(day, start), end: at(day, start + hours), title }))
export const dateLabel = (d: Date) => d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })

// --- sections ------------------------------------------------------------------------

export const Surfaces = () => (
  <Row>
    {["flat", "sm", "md", "lg"].map((name, i) => (
      <figure key={name}>
        <div className={`surface e${i}`} />
        <figcaption>{name}</figcaption>
      </figure>
    ))}
  </Row>
)

const Cards = () => (
  <Row>
    <Card>
      <Text as="p" muted>A card holds one idea. This one is body only.</Text>
    </Card>
    <Card header="Weekly summary">
      <Text as="p" muted>A header names what the body is about.</Text>
    </Card>
    <Card header="Invite teammates" footer={<><Button kind="quiet">Cancel</Button><Button>Send invites</Button></>}>
      <Text as="p" muted>A footer carries the actions for the card.</Text>
    </Card>
  </Row>
)

const BUTTONS: [ButtonKind, string, string][] = [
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
      <Button key={kind} kind={kind}>{label}</Button>,
      <Button key={`${kind}-off`} kind={kind} disabled>{label}</Button>,
    ])}
  </div>
)

const STATES = ["default", "disabled", "error"] as const
type State = (typeof STATES)[number]
type MatrixRow = [string, (s: State, off: boolean, bad: boolean) => ReactNode]
const INPUTS: MatrixRow[] = [
  ["text", (s, off, bad) => (
    <Field label="Name" error={bad && "Enter your name"}>
      <Input placeholder="Full name" defaultValue={bad ? "" : "Ada Lovelace"} disabled={off} aria-invalid={bad} />
    </Field>
  )],
  ["textfield", (s, off, bad) => (
    <Field label="Notes" error={bad && "Keep it under 80 characters"}>
      <Textarea rows={2} defaultValue="Ships Friday." disabled={off} aria-invalid={bad} />
    </Field>
  )],
  ["number", (s, off, bad) => (
    <Field label="Seats" error={bad && "At least 1 seat"}>
      <Input type="number" defaultValue={bad ? 0 : 5} disabled={off} aria-invalid={bad} />
    </Field>
  )],
]
const INTERACTIVE: MatrixRow[] = [
  ["checkbox", (s, off, bad) => (
    <Field group error={bad && "Accept to continue"}>
      <Checkbox label="Accept terms" defaultChecked={!bad} disabled={off} />
    </Field>
  )],
  ["radio", (s, off, bad) => (
    <Field group error={bad && "Pick a plan"}>
      <Radio name={`plan-${s}`} label="Monthly" defaultChecked={!bad} disabled={off} />
      <Radio name={`plan-${s}`} label="Yearly" disabled={off} />
    </Field>
  )],
  ["range slider", (s, off, bad) => (
    <Field label="Volume" error={bad && "Too loud for this room"}>
      <Range defaultValue={bad ? 95 : 60} disabled={off} />
    </Field>
  )],
  ["toggle", (s, off, bad) => (
    <Field group error={bad && "Required for alerts"}>
      <Toggle label="Notifications" defaultChecked={!bad} disabled={off} />
    </Field>
  )],
]
const StateMatrix = ({ rows }: { rows: MatrixRow[] }) => (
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
  ["info", "Changes saved", "Your profile is up to date."],
  ["warning", "Storage almost full", "You have used 92% of your plan."],
  ["error", "Upload failed", "The file is larger than 25 MB."],
] as const
const Toasts = () => (
  <Row>
    {TOASTS.map(([tone, title, body]) => (
      <Toast key={tone} tone={tone} title={title} onClose={() => {}}>{body}</Toast>
    ))}
  </Row>
)

// every resolved icon, incl. roles no component uses yet. shown under details
export const IconSet = ({ icons }: { icons: Record<string, IconData> }) => (
  <Row>
    {Object.entries(icons).map(([role, icon]) => (
      <figure key={role} title={icon.from}>
        <Icon name={role} />
        <figcaption>{role}</figcaption>
      </figure>
    ))}
  </Row>
)

const TABS = [
  { label: "Overview", content: "A summary of what changed this week." },
  { label: "Activity", content: "Every edit, newest first." },
  { label: "Settings", content: "Who can see and change this project." },
]
const STEPS: [string, string[]][] = [
  ["Create a workspace", ["Name it", "Pick a region"]],
  ["Invite your team", ["Add emails", "Set roles"]],
  ["Connect a repo", ["Authorize", "Choose a branch"]],
]
function Lists() {
  const flat = (ordered: boolean) => (
    <List ordered={ordered}>{STEPS.map(([s]) => <li key={s}>{s}</li>)}</List>
  )
  const nested = (ordered: boolean) => (
    <List ordered={ordered}>
      {STEPS.map(([step, subs], i) => (
        <li key={step}>
          <Disclosure summary={step} open={i === 0}>
            <List ordered={ordered}>{subs.map(s => <li key={s}>{s}</li>)}</List>
          </Disclosure>
        </li>
      ))}
    </List>
  )
  return (
    <Stack>
      <Row>
        <figure className="list"><figcaption>tabs</figcaption><Tabs items={TABS} /></figure>
        <figure className="list"><figcaption>ordered</figcaption>{flat(true)}</figure>
        <figure className="list"><figcaption>unordered</figcaption>{flat(false)}</figure>
      </Row>
      <Row>
        <figure className="list"><figcaption>tabs, collapsible</figcaption><Accordion items={TABS} /></figure>
        <figure className="list"><figcaption>ordered, collapsible</figcaption>{nested(true)}</figure>
        <figure className="list"><figcaption>unordered, collapsible</figcaption>{nested(false)}</figure>
      </Row>
    </Stack>
  )
}

function Temporal() {
  const [day, setDay] = useState(TODAY), [month, setMonth] = useState(at(1)), [menu, setMenu] = useState(570), [wheel, setWheel] = useState(570)
  const cal = { month, onMonth: setMonth, value: day, onChange: setDay, events: EVENTS, today: TODAY }
  return (
    <Stack>
      <div className="pair">
        <figure><figcaption>monthly, desktop</figcaption><Calendar {...cal} /></figure>
        <figure><figcaption>monthly, mobile</figcaption><Calendar compact {...cal} /></figure>
      </div>
      <div className="pair">
        <figure><figcaption>weekly, desktop</figcaption><TimeGrid days={WEEK} events={EVENTS} today={TODAY} /></figure>
        <figure><figcaption>weekly, mobile</figcaption><Agenda days={WEEK} value={day} onChange={setDay} events={EVENTS} today={TODAY} /></figure>
      </div>
      <div className="pair">
        <figure><figcaption>daily, desktop</figcaption><TimeGrid days={[TODAY]} events={EVENTS} today={TODAY} /></figure>
        <figure><figcaption>daily, mobile</figcaption><Agenda days={WEEK} value={TODAY} events={EVENTS} today={TODAY} /></figure>
      </div>
      <div className="pair">
        <figure><figcaption>time picker, desktop</figcaption><TimeMenu label="Start time" value={menu} onChange={setMenu} /></figure>
        <figure><figcaption>time picker, mobile</figcaption><TimeWheel value={wheel} onChange={setWheel} /></figure>
      </div>
    </Stack>
  )
}

export const ORDERS: [id: string, customer: string, status: "Paid" | "Pending", amount: string][] = [
  ["#1042", "Ada Lovelace", "Paid", "$1,280.00"],
  ["#1041", "Grace Hopper", "Pending", "$420.00"],
  ["#1040", "Alan Turing", "Paid", "$96.50"],
  ["#1039", "Katherine Johnson", "Paid", "$2,310.00"],
]
export const Orders = () => (
  <Table
    columns={[{ label: "Order" }, { label: "Customer" }, { label: "Status" }, { label: "Amount", numeric: true }]}
    rows={ORDERS.map(([id, customer, status, amount]) => [id, customer, <Badge tone={status === "Paid" ? "success" : undefined}>{status}</Badge>, amount])}
  />
)
export const SIGNUPS: Series = [["Mon", 42], ["Tue", 58], ["Wed", 71], ["Thu", 64], ["Fri", 86], ["Sat", 30], ["Sun", 24]]
export const REVENUE: Series = [
  ["Dec", 21400], ["Jan", 19800], ["Feb", 23100], ["Mar", 26500], ["Apr", 25200], ["May", 29800],
  ["Jun", 31200], ["Jul", 30100], ["Aug", 34600], ["Sep", 37900], ["Oct", 36400], ["Nov", 41200],
]
const HUBS: Record<number, string> = { 0: "api", 6: "db", 11: "web" }
const SERVICES: GraphNode[] = Array.from({ length: 16 }, (_, i) => ({ name: HUBS[i] ?? `service ${i}`, hub: i in HUBS }))
const DEPENDS: GraphLink[] = [
  [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [6, 7], [6, 8], [6, 9], [6, 10],
  [11, 12], [11, 13], [11, 14], [11, 15], [0, 6], [6, 11], [0, 11], [3, 8], [13, 9],
]

const Data = () => (
  <Stack>
    <figure>
      <figcaption>table</figcaption>
      <Card fluid flush><Orders /></Card>
    </figure>
    <Row>
      <figure className="grow">
        <figcaption>bar chart</figcaption>
        <Card fluid header="Signups by weekday"><BarChart title="Signups by weekday" data={SIGNUPS} max={100} /></Card>
      </figure>
      <figure className="grow">
        <figcaption>line chart</figcaption>
        <Card fluid header="Revenue, last 12 months"><LineChart title="Revenue, last 12 months" data={REVENUE} max={50000} unit=" USD" /></Card>
      </figure>
      <figure className="grow">
        <figcaption>force-directed graph</figcaption>
        <Card fluid header="Service dependencies"><Graph title="Service dependencies" nodes={SERVICES} links={DEPENDS} /></Card>
      </figure>
    </Row>
  </Stack>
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
