// writes packages/react/<name>/ from design-system/ & this template, then builds it. `bun gen:react [--no-build]`.
// runs `bun check`'s validation first: on any error it prints the list, exits 1 & writes nothing.
import { join } from "node:path"
import { check, lines } from "../../preview/check"
import type { Err } from "../../preview/dtcg"
import { FONTS, LIB, ROOT } from "../../preview/files"
import { report, run, slug, unnamed, write } from "../shared"
import { emit } from "./emit"

const HERE = "templates/react"

async function gen(): Promise<{ errors: Err[]; summary?: string }> {
  const sys = await check()
  const nameless = unnamed(sys.base.name, sys.resolver)
  if (nameless.length) return { errors: nameless }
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
  const made = emit({ name, id, manifest: manifest ?? {}, tsconfig, base: sys.base.tokens, modifiers: sys.base.modifiers, contexts: sys.contexts, icons: sys.icons, fonts: sys.fonts, css, components, at })
  errors.push(...made.errors)
  if (errors.length) return { errors }

  const out = `packages/react/${id}`
  const copies = [...sources.map(f => [`src/components/${f}`, `${LIB}/${f}`]), ...sys.fonts.map(f => [`fonts/${f.file}`, `design-system/${FONTS}/${f.file}`])]
  const wrote = await write(out, made.files, Object.fromEntries(copies))
  if (wrote.length) return { errors: wrote }

  const built = process.argv.includes("--no-build") ? [] : await run(["bun", "run", "build"], out)
  return { errors: built, summary: `${out}: ${sys.base.tokens.length} tokens, ${Object.keys(sys.icons).length} icons, ${sys.fonts.length} font files, ${components.length} component files` }
}

const { errors, summary } = await gen().catch(e => ({ errors: [{ code: "gen", at: HERE, msg: String(e) } as Err], summary: undefined }))
report(lines(errors), summary)
