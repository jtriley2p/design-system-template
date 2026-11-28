import type { HTMLAttributes } from "react"
import { cx } from "./cx.js"

type Tag = "span" | "p" | "div" | "small" | "b" | "code" | "label" | "h1" | "h2" | "h3" | "h4" | "h5" | "h6"
type Variant = "display" | "heading" | "body" | "label" | "code" | "small"

/** text in one of the system's type styles: `as` picks the element, `variant` the style (the `text.*` tokens) */
export const Text = ({ as: As = "span", variant, muted, className, ...p }: { as?: Tag; variant?: Variant; muted?: boolean } & HTMLAttributes<HTMLElement>) => (
  <As {...p} className={cx("ui-text", variant && `ui-text-${variant}`, muted && "ui-text-muted", className)} />
)
