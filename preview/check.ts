// validate design-system/ in every modifier context, and that every token & icon the components read resolves:
// the css vars & icon roles of the react template, the `ui.` fields & `UiIcons.` roles of the flutter one.
// `bun check` prints the errors & exits 1 if there are any; the generators run the same check() before writing.
import * as flutter from "../templates/flutter/emit"
import { ROLES } from "../templates/react/src/components/Icon"
import { DEMO_ROLES } from "./compositions"
import { contract, cssVars, fontContract, iconContract, parse, resolve, type Err, type Token } from "./dtcg"
import { LIB, readCss, readDart, readFiles, readFonts } from "./files"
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
  const dart = await readDart()
  for (const [at, text] of Object.entries(dart)) errors.push(...flutter.contract(text, base.tokens, at), ...flutter.iconContract(text, icons, at))
  const contexts: Context[] = []
  for (const m of base.modifiers)
    for (const context of m.contexts) {
      const sys = resolve(docs, { [m.name]: context })
      errors.push(...sys.errors)
      contexts.push({ modifier: m.name, context, tokens: sys.tokens })
    }
  const fonts = await readFonts()
  errors.push(...fontContract(fonts, [base.tokens, ...contexts.map(c => c.tokens)].flat()))
  return { resolver: Object.keys(docs).find(f => f.endsWith(".resolver.json")), base, contexts, icons, fonts, css, dart, errors }
}

/** one line per distinct error */
export const lines = (errors: Err[]) => [...new Set(errors.map(e => `${e.code.padEnd(8)} ${e.at}: ${e.msg}`))]

if (import.meta.main) {
  const { base, icons, fonts, errors } = await check()
  const out = lines(errors)
  for (const l of out) console.error(l)
  console.log(`${base.tokens.length} tokens, ${Object.keys(icons).length} icons, ${fonts.length} font files, ${out.length} errors`)
  if (out.length) process.exitCode = 1
}
