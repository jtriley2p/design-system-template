import { useId, useState, type HTMLAttributes, type ReactNode } from "react"
import { cx } from "./cx.js"

export type ListItem = { label: ReactNode; content: ReactNode }

/** one panel at a time, picked from a row of tabs. controlled w `value` (an index), else it keeps its own */
export function Tabs({ items, value, onChange, className }: { items: ListItem[]; value?: number; onChange?: (index: number) => void; className?: string }) {
  const [own, setOwn] = useState(0), at = value ?? own
  return (
    <div className={cx("ui-tabs", className)}>
      <div className="ui-tablist" role="tablist">
        {items.map((item, i) => (
          <button key={i} type="button" className="ui-tab" role="tab" aria-selected={i === at} onClick={() => (setOwn(i), onChange?.(i))}>
            {item.label}
          </button>
        ))}
      </div>
      <div className="ui-panel" role="tabpanel">{items[at]?.content}</div>
    </div>
  )
}

/** a <details>: `summary` toggles what's inside. `open` is its starting state; a shared `name` opens one at a time */
export const Disclosure = ({ summary, open, name, className, children }: { summary: ReactNode; open?: boolean; name?: string; className?: string; children: ReactNode }) => (
  <details className={cx("ui-disclosure", className)} open={open} name={name}>
    <summary className="ui-summary">{summary}</summary>
    {children}
  </details>
)

/** stacked disclosures, one open at a time; `open` is the index that starts open */
export function Accordion({ items, open = 0, className }: { items: ListItem[]; open?: number; className?: string }) {
  const name = useId()
  return (
    <div className={cx("ui-accordion", className)}>
      {items.map((item, i) => (
        <Disclosure key={i} name={name} summary={item.label} open={i === open}>
          <div className="ui-panel">{item.content}</div>
        </Disclosure>
      ))}
    </div>
  )
}

/** a <ul>, or an <ol> w `ordered`; give it <li> children */
export const List = ({ ordered, className, ...p }: { ordered?: boolean } & HTMLAttributes<HTMLElement>) => {
  const As = ordered ? "ol" : "ul"
  return <As {...p} className={cx("ui-list", className)} />
}
