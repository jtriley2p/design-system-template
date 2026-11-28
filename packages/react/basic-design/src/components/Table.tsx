import type { ReactNode } from "react"
import { cx } from "./cx.js"

export type Column = { label: ReactNode; numeric?: boolean }

/** `rows` of cells under `columns`; a `numeric` column is right-aligned in tabular figures */
export const Table = ({ columns, rows, className }: { columns: Column[]; rows: ReactNode[][]; className?: string }) => (
  <table className={cx("ui-table", className)}>
    <thead>
      <tr>
        {columns.map((c, i) => (
          <th key={i} className={c.numeric ? "ui-num" : undefined}>{c.label}</th>
        ))}
      </tr>
    </thead>
    <tbody>
      {rows.map((row, i) => (
        <tr key={i}>
          {row.map((cell, j) => (
            <td key={j} className={columns[j]?.numeric ? "ui-num" : undefined}>{cell}</td>
          ))}
        </tr>
      ))}
    </tbody>
  </table>
)
