import mysql from 'mysql2/promise';
import * as dotenv from 'dotenv';
dotenv.config();

async function run() {
  try {
    const pool = mysql.createPool({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || 'password',
      database: process.env.DB_NAME || 'complyai_db',
    });
    
    console.log("Checking DB version...");
    const [version] = await pool.query('SELECT VERSION() as v');
    console.log(version);

    console.log("Testing query...");
    const [rows] = await pool.query(`
      SELECT 
        p.product_id, p.product_name, p.description, p.category, p.price, p.region_id, p.created_at,
        r.region_name as applicable_regions,
        COALESCE(ah.rules_evaluated, 0) as rule_count,
        COALESCE(ah.violations_found, 0) as violations_count,
        COALESCE(cr.status, 'PENDING') as compliance_status,
        1 as severity_level
      FROM Product p
      LEFT JOIN Region r ON p.region_id = r.region_id
      LEFT JOIN (
        SELECT product_id, status, 
               ROW_NUMBER() OVER (PARTITION BY product_id ORDER BY timestamp DESC) as rn
        FROM Compliance_Report
      ) cr ON p.product_id = cr.product_id AND cr.rn = 1
      LEFT JOIN (
        SELECT product_id, rules_evaluated, violations_found,
               ROW_NUMBER() OVER (PARTITION BY product_id ORDER BY timestamp DESC) as rn
        FROM Analysis_History
      ) ah ON p.product_id = ah.product_id AND ah.rn = 1
    `);
    console.log("Query successful, got rows:", (rows as any[]).length);
    process.exit(0);
  } catch (e) {
    console.error(e);
    process.exit(1);
  }
}
run();
