import type { HTMLAttributes, ReactNode } from "react"
import { IconButton } from "./Button.js"
import { cx } from "./cx.js"
import { Icon } from "./Icon.js"

type ToastProps = { tone?: "info" | "warning" | "error"; title: ReactNode; children?: ReactNode; onClose?: () => void; closeLabel?: string; className?: string }

/** a short message w an icon for its `tone`. `onClose` adds the dismiss button */
export const Toast = ({ tone = "info", title, children, onClose, closeLabel = "Dismiss", className }: ToastProps) => (
  <div className={cx("ui-toast", `ui-tone-${tone}`, className)} role={tone === "error" ? "alert" : "status"}>
    <Icon name={tone} />
    <div className="ui-toast-text">
      <b className="ui-toast-title">{title}</b>
      {children && <small className="ui-toast-body">{children}</small>}
    </div>
    {onClose && <IconButton type="button" icon="close" label={closeLabel} onClick={onClose} />}
  </div>
)

/** a status pill w a dot in its `tone` */
export const Badge = ({ tone, className, ...p }: { tone?: "success" | "warning" | "error" } & HTMLAttributes<HTMLSpanElement>) => (
  <span {...p} className={cx("ui-badge", tone && `ui-tone-${tone}`, className)} />
)
