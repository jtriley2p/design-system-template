import type { ButtonHTMLAttributes } from "react"
import { cx } from "./cx.js"
import { Icon, type IconName } from "./Icon.js"

type Native = ButtonHTMLAttributes<HTMLButtonElement>
export type ButtonKind = "primary" | "secondary" | "quiet" | "warning" | "danger"

export const Button = ({ kind = "primary", block, className, ...p }: { kind?: ButtonKind; block?: boolean } & Native) => (
  <button {...p} className={cx("ui-btn", `ui-btn-${kind}`, block && "ui-btn-block", className)} />
)

/** a button that is only an icon; `label` is its accessible name */
export const IconButton = ({ icon, label, kind = "quiet", className, ...p }: { icon: IconName; label: string; kind?: "quiet" | "primary" } & Native) => (
  <button aria-label={label} {...p} className={cx("ui-icon-btn", kind === "primary" && "ui-icon-btn-primary", className)}>
    <Icon name={icon} />
  </button>
)
