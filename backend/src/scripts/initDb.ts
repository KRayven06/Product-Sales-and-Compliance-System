/**
 * Database initialization script.
 * Run with: npm run db:init
 * 
 * This will create the SQLite database file, run the schema,
 * and seed it with initial law data.
 */
import { initDb, closeDb, getDb } from '../database/connection'

async function main() {
  console.log('Initializing ComplyAI database...')
  await initDb()
  const db = getDb()

  // Verify the data
  const lawResult = db.exec('SELECT COUNT(*) FROM laws')
  const lawCount = lawResult.length > 0 ? lawResult[0].values[0][0] : 0

  const triggerResult = db.exec('SELECT COUNT(*) FROM law_triggers')
  const triggerCount = triggerResult.length > 0 ? triggerResult[0].values[0][0] : 0

  console.log(`✓ Laws loaded: ${lawCount}`)
  console.log(`✓ Triggers loaded: ${triggerCount}`)
  console.log('Database initialization complete.')

  closeDb()
}

main().catch(err => {
  console.error('Failed to initialize database:', err)
  process.exit(1)
})
