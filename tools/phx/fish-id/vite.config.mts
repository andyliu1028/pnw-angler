import { defineConfig } from 'vite';

export default defineConfig({
  publicDir: false,
  ssr: { noExternal: true },
  build: {
    ssr: 'apps/api/start-fish-id.ts',
    target: 'node22',
    outDir: 'apps/api/dist/fish-id',
    rollupOptions: {
      output: { entryFileNames: 'server.mjs', inlineDynamicImports: true },
    },
  },
});
