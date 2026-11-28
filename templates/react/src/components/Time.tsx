import { cx } from "./cx.js"
import { Field, Input } from "./Field.js"

// times are minutes since midnight: 570 is 9:30 AM

/** 570 → "9:30 AM", in the `locale`'s own format */
export const formatTime = (minutes: number, locale?: string) => new Date(2000, 0, 1, 0, minutes).toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" })

type Pick = { value?: number; onChange?: (minutes: number) => void; locale?: string; className?: string }

/** a field showing the picked time over a list of every `step` minutes, `from` up to `to` */
export function TimeMenu({ label, value, onChange, from = 480, to = 1080, step = 30, locale, className }: Pick & { label: string; from?: number; to?: number; step?: number }) {
  const slots = Array.from({ length: Math.max(0, Math.ceil((to - from) / (step > 0 ? step : 30))) }, (_, i) => from + i * (step > 0 ? step : 30))
  return (
    <div className={cx("ui-timepick", className)}>
      <Field label={label}>
        <Input icon="clock" readOnly value={value === undefined ? "" : formatTime(value, locale)} />
      </Field>
      <div className="ui-menu" role="listbox" aria-label={label}>
        {slots.map(s => (
          <button key={s} type="button" className="ui-option" role="option" aria-selected={s === value} onClick={() => onChange?.(s)}>
            {formatTime(s, locale)}
          </button>
        ))}
      </div>
    </div>
  )
}

/** a grid of times to pick one from */
export const TimeSlots = ({ slots, value, onChange, locale, className }: Pick & { slots: number[] }) => (
  <div className={cx("ui-slots", className)}>
    {slots.map(s => (
      <button key={s} type="button" className="ui-slot" aria-pressed={s === value} onClick={() => onChange?.(s)}>
        {formatTime(s, locale)}
      </button>
    ))}
  </div>
)

// a window of 5 around the pick; tap a neighbour to roll to it. short lists show whole
function Wheel<T>({ label, items, value, onPick, show = String }: { label: string; items: T[]; value: T; onPick: (item: T) => void; show?: (item: T) => string }) {
  const n = items.length, at = Math.max(0, items.indexOf(value))
  const offsets = n < 5 ? items.map((_, i) => i - at) : [-2, -1, 0, 1, 2]
  return (
    <div className="ui-wheel-col" role="group" aria-label={label}>
      {offsets.map(o => {
        const item = items[(at + o + n) % n]!
        return (
          <button key={o} type="button" className={cx("ui-wheel-item", n >= 5 && Math.abs(o) === 2 && "ui-wheel-far")} aria-pressed={o === 0} onClick={() => onPick(item)}>
            {show(item)}
          </button>
        )
      })}
    </div>
  )
}

const HOURS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]

/** hour, minute & AM/PM wheels (12-hour). minutes roll in `step`s */
export function TimeWheel({ value = 0, onChange, step = 5, className }: Omit<Pick, "locale"> & { step?: number }) {
  const by = step > 0 && step <= 60 ? step : 5
  const minutes = Array.from({ length: Math.ceil(60 / by) }, (_, i) => i * by)
  const pm = value >= 720, h = Math.floor(value / 60) % 12 || 12, m = (value % 60) - ((value % 60) % by)
  const set = (h: number, m: number, pm: boolean) => onChange?.(((h % 12) + (pm ? 12 : 0)) * 60 + m)
  return (
    <div className={cx("ui-cal", "ui-wheel", className)}>
      <Wheel label="hour" items={HOURS} value={h} onPick={v => set(v, m, pm)} />
      <b>:</b>
      <Wheel label="minute" items={minutes} value={m} onPick={v => set(h, v, pm)} show={v => String(v).padStart(2, "0")} />
      <Wheel label="period" items={["AM", "PM"]} value={pm ? "PM" : "AM"} onPick={v => set(h, m, v === "PM")} />
    </div>
  )
}
