// what the generators share: the package's name, the tokens each modifier moves, the guarded write & the build step.
import { rm, stat } from "node:fs/promises"
import { join } from "node:path"
import type { Context } from "../preview/check"
import type { Err, Modifier, Token } from "../preview/dtcg"
import { ROOT } from "../preview/files"

/** the file that marks a directory as a generator's own */
export const MARK = ".generated"

/** the name the template ships w. a system still called this isn't generated */
export const PLACEHOLDER = "design system name"

/** the error for a system that still has the placeholder name, pointing at the file that names it */
export function unnamed(name: string | undefined, resolver = "tokens/system.resolver.json"): Err[] {
  if (name?.trim().toLowerCase() !== PLACEHOLDER) return []
  return [{ code: "resolver", at: `design-system/${resolver}`, msg: `you need to name your design system: set "name" (still "${PLACEHOLDER}"). it names the generated package` }]
}

/** "Design System Name" → "design-system-name" */
export const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")

/** the context a modifier is in when nothing sets it */
export const pick = (m: Modifier) => m.default ?? m.contexts[0]

type Decl = [key: string, value: string]
export type Moved = { modifier: Modifier; keys: string[]; contexts: { name: string; values: Map<string, string> }[] }

/** per modifier: the keys it moves off the base, & each of its contexts' values. `decls` turns tokens into what a
    target declares (css vars, dart fields). two modifiers moving one key is an error: their combinations aren't generated. */
export function moves(base: Token[], modifiers: Modifier[], contexts: Context[], decls: (tokens: Token[]) => Decl[], at: string): { moved: Moved[]; errors: Err[] } {
  const errors: Err[] = [], have = new Map(decls(base))
  const owner = new Map<string, string>() // key → the modifier that moves it
  const moved = modifiers.map(modifier => {
    const own = contexts.filter(c => c.modifier === modifier.name).map(c => ({ name: c.context, values: new Map(decls(c.tokens)) }))
    const keys = [...new Set(own.flatMap(c => [...c.values.keys()]))].filter(k => own.some(c => c.values.get(k) !== have.get(k)))
    const clash = new Map<string, string[]>()
    for (const k of keys) {
      const other = owner.get(k)
      if (other) clash.set(other, [...(clash.get(other) ?? []), k])
      else owner.set(k, modifier.name)
    }
    for (const [other, both] of clash)
      errors.push({ code: "resolver", at, msg: `modifiers "${other}" & "${modifier.name}" both move ${both.join(", ")}: combinations of two modifiers aren't generated` })
    return { modifier, keys, contexts: own }
  })
  return { moved, errors }
}

const exists = (path: string) => stat(path).then(() => true, () => false)

/** replace the directory `out` (a repo path) w `files` (path → text) & `copies` (path → repo path of its source).
    only ever replaces a directory a generator made: one holding its mark. */
export async function write(out: string, files: Record<string, string>, copies: Record<string, string>): Promise<Err[]> {
  const dir = join(ROOT, out)
  if ((await exists(dir)) && !(await exists(join(dir, MARK)))) return [{ code: "gen", at: out, msg: `exists but has no ${MARK} file, so it wasn't generated. move it away first` }]
  await rm(dir, { recursive: true, force: true })
  for (const [path, text] of Object.entries(files)) await Bun.write(join(dir, path), text)
  for (const [path, from] of Object.entries(copies)) await Bun.write(join(dir, path), Bun.file(join(ROOT, from)))
  return []
}

/** run a build step in `out`: what it printed, as errors, if it fails or can't start */
export async function run(cmd: string[], out: string): Promise<Err[]> {
  try {
    const p = Bun.spawn(cmd, { cwd: join(ROOT, out), stdout: "pipe", stderr: "pipe" })
    const [stdout, stderr, code] = await Promise.all([new Response(p.stdout).text(), new Response(p.stderr).text(), p.exited])
    if (code === 0) return []
    const said = `${stdout}\n${stderr}`.split("\n").map(l => l.trim()).filter(l => l && !l.startsWith("$ "))
    return (said.length ? said : [`${cmd.join(" ")} exited ${code}`]).map(msg => ({ code: "gen", at: out, msg }))
  } catch (e) {
    return [{ code: "gen", at: out, msg: `can't run ${cmd[0]}: ${e instanceof Error ? e.message : e}` }]
  }
}

/** print a generator's errors & its summary line; exit 1 on any error */
export function report(errors: string[], summary?: string) {
  for (const l of errors) console.error(l)
  console.log(`${summary ?? "nothing written"}, ${errors.length} errors`)
  if (errors.length) process.exitCode = 1
}
