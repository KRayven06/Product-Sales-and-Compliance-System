const mysql = require('mysql2/promise');
require('dotenv').config();
async function run() {
  try {
    const conn = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD
    });
    console.log('Connected to DB server. Dropping DB...');
    await conn.query('DROP DATABASE IF EXISTS ' + process.env.DB_NAME);
    console.log('Database dropped. Run npm run db:init now.');
    process.exit(0);
  } catch(e) {
    console.error('Error:', e.message);
    process.exit(1);
  }
}
run();
