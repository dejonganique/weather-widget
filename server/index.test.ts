import { afterEach, expect, test, vi } from 'vitest'

// Importing index.ts starts the server; replace serve() so no port is opened
vi.mock('@hono/node-server', () => ({ serve: vi.fn() }))

afterEach(() => {
  vi.unstubAllEnvs()
})

test('answers unknown API routes with a JSON 404 instead of the SPA fallback', async () => {
  // The SPA fallback is only registered in production
  vi.stubEnv('NODE_ENV', 'production')
  const { app } = await import('./index.js')

  const response = await app.request('/api/does-not-exist')

  expect(response.status).toBe(404)
  expect(await response.json()).toMatchObject({ error: { code: 'NOT_FOUND' } })
})
