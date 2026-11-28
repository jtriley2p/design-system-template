import { createContext, useContext } from "react"

export type IconData = { viewBox: string; body: string }

/** the generated package widens this w its roles, which narrows IconName from string to their union */
export interface IconRoles {}
export type IconName = keyof IconRoles extends never ? string : Extract<keyof IconRoles, string>

/** roles the components use themselves. the design system has to resolve each: a `contract` error if not */
export const ROLES = ["info", "warning", "error", "close", "left", "right", "clock"] as const

/** role → svg. the package's index.ts fills this at load; <Icons value> swaps the set for a subtree */
export const icons: Record<string, IconData> = {}
export const Icons = createContext(icons)

/** an icon by role, drawn in currentColor. renders empty if the role resolves to nothing */
export function Icon({ name, size = 16 }: { name: IconName; size?: number }) {
  const icon = useContext(Icons)[name]
  return <svg className="ui-icon" viewBox={icon?.viewBox ?? "0 0 16 16"} width={size} height={size} aria-hidden dangerouslySetInnerHTML={{ __html: icon?.body ?? "" }} />
}
