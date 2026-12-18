import { readFileSync } from 'node:fs'
import { defineConfig, type Connect, type Plugin } from 'vite'

function mapFixtures(stable: boolean): Plugin {
  const serveFixtures: Connect.NextHandleFunction = (request, response, next) => {
    const path = request.url?.split('?')[0]
    const previewSnapshot = !stable && path === '/api/v1/preview-snapshot.json'
    if (request.method !== 'GET' || (!previewSnapshot && path !== '/api/v1/marine-boundaries.json')) {
      return next()
    }
    const data = previewSnapshot
      ? import('../api/snapshot').then(({ createSnapshot }) => JSON.stringify(createSnapshot()))
      : Promise.resolve().then(() => readFileSync(new URL('./marine-boundaries.json', import.meta.url), 'utf8'))
    data.then(body => {
      response.setHeader('Content-Type', 'application/json')
      response.setHeader('Cache-Control', 'no-store')
      response.end(body)
    }).catch(next)
  }
  return {
    name: 'pnw-map-data-fixtures',
    configureServer(server) {
      server.middlewares.use(serveFixtures)
    },
    configurePreviewServer(server) {
      if (process.env.PNW_PREVIEW_TEST_FIXTURES === 'true') server.middlewares.use(serveFixtures)
    },
  }
}

export default defineConfig(({ command, isPreview }) => {
  const channel = process.env.RELEASE_CHANNEL ?? 'preview'
  if (!['preview', 'stable'].includes(channel)) throw Error('Invalid RELEASE_CHANNEL')
  const stable = channel === 'stable'
  const fishIdDev = !stable && command === 'serve' && !isPreview && process.env.VITE_FISH_ID_PREVIEW === 'true'
  const hostedFishId = !stable && isPreview && process.env.PNW_PREVIEW_HOSTED_FISH_ID === 'true'
  const origin = process.env.VITE_API_BASE_URL?.trim() ?? ''
  if (origin) {
    const url = new URL(origin)
    if (!['https:', 'http:'].includes(url.protocol) || (stable && url.protocol !== 'https:') ||
        url.origin !== origin.replace(/\/$/, '')) {
      throw Error('Expected an API origin without credentials, path, query or fragment')
    }
  }
  return {
    base: stable ? '/' : '/preview/',
    plugins: [mapFixtures(stable)],
    define: {
      __API_ORIGIN__: JSON.stringify(origin),
      __STABLE__: JSON.stringify(stable),
      __FISH_ID_DEV__: JSON.stringify(fishIdDev),
    },
    preview: hostedFishId ? {
      proxy: {
        '^/api/v1/fish-identification(?:/availability)?(?:\\?|$)': {
          target: 'https://pnw-angler.129-146-236-197.sslip.io',
          changeOrigin: true,
          configure(proxy) {
            proxy.on('proxyReq', request => request.removeHeader('cookie'))
          },
        },
      },
    } : undefined,
    server: fishIdDev ? {
      proxy: {
        '^/api/v1/fish-identification(?:\\?|$)': {
          target: 'http://127.0.0.1:8787',
          configure(proxy) {
            proxy.on('proxyReq', (upstream, _incoming, downstream) => {
              // Vite's proxy detects interrupted uploads. Also handle disconnects after upload.
              const onClose = () => {
                if (!downstream.writableEnded) upstream.destroy()
              }
              if (downstream.destroyed) {
                onClose()
                return
              }
              downstream.once('close', onClose)
              upstream.once('close', () => downstream.off('close', onClose))
            })
          },
        },
      },
    } : undefined,
  }
})
