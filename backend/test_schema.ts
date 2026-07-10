import fs from 'fs';
import path from 'path';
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
    multipleStatements: true
  };
  
  try {
    const initConnection = await mysql.createConnection(dbConfig);
    const SCHEMA_PATH = path.join(__dirname, 'database', 'schema.sql');
    const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf-8');
    const parts = schemaSql.split(/DELIMITER \/\//);
    if (parts[0].trim()) {
      await initConnection.query(parts[0]);
    }
    console.log("SUCCESS!");
    process.exit(0);
  } catch (error: any) {
    console.error("SQL ERROR MSG:", error.sqlMessage);
    console.error("SQL ERROR CODE:", error.code);
    process.exit(1);
  }
}
run();
