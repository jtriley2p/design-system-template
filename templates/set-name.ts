// sets the design system's name in its resolver. `bun set-name "Acme UI"`.
import { existsSync } from "node:fs"
import { join } from "node:path"
import { lines } from "../preview/check"
import type { Err } from "../preview/dtcg"
import { DIR, ROOT } from "../preview/files"
import { reservedByPub, snake } from "./flutter/emit"
import { report, slug, unnamed } from "./shared"

const RESOLVER = "tokens/system.resolver.json"
const AT = `design-system/${RESOLVER}`
/** the top-level "name" (two spaces in), replaced in place so the file keeps its formatting */
const FIELD = /^( {2}"name"\s*:\s*)"(?:[^"\\]|\\.)*"/m

/** each target & how it spells the package's name */
const TARGETS = { react: slug, flutter: snake, skills: slug }
const packages = (name: string) => Object.entries(TARGETS).map(([target, id]) => `packages/${target}/${id(name)}`)

async function setName(name: string): Promise<{ errors: Err[]; summary?: string }> {
  const bad = (msg: string): Err => ({ code: "input", at: "set-name", msg })
  if (!name) return { errors: [bad(`no name given: bun set-name "Acme UI"`)] }
  if (unnamed(name).length) return { errors: [bad(`"${name}" is the placeholder: pick another`)] }
  // flutter's rules, the strictest: the first also leaves react & skills a non-empty name
  if (!/^[a-z]/.test(snake(name))) return { errors: [bad(`"${name}" needs to start w a letter: it names the packages`)] }
  if (reservedByPub(snake(name))) return { errors: [bad(`"${name}" can't name the flutter package: \`dart pub\` reserves "${snake(name)}"`)] }

  const file = Bun.file(join(DIR, RESOLVER))
  const text = await file.text()
  const old: unknown = JSON.parse(text).name
  const next = text.replace(FIELD, (_, key) => key + JSON.stringify(name))
  if (JSON.parse(next).name !== name) return { errors: [{ code: "resolver", at: AT, msg: `no top-level "name" line to replace: set it by hand` }] }
  await Bun.write(file, next)

  const made = packages(name)
  const stale = typeof old === "string" ? packages(old).filter(p => !made.includes(p) && existsSync(join(ROOT, p))) : []
  for (const p of stale) console.log(`${p}: left over from "${old}", delete it if unused`)
  return { errors: [], summary: `${AT}: name is "${name}" (${made.join(", ")})` }
}

const { errors, summary } = await setName(process.argv.slice(2).join(" ").trim()).catch(e => ({ errors: [{ code: "resolver", at: AT, msg: String(e) } as Err], summary: undefined }))
report(lines(errors), summary)
