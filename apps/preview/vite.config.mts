import { defineConfig, type Plugin } from 'vite'

// Keep MSW and the fixture generator in Node. The browser receives ordinary
// JSON responses through the same fetch/validation boundary as staging.
async function demoFiles(): Promise<Plugin> {
  const { fixtures } = await import('../../packages/mock-api/index')
  const { areas, species, alerts, regulations } = fixtures('2026-12-16')
  const files = new Map<string, string>()
  const add = (name: string, data: unknown) => files.set('fixtures/' + name + '.json', JSON.stringify(data))
  add('areas', areas)
  add('species', species)
  add('alerts', alerts)
  for (const rules of regulations) add('areas/' + rules.areaId + '/regulations', rules)
  return {
    name: 'preview-json',
    generateBundle() {
      for (const [fileName, source] of files) this.emitFile({ type: 'asset', fileName, source })
    },
    configureServer(server) {
      server.middlewares.use('/preview/', (req, res, next) => {
        const file = files.get(req.url?.slice(1) ?? '')
        if (file === undefined) return next()
        res.setHeader('Content-Type', 'application/json')
        res.end(file)
      })
    },
  }
}

export default defineConfig(async () => {
  const channel = process.env.RELEASE_CHANNEL ?? 'preview'
  if (!['preview', 'stable'].includes(channel)) throw Error('Invalid RELEASE_CHANNEL')
  const stable = channel === 'stable'
  const origin = process.env.VITE_API_BASE_URL?.trim() ?? ''
  if (stable && !origin) throw Error('Stable requires an HTTPS VITE_API_BASE_URL')
  if (origin) {
    const url = new URL(origin)
    if (!['https:', 'http:'].includes(url.protocol) || (stable && url.protocol !== 'https:') ||
        url.origin !== origin.replace(/\/$/, '')) {
      throw Error('Expected an API origin without credentials, path, query or fragment')
    }
  }
  return {
    base: stable ? '/' : '/preview/',
    plugins: origin ? [] : [await demoFiles()],
    define: {
      __API_ORIGIN__: JSON.stringify(origin),
      __STABLE__: JSON.stringify(stable),
    },
  }
})
