/**
 * Express app configuration.
 * Responsibilities:
 *  - Base routes (/, /health)
 *  - Auto-mount all routers in src/routes/auto/*.route.js
 *  - Global error handler (consistent JSON for errors)
 */
import express from 'express'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { errorHandler } from './utils/errorHandler.js'
import { authenticate } from './middleware/auth.js'
import studentrouter from './routes/auto/student.route.js'
import interviewsRouter from './routes/auto/interviews.route.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const app = express()

app.use(express.json())
// Reads the optional Bearer token (req.user); route guards decide what requires it
app.use(authenticate)

// Simple root + health endpoints
app.get('/api', (_req, res) => res.json({ ok: true, message: 'Hello from CI/CD demo 👋' }))
app.get('/health', (_req, res) => res.status(200).send('OK'))

// Auto-mount all routers placed under src/routes/auto
// (import() instead of require() so that Vitest can measure their coverage)
const autoDir = path.join(__dirname, 'routes', 'auto')
if (fs.existsSync(autoDir)) {
  // These routers are mounted manually below with their own prefix
  const manual = ['student.route.js', 'interviews.route.js']
  const files = fs.readdirSync(autoDir).filter(f => f.endsWith('.route.js') && !manual.includes(f))
  for (const f of files) {
    if (f === 'student.route.js') continue
    const mod = await import(new URL(`./routes/auto/${f}`, import.meta.url).href)
    const router = mod.default || mod
    if (router) app.use('/', router)
  }
}
// Routers with their own prefix
app.use('/api/students', studentrouter)
app.use('/api/interviews', interviewsRouter)

// Global error middleware last
app.use(errorHandler)

export default app
