import { useState, type CSSProperties, type InputHTMLAttributes, type ReactNode } from "react"
import { cx } from "./cx.js"

type Native = Omit<InputHTMLAttributes<HTMLInputElement>, "type">
type ChoiceProps = { label: ReactNode } & Native

const choice = (type: "checkbox" | "radio", toggle = false) =>
  function Choice({ label, className, ...p }: ChoiceProps) {
    return (
      <label className={cx("ui-check", className)}>
        <input {...p} type={type} role={toggle ? "switch" : undefined} className={cx("ui-check-input", toggle && "ui-toggle")} />
        {label}
      </label>
    )
  }

export const Checkbox = choice("checkbox")
export const Radio = choice("radio")
/** a checkbox drawn as a switch */
export const Toggle = choice("checkbox", true)

/** a slider; its track fills up to the thumb. controlled w `value`, else it keeps its own */
export function Range({ className, style, onChange, ...p }: Native) {
  const min = Number(p.min ?? 0), max = Number(p.max ?? 100)
  const [own, setOwn] = useState(Number(p.defaultValue ?? (min + max) / 2))
  const v = p.value === undefined ? own : Number(p.value)
  return (
    <input
      {...p}
      type="range"
      className={cx("ui-range", className)}
      style={{ "--_p": `${((v - min) / (max - min || 1)) * 100}%`, ...style } as CSSProperties}
      onChange={e => (setOwn(Number(e.target.value)), onChange?.(e))}
    />
  )
}
