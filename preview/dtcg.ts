// dtcg 2025.10 (format + color + resolver). pure: parsed files in, flat resolved tokens out.
// no fs, so it runs in bun & the browser.

export type ErrCode = "json" | "resolver" | "input" | "ref" | "cycle" | "group" | "type" | "value" | "contract" | "icon" | "font" | "gen" | "internal"
export type Err = { code: ErrCode; at: string; msg: string }
export type Token = {
  name: string
  path: string[]
  type: string
  value: any // aliases resolved; undefined if unresolvable
  css: string // "" if invalid
  alias?: string
  description?: string
  deprecated?: boolean | string
}
export type Modifier = { name: string; contexts: string[]; default?: string }
export type System = { name?: string; tokens: Token[]; modifiers: Modifier[]; errors: Err[] }
export type Docs = Record<string, Obj>
type Obj = Record<string, any>

export const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v)
const isToken = (n: Obj) => "$value" in n || (typeof n.$ref === "string" && n.$ref.includes("/$value"))
const num = (v: unknown): v is number => typeof v === "number"

// --- css -------------------------------------------------------------------

type Css = (v: any) => string | undefined
const join = (...parts: (string | undefined)[]) => (parts.includes(undefined) ? undefined : parts.filter(Boolean).join(" "))
const unit = (...units: string[]): Css => v => (num(v?.value) && units.includes(v.unit) ? `${v.value}${v.unit}` : undefined)
/** `one`, where a negative has no meaning: a border's width, a shadow's blur, a duration */
const min0 = (one: Css): Css => v => (v?.value >= 0 ? one(v) : undefined)

const SPACES = "srgb srgb-linear hsl hwb lab lch oklab oklch display-p3 a98-rgb prophoto-rgb rec2020 xyz-d65 xyz-d50".split(" ")
const pct = (c: number | "none") => (c === "none" ? c : `${c}%`)
const byte = (c: number) => Math.round(c * 255).toString(16).padStart(2, "0")

const color: Css = v => {
  const s = v?.colorSpace, c = v?.components, a = v?.alpha ?? 1
  if (!SPACES.includes(s) || !Array.isArray(c) || c.length !== 3 || !c.every(x => num(x) || x === "none") || !num(a) || a < 0 || a > 1) return
  const alpha = a < 1 ? ` / ${a}` : ""
  if (s === "srgb" && c.every(x => x >= 0 && x <= 1)) return `#${c.map(byte).join("")}${a < 1 ? byte(a) : ""}`
  if (s === "hsl" || s === "hwb") return `${s}(${c[0]} ${pct(c[1])} ${pct(c[2])}${alpha})`
  if (/lab|lch/.test(s)) return `${s}(${c.join(" ")}${alpha})`
  return `color(${s} ${c.join(" ")}${alpha})`
}

const WEIGHTS: Record<string, number> = {
  thin: 100, hairline: 100, "extra-light": 200, "ultra-light": 200, light: 300, normal: 400, regular: 400, book: 400,
  medium: 500, "semi-bold": 600, "demi-bold": 600, bold: 700, "extra-bold": 800, "ultra-bold": 800, black: 900,
  heavy: 900, "extra-black": 950, "ultra-black": 950,
}
const fontWeight: Css = v => {
  const w = typeof v === "string" ? WEIGHTS[v] : v
  return num(w) && w >= 1 && w <= 1000 ? String(w) : undefined
}
const fontFamily: Css = v => {
  const list = typeof v === "string" ? [v] : v
  if (!Array.isArray(list) || !list.length || !list.every(f => typeof f === "string" && f)) return
  return list.map(f => (/^[\w-]+$/.test(f) ? f : JSON.stringify(f))).join(", ")
}
const dimension = unit("px", "rem")
const time = unit("ms", "s") // a transition's delay may be negative
const duration = min0(time)
const cubicBezier: Css = v =>
  Array.isArray(v) && v.length === 4 && v.every(num) && [v[0], v[2]].every(x => x >= 0 && x <= 1)
    ? `cubic-bezier(${v.join(", ")})`
    : undefined
const STROKES = "solid dashed dotted double groove ridge outset inset".split(" ")
const strokeStyle: Css = v => (STROKES.includes(v) ? v : Array.isArray(v?.dashArray) ? "dashed" : undefined)
const list = (v: any, one: Css) => {
  const out = (Array.isArray(v) ? v : [v]).map(one)
  return out.length && !out.includes(undefined) ? out.join(", ") : undefined
}

