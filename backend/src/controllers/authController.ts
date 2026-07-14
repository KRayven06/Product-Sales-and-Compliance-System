import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { getDb } from '../database/connection';
import mysql from 'mysql2/promise';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret_do_not_use_in_prod';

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
  
  const isMatch = await bcrypt.compare(password, user.password_hash);

  if (isMatch) {
    const token = jwt.sign({ id: user.user_id, username: user.username, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '30d' });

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

export const register = asyncHandler(async (req: Request, res: Response) => {
  const { username, email, password } = req.body;
  
  if (!username || !email || !password) {
    res.status(400);
    throw new Error('Username, email, and password are required');
  }

  const pool = getDb();
  
  // Check if user exists
  const [existing] = await pool.query<mysql.RowDataPacket[]>(
    'SELECT user_id FROM Users WHERE email = ?',
    [email]
  );

  if (existing.length > 0) {
    res.status(400);
    throw new Error('Email is already registered');
  }

  // Hash password
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);

  // Insert new user
  const [result] = await pool.query<mysql.ResultSetHeader>(
    'INSERT INTO Users (username, email, password_hash, role) VALUES (?, ?, ?, ?)',
    [username, email, hashedPassword, 'User']
  );

  const newUserId = result.insertId;

  const token = jwt.sign({ id: newUserId, username, email, role: 'User' }, JWT_SECRET, { expiresIn: '30d' });

  res.status(201).json({
    success: true,
    user: {
      id: newUserId,
      username,
      email,
      role: 'User',
      token
    }
  });
});
