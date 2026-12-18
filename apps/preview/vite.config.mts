import { existsSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'
import catalog from '../api/fish-id-guide.json'
import { validate } from '../../packages/contracts'

function fishIdCatalog(): Plugin {
  return {
    name: 'fish-id-catalog',
    apply: 'build',
    generateBundle() {
      const entries = validate('fishIdGuideV3', catalog)
      for (const { salmonCard, rockfishProfile } of entries) {
        const paths = salmonCard
          ? ['body', 'jaw', 'tail'].map(part => `salmon/${salmonCard.assetId}-${part}.jpg`)
          : []
        if (rockfishProfile?.assetId) paths.push(`rockfish/${rockfishProfile.assetId}.jpg`)
        for (const path of paths) {
          if (!existsSync(new URL('./public/guide/' + path, import.meta.url))) {
            this.error('Missing Fish ID guide photo ' + path)
          }
        }
      }
      this.emitFile({ type: 'asset', fileName: 'guide-catalog.json', source: JSON.stringify(entries, null, 2) + '\n' })
    },
  }
}

export default defineConfig(({ command, isPreview }) => {
  const channel = process.env.RELEASE_CHANNEL ?? 'preview'
  if (!['preview', 'stable'].includes(channel)) throw Error('Invalid RELEASE_CHANNEL')
  const stable = channel === 'stable'
  const fishIdDev = !stable && command === 'serve' && !isPreview && process.env.VITE_FISH_ID_PREVIEW === 'true'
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
    plugins: stable ? [] : [fishIdCatalog()],
    define: {
      __API_ORIGIN__: JSON.stringify(origin),
      __STABLE__: JSON.stringify(stable),
      __FISH_ID_DEV__: JSON.stringify(fishIdDev),
    },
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
