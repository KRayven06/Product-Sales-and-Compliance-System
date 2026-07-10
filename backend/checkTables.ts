import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config();

async function run() {
  const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'password',
    database: process.env.DB_NAME || 'complyai_db',
    port: parseInt(process.env.DB_PORT || '3306', 10),
  };
  
  try {
    const conn = await mysql.createConnection(dbConfig);
    const [rows] = await conn.query("SHOW TABLES");
    console.log("TABLES:", rows);
    process.exit(0);
  } catch (error) {
    console.error("ERROR:", error);
    process.exit(1);
  }
}
run();