export const CSS: Record<string, Css> = {
  color,
  dimension,
  duration,
  fontFamily,
  fontWeight,
  cubicBezier,
  strokeStyle,
  number: v => (num(v) ? String(v) : undefined),
  border: v => join(min0(dimension)(v?.width), strokeStyle(v?.style), color(v?.color)),
  transition: v => join(duration(v?.duration), cubicBezier(v?.timingFunction), time(v?.delay)),
  shadow: v =>
    list(v, s => join(s?.inset ? "inset" : "", dimension(s?.offsetX), dimension(s?.offsetY), min0(dimension)(s?.blur), dimension(s?.spread), color(s?.color))),
  gradient: v => {
    const stops = Array.isArray(v) ? list(v, s => (num(s?.position) ? join(color(s.color), `${s.position * 100}%`) : undefined)) : undefined
    return stops && `linear-gradient(90deg, ${stops})`
  },
  // `font` shorthand; letterSpacing has no slot in it, read it off token.value
  typography: v => {
    const size = dimension(v?.fontSize)
    if (!size || !num(v.lineHeight) || !dimension(v.letterSpacing)) return
    return join(fontWeight(v.fontWeight), `${size}/${v.lineHeight}`, fontFamily(v.fontFamily))
  },
}

/** token a.b.c → --a-b-c */
export const varName = (t: Token) => `--${t.path.filter(p => p !== "$root").join("-").replace(/[^\w-]/g, "-")}`

/** css custom properties, named by varName. typography is a `font` shorthand plus --a-b-c-letter-spacing. */
export function cssVars(tokens: Token[]): [name: string, value: string][] {
  const out: [string, string][] = []
  for (const t of tokens) {
    if (!t.css) continue
    const name = varName(t)
    out.push([name, t.css])
    const spacing = t.type === "typography" && dimension(t.value?.letterSpacing)
    if (spacing) out.push([`${name}-letter-spacing`, spacing])
  }
  return out
}

