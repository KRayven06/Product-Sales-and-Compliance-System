import express from 'express'
import cors from 'cors'
import { initDb, closeDb } from './database/connection'
import apiRoutes from './routes/api'
import { errorHandler } from './middlewares/errorHandler'

console.log("RESTARTING SERVER TO FIX DB SCHEMA FOREIGN KEY CHECKS!");
console.log('[Server] Booting up...');

const app = express()
const PORT = process.env.PORT || 4000

// Middleware
app.use(cors({
  origin: ['http://localhost:3000', 'http://127.0.0.1:3000'],
  credentials: true
}))
app.use(express.json())

// API Routes
app.use('/api', apiRoutes)

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// Root route
app.get('/', (_req, res) => {
  res.json({ message: 'ComplyAI Backend is running smoothly', docs: '/api' })
})

// Error Handler Middleware
app.use(errorHandler);

// Initialize database then start server
async function start() {
  await initDb()
  console.log('[Server] Database initialized.')

  const server = app.listen(PORT, () => {
    console.log(`[Server] ComplyAI Backend running on http://localhost:${PORT}`)
  })

  // Graceful shutdown
  process.on('SIGINT', async () => {
    console.log('\n[Server] Shutting down...')
    await closeDb()
    server.close(() => {
      console.log('[Server] Closed.')
      process.exit(0)
    })
  })

  process.on('SIGTERM', async () => {
    await closeDb()
    server.close(() => process.exit(0))
  })
}

start().catch(err => {
  console.error('[Server] Failed to start:', err)
  process.exit(1)
})

export default app
