import mysql from 'mysql2/promise'
import fs from 'fs'
import path from 'path'
import dotenv from 'dotenv'

dotenv.config({ override: true })

// Default fallback configuration for local development
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'password',
  database: process.env.DB_NAME || 'aegis_compliance_db',
  port: parseInt(process.env.DB_PORT || '3306', 10),
  multipleStatements: true, // Needed for schema/seed execution
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
}

let pool: mysql.Pool | null = null

/**
 * Initialize the MySQL connection pool.
 */
export async function initDb(): Promise<mysql.Pool> {
  if (pool) return pool

  try {
    // We first connect without the database to ensure we can create it
    const initConnection = await mysql.createConnection({
      host: dbConfig.host,
      user: dbConfig.user,
      password: dbConfig.password,
      port: dbConfig.port,
      multipleStatements: true
    })

    // Create database if not exists
    await initConnection.query(`CREATE DATABASE IF NOT EXISTS ${dbConfig.database}`)
    await initConnection.query(`USE ${dbConfig.database}`)

    // Check if tables already exist to prevent wiping data on every server restart..
    const [tables] = await initConnection.query<mysql.RowDataPacket[]>("SHOW TABLES LIKE 'Region'")
    
    const resetFile = path.join(process.cwd(), 'FORCE_RESET');
    const forceReset = fs.existsSync(resetFile);
    
    if (tables.length === 0 || forceReset) {
      console.log("REBUILDING DATABASE SCHEMA AND SEED...");
      // Execute schema (creates DB and tables)
      const SCHEMA_PATH = path.join(__dirname, '..', '..', 'database', 'schema.sql')
      const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf-8')
      
      // mysql2 driver does not support the CLI 'DELIMITER' command, 
      // so we manually parse and execute triggers separately.
      const parts = schemaSql.split(/DELIMITER \/\//)
      
      // The first part is standard SQL
      if (parts[0].trim()) {
        fs.writeFileSync('initDb_debug.txt', 'BEFORE QUERY\n');
        await initConnection.query(parts[0])
        fs.appendFileSync('initDb_debug.txt', 'AFTER QUERY\n');
      }
      
      // The remaining parts are triggers ending with '//\nDELIMITER ;'
      for (let i = 1; i < parts.length; i++) {
        const triggerPart = parts[i].split(/DELIMITER ;/)[0].trim()
        const cleanTrigger = triggerPart.replace(/\/\/$/, '').trim()
        if (cleanTrigger) {
          // Need to ensure we are in the right database for triggers
          await initConnection.query(`USE ${dbConfig.database}`)
          await initConnection.query(cleanTrigger)
        }
      }
      
      console.log('[DB] Database, tables, and triggers newly ensured.')
    }

    // Execute seed if table Region is empty
    await initConnection.query(`USE ${dbConfig.database}`)
    const [rows] = await initConnection.query<mysql.RowDataPacket[]>('SELECT COUNT(*) as count FROM Region')
    if (rows[0].count === 0 || forceReset) {
      console.log("RUNNING DATABASE SEED...");
      const SEED_PATH = path.join(__dirname, '..', '..', 'database', 'seed.sql')
      const seedSql = fs.readFileSync(SEED_PATH, 'utf-8')
      await initConnection.query(seedSql)
      
      if (forceReset) {
        fs.unlinkSync(resetFile);
      }
      console.log('[DB] Initial data seeded successfully.')
    }

    await initConnection.end()

    // Now create the actual application pool bound to the database
    pool = mysql.createPool(dbConfig)
    console.log('[DB] MySQL connection pool established.')

    return pool
  } catch (error: any) {
    fs.writeFileSync('initDb_error.txt', error.stack || error.message);
    console.error('Error initializing database:')
    console.error('SQL Message:', error.sqlMessage)
    console.error('SQL Code:', error.code)
    throw error
  }
}

/**
 * Get the current database connection pool.
 */
export function getDb(): mysql.Pool {
  if (!pool) throw new Error('Database not initialized. Call initDb() first.')
  return pool
}

/**
 * Close the database connection pool gracefully.
 */
export async function closeDb(): Promise<void> {
  if (pool) {
    await pool.end()
    pool = null
    console.log('[DB] Connection pool closed.')
  }
}