/** vars a stylesheet reads, in a `var()` or a `style()` query, that no token provides. `--_x` are the sheet's own locals. */
export function contract(css: string, vars: [string, string][], at: string): Err[] {
  const have = new Set(vars.map(v => v[0]))
  const need = new Set([...css.matchAll(/\b(?:var|style)\(\s*(--[\w-]+)/g)].map(m => m[1]!))
  return [...need].filter(n => !n.startsWith("--_") && !have.has(n)).map(n => ({ code: "contract", at, msg: `no token resolves to ${n}` }))
}

/** icon roles the components in a file use that no icon resolves to */
export const iconContract = (roles: readonly string[], icons: Record<string, unknown>, at: string): Err[] =>
  roles.filter(r => !icons[r]).map(r => ({ code: "contract", at, msg: `no icon resolves to ${r}` }))

// --- fonts -----------------------------------------------------------------

/** a file in design-system/assets/fonts/, named <Family>[-<weight>|-<min>-<max>][-italic].<woff2|woff|ttf|otf>:
    a static face of one weight (100–900, default 400), or a variable one over a range (1–1000). static is [w, w] */
export type Font = { family: string; weight: [number, number]; style: "normal" | "italic"; file: string }
const FORMATS: Record<string, string> = { woff2: "woff2", woff: "woff", otf: "opentype", ttf: "truetype" }
const ext = (file: string) => file.slice(file.lastIndexOf(".") + 1).toLowerCase()
const W = "(1000|[1-9]\\d{0,2})"
const FONT = new RegExp(`^(.+?)(?:-${W}-${W}|-([1-9]00))?(-italic)?\\.(woff2|woff|ttf|otf)$`, "i")
export const variable = (f: Font) => f.weight[0] !== f.weight[1]

/** a file name → its font, or undefined if it isn't one (a license, say) */
export function fontOf(file: string): Font | undefined {
  const m = file.match(FONT)
  if (!m) return
  const w = m[2] ? [Number(m[2]), Number(m[3])].sort((a, b) => a - b) : [Number(m[4] ?? 400), Number(m[4] ?? 400)]
  return { family: m[1]!, weight: w as [number, number], style: m[5] ? "italic" : "normal", file }
}

/** fonts grouped by face (family, weight & style), each face's files smallest format first */
export function faces(fonts: Font[]): Font[][] {
  const out = new Map<string, Font[]>(), order = Object.keys(FORMATS)
  for (const f of fonts) {
    const k = `${f.family}\0${f.weight}\0${f.style}`
    out.set(k, [...(out.get(k) ?? []), f])
  }
  return [...out.values()].map(fs => fs.sort((a, b) => order.indexOf(ext(a.file)) - order.indexOf(ext(b.file))))
}

/** an @font-face per face. `url` maps a file name to where it's served */
export const fontFaces = (fonts: Font[], url: (file: string) => string) =>
  faces(fonts)
    .map(fs => {
      const { family, weight, style } = fs[0]!
      const src = fs.map(f => `url(${JSON.stringify(url(f.file))}) format("${FORMATS[ext(f.file)]}")`).join(", ")
      return `@font-face { font-family: ${JSON.stringify(family)}; font-weight: ${[...new Set(weight)].join(" ")}; font-style: ${style}; font-display: swap; src: ${src}; }\n`
    })
    .join("")

/** what's off between the font files & the tokens:
    - a family no fontFamily or typography token names: a typo (names are case-sensitive), or a font nothing uses
    - a family that mixes variable & static faces of one style: flutter picks between them by weight
    - a typography token whose family has files but no face of its weight: it'd be synthesized */
export function fontContract(fonts: Font[], tokens: Token[]): Err[] {
  const errors: Err[] = []
  const families = (t: Token): string[] => [(t.type === "typography" ? t.value?.fontFamily : t.type === "fontFamily" ? t.value : undefined) ?? []].flat()
  const named = new Set(tokens.flatMap(families))
  const by = Map.groupBy(fonts, f => f.family)
  for (const [family, own] of by) {
    const at = `assets/fonts/${own[0]!.file}`
    if (!named.has(family)) errors.push({ code: "font", at, msg: `no fontFamily token names "${family}"` })
    for (const style of ["normal", "italic"])
      if (new Set(own.filter(f => f.style === style).map(variable)).size > 1) errors.push({ code: "font", at, msg: `"${family}" mixes variable & static ${style} faces: use one or the other` })
  }
  for (const t of tokens) {
    if (t.type !== "typography") continue
    const family = families(t)[0], own = family ? by.get(family) : undefined, w = Number(fontWeight(t.value?.fontWeight))
    if (own && w && !own.some(f => f.style === "normal" && f.weight[0] <= w && w <= f.weight[1]))
      errors.push({ code: "font", at: t.name, msg: `"${family}" has no file of weight ${w}: add one, or it's synthesized` })
  }
  return errors
}

// --- parse -----------------------------------------------------------------

/** parse file texts. a file that fails to parse keeps its `last` good doc, else reads as empty. */
export function parse(texts: Record<string, string>, last: Docs, errors: Err[]): Docs {
  const docs: Docs = {}
  for (const [file, text] of Object.entries(texts)) {
    try {
      const doc = JSON.parse(text)
      if (!isObj(doc)) throw new Error("root must be an object")
      docs[file] = doc
    } catch (e) {
      errors.push({ code: "json", at: file, msg: e instanceof Error ? e.message : String(e) })
      docs[file] = last[file] ?? {}
    }
  }
  return docs
}

// --- merge -----------------------------------------------------------------

// groups merge by path; a token replaces whatever was there wholesale
function merge(a: Obj, b: Obj): Obj {
  if (isToken(a) || isToken(b)) return b
  const out = { ...a }
  for (const [k, v] of Object.entries(b)) out[k] = isObj(v) && isObj(out[k]) && !k.startsWith("$") ? merge(out[k], v) : v
  return out
}

/** walk the resolver's resolutionOrder into one token tree. no resolver: merge every *.tokens.json. */
function order(docs: Docs, inputs: Record<string, string>, errors: Err[]) {
  const files = Object.keys(docs).sort()
  const file = files.find(f => f.endsWith(".resolver.json"))
  const modifiers: Modifier[] = []
  let tree: Obj = {}
  if (!file) {
    for (const f of files) if (f.endsWith(".tokens.json")) tree = merge(tree, docs[f]!)
    return { tree, modifiers }
  }

  const r = docs[file]!
  const err = (msg: string, code: ErrCode = "resolver") => void errors.push({ code, at: file, msg })
  if (r.version !== "2025.10") err(`version must be "2025.10"`)

  const add = (sources: unknown, seen: string[] = []) => {
    if (!Array.isArray(sources)) return err("sources must be an array")
    for (const s of sources) {
      if (!isObj(s)) err("a source must be an object")
      else if (typeof s.$ref !== "string") tree = merge(tree, s)
      else if (s.$ref.startsWith("#/sets/")) {
        const name = s.$ref.slice(7)
        if (seen.includes(name)) err(`set "${name}" references itself`, "cycle")
        else if (!isObj(r.sets?.[name])) err(`unknown set "${name}"`, "ref")
        else add(r.sets[name].sources, [...seen, name])
      } else if (s.$ref.startsWith("#")) err(`can't reference ${s.$ref} here`, "ref")
      else {
        const path = decodeURIComponent(new URL(s.$ref, `file:///${file}`).pathname.slice(1))
        if (docs[path]) tree = merge(tree, docs[path])
        else err(`file not found: ${s.$ref}`, "ref")
      }
    }
  }

  const modifier = (name: string, def: unknown) => {
    const contexts = isObj(def) && isObj(def.contexts) ? Object.keys(def.contexts) : []
    if (!isObj(def) || !contexts.length) return err(`modifier "${name}" needs contexts`)
    let fallback: string | undefined = def.default
    if (fallback !== undefined && !contexts.includes(fallback)) {
      err(`modifier "${name}": default "${fallback}" is not a context`)
      fallback = undefined
    }
    modifiers.push({ name, contexts, default: fallback })
    const pick = inputs[name]
    if (pick !== undefined && !contexts.includes(pick)) err(`modifier "${name}" has no context "${pick}"`, "input")
    add(def.contexts[pick !== undefined && contexts.includes(pick) ? pick : (fallback ?? contexts[0]!)])
  }

  if (!Array.isArray(r.resolutionOrder)) err("resolutionOrder must be an array")
  else
    for (const item of r.resolutionOrder) {
      const ref = isObj(item) && typeof item.$ref === "string" ? item.$ref : ""
      if (ref.startsWith("#/modifiers/")) modifier(ref.slice(12), r.modifiers?.[ref.slice(12)])
      else if (item?.type === "modifier") modifier(String(item.name), item)
      else if (item?.type === "set") add(item.sources)
      else add([item])
    }
  return { name: typeof r.name === "string" ? r.name : undefined, tree, modifiers }
}

// --- resolve ---------------------------------------------------------------

const ALIAS = /^\{([^{}]+)\}$/
const unescape = (s: string) => s.replace(/~1/g, "/").replace(/~0/g, "~")
/** "{a.b}" or "#/a/b" → ["a", "b"] */
const segs = (ref: string) => (ref.startsWith("#") ? ref.slice(1).split("/").slice(1).map(unescape) : ref.replace(/^\{|\}$/g, "").split("."))
const dig = (root: any, path: string[]) => path.reduce((n, k) => n?.[k], root)
/** "#/a/b/$value" → "a.b": a pointer to a token's whole $value is an alias of it, type included */
const whole = (ref: unknown) => {
  const s = typeof ref === "string" && ref.startsWith("#/") ? segs(ref) : []
  return s.length > 1 && s.indexOf("$value") === s.length - 1 ? s.slice(0, -1).join(".") : undefined
}
/** an unresolved ref anywhere inside a resolved value */
const holes = (v: unknown): boolean => v === undefined || (Array.isArray(v) ? v.some(holes) : isObj(v) && Object.values(v).some(holes))

type Raw = { path: string[]; node: Obj; type?: string; deprecated?: boolean | string }

function build(docs: Docs, inputs: Record<string, string>, errors: Err[]): System {
  const { name, tree, modifiers } = order(docs, inputs, errors)
  const err = (code: ErrCode, at: string, msg: string) => void errors.push({ code, at, msg })

  // flatten: expand $extends, inherit $type / $deprecated from groups
  const raws = new Map<string, Raw>()
  const walk = (node: Obj, path: string[], type?: string, deprecated?: boolean | string) => {
    const at = path.join(".") || "(root)"
    if (path.length > 32) return err("cycle", path.slice(0, 2).join("."), "group nesting too deep ($extends loop?)")
    const chain: string[] = []
    for (;;) {
      const ext = typeof node.$extends === "string" ? node.$extends : !isToken(node) && typeof node.$ref === "string" ? node.$ref : undefined
      if (!ext) break
      const { $extends, $ref, ...own } = node
      const target = dig(tree, segs(ext))
      node = own
      if (chain.includes(ext)) err("cycle", at, `$extends loop: ${[...chain, ext].join(" → ")}`)
      else if (!isObj(target) || isToken(target)) err("group", at, `$extends ${ext} is not a group`)
      else node = merge(target, own)
      chain.push(ext)
    }
    if (typeof node.$type === "string") type = node.$type
    deprecated = node.$deprecated ?? deprecated
    if (isToken(node)) {
      if (Object.keys(node).some(k => !k.startsWith("$"))) err("group", at, "a token can't contain tokens or groups")
      raws.set(path.join("."), { path, node, type, deprecated })
      return
    }
    for (const [k, v] of Object.entries(node)) {
      if (k.startsWith("$") && k !== "$root") continue
      if (/[{}.]/.test(k)) err("group", at, `name "${k}" can't contain { } or .`)
      else if (isObj(v)) walk(v, [...path, k], type, deprecated)
      else err("group", at, `"${k}" must be a token or group`)
    }
  }
  walk(tree, [])

  const done = new Map<string, Token>()
  const get = (target: string, from: string, stack: string[]): Token | undefined => {
    if (done.has(target)) return done.get(target)
    const raw = raws.get(target)
    if (!raw) return err("ref", from, dig(tree, segs(target)) ? `{${target}} is a group, not a token` : `unknown token {${target}}`)
    if (stack.includes(target)) return err("cycle", from, [...stack, target].join(" → "))
    const next = [...stack, target]
    const { node } = raw
    const src = "$value" in node ? node.$value : { $ref: node.$ref }
    const alias = typeof src === "string" ? ALIAS.exec(src)?.[1] : whole(src?.$ref)
    const to = alias ? get(alias, target, next) : undefined
    const value = alias ? to?.value : val(src, target, next)
    const type = raw.type ?? to?.type
    let css: string | undefined
    if (holes(value)) {
      // a ref failed & was reported there; don't pile a value error on top
    } else if (!type) err("type", target, "no $type on the token or its groups")
    else if (!CSS[type]) err("type", target, `unknown $type "${type}"`)
    else if (raw.type && to?.type && raw.type !== to.type) err("type", target, `$type "${raw.type}" aliases {${alias}} of $type "${to.type}"`)
    else if ((css = CSS[type](value)) === undefined) err("value", target, `invalid ${type} value: ${JSON.stringify(value)}`)
    const token: Token = { name: target, path: raw.path, type: type ?? "", value, css: css ?? "", alias }
    if (typeof node.$description === "string") token.description = node.$description
    if (raw.deprecated) token.deprecated = raw.deprecated
    done.set(target, token)
    return token
  }

  // "#/a/b/$value/x/0" → resolved value of a.b, then /x/0 inside it
  const pointer = (ref: string, from: string, stack: string[]) => {
    const s = segs(ref), i = s.indexOf("$value")
    if (!ref.startsWith("#/") || i < 0) return err("ref", from, `$ref must point into a $value: ${ref}`)
    const token = get(s.slice(0, i).join("."), from, stack)
    const out = dig(token?.value, s.slice(i + 1))
    if (token?.value !== undefined && out === undefined) err("ref", from, `nothing at ${ref}`)
    return out
  }

  const val = (v: any, from: string, stack: string[]): any => {
    if (typeof v === "string") {
      const alias = ALIAS.exec(v)?.[1]
      return alias ? get(alias, from, stack)?.value : v
    }
    if (Array.isArray(v)) return v.map(x => val(x, from, stack))
    if (!isObj(v)) return v
    if (typeof v.$ref === "string") return pointer(v.$ref, from, stack)
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, val(x, from, stack)]))
  }

  for (const key of raws.keys()) get(key, key, [])
  const tokens = [...raws.keys()].map(k => done.get(k)!).filter(Boolean)
  // two tokens w one css var (space.1.5 & space.1-5): the later declaration would win
  const vars = new Map<string, string>()
  for (const t of tokens)
    for (const v of [varName(t), ...(t.type === "typography" ? [`${varName(t)}-letter-spacing`] : [])]) {
      if (vars.has(v)) err("group", t.name, `its css var, ${v}, is ${vars.get(v)}'s too`)
      else vars.set(v, t.name)
    }
  return { name, tokens, modifiers, errors }
}

/** resolve parsed docs (keyed by path relative to design-system/) for one set of modifier inputs. never throws. */
export function resolve(docs: Docs, inputs: Record<string, string> = {}): System {
  const errors: Err[] = []
  try {
    return build(docs, inputs, errors)
  } catch (e) {
    errors.push({ code: "internal", at: "resolve", msg: String(e) })
    return { tokens: [], modifiers: [], errors }
  }
}
