import { existsSync } from 'node:fs'
import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { Hono } from 'hono'
import { compress } from 'hono/compress'
import type { ApiError } from '../shared/contract.js'
import { createForecastRoute } from './routes/forecast.js'

// Locally the API key comes from .env; variables that are already set take precedence
if (existsSync('.env')) process.loadEnvFile('.env')

export const app = new Hono()

app.use(compress())

app.get('/api/health', (c) => c.json({ status: 'ok' }))
app.route('/api/forecast', createForecastRoute())

// Keep this after the API routes and before the SPA fallback, which would answer with index.html
app.all('/api/*', (c) =>
  c.json({ error: { code: 'NOT_FOUND', message: 'Unknown API route.' } } satisfies ApiError, 404),
)

// In development Vite serves the frontend and Hono only serves /api
if (process.env.NODE_ENV === 'production') {
  // Vite puts a content hash in these file names, so a changed file always gets a new URL
  app.use(
    '/assets/*',
    serveStatic({
      root: './dist',
      onFound: (_path, c) => c.header('Cache-Control', 'public, max-age=31536000, immutable'),
    }),
  )
  app.use(serveStatic({ root: './dist' }))
  // SPA fallback: any GET that matched no route or file gets index.html
  app.get('*', serveStatic({ path: './dist/index.html' }))
}

const port = Number(process.env.PORT) || 8787

serve({ fetch: app.fetch, port }, (info) => {
  console.log(`Server listening on port ${info.port}`)
})
