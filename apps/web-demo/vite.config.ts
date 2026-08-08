import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  base: '/pnw-angler/',
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
  },
});
