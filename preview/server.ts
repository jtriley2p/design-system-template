// serves the preview & pushes design-system/ file contents (+ the components' css & the resolved icons) over sse on every change.
// the css goes over sse rather than through the bundler so it hot-swaps into the shadow roots. the components' tsx is in
// the page's import graph, so the bundler hot-reloads that.
import { watch } from "node:fs"
import { basename, join } from "node:path"
import index from "./index.html"
import { DIR, FONTS, LIB, OWN, readCss, readFiles, readFonts, ROOT } from "./files"
import { readIcons } from "./icons"

type Client = ReadableStreamDefaultController<Uint8Array>
const clients = new Set<Client>()
const enc = new TextEncoder()
const frame = async () => enc.encode(`data: ${JSON.stringify({ files: await readFiles(), css: await readCss(), fonts: await readFonts(), ...(await readIcons()) })}\n\n`)

let timer: Timer | undefined
const broadcast = () => {
  clearTimeout(timer)
  timer = setTimeout(async () => {
    const data = await frame()
    for (const c of clients)
      try {
        c.enqueue(data)
      } catch {
        clients.delete(c)
      }
  }, 30)
}

try {
  watch(DIR, { recursive: true }, broadcast)
  watch(join(ROOT, OWN), broadcast)
  watch(join(ROOT, LIB), (_, file) => file?.endsWith(".css") && broadcast())
} catch (e) {
  console.error(`can't watch for changes: ${e}`)
}

try {
  const server = Bun.serve({
    port: Number(process.env.PORT) || 3000,
    idleTimeout: 0, // sse streams stay open
    development: { hmr: true, console: true },
    routes: {
      "/": index,
      "/fonts/:file": async req => {
        const file = Bun.file(join(DIR, FONTS, basename(req.params.file)))
        return (await file.exists()) ? new Response(file) : new Response("no such font", { status: 404 })
      },
      "/events": () => {
        let client: Client
        const stream = new ReadableStream<Uint8Array>({
          async start(c) {
            clients.add((client = c))
            c.enqueue(await frame())
          },
          cancel: () => void clients.delete(client),
        })
        return new Response(stream, { headers: { "content-type": "text/event-stream", "cache-control": "no-cache" } })
      },
    },
  })
  console.log(`preview → ${server.url}`)
} catch (e) {
  console.error(`can't start preview (set PORT to use another port): ${e}`)
  process.exitCode = 1
}
