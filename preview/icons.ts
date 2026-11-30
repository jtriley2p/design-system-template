// icons by role. a local design-system/assets/icons/<role>.svg wins; else assets/icons.json maps the role
// to an icon of its iconify set (node_modules/@iconify-json/<set>). reads fs: bun only.
import { join } from "node:path"
import { isObj, type Err } from "./dtcg"
import { DIR } from "./files"

export type IconData = { viewBox: string; body: string; from: string }
type Obj = Record<string, any>

export const MANIFEST = "assets/icons.json"
const LOCAL = "assets/icons"
// a role names files & identifiers in every package
const ROLE = /^[a-z][a-z0-9-]*$/
const BAD_ROLE = `a role is lowercase letters, digits & dashes, e.g. "arrow-left"`
const ROOT_ONLY = /^(xmlns|xml:|aria-|data-|(width|height|viewBox|class|id|version|role|x|y|preserveAspectRatio)$)/

const sets = new Map<string, Obj>()
async function loadSet(name: string): Promise<Obj | undefined> {
  if (!sets.has(name)) {
    const set = await Bun.file(join(import.meta.dir, "../node_modules/@iconify-json", name, "icons.json")).json().catch(() => undefined)
    if (!set?.icons) return
    sets.set(name, set)
  }
  return sets.get(name)
}

/** an svg file → viewBox + inner markup. the root's presentation attributes (fill, stroke, …) move to a <g>. */
function parseSvg(text: string): Omit<IconData, "from"> | undefined {
  const m = text.match(/<svg\b([^>]*)>([\s\S]*)<\/svg>/i)
  if (!m?.[2]!.trim()) return
  const attrs = [...m[1]!.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map(a => [a[1]!, a[2] ?? a[3] ?? ""] as const)
  const get = (k: string) => attrs.find(a => a[0] === k)?.[1]
  const w = parseFloat(get("width") ?? ""), h = parseFloat(get("height") ?? "")
  const viewBox = get("viewBox") ?? (w > 0 && h > 0 ? `0 0 ${w} ${h}` : undefined)
  if (!viewBox) return
  const keep = attrs.filter(([k]) => !ROOT_ONLY.test(k)).map(([k, v]) => `${k}="${v.replaceAll('"', "&quot;")}"`)
  return { viewBox, body: keep.length ? `<g ${keep.join(" ")}>${m[2]!.trim()}</g>` : m[2]!.trim() }
}

let last: Obj = {}
type Icons = Record<string, IconData>

/** fill in the manifest's roles that no local svg took */
async function fromSet(icons: Icons, err: (msg: string) => void) {
  // bad json, or a root that isn't an object, keeps the last good manifest; dtcg's parse() reports it
  const text = await Bun.file(join(DIR, MANIFEST)).text().catch(() => "{}")
  try {
    const json = JSON.parse(text)
    if (isObj(json)) last = json
  } catch {}
  // no "icons" is no roles: local svgs alone are a set
  const map = "icons" in last ? last.icons : {}
  if (!isObj(map)) return err(`"icons" must map roles to icon names`)
  const todo = Object.entries(map).filter(([role]) => (ROLE.test(role) || err(`${JSON.stringify(role)}: ${BAD_ROLE}`)) && !icons[role])
  if (!todo.length) return

  const name = last.set
  if (typeof name !== "string" || !/^[a-z0-9-]+$/.test(name)) return err(`"set" must name an iconify set, e.g. "lucide"`)
  const set = await loadSet(name)
  if (!set) return err(`set "${name}" isn't installed: bun add -d @iconify-json/${name}`)

  for (const [role, id] of todo) {
    if (typeof id !== "string") {
      err(`${role}: must be an icon name`)
      continue
    }
    // aliases are old names: follow them to the icon
    let key = id, turned = false
    for (let a = set.aliases?.[key], n = 0; a && !set.icons[key] && n < 8; a = set.aliases?.[key], n++) {
      turned ||= !!(a.hFlip || a.vFlip || a.rotate)
      key = a.parent
    }
    const icon = set.icons[key]
    if (!icon) err(`${role}: ${name} has no icon "${id}"`)
    else if (turned) err(`${role}: "${id}" is a flipped or rotated alias of "${key}", which isn't supported`)
    else {
      const box = [icon.left ?? set.left ?? 0, icon.top ?? set.top ?? 0, icon.width ?? set.width ?? 16, icon.height ?? set.height ?? 16]
      icons[role] = { viewBox: box.join(" "), body: icon.body, from: `${name}:${key}` }
    }
  }
}

/** every role that resolves to an icon. never throws. */
export async function readIcons(): Promise<{ icons: Icons; errors: Err[] }> {
  const icons: Icons = {}, errors: Err[] = []
  const err = (at: string, msg: string) => void errors.push({ code: "icon", at, msg })
  try {
    const files = await Array.fromAsync(new Bun.Glob("*.svg").scan(join(DIR, LOCAL))).catch(() => [])
    for (const f of files.sort()) {
      const at = `${LOCAL}/${f}`
      const svg = parseSvg(await Bun.file(join(DIR, at)).text().catch(() => ""))
      if (!ROLE.test(f.slice(0, -4))) err(at, BAD_ROLE)
      else if (svg) icons[f.slice(0, -4)] = { ...svg, from: at }
      else err(at, "not an svg w a viewBox (or width & height) & content")
    }
    await fromSet(icons, msg => err(MANIFEST, msg))
  } catch (e) {
    errors.push({ code: "internal", at: "icons", msg: String(e) })
  }
  return { icons, errors }
}
