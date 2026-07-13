import { getDb } from '../database/connection';
import mysql from 'mysql2/promise';

export class ReferenceDataService {
  static async getDomains() {
    const pool = getDb();
    const [rows] = await pool.query<mysql.RowDataPacket[]>('SELECT * FROM RKMS_Domain');
    return rows;
  }

  static async getRegions() {
    const pool = getDb();
    const [rows] = await pool.query<mysql.RowDataPacket[]>('SELECT * FROM Region');
    return rows;
  }

  static async getAuthorities() {
    const pool = getDb();
    const [rows] = await pool.query<mysql.RowDataPacket[]>('SELECT * FROM RKMS_Authority');
    return rows;
  }

  static async getDocumentTypes() {
    const pool = getDb();
    const [rows] = await pool.query<mysql.RowDataPacket[]>('SELECT * FROM DOCUMENT_TYPE');
    return rows;
  }
}
