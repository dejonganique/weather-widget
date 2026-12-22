import { existsSync } from 'node:fs'
import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { Hono } from 'hono'
import { createForecastRoute } from './routes/forecast.js'

// Locally the API key comes from .env; variables that are already set take precedence
if (existsSync('.env')) process.loadEnvFile('.env')

const app = new Hono()

app.get('/api/health', (c) => c.json({ status: 'ok' }))
app.route('/api/forecast', createForecastRoute())

// In development Vite serves the frontend and Hono only serves /api
if (process.env.NODE_ENV === 'production') {
  app.use(serveStatic({ root: './dist' }))
  // SPA fallback: any GET that matched no route or file gets index.html
  app.get('*', serveStatic({ path: './dist/index.html' }))
}

const port = Number(process.env.PORT) || 8787

serve({ fetch: app.fetch, port }, (info) => {
  console.log(`Server listening on port ${info.port}`)
})
