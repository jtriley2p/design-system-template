// serves the flutter preview (preview/flutter/) & hot-reloads it on any save under design-system/, the flutter
// template or the preview's own dart. a design-system save rewrites the template's generated dart first; while
// `bun check` has errors it keeps the last good copy & prints them. FLUTTER_PORT picks the port, default 3001.
import { watch } from "node:fs"
import { join } from "node:path"
import { make } from "../templates/flutter/gen"
import { lines } from "./check"
import type { Err } from "./dtcg"
import { DIR, FONTS, ROOT } from "./files"

const APP = "preview/flutter"
const SOURCES = ["templates/flutter/lib", `${APP}/lib`]

async function sync() {
  const { errors } = await make().catch(e => ({ errors: [{ code: "gen", at: "templates/flutter", msg: String(e) }] as Err[] }))
  for (const l of lines(errors)) console.error(l)
}

async function serve(): Promise<number> {
  await sync()
  const port = String(Number(process.env.FLUTTER_PORT) || 3001)
  const app = Bun.spawn(["flutter", "run", "-d", "web-server", "--web-port", port], { cwd: join(ROOT, APP), stdin: "pipe", stdout: "inherit", stderr: "inherit" })

  // flutter outlives this script unless it's told to stop
  for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"] as const) process.on(signal, () => app.kill())

  // a font only loads at startup (see main.dart), so a font file's save restarts the app rather than reloading it
  let timer: Timer | undefined, stale = false, restart = false
  const reload = (tokens: boolean, fonts = false) => {
    stale ||= tokens
    restart ||= fonts
    clearTimeout(timer)
    timer = setTimeout(async () => {
      // cleared before the sync, so a save that lands during it is synced by the next timer
      const dirty = stale, key = restart ? "R" : "r"
      stale = restart = false
      if (dirty) await sync()
      try {
        app.stdin.write(key)
        app.stdin.flush()
      } catch {}
    }, 100)
  }
  try {
    watch(DIR, { recursive: true }, (_, file) => reload(true, file === FONTS || !!file?.startsWith(`${FONTS}/`)))
    // the generated dart is sync()'s own write: the reload that follows it covers it
    for (const dir of SOURCES) watch(join(ROOT, dir), { recursive: true }, (_, file) => file?.endsWith(".dart") && !file.endsWith(".g.dart") && reload(false))
  } catch (e) {
    console.error(`can't watch for changes: ${e}`)
  }
  return app.exited
}

process.exitCode = await serve().catch(e => (console.error(`can't start the flutter preview (is flutter installed?): ${e}`), 1))
