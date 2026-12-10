import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';

export function signToken(userId) {
  return jwt.sign({ sub: String(userId) }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
}

/** Requires a valid `Authorization: Bearer <jwt>` header and attaches req.user. */
export async function requireAuth(req, _res, next) {
  const header = req.get('authorization') || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) throw AppError.unauthorized();

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch (err) {
    throw AppError.unauthorized(err.name === 'TokenExpiredError' ? 'Session expired, please sign in again' : 'Invalid token');
  }

  const user = await User.findById(payload.sub);
  if (!user) throw AppError.unauthorized('Account no longer exists');
  req.user = user;
  next();
}
