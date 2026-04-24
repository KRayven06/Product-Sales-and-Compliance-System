import { Router, Request, Response } from 'express'
import { getDb } from '../database/connection'
import mysql from 'mysql2/promise'

const router = Router()

/**
 * 1. GET /api/regions
 * Fetch all regions
 */
router.get('/regions', async (_req: Request, res: Response) => {
  try {
    const pool = getDb()
    const [rows] = await pool.query('SELECT * FROM Region ORDER BY region_name ASC')
    return res.json({ success: true, data: rows })
  } catch (error: unknown) {
    console.error('[API] Error fetching regions:', error)
    return res.status(500).json({ success: false, error: 'Internal Server Error' })
  }
})

/**
 * 2. GET /api/products
 * Fetch products with region info using JOIN, GROUP BY, and a SUBQUERY.
 */
router.get('/products', async (_req: Request, res: Response) => {
  try {
    const pool = getDb()
    const [rows] = await pool.query(`
      SELECT 
          p.product_id, 
          p.product_name, 
          p.description, 
          p.price,
          p.created_at,
          (SELECT COUNT(*) FROM Sale_Product sp WHERE sp.product_id = p.product_id) as times_sold,
          GROUP_CONCAT(DISTINCT r.region_name SEPARATOR ', ') as applicable_regions
      FROM Product p
      LEFT JOIN Compliance_Detail cd ON p.product_id = cd.product_id
      LEFT JOIN Compliance_Regulation cr ON cd.regulation_id = cr.regulation_id
      LEFT JOIN Region r ON cr.region_id = r.region_id
      GROUP BY p.product_id
      ORDER BY p.created_at DESC
    `)
    return res.json({ success: true, data: rows })
  } catch (error: unknown) {
    console.error('[API] Error fetching products:', error)
    return res.status(500).json({ success: false, error: 'Internal Server Error' })
  }
})

/**
 * 3. POST /api/product
 * Insert new product and map compliance regulations
 */
router.post('/product', async (req: Request, res: Response) => {
  const pool = getDb()
  const connection = await pool.getConnection()
  try {
    const { productName, description, price, regionId } = req.body

    if (!productName || price === undefined || price < 0) {
      return res.status(400).json({ success: false, error: 'Invalid product details. Price must be >= 0.' })
    }

    await connection.beginTransaction()

    // Insert product
    const [result] = await connection.query<mysql.ResultSetHeader>(
      'INSERT INTO Product (product_name, description, price) VALUES (?, ?, ?)',
      [productName, description, price]
    )
    const productId = result.insertId

    // 1. Fetch applicable regulations (purely DB driven)
    let regQuery = 'SELECT regulation_id FROM Compliance_Regulation'
    let regParams: any[] = []
    if (regionId) {
      regQuery += ' WHERE region_id = ?'
      regParams.push(regionId)
    }

    const [regulations] = await connection.query<mysql.RowDataPacket[]>(regQuery, regParams)

    // Insert baseline compliance checks (defaults to PENDING in schema)
    for (const reg of regulations) {
      await connection.query(
        'INSERT INTO Compliance_Detail (product_id, regulation_id) VALUES (?, ?)',
        [productId, reg.regulation_id]
      )
    }

    await connection.commit()

    // 2 & 3. Check compliance status from Compliance_Detail and return details
    const [complianceChecks] = await pool.query<mysql.RowDataPacket[]>(`
      SELECT 
          cd.status as compliance_status, 
          cr.regulation_name, 
          cr.description
      FROM Compliance_Detail cd
      JOIN Compliance_Regulation cr ON cd.regulation_id = cr.regulation_id
      WHERE cd.product_id = ?
    `, [productId])

    return res.json({ 
      success: true, 
      data: { 
        productId, 
        message: 'Product created successfully',
        compliance_checks: complianceChecks
      } 
    })
  } catch (error: unknown) {
    await connection.rollback()
    console.error('[API] Error creating product:', error)
    return res.status(500).json({ success: false, error: error instanceof Error ? error.message : 'Unknown error' })
  } finally {
    connection.release()
  }
})

/**
 * 3.5 GET /api/compliant-products
 * Demonstrates querying from the custom MySQL VIEW 'compliant_products'
 */
router.get('/compliant-products', async (_req: Request, res: Response) => {
  try {
    const pool = getDb()
    const [rows] = await pool.query('SELECT product_name FROM compliant_products')
    return res.json({ success: true, data: rows })
  } catch (error: unknown) {
    console.error('[API] Error fetching compliant products view:', error)
    return res.status(500).json({ success: false, error: 'Internal Server Error' })
  }
})

/**
 * 4. GET /api/sales
 * Fetch sales with product details using multiple JOINs and GROUP BY.
 */
