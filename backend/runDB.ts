import fs from 'fs';
import path from 'path';
import mysql from 'mysql2/promise';
import * as dotenv from 'dotenv';
dotenv.config();

async function run() {
  try {
    const initConnection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || 'password',
      port: Number(process.env.DB_PORT) || 3306,
      multipleStatements: true
    });
    
    console.log("Running schema...");
    const SCHEMA_PATH = path.join(__dirname, 'database', 'schema.sql');
    const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf-8');
    const parts = schemaSql.split(/DELIMITER \/\//);
    if (parts[0].trim()) {
        await initConnection.query(parts[0]);
    }
    console.log("Schema done. Running triggers...");
    for (let i = 1; i < parts.length; i++) {
        const triggerSql = parts[i].split('//\nDELIMITER ;')[0];
        if (triggerSql.trim()) {
            await initConnection.query(triggerSql);
        }
    }
    console.log("Triggers done. Running seed...");
    
    const SEED_PATH = path.join(__dirname, 'database', 'seed.sql');
    const seedSql = fs.readFileSync(SEED_PATH, 'utf-8');
    await initConnection.query(seedSql);
    
    console.log("Seed done!");
    process.exit(0);
  } catch (e) {
    console.error("ERROR:", e);
    process.exit(1);
  }
}
run();
