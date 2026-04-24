import { Router, Request, Response } from 'express'
import { orchestratorService } from '../services/AgentOrchestrator'
import { monitorService } from '../services/MonitoringService'
import { Region } from '../types/compliance'

const router = Router()

/**
 * POST /api/analyze
 * Runs the full compliance analysis pipeline.
 * Replaces the old Next.js API route at /api/analyze.
 */
router.post('/analyze', async (req: Request, res: Response) => {
  try {
    const { productName, description, features, regions, anonymize } = req.body

    if (!productName || !description) {
      return res.status(400).json({ success: false, error: 'productName and description are required' })
    }

    // 1. Feature Extraction Agent
    const extractedFeatures = await orchestratorService.extractFeatures(productName, description, features || '')

    // 2. Legal Retrieval Agent (now reads from SQL database)
    const applicableLaws = await orchestratorService.retrieveApplicableLaws(extractedFeatures, (regions || []) as Region[])

    // 3. Compliance Evaluation Agent
    const initialViolations = await orchestratorService.evaluateCompliance(extractedFeatures, applicableLaws)

    // 4. Critic Validation Agent
    const { validated, confidenceScore } = await orchestratorService.validateViolations(initialViolations)

    // 5. Judge Report Agent
    const finalReport = await orchestratorService.generateFinalReport(
      extractedFeatures,
      regions || [],
      validated,
      confidenceScore,
      anonymize || false
    )

    // Save report to database
    monitorService.saveReport(finalReport.productName, finalReport)

    return res.json({
      success: true,
      data: finalReport,
    })

  } catch (error: unknown) {
    console.error('[API] Analysis error:', error)
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})

/**
 * GET /api/history/:productName
 * Retrieves compliance history for a product.
 */
router.get('/history/:productName', (req: Request, res: Response) => {
  try {
    const history = monitorService.getProductHistory(req.params.productName as string)
    return res.json({ success: true, data: history })
  } catch (error: unknown) {
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})

/**
 * GET /api/laws
 * Retrieves all laws from the database.
 */
router.get('/laws', (_req: Request, res: Response) => {
  try {
    const { knowledgeBaseService } = require('../services/LegalKnowledgeBase')
    const laws = knowledgeBaseService.getAllLaws()
    return res.json({ success: true, data: laws })
  } catch (error: unknown) {
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})

export default router
