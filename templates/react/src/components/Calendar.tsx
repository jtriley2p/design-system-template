import type { CSSProperties } from "react"
import { IconButton } from "./Button.js"
import { cx } from "./cx.js"

export type CalEvent = { start: Date; end: Date; title: string }
/** `today` is the day to mark, default now; `locale` formats the names & times, default the reader's */
type Common = { events?: CalEvent[]; today?: Date; locale?: string; className?: string }

const same = (a: Date, b?: Date) => a.toDateString() === b?.toDateString()
const on = (events: CalEvent[], day: Date) => events.filter(e => same(e.start, day)).sort((a, b) => +a.start - +b.start)
const time = (d: Date, locale?: string) => d.toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" })
const weekday = (d: Date, locale: string | undefined, width: "short" | "narrow") => d.toLocaleDateString(locale, { weekday: width })

type CalendarProps = Common & {
  /** any date in the month to show */
  month: Date
  value?: Date
  onChange?: (day: Date) => void
  /** the arrows ask for the month before or after */
  onMonth?: (month: Date) => void
  /** a small grid: dots instead of event titles */
  compact?: boolean
  prevLabel?: string
  nextLabel?: string
}

/** a month of days, weeks starting sunday */
export function Calendar({ month, value, onChange, onMonth, compact, prevLabel = "Previous month", nextLabel = "Next month", events = [], today = new Date(), locale, className }: CalendarProps) {
  const y = month.getFullYear(), m = month.getMonth()
  const lead = new Date(y, m, 1).getDay()
  const cells = Math.ceil((lead + new Date(y, m + 1, 0).getDate()) / 7) * 7
  const days = Array.from({ length: cells }, (_, i) => new Date(y, m, i + 1 - lead))
  return (
    <div className={cx("ui-cal", compact && "ui-cal-compact", className)}>
      <div className="ui-cal-head">
        {month.toLocaleDateString(locale, { month: "long", year: "numeric" })}
        <span>
          <IconButton type="button" icon="left" label={prevLabel} onClick={() => onMonth?.(new Date(y, m - 1, 1))} />
          <IconButton type="button" icon="right" label={nextLabel} onClick={() => onMonth?.(new Date(y, m + 1, 1))} />
        </span>
      </div>
      <div className="ui-month">
        {days.slice(0, 7).map(d => (
          <span key={d.getDay()} className="ui-dow">{weekday(d, locale, compact ? "narrow" : "short")}</span>
        ))}
        {days.map(d => {
          const out = d.getMonth() !== m, list = out ? [] : on(events, d)
          return (
            <button key={+d} type="button" className={cx("ui-day", out && "ui-day-out", same(d, today) && "ui-day-today")} aria-pressed={same(d, value)} disabled={out} onClick={() => onChange?.(d)}>
              <span className="ui-day-n">{d.getDate()}</span>
              {compact ? list.length > 0 && <i className="ui-pip" /> : list.slice(0, 2).map((e, i) => <span key={i} className="ui-ev">{e.title}</span>)}
            </button>
          )
        })}
      </div>
    </div>
  )
}

/** `days` as columns against the hours `from` to `to`, events placed by their start & end: cut off at either edge,
    & left out when wholly outside */
export function TimeGrid({ days, from = 8, to = 18, events = [], today = new Date(), locale, className }: Common & { days: Date[]; from?: number; to?: number }) {
  const hours = Array.from({ length: Math.max(0, to - from) }, (_, i) => from + i)
  return (
    <div className={cx("ui-cal", className)}>
      <div className="ui-timegrid" style={{ "--_n": days.length, "--_hours": hours.length } as CSSProperties}>
        <span />
        {days.map(d => (
          <span key={+d} className={cx("ui-dow", same(d, today) && "ui-dow-today")}>{weekday(d, locale, "short")} {d.getDate()}</span>
        ))}
        <div className="ui-hours">
          {hours.map(h => (
            <span key={h}>{new Date(2000, 0, 1, h).toLocaleTimeString(locale, { hour: "numeric" })}</span>
          ))}
        </div>
        {days.map(d => (
          <div key={+d} className="ui-daycol">
            {on(events, d).map((e, i) => {
              const at = e.start.getHours() + e.start.getMinutes() / 60
              const start = Math.max(from, at), end = Math.min(to, at + (+e.end - +e.start) / 36e5)
              if (at >= to || end <= from) return null
              return (
                <div key={i} className="ui-block" style={{ top: `calc(var(--_h) * ${start - from} + 1px)`, height: `calc(var(--_h) * ${end - start} - 2px)` }}>
                  <b>{e.title}</b>
                  <span>{time(e.start, locale)}</span>
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}

type AgendaProps = Common & { days: Date[]; value?: Date; onChange?: (day: Date) => void; empty?: string }

/** a strip of `days` to pick from, then the picked day's events as a list */
export function Agenda({ days, value, onChange, empty = "Nothing scheduled", events = [], today = new Date(), locale, className }: AgendaProps) {
  const list = value ? on(events, value) : []
  return (
    <div className={cx("ui-cal", className)}>
      <div className="ui-strip" style={{ "--_n": days.length } as CSSProperties}>
        {days.map(d => (
          <button key={+d} type="button" className={cx("ui-day", same(d, today) && "ui-day-today")} aria-pressed={same(d, value)} onClick={() => onChange?.(d)}>
            <span className="ui-dow">{weekday(d, locale, "narrow")}</span>
            <span className="ui-day-n">{d.getDate()}</span>
          </button>
        ))}
      </div>
      <ul className="ui-agenda">
        {list.map((e, i) => (
          <li key={i}><span>{time(e.start, locale)}</span>{e.title}</li>
        ))}
        {!list.length && <li className="ui-agenda-empty">{empty}</li>}
      </ul>
    </div>
  )
}
