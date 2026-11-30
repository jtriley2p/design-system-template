// writes packages/flutter/<name>/ from design-system/ & this template, then analyzes it. `bun gen:flutter [--no-build]`.
// runs `bun check`'s validation first: on any error it prints the list, exits 1 & writes nothing.
import { copyFile, mkdir, readdir, rm, stat } from "node:fs/promises"
import { basename, join } from "node:path"
import { check, lines } from "../../preview/check"
import type { Err } from "../../preview/dtcg"
import { DIR, FLUTTER_LIB, FONTS, ROOT } from "../../preview/files"
import { report, run, unnamed, write } from "../shared"
import { emit, reservedByPub, snake } from "./emit"

const HERE = "templates/flutter"
/** the generated dart the template keeps its own (gitignored) copy of: w/o it the widgets don't compile */
const OWN = ["lib/src/tokens.g.dart", "lib/src/icons.g.dart"]
/** what the package takes from the template as is, beside the widgets */
const COPIED = ["analysis_options.yaml"]
/** where the flutter preview finds the font files (gitignored): it loads them itself, see its main.dart */
const PREVIEW_FONTS = "preview/flutter/fonts"

/** make `dir` hold these font files & no others; its dotfiles (.gitkeep) stay */
async function syncFonts(dir: string, files: string[]) {
  await mkdir(dir, { recursive: true })
  for (const f of await readdir(dir)) if (!f.startsWith(".") && !files.includes(f)) await rm(join(dir, f), { recursive: true, force: true })
  // node's fs, not Bun.file: a Bun.write to a file whose .size was read while it didn't exist writes nothing (bun 1.3)
  for (const f of files) {
    const from = join(DIR, FONTS, f), to = join(dir, f)
    const [a, b] = await Promise.all([stat(from), stat(to).catch(() => undefined)])
    if (a.size !== b?.size || a.mtimeMs > b.mtimeMs) await copyFile(from, to)
  }
}

/** check & emit. w nothing wrong, the template's own copies of the generated dart, & the preview's fonts, are brought up to date */
export async function make() {
  const sys = await check()
  const errors = [...sys.errors], at = sys.resolver ?? "design-system/"
  const name = sys.base.name ?? "", id = snake(name)
  if (!/^[a-z]/.test(id)) errors.push({ code: "resolver", at, msg: `needs a "name" that starts w a letter: it names the package` })
  else if (reservedByPub(id)) errors.push({ code: "resolver", at, msg: `"name" can't be "${name}": it names the package, & \`dart pub\` reserves "${id}"` })

  const pubspec = await Bun.file(join(ROOT, HERE, "pubspec.yaml")).text().catch(() => "")
  const barrel = await Bun.file(join(ROOT, HERE, "lib/ui.dart")).text().catch(() => "")
  if (!/^name:/m.test(pubspec)) errors.push({ code: "gen", at: `${HERE}/pubspec.yaml`, msg: "missing, or has no name" })
  if (!barrel) errors.push({ code: "gen", at: `${HERE}/lib/ui.dart`, msg: "missing or empty: it exports the widgets" })
  const sources = Object.entries(sys.dart).filter(([path]) => path.startsWith(`${FLUTTER_LIB}/`))
  const components = sources.map(([path]) => basename(path))
  if (!components.includes("index.dart")) errors.push({ code: "gen", at: FLUTTER_LIB, msg: "no index.dart to export the widgets from" })
  const taken = sources.flatMap(([, text]) => [...text.matchAll(/^(?:abstract |final |sealed |base )*(?:class|enum|mixin|typedef) (\w+)/gm)].map(m => m[1]!))

  const made = emit({ name, id, pubspec, barrel, base: sys.base.tokens, modifiers: sys.base.modifiers, contexts: sys.contexts, icons: sys.icons, fonts: sys.fonts, components: components.map(f => f.slice(0, -5)).filter(f => f !== "index"), taken, at })
  errors.push(...made.errors)
  if (!errors.length) {
    for (const path of OWN) {
      const own = Bun.file(join(ROOT, HERE, path))
      if ((await own.text().catch(() => "")) !== made.files[path]) await Bun.write(own, made.files[path]!)
    }
    await syncFonts(join(ROOT, PREVIEW_FONTS), made.fonts)
  }
  return { sys, id, files: made.files, fonts: made.fonts, components, errors }
}

async function gen(): Promise<{ errors: Err[]; summary?: string }> {
  const { sys, id, files, fonts, components, errors } = await make()
  const nameless = unnamed(sys.base.name, sys.resolver)
  if (nameless.length) return { errors: nameless }
  if (errors.length) return { errors }

  const out = `packages/flutter/${id}`
  const copies = [
    ...COPIED.map(f => [f, `${HERE}/${f}`]),
    ...components.map(f => [`lib/src/components/${f}`, `${FLUTTER_LIB}/${f}`]),
    ...fonts.map(f => [`fonts/${f}`, `design-system/${FONTS}/${f}`]),
  ]
  const wrote = await write(out, files, Object.fromEntries(copies))
  if (wrote.length) return { errors: wrote }

  const summary = `${out}: ${sys.base.tokens.length} tokens, ${Object.keys(sys.icons).length} icons, ${fonts.length} font files, ${components.length - 1} widget files`
  if (process.argv.includes("--no-build")) return { errors: [], summary }
  const got = await run(["flutter", "pub", "get"], out)
  return { errors: got.length ? got : await run(["flutter", "analyze"], out), summary }
}

if (import.meta.main) {
  const { errors, summary } = await gen().catch(e => ({ errors: [{ code: "gen", at: HERE, msg: String(e) } as Err], summary: undefined }))
  report(lines(errors), summary)
}
