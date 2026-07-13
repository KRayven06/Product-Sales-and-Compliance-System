import { Request, Response, NextFunction } from 'express';
import fs from 'fs';

export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  console.error('[Error]', err.stack || err);
  try {
    fs.appendFileSync('error_log.txt', `\n[${new Date().toISOString()}] ${err.stack || err}\n`);
  } catch(e) {}
  
  const statusCode = res.statusCode !== 200 ? res.statusCode : 500;
  
  res.status(statusCode).json({
    success: false,
    error: err.message || 'Internal Server Error',
    stack: process.env.NODE_ENV === 'production' ? undefined : err.stack,
  });
};