router.get('/sales', async (_req: Request, res: Response) => {
  try {
    const pool = getDb()
    const [rows] = await pool.query(`
      SELECT 
          s.sale_id,
          s.total_amount,
          s.sale_date,
          u.username as buyer_name,
          r.region_name as sale_region,
          GROUP_CONCAT(CONCAT(p.product_name, ' (x', sp.quantity, ')') SEPARATOR ', ') as products_sold
      FROM Sale s
      JOIN Users u ON s.user_id = u.user_id
      JOIN Region r ON s.region_id = r.region_id
      JOIN Sale_Product sp ON s.sale_id = sp.sale_id
      JOIN Product p ON sp.product_id = p.product_id
      GROUP BY s.sale_id, s.total_amount, s.sale_date, u.username, r.region_name
      ORDER BY s.sale_date DESC
    `)
    return res.json({ success: true, data: rows })
  } catch (error: unknown) {
    console.error('[API] Error fetching sales:', error)
    return res.status(500).json({ success: false, error: 'Internal Server Error' })
  }
})

/**
 * 5. GET /api/compliance
 * Fetch compliance details by joining Product, Compliance_Detail, and Compliance_Regulation.
 */
router.get('/compliance', async (_req: Request, res: Response) => {
  try {
    const pool = getDb()
    const [rows] = await pool.query(`
      SELECT 
          cd.compliance_id,
          p.product_name,
          cr.regulation_name,
          cd.status,
          cd.check_date,
          cd.notes
      FROM Compliance_Detail cd
      JOIN Product p ON cd.product_id = p.product_id
      JOIN Compliance_Regulation cr ON cd.regulation_id = cr.regulation_id
      ORDER BY cd.check_date DESC
    `)
    return res.json({ success: true, data: rows })
  } catch (error: unknown) {
    console.error('[API] Error fetching compliance details:', error)
    return res.status(500).json({ success: false, error: 'Internal Server Error' })
  }
})

/**
 * 6. POST /api/sale
 * Insert sale and sale_product mapping using a database transaction.
 */
router.post('/sale', async (req: Request, res: Response) => {
  const pool = getDb()
  const connection = await pool.getConnection()
  
  try {
    const { userId, regionId, totalAmount, items } = req.body

    if (!userId || !regionId || !totalAmount || totalAmount <= 0 || !items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, error: 'Invalid sale data provided.' })
    }

    await connection.beginTransaction()

    // Insert Sale
    const [saleResult] = await connection.query<mysql.ResultSetHeader>(
      'INSERT INTO Sale (user_id, total_amount, region_id) VALUES (?, ?, ?)',
      [userId, totalAmount, regionId]
    )
    const saleId = saleResult.insertId

    // Insert each Sale_Product
    for (const item of items) {
      if (item.quantity <= 0 || item.unitPrice < 0) {
        throw new Error('Quantity must be > 0 and unit price >= 0')
      }
      
      await connection.query(
        'INSERT INTO Sale_Product (sale_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)',
        [saleId, item.productId, item.quantity, item.unitPrice]
      )
    }

    await connection.commit()
    return res.json({ success: true, data: { saleId, message: 'Sale recorded successfully' } })

  } catch (error: unknown) {
    await connection.rollback()
    console.error('[API] Error recording sale:', error)
    return res.status(500).json({ success: false, error: error instanceof Error ? error.message : 'Unknown error' })
  } finally {
    connection.release()
  }
})

/**
 * 7. GET /api/audit-log
 * Fetch audit logs from triggers.
 */
router.get('/audit-log', async (_req: Request, res: Response) => {
  try {
    const pool = getDb()
    const [rows] = await pool.query('SELECT * FROM Audit_Log ORDER BY action_timestamp DESC')
    return res.json({ success: true, data: rows })
  } catch (error: unknown) {
    console.error('[API] Error fetching audit logs:', error)
    return res.status(500).json({ success: false, error: 'Internal Server Error' })
  }
})

/**
 * 8. POST /api/test-transaction
 * Demonstrates advanced transaction handling (BEGIN, SAVEPOINT, ROLLBACK)
 */
router.post('/test-transaction', async (_req: Request, res: Response) => {
  const pool = getDb()
  const connection = await pool.getConnection()
  try {
    await connection.beginTransaction()

    // 1. Insert an initial valid record
    await connection.query(
      'INSERT INTO Product (product_name, description, price) VALUES (?, ?, ?)',
      ['Valid Transacted Product', 'This will remain in DB', 10.0]
    )

    // 2. Create a savepoint
    await connection.query('SAVEPOINT before_risky_insert')

    // 3. Insert a record we intend to roll back
    await connection.query(
      'INSERT INTO Product (product_name, description, price) VALUES (?, ?, ?)',
      ['Risky Rolled Back Product', 'This will be reversed', 20.0]
    )

    // 4. Rollback to the savepoint
    await connection.query('ROLLBACK TO SAVEPOINT before_risky_insert')

    // 5. Commit the transaction (only the first insert will persist)
    await connection.commit()

    return res.json({ 
      success: true, 
      message: 'DBMS Evaluation: Transaction completed successfully. Valid product was COMMITTED, risky product was ROLLED BACK to SAVEPOINT.' 
    })
  } catch (error: unknown) {
    await connection.rollback()
    console.error('[API] Error in test-transaction:', error)
    return res.status(500).json({ success: false, error: 'Transaction failed and fully rolled back.' })
  } finally {
    connection.release()
  }
})

export default router
