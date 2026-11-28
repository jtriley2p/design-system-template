import { join } from "node:path"

export const ROOT = join(import.meta.dir, "..")
export const DIR = join(ROOT, "design-system")
/** the react template's components: their .tsx & the .css that styles them */
export const LIB = "templates/react/src/components"
export const OWN = "preview/components.css"

/** every stylesheet the preview renders, as text keyed by repo path: the components' (base.css first), then the
    preview's own. unreadable files are skipped. */
export async function readCss(): Promise<Record<string, string>> {
  const out: Record<string, string> = {}
  try {
    const names = await Array.fromAsync(new Bun.Glob("*.css").scan(join(ROOT, LIB)))
    const paths = [...names.sort((a, b) => +(b === "base.css") - +(a === "base.css") || a.localeCompare(b)).map(n => `${LIB}/${n}`), OWN]
    for (const p of paths) out[p] = await Bun.file(join(ROOT, p)).text().catch(() => "")
  } catch {}
  return out
}

/** every json file under design-system/, keyed by relative path. unreadable files are skipped. */
export async function readFiles(): Promise<Record<string, string>> {
  const out: Record<string, string> = {}
  try {
    const paths = await Array.fromAsync(new Bun.Glob("**/*.json").scan(DIR))
    for (const p of paths.sort()) out[p] = await Bun.file(join(DIR, p)).text().catch(() => "")
  } catch {}
  return out
}
