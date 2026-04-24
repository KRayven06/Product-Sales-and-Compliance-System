import { getDb, saveDb } from '../database/connection'
import { Law, Region } from '../types/compliance'

/**
 * Legal Knowledge Base Service
 * Reads laws from the SQL database instead of hardcoded arrays.
 */
export class LegalKnowledgeBase {

  /**
   * Retrieves laws from the database based on matched regions and feature triggers.
   */
  public retrieveApplicableLaws(regions: Region[], activeTriggers: string[]): Law[] {
    const db = getDb()

    if (regions.length === 0 || activeTriggers.length === 0) return []

    // Build parameterized query with sql.js
    const regionPlaceholders = regions.map(() => '?').join(', ')
    const triggerPlaceholders = activeTriggers.map(() => '?').join(', ')

    const includesGlobal = regions.includes('GLOBAL') ? 1 : 0

    const query = `
      SELECT DISTINCT l.id, l.name, l.article, l.description, l.requirement, l.region
      FROM laws l
      INNER JOIN law_triggers lt ON lt.law_id = l.id
      WHERE (l.region IN (${regionPlaceholders}) OR ? = 1)
        AND lt.trigger_key IN (${triggerPlaceholders})
    `

    const params = [...regions, includesGlobal, ...activeTriggers]
    const results = db.exec(query, params)

    if (results.length === 0) return []

    const rows = results[0]
    const laws: Law[] = []

    for (const values of rows.values) {
      const id = values[0] as string
      const name = values[1] as string
      const article = values[2] as string
      const description = values[3] as string
      const requirement = values[4] as string
      const region = values[5] as Region

      // Get triggers for this law
      const triggerResults = db.exec('SELECT trigger_key FROM law_triggers WHERE law_id = ?', [id])
      const triggers: string[] = triggerResults.length > 0
        ? triggerResults[0].values.map(v => v[0] as string)
        : []

      laws.push({ id, name, article, description, requirement, region, violationTriggers: triggers })
    }

    return laws
  }

  /**
   * Returns all laws from the database.
   */
  public getAllLaws(): Law[] {
    const db = getDb()
    const results = db.exec('SELECT id, name, article, description, requirement, region FROM laws')

    if (results.length === 0) return []

    return results[0].values.map(values => {
      const id = values[0] as string
      const triggerResults = db.exec('SELECT trigger_key FROM law_triggers WHERE law_id = ?', [id])
      const triggers = triggerResults.length > 0
        ? triggerResults[0].values.map(v => v[0] as string)
        : []

      return {
        id,
        name: values[1] as string,
        article: values[2] as string,
        description: values[3] as string,
        requirement: values[4] as string,
        region: values[5] as Region,
        violationTriggers: triggers
      }
    })
  }

  /**
   * Ingests a new law document into the database.
   */
  public ingestDocument(rawText: string, metadata: { name: string; region: Region }): Law {
    const db = getDb()
    const id = `custom-law-${Date.now()}`

    const newLaw: Law = {
      id,
      name: metadata.name,
      article: 'Custom Extracted Article',
      description: rawText.substring(0, 50) + '...',
      requirement: 'Dynamically generated requirement from parser output.',
      violationTriggers: ['collectsPersonalData'],
      region: metadata.region
    }

    db.run(
      'INSERT INTO laws (id, name, article, description, requirement, region) VALUES (?, ?, ?, ?, ?, ?)',
      [newLaw.id, newLaw.name, newLaw.article, newLaw.description, newLaw.requirement, newLaw.region]
    )

    db.run(
      'INSERT INTO law_triggers (law_id, trigger_key) VALUES (?, ?)',
      [newLaw.id, 'collectsPersonalData']
    )

    // Persist changes
    saveDb()

    return newLaw
  }
}

export const knowledgeBaseService = new LegalKnowledgeBase()
