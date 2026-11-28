// writes packages/react/<name>/ from design-system/ & this template, then builds it. `bun gen:react [--no-build]`.
// runs `bun check`'s validation first: on any error it prints the list, exits 1 & writes nothing.
import { rm, stat } from "node:fs/promises"
import { join } from "node:path"
import { check, lines } from "../../preview/check"
import type { Err } from "../../preview/dtcg"
import { LIB, ROOT } from "../../preview/files"
import { emit, slug } from "./emit"

const HERE = "templates/react"
const MARK = ".generated"
const exists = (path: string) => stat(path).then(() => true, () => false)

async function build(dir: string, at: string): Promise<Err[]> {
  const run = Bun.spawn(["bun", "run", "build"], { cwd: dir, stdout: "pipe", stderr: "pipe" })
  const [out, err, code] = await Promise.all([new Response(run.stdout).text(), new Response(run.stderr).text(), run.exited])
  if (code === 0) return []
  const said = `${out}\n${err}`.split("\n").map(l => l.trim()).filter(l => l && !l.startsWith("$ "))
  return (said.length ? said : [`build exited ${code}`]).map(msg => ({ code: "gen", at, msg }))
}

async function gen(): Promise<{ errors: Err[]; summary?: string }> {
  const sys = await check()
  const errors = [...sys.errors], at = sys.resolver ?? "design-system/"
  const name = sys.base.name ?? "", id = slug(name)
  if (!id) errors.push({ code: "resolver", at, msg: `needs a "name" w a letter or digit in it: it names the package` })

  const manifest = await Bun.file(join(ROOT, HERE, "package.json")).json().catch(() => undefined)
  const tsconfig = await Bun.file(join(ROOT, HERE, "tsconfig.json")).text().catch(() => "")
  if (typeof manifest !== "object" || manifest === null) errors.push({ code: "gen", at: `${HERE}/package.json`, msg: "must be a json object" })
  if (!tsconfig) errors.push({ code: "gen", at: `${HERE}/tsconfig.json`, msg: "missing or empty" })
  const sources = (await Array.fromAsync(new Bun.Glob("*.{ts,tsx}").scan(join(ROOT, LIB))).catch(() => [])).sort()
  if (!sources.includes("index.ts")) errors.push({ code: "gen", at: LIB, msg: "no index.ts to export the components from" })

  const css = Object.entries(sys.css).filter(([path]) => path.startsWith(`${LIB}/`)).map(([, text]) => text).join("\n")
  const components = sources.filter(f => f.endsWith(".tsx")).map(f => f.slice(0, -4))
  const made = emit({ name, id, manifest: manifest ?? {}, tsconfig, base: sys.base.tokens, modifiers: sys.base.modifiers, contexts: sys.contexts, icons: sys.icons, css, components, at })
  errors.push(...made.errors)
  if (errors.length) return { errors }

  // only ever replace a directory this generator made
  const out = `packages/react/${id}`, dir = join(ROOT, out)
  if ((await exists(dir)) && !(await exists(join(dir, MARK)))) return { errors: [{ code: "gen", at: out, msg: `exists but has no ${MARK} file, so it wasn't generated. move it away first` }] }
  await rm(dir, { recursive: true, force: true })
  for (const [path, text] of Object.entries(made.files)) await Bun.write(join(dir, path), text)
  for (const f of sources) await Bun.write(join(dir, "src/components", f), Bun.file(join(ROOT, LIB, f)))

  const built = process.argv.includes("--no-build") ? [] : await build(dir, out)
  return { errors: built, summary: `${out}: ${sys.base.tokens.length} tokens, ${Object.keys(sys.icons).length} icons, ${components.length} component files` }
}

const { errors, summary } = await gen().catch(e => ({ errors: [{ code: "gen", at: HERE, msg: String(e) } as Err], summary: undefined }))
const out = lines(errors)
for (const l of out) console.error(l)
console.log(`${summary ?? "nothing written"}, ${out.length} errors`)
if (out.length) process.exitCode = 1
