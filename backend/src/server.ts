import express from 'express'
import cors from 'cors'
import { initDb, closeDb } from './database/connection'
import fs from 'fs'
import apiRoutes from './routes/api'
import { errorHandler } from './middlewares/errorHandler'

// TRIGGER RESTART
console.log("RESTARTING SERVER TO FIX DB SCHEMA FOREIGN KEY CHECKS!!! (Triggered)");
console.log('[Server] Booting up...');

const app = express()
const PORT = process.env.PORT || 4000

// Middleware
const allowedOrigins = ['http://localhost:3000', 'http://127.0.0.1:3000'];
if (process.env.FRONTEND_URL) {
  allowedOrigins.push(process.env.FRONTEND_URL);
}

app.use(cors({
  origin: allowedOrigins,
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
  res.json({ message: 'Aegis Compliance Backend is running smoothly', docs: '/api' })
})

// Error Handler Middleware
app.use(errorHandler);

// Initialize database then start server
async function start() {
  try {
    await initDb()
    const pool = require('./database/connection').getDb();
    const [sales] = await pool.query('SELECT COUNT(*) as c FROM Sale');
    const [products] = await pool.query('SELECT COUNT(*) as c FROM Product');
    console.log(`[Server] Database initialized. Found ${sales[0].c} Sales and ${products[0].c} Products in database!`);
  } catch (e: any) {
    fs.appendFileSync('error_log.txt', `\n[${new Date().toISOString()}] initDb FAILED: ${e.stack}\n`);
    throw e;
  }

  const server = app.listen(PORT as number, '0.0.0.0', () => {
    console.log(`[Server] Aegis Compliance Backend running on http://0.0.0.0:${PORT}`)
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

 
 
// Trigger Restart 4
console.log("Reloading to trigger FORCE_RESET for Guest Products Fix");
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
