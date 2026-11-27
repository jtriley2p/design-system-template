import { join } from "node:path"

export const DIR = join(import.meta.dir, "../design-system")
export const COMPONENTS = "components.css"

/** the preview components' stylesheet, as text. "" if unreadable. */
export const readCss = () => Bun.file(join(import.meta.dir, COMPONENTS)).text().catch(() => "")

/** every json file under design-system/, keyed by relative path. unreadable files are skipped. */
export async function readFiles(): Promise<Record<string, string>> {
  const out: Record<string, string> = {}
  try {
    const paths = await Array.fromAsync(new Bun.Glob("**/*.json").scan(DIR))
    for (const p of paths.sort()) out[p] = await Bun.file(join(DIR, p)).text().catch(() => "")
  } catch {}
  return out
}
