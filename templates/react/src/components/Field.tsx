import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react"
import { cx } from "./cx.js"
import { Icon, type IconName } from "./Icon.js"

type FieldProps = { label?: ReactNode; hint?: ReactNode; error?: ReactNode | false; group?: boolean; className?: string; children: ReactNode }

/** a control w its label & a hint; `error` replaces the hint & marks what's inside invalid.
    it is the control's <label>, so set `group` when it holds several controls (a set of radios, a lone checkbox). */
export function Field({ label, hint, error, group, className, children }: FieldProps) {
  const As = group ? "div" : "label"
  return (
    <As className={cx("ui-field", !!error && "ui-invalid", className)} role={group ? "group" : undefined}>
      {label && <span className="ui-field-label">{label}</span>}
      {children}
      {(error || hint) && <small className="ui-field-hint">{error || hint}</small>}
    </As>
  )
}

/** a text input. `icon` puts one inside, ahead of the text */
export function Input({ icon, className, ...p }: { icon?: IconName } & InputHTMLAttributes<HTMLInputElement>) {
  if (!icon) return <input {...p} className={cx("ui-input", className)} />
  return (
    <span className={cx("ui-input", "ui-input-box", className)}>
      <Icon name={icon} />
      <input {...p} className="ui-input-bare" />
    </span>
  )
}

export const Textarea = ({ className, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...p} className={cx("ui-input", className)} />

export const Select = ({ className, ...p }: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={cx("ui-input", className)} />
