import http from 'node:http'
import { relative } from 'node:path'
import { createServer } from 'vite'
import { htmlShell } from '../render/template'
import { CLIENT_ENTRY, clientEntrySource, posix, presentAlias } from './paths'
import { fsAllow, renderDeckViaVite } from './render'

export interface DevOptions {
  deckPath: string
  port: number
}

export async function dev({ deckPath, port }: DevOptions): Promise<void> {
  const server = await createServer({
    configFile: false,
    root: process.cwd(),
    logLevel: 'warn',
    appType: 'custom',
    esbuild: { jsx: 'automatic', jsxImportSource: '@5cover/lectern' },
    resolve: { alias: presentAlias() },
    // The deck HTML is generated on demand, so Vite cannot discover this entry from disk.
    optimizeDeps: { entries: [posix(relative(process.cwd(), CLIENT_ENTRY))] },
    server: { middlewareMode: true, fs: { allow: fsAllow(deckPath) } },
  })

  async function renderPage(url: string): Promise<string> {
    const { meta, profile, slidesHtml } = await renderDeckViaVite(server, deckPath)
    const clientTag = `<script type="module">${clientEntrySource(profile)}</script>`
    const html = htmlShell({ meta, slidesHtml, bodyScripts: clientTag, headTags: '' })
    return server.transformIndexHtml(url, html)
  }

  const httpServer = http.createServer((req, res) => {
    server.middlewares(req, res, async () => {
      try {
        const html = await renderPage(req.url ?? '/')
        res.statusCode = 200
        res.setHeader('content-type', 'text/html; charset=utf-8')
        res.end(html)
      } catch (err) {
        server.ssrFixStacktrace(err as Error)
        res.statusCode = 500
        res.setHeader('content-type', 'text/plain; charset=utf-8')
        res.end(`lectern dev error:\n\n${(err as Error).stack ?? String(err)}`)
      }
    })
  })

  // reveal owns the DOM, so any source change triggers a full page reload.
  server.watcher.on('change', () => {
    server.moduleGraph.invalidateAll()
    server.ws.send({ type: 'full-reload' })
  })

  await new Promise<void>(res => httpServer.listen(port, res))
  const url = `http://localhost:${port}/`
  // eslint-disable-next-line no-console
  console.log(
    `\n  lectern dev server running\n  ➜  ${url}\n  Editing ${deckPath} reloads automatically. Ctrl+C to stop.\n`
  )
}
