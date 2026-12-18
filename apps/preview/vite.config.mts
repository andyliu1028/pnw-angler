import { defineConfig } from 'vite'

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
