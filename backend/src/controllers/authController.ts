import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { getDb } from '../database/connection';
import mysql from 'mysql2/promise';
import { jwt } from '../utils/jwtMock';
import crypto from 'crypto';

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body;
  
  if (!email || !password) {
    res.status(400);
    throw new Error('Email and password are required');
  }

  const pool = getDb();
  const [rows] = await pool.query<mysql.RowDataPacket[]>(
    'SELECT user_id, username, email, role, password_hash FROM Users WHERE email = ?',
    [email]
  );

  if (rows.length === 0) {
    res.status(401);
    throw new Error('Invalid email or password');
  }

  const user = rows[0];
  
  // For simplicity and backward compatibility with seeds, we check plaintext.
  // In a real prod app, use scrypt or pbkdf2 here if not using bcrypt.
  const isMatch = password === user.password_hash;

  if (isMatch) {
    const token = jwt.sign({ id: user.user_id, username: user.username, email: user.email, role: user.role });

    res.json({
      success: true,
      user: {
        id: user.user_id,
        username: user.username,
        email: user.email,
        role: user.role,
        token
      }
    });
  } else {
    res.status(401);
    throw new Error('Invalid email or password');
  }
});
