const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { db } = require('../database/db');
const { sendSuccess, sendError } = require('../middleware/errorHandler');
const { authenticateToken, requireRole, JWT_SECRET } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiter');

const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

/**
 * POST /api/auth/login
 * Admin authentication
 */
router.post('/login', authLimiter, async (req, res, next) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return sendError(res, 'Username and password are required.', 400);
    }

    // Find admin by username or email
    const admin = await db.getOne(
      'SELECT id, username, email, password_hash, role FROM admins WHERE username = ? OR email = ?',
      [username.trim(), username.trim().toLowerCase()]
    );

    if (!admin) {
      return sendError(res, 'Invalid credentials. Please check your username and password.', 401);
    }

    const isMatch = await bcrypt.compare(password, admin.password_hash);
    if (!isMatch) {
      return sendError(res, 'Invalid credentials. Please check your username and password.', 401);
    }

    // Generate JWT token
    const token = jwt.sign(
      {
        id: admin.id,
        username: admin.username,
        email: admin.email,
        role: admin.role
      },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    return sendSuccess(
      res,
      {
        token,
        tokenType: 'Bearer',
        expiresIn: JWT_EXPIRES_IN,
        admin: {
          id: admin.id,
          username: admin.username,
          email: admin.email,
          role: admin.role
        }
      },
      'Authentication successful.'
    );
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/auth/me
 * Returns current authenticated admin profile
 */
router.get('/me', authenticateToken, async (req, res, next) => {
  try {
    return sendSuccess(res, { admin: req.admin }, 'Admin profile retrieved.');
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/auth/change-password
 * Change admin password
 */
router.post('/change-password', authenticateToken, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return sendError(res, 'Current password and new password are required.', 400);
    }

    if (newPassword.length < 6) {
      return sendError(res, 'New password must be at least 6 characters long.', 400);
    }

    const admin = await db.getOne('SELECT password_hash FROM admins WHERE id = ?', [req.admin.id]);
    const isMatch = await bcrypt.compare(currentPassword, admin.password_hash);
    if (!isMatch) {
      return sendError(res, 'Incorrect current password.', 400);
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await db.execute('UPDATE admins SET password_hash = ? WHERE id = ?', [newHash, req.admin.id]);

    return sendSuccess(res, null, 'Password updated successfully.');
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/auth/users
 * List all admin users (Admin / Superadmin only)
 */
router.get('/users', authenticateToken, requireRole('superadmin', 'admin'), async (req, res, next) => {
  try {
    const users = await db.getAll('SELECT id, username, email, role, created_at FROM admins ORDER BY id ASC');
    return sendSuccess(res, users, 'Admin users retrieved.');
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/auth/users
 * Create a new separate administrator account (Admin / Superadmin only)
 */
router.post('/users', authenticateToken, requireRole('superadmin', 'admin'), async (req, res, next) => {
  try {
    const { username, email, password, role = 'admin' } = req.body;

    if (!username || !email || !password) {
      return sendError(res, 'Username, email, and password are required.', 400);
    }

    if (password.length < 6) {
      return sendError(res, 'Password must be at least 6 characters long.', 400);
    }

    const existing = await db.getOne(
      'SELECT id FROM admins WHERE username = ? OR email = ?',
      [username.trim(), email.trim().toLowerCase()]
    );
    if (existing) {
      return sendError(res, 'An administrator with this username or email already exists.', 400);
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const result = await db.execute(
      'INSERT INTO admins (username, email, password_hash, role) VALUES (?, ?, ?, ?)',
      [username.trim(), email.trim().toLowerCase(), passwordHash, role]
    );

    const created = await db.getOne('SELECT id, username, email, role, created_at FROM admins WHERE id = ?', [result.insertId]);
    return sendSuccess(res, created, 'New administrator account created successfully.', 201);
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/auth/users/:id
 * Delete an administrator account (Admin / Superadmin only)
 */
router.delete('/users/:id', authenticateToken, requireRole('superadmin', 'admin'), async (req, res, next) => {
  try {
    const targetId = parseInt(req.params.id, 10);
    if (targetId === req.admin.id) {
      return sendError(res, 'You cannot delete your own active administrator account.', 400);
    }

    const existing = await db.getOne('SELECT id FROM admins WHERE id = ?', [targetId]);
    if (!existing) {
      return sendError(res, 'Administrator not found.', 404);
    }

    await db.execute('DELETE FROM admins WHERE id = ?', [targetId]);
    return sendSuccess(res, null, 'Administrator account deleted.');
  } catch (err) {
    next(err);
  }
});

module.exports = router;
