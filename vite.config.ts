import react from '@vitejs/plugin-react'
import { configDefaults, defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      // The demo host page and the widget page it embeds
      input: ['index.html', 'widget.html'],
    },
  },
  server: {
    proxy: {
      '/api': 'http://localhost:8787',
    },
  },
  test: {
    // The server build also compiles the test files; only run the sources. Playwright runs e2e/
    exclude: [...configDefaults.exclude, 'dist-server/**', 'e2e/**'],
  },
})
