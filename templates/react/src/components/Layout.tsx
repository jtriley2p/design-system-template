import type { CSSProperties, HTMLAttributes } from "react"
import { cx } from "./cx.js"

/** `gap` is a key of the `space` scale: 4 reads var(--space-4) */
type Props = { gap?: number | string } & HTMLAttributes<HTMLDivElement>
const space = (gap: Props["gap"]): CSSProperties => (gap === undefined ? {} : { gap: `var(--space-${gap})` })

/** canvas background, text color & body type for everything inside. put a modifier on it: <Root data-theme="light"> */
export const Root = ({ className, ...p }: HTMLAttributes<HTMLDivElement>) => <div {...p} className={cx("ui-root", className)} />

/** children side by side, wrapping */
export const Row = ({ gap, align, className, style, ...p }: Props & { align?: CSSProperties["alignItems"] }) => (
  <div {...p} className={cx("ui-row", className)} style={{ alignItems: align, ...space(gap), ...style }} />
)

/** children top to bottom */
export const Stack = ({ gap, className, style, ...p }: Props) => <div {...p} className={cx("ui-stack", className)} style={{ ...space(gap), ...style }} />

/** `cols` equal columns */
export const Grid = ({ cols = 2, gap, className, style, ...p }: Props & { cols?: number }) => (
  <div {...p} className={cx("ui-grid", className)} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, ...space(gap), ...style }} />
)
