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
    const [rows] = await pool.query<mysql.RowDataPacket[]>(`
      SELECT dt.type_id, dt.name, dt.description, dt.region_id,
             rddt.domain_id, rddt.is_mandatory
      FROM DOCUMENT_TYPE dt
      LEFT JOIN RKMS_Domain_Document_Type rddt ON dt.type_id = rddt.type_id
    `);

    const docMap = new Map();
    for (const row of rows) {
      if (!docMap.has(row.type_id)) {
        docMap.set(row.type_id, {
          type_id: row.type_id,
          name: row.name,
          description: row.description,
          regionId: row.region_id,
          domains: []
        });
      }
      if (row.domain_id) {
        docMap.get(row.type_id).domains.push({
          domain_id: row.domain_id,
          mandatory: Boolean(row.is_mandatory)
        });
      }
    }
    return Array.from(docMap.values());
  }
}
