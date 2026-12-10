import { signToken } from '../middleware/auth.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';

export async function register(req, res) {
  const { name, email, password } = req.body;
  if (await User.exists({ email })) throw AppError.conflict('An account with this email already exists');
  const user = await User.create({ name, email, password });
  res.status(201).json({ user, token: signToken(user._id) });
}

export async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password');
  // Same message for unknown email and wrong password to avoid account enumeration.
  if (!user || !(await user.matchPassword(password))) {
    throw AppError.unauthorized('Invalid email or password');
  }
  res.json({ user, token: signToken(user._id) });
}

export function me(req, res) {
  res.json({ user: req.user });
}
