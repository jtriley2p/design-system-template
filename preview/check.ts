// validate design-system/ in every modifier context, and that the preview components' vars & icons all resolve.
// prints errors, exits 1 if any.
import { contract, cssVars, parse, resolve, type Err } from "./dtcg"
import { COMPONENTS, readCss, readFiles } from "./files"
import { readIcons } from "./icons"
import { iconContract } from "./primitives"

const errors: Err[] = []
const docs = parse(await readFiles(), {}, errors)
const base = resolve(docs)
errors.push(...base.errors, ...contract(await readCss(), cssVars(base.tokens), `preview/${COMPONENTS}`))
const icons = await readIcons()
errors.push(...icons.errors, ...iconContract(icons.icons))
for (const m of base.modifiers) for (const c of m.contexts) errors.push(...resolve(docs, { [m.name]: c }).errors)

const lines = [...new Set(errors.map(e => `${e.code.padEnd(8)} ${e.at}: ${e.msg}`))]
for (const l of lines) console.error(l)
console.log(`${base.tokens.length} tokens, ${Object.keys(icons.icons).length} icons, ${lines.length} errors`)
if (lines.length) process.exitCode = 1
