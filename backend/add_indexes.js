const mysql = require('mysql2/promise');
require('dotenv').config();

async function main() {
  console.log('Adding performance indices to database...');
  const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'password',
    database: process.env.DB_NAME || 'aegis_compliance',
  });

  const indices = [
    "CREATE INDEX idx_cr_product_time ON Compliance_Report (product_id, timestamp);",
    "CREATE INDEX idx_cet_product_time ON COMPLIANCE_EVALUATION_TRACE (product_id, start_time);",
    "CREATE INDEX idx_sale_date ON Sale (sale_date);",
    "CREATE INDEX idx_sp_sale_id ON Sale_Product (sale_id);",
    "CREATE INDEX idx_sp_product_id ON Sale_Product (product_id);"
  ];

  for (const query of indices) {
    try {
      await pool.query(query);
      console.log(`Success: ${query}`);
    } catch (err) {
      if (err.code === 'ER_DUP_KEYNAME') {
        console.log(`Index already exists: ${query}`);
      } else {
        console.error(`Error executing ${query}:`, err.message);
      }
    }
  }

  console.log('Finished adding indices.');
  process.exit(0);
}

main();
