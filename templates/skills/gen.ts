// writes packages/skills/<name>/, an agent skill, from design-system/ & this template. `bun gen:skills`.
// runs `bun check`'s validation first: on any error it prints the list, exits 1 & writes nothing.
import { join } from "node:path"
import { check, lines } from "../../preview/check"
import type { Err } from "../../preview/dtcg"
import { DIR, FONTS, ROOT } from "../../preview/files"
import { report, slug, unnamed, write } from "../shared"
import { emit } from "./emit"

const HERE = "templates/skills"
const SPECS = "specs"

/** every file under a design-system/ dir, relative to it; none if it's missing */
const scan = (dir: string) => Array.fromAsync(new Bun.Glob("**/*").scan(join(DIR, dir))).then(fs => fs.sort(), () => [] as string[])

async function gen(): Promise<{ errors: Err[]; summary?: string }> {
  const sys = await check()
  const nameless = unnamed(sys.base.name, sys.resolver)
  if (nameless.length) return { errors: nameless }
  const errors = [...sys.errors], at = sys.resolver ?? "design-system/"
  const name = sys.base.name ?? "", id = slug(name)
  if (!id) errors.push({ code: "resolver", at, msg: `needs a "name" w a letter or digit in it: it names the skill` })

  const from = `${HERE}/SKILL.md`
  const template = await Bun.file(join(ROOT, from)).text().catch(() => "")
  if (!template) errors.push({ code: "gen", at: from, msg: "missing or empty" })
  const resolver = sys.resolver ? await Bun.file(join(DIR, sys.resolver)).json().catch(() => ({})) : {}
  const description = typeof resolver.description === "string" ? resolver.description.trim() || undefined : undefined
  const [specs, fontDir] = await Promise.all([scan(SPECS), scan(FONTS)])

  const made = emit({ name, id, description, template, base: sys.base.tokens, modifiers: sys.base.modifiers, contexts: sys.contexts, icons: sys.icons, fonts: sys.fonts, specs, at, from })
  errors.push(...made.errors)
  if (errors.length) return { errors }

  const out = `packages/skills/${id}`
  // the fonts dir whole, so a license ships w its font
  const copies = [...specs.map(f => [`specs/${f}`, `design-system/${SPECS}/${f}`]), ...fontDir.map(f => [`fonts/${f}`, `design-system/${FONTS}/${f}`])]
  const wrote = await write(out, made.files, Object.fromEntries(copies))
  if (wrote.length) return { errors: wrote }
  return { errors: [], summary: `${out}: ${sys.base.tokens.length} tokens, ${Object.keys(sys.icons).length} icons, ${sys.fonts.length} font files, ${specs.length} specs` }
}

const { errors, summary } = await gen().catch(e => ({ errors: [{ code: "gen", at: HERE, msg: String(e) } as Err], summary: undefined }))
report(lines(errors), summary)
