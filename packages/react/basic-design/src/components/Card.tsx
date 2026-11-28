import type { HTMLAttributes, ReactNode } from "react"
import { cx } from "./cx.js"

type CardProps = { as?: "div" | "form" | "section" | "article"; header?: ReactNode; footer?: ReactNode; fluid?: boolean; flush?: boolean }

/** a raised surface: optional `header` & `footer` around a padded body. `fluid` fills its container instead of the
    default width; `flush` drops the body's padding, for content that runs edge to edge (a table). */
export const Card = ({ as: As = "div", header, footer, fluid, flush, className, children, ...p }: CardProps & Omit<HTMLAttributes<HTMLElement>, "title">) => (
  <As {...p} className={cx("ui-card", fluid && "ui-card-fluid", className)}>
    {header && <header className="ui-card-header">{header}</header>}
    {flush ? children : <div className="ui-card-body">{children}</div>}
    {footer && <footer className="ui-card-footer">{footer}</footer>}
  </As>
)
