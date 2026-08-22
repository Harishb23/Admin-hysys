const express = require('express');
const router = express.Router();
const { db } = require('../database/db');
const { sendSuccess, sendError } = require('../middleware/errorHandler');
const { authenticateToken, requireRole } = require('../middleware/auth');

/**
 * GET /api/settings
 * Public key-value dictionary of settings for frontend consumption
 */
router.get('/', async (req, res, next) => {
  try {
    const rows = await db.getAll('SELECT key_name, key_value, group_name FROM settings');
    const settingsMap = {};
    rows.forEach(r => {
      // Try to parse booleans and numbers
      let val = r.key_value;
      if (val === 'true') val = true;
      else if (val === 'false') val = false;
      settingsMap[r.key_name] = val;
    });

    return sendSuccess(res, settingsMap, 'Site settings retrieved.');
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/admin/settings
 * Admin grouped settings list
 */
router.get('/admin/all', authenticateToken, requireRole('superadmin', 'admin', 'editor'), async (req, res, next) => {
  try {
    const rows = await db.getAll('SELECT * FROM settings ORDER BY group_name ASC, key_name ASC');
    return sendSuccess(res, rows, 'All settings retrieved.');
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/admin/settings
 * Batch update settings
 */
router.put('/admin/batch', authenticateToken, requireRole('superadmin', 'admin', 'editor'), async (req, res, next) => {
  try {
    const settingsObj = req.body; // e.g. { company_phone: "+91 ...", announcement_banner_text: "..." }

    if (!settingsObj || typeof settingsObj !== 'object') {
      return sendError(res, 'Invalid settings payload.', 400);
    }

    for (const [key, value] of Object.entries(settingsObj)) {
      const valStr = value !== null && typeof value === 'object' ? JSON.stringify(value) : String(value);
      // Check if key exists
      const existing = await db.getOne('SELECT key_name FROM settings WHERE key_name = ?', [key]);
      if (existing) {
        await db.execute('UPDATE settings SET key_value = ? WHERE key_name = ?', [valStr, key]);
      } else {
        await db.execute('INSERT INTO settings (key_name, key_value, group_name) VALUES (?, ?, ?)', [key, valStr, 'custom']);
      }
    }

    return sendSuccess(res, null, 'Settings updated successfully.');
  } catch (err) {
    next(err);
  }
});

module.exports = router;
