const mysql = require('mysql2/promise');
require('dotenv').config();

async function run() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
  });
  const [rows] = await conn.query('SELECT * FROM Compliance_Detail');
  
  let sql = 'INSERT INTO Compliance_Detail (product_id, rule_id, status, notes, analyst_findings, critic_validation, judge_verdict, confidence_score) VALUES\n';
  rows.forEach((r, i) => {
    sql += `(${r.product_id}, ${r.rule_id}, '${r.status}', '${r.notes.replace(/'/g, "''")}', '${r.analyst_findings.replace(/'/g, "''")}', '${r.critic_validation.replace(/'/g, "''")}', '${r.judge_verdict.replace(/'/g, "''")}', ${r.confidence_score})`;
    if (i < rows.length - 1) sql += ',\n';
    else sql += ';\n';
  });
  
  require('fs').writeFileSync('compliance_detail.sql', sql);
  process.exit(0);
}
run();
