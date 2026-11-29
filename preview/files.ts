import { join } from "node:path"
import { fontOf, type Font } from "./dtcg"

export const ROOT = join(import.meta.dir, "..")
export const DIR = join(ROOT, "design-system")
/** the react template's components: their .tsx & the .css that styles them */
export const LIB = "templates/react/src/components"
export const OWN = "preview/components.css"
/** the flutter template's widgets, & the flutter preview's sample content */
export const FLUTTER_LIB = "templates/flutter/lib/src/components"
export const FLUTTER_OWN = "preview/flutter/lib"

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

/** every dart file the flutter contract covers, as text keyed by repo path. unreadable files are skipped. */
export async function readDart(): Promise<Record<string, string>> {
  const out: Record<string, string> = {}
  for (const dir of [FLUTTER_LIB, FLUTTER_OWN])
    try {
      const names = await Array.fromAsync(new Bun.Glob("*.dart").scan(join(ROOT, dir)))
      for (const n of names.sort()) out[`${dir}/${n}`] = await Bun.file(join(ROOT, dir, n)).text().catch(() => "")
    } catch {}
  return out
}

/** the font files in design-system/, by name. files that aren't fonts (a license) are skipped */
export const FONTS = "assets/fonts"
export async function readFonts(): Promise<Font[]> {
  try {
    const names = await Array.fromAsync(new Bun.Glob("*").scan(join(DIR, FONTS)))
    return names.sort().flatMap(n => fontOf(n) ?? [])
  } catch {
    return []
  }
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
