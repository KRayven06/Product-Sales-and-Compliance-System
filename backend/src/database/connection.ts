/* eslint-disable @typescript-eslint/no-var-requires */
import path from 'path'
import fs from 'fs'

const DB_PATH = path.join(__dirname, '..', '..', 'complyai.db')
const SCHEMA_PATH = path.join(__dirname, '..', '..', 'database', 'schema.sql')
const SEED_PATH = path.join(__dirname, '..', '..', 'database', 'seed.sql')

// sql.js types
interface QueryExecResult {
  columns: string[]
  values: any[][]
}

interface SqlDatabase {
  run(sql: string, params?: any[]): SqlDatabase
  exec(sql: string, params?: any[]): QueryExecResult[]
  export(): Uint8Array
  close(): void
}

let db: SqlDatabase | null = null

/**
 * Initialize and return the SQLite database connection using sql.js.
 * Runs schema.sql and seed.sql on first creation.
 */
export async function initDb(): Promise<SqlDatabase> {
  if (db) return db

  // Dynamic require to avoid TypeScript declaration issues
  const initSqlJs = require('sql.js')
  const SQL = await initSqlJs()

  const isExisting = fs.existsSync(DB_PATH)

  if (isExisting) {
    const fileBuffer = fs.readFileSync(DB_PATH)
    db = new SQL.Database(fileBuffer) as SqlDatabase
  } else {
    db = new SQL.Database() as SqlDatabase
  }

  // Enable foreign keys
  db.run('PRAGMA foreign_keys = ON')

  // Always run schema (IF NOT EXISTS is safe)
  const schema = fs.readFileSync(SCHEMA_PATH, 'utf-8')
  // sql.js exec() can handle multiple statements
  db.run(schema)

  if (!isExisting) {
    const seed = fs.readFileSync(SEED_PATH, 'utf-8')
    db.run(seed)
    saveDb()
    console.log('[DB] Database created and seeded successfully.')
  } else {
    // Check if laws table is empty and seed if needed
    const result = db.exec('SELECT COUNT(*) as cnt FROM laws')
    const count = result.length > 0 ? (result[0].values[0][0] as number) : 0
    if (count === 0) {
      const seed = fs.readFileSync(SEED_PATH, 'utf-8')
      db.run(seed)
      saveDb()
      console.log('[DB] Empty database detected — seeded with initial data.')
    }
  }

  return db
}

/**
 * Get the current database instance (must call initDb first).
 */
export function getDb(): SqlDatabase {
  if (!db) throw new Error('Database not initialized. Call initDb() first.')
  return db
}

/**
 * Persist the in-memory database to disk.
 */
export function saveDb(): void {
  if (!db) return
  const data = db.export()
  const buffer = Buffer.from(data)
  fs.writeFileSync(DB_PATH, buffer)
}

/**
 * Close the database connection gracefully.
 */
export function closeDb(): void {
  if (db) {
    saveDb()
    db.close()
    db = null
    console.log('[DB] Connection closed.')
  }
}

export type { SqlDatabase, QueryExecResult }
