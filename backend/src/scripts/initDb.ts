/**
 * Database initialization script.
 * Run with: npm run db:init
 * 
 * This will create the MySQL database, run the schema,
 * and seed it with initial data.
 */
import { initDb, closeDb, getDb } from '../database/connection'
import mysql from 'mysql2/promise'
import fs from 'fs'
import path from 'path'
import { generateEnterpriseSeed } from './generateEnterpriseSeed'

async function main() {
  console.log('Initializing Aegis Compliance MySQL database...')
  
  // Create FORCE_RESET to ensure a complete schema rebuild
  const resetFile = path.join(process.cwd(), 'FORCE_RESET');
  fs.writeFileSync(resetFile, 'force rebuild');
  
  await initDb()
  const pool = getDb()

  await generateEnterpriseSeed();

  // Verify the data
  const [productRows] = await pool.query<mysql.RowDataPacket[]>('SELECT COUNT(*) as count FROM Product')
  const [userRows] = await pool.query<mysql.RowDataPacket[]>('SELECT COUNT(*) as count FROM Users')
  
  console.log(`✓ Products loaded: ${productRows[0].count}`)
  console.log(`✓ Users loaded: ${userRows[0].count}`)
  console.log('Database initialization complete.')

  await closeDb()
}

main().catch(async err => {
  console.error('Failed to initialize database:', err)
  process.exit(1)
})
