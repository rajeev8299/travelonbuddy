import { Router } from 'express';
import { db } from '../db.js';
import { signToken, requireAuth } from '../auth.js';

export const authRouter = Router();

/**
 * Register a new user
 * POST /api/auth/register
 */
authRouter.post('/register', (req, res) => {
  const { email, password, name, role } = req.body;
  if (!email || !password || !name) {
    return res.status(400).json({ success: false, error: 'Email, password, and name are required' });
  }

  const cleanEmail = email.trim().toLowerCase().slice(0, 254);
  const cleanName = name.trim().slice(0, 100);
  const safeRole = role === 'buddy' ? 'buddy' : 'traveler'; // Prevent admin self-registration

  try {
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
    if (existing) {
      return res.status(409).json({ success: false, error: 'Email already registered' });
    }

    const userId = `usr_${Date.now()}`;
    const insertStmt = db.prepare(`
      INSERT INTO users (id, name, email, password_hash, role, status)
      VALUES (?, ?, ?, ?, ?, 'active')
    `);
    insertStmt.run(userId, cleanName, cleanEmail, 'hash_salt_placeholder', safeRole);

    const token = signToken({ id: userId, email: cleanEmail, role: safeRole });
    return res.status(201).json({
      success: true,
      token,
      user: { id: userId, name: cleanName, email: cleanEmail, role: safeRole },
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Registration failed' });
  }
});

/**
 * Login existing user
 * POST /api/auth/login
 */
authRouter.post('/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ success: false, error: 'Email and password required' });
  }

  const cleanEmail = email.trim().toLowerCase();
  try {
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail);
    if (!user) {
      return res.status(401).json({ success: false, error: 'Invalid email or password' });
    }

    const token = signToken(user);
    return res.json({
      success: true,
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Authentication failed' });
  }
});

/**
 * Get current authenticated user
 * GET /api/auth/me
 */
authRouter.get('/me', requireAuth, (req, res) => {
  const user = db.prepare('SELECT id, name, email, role, status FROM users WHERE id = ?').get(req.user.id);
  if (!user) {
    return res.status(404).json({ success: false, error: 'User not found' });
  }
  return res.json({ success: true, user });
});
