// validate design-system/ in every modifier context, and that every var & icon the components read resolves.
// `bun check` prints the errors & exits 1 if there are any; the generators run the same check() before writing.
import { ROLES } from "../templates/react/src/components/Icon"
import { DEMO_ROLES } from "./compositions"
import { contract, cssVars, iconContract, parse, resolve, type Err, type Token } from "./dtcg"
import { LIB, readCss, readFiles } from "./files"
import { readIcons } from "./icons"

/** one context of one modifier, the others at their defaults */
export type Context = { modifier: string; context: string; tokens: Token[] }

export async function check() {
  const errors: Err[] = []
  const docs = parse(await readFiles(), {}, errors)
  const base = resolve(docs)
  const css = await readCss(), vars = cssVars(base.tokens)
  errors.push(...base.errors)
  for (const [at, text] of Object.entries(css)) errors.push(...contract(text, vars, at))
  const { icons, errors: bad } = await readIcons()
  errors.push(...bad, ...iconContract(ROLES, icons, `${LIB}/Icon.tsx`), ...iconContract(DEMO_ROLES, icons, "preview/compositions.tsx"))
  const contexts: Context[] = []
  for (const m of base.modifiers)
    for (const context of m.contexts) {
      const sys = resolve(docs, { [m.name]: context })
      errors.push(...sys.errors)
      contexts.push({ modifier: m.name, context, tokens: sys.tokens })
    }
  return { resolver: Object.keys(docs).find(f => f.endsWith(".resolver.json")), base, contexts, icons, css, errors }
}

/** one line per distinct error */
export const lines = (errors: Err[]) => [...new Set(errors.map(e => `${e.code.padEnd(8)} ${e.at}: ${e.msg}`))]

if (import.meta.main) {
  const { base, icons, errors } = await check()
  const out = lines(errors)
  for (const l of out) console.error(l)
  console.log(`${base.tokens.length} tokens, ${Object.keys(icons).length} icons, ${out.length} errors`)
  if (out.length) process.exitCode = 1
}
