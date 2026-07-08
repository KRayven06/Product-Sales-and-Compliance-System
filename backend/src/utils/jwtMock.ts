import crypto from 'crypto';

const JWT_SECRET = process.env.JWT_SECRET || 'supersecret_fallback_key';

export const jwt = {
  sign: (payload: any, secret: string = JWT_SECRET, options?: any) => {
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const payloadString = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const signature = crypto.createHmac('sha256', secret).update(header + '.' + payloadString).digest('base64url');
    return `${header}.${payloadString}.${signature}`;
  },
  verify: (token: string, secret: string = JWT_SECRET) => {
    const parts = token.split('.');
    if (parts.length !== 3) throw new Error('Invalid token');
    const signature = crypto.createHmac('sha256', secret).update(parts[0] + '.' + parts[1]).digest('base64url');
    if (signature !== parts[2]) throw new Error('Invalid signature');
    return JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
  }
};
