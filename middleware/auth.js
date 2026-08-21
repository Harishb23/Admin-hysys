const jwt = require('jsonwebtoken');
const { sendError } = require('./errorHandler');
const { db } = require('../database/db');

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_jwt_key_hysys_2026_change_in_production';

async function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  let token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;

  if (!token && req.query.token) {
    token = req.query.token;
  }
  if (!token) {
    return sendError(res, 'Access denied. No authentication token provided.', 401);
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Look up admin in database to ensure account is still valid
    const admin = await db.getOne('SELECT id, username, email, role FROM admins WHERE id = ?', [decoded.id]);
    if (!admin) {
      return sendError(res, 'Invalid token: administrator account not found.', 401);
    }

    req.admin = admin;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return sendError(res, 'Session expired. Please log in again.', 401);
    }
    return sendError(res, 'Invalid token signature.', 401);
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.admin || !roles.includes(req.admin.role)) {
      return sendError(res, 'Unauthorized: insufficient permissions for this operation.', 403);
    }
    next();
  };
}

module.exports = {
  authenticateToken,
  requireRole,
  JWT_SECRET
};
