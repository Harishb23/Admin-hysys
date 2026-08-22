const express = require('express');
const router = express.Router();
const { db } = require('../database/db');
const { sendSuccess, sendError } = require('../middleware/errorHandler');
const { authenticateToken, requireRole } = require('../middleware/auth');

function parseJson(val, fallback = null) {
  if (!val) return fallback;
  if (typeof val === 'object') return val;
  try {
    return JSON.parse(val);
  } catch (e) {
    return fallback;
  }
}

function formatService(s) {
  if (!s) return null;
  return {
    ...s,
    specs: parseJson(s.specs, {}),
    features: parseJson(s.features, [])
  };
}

/* ==========================================================================
   ADMIN SERVICES ENDPOINTS (Must be defined before parameterized routes)
   ========================================================================== */

/**
 * GET /api/services/admin/all
 */
router.get('/admin/all', authenticateToken, requireRole('superadmin', 'admin', 'editor'), async (req, res, next) => {
  try {
    const services = await db.getAll('SELECT * FROM services ORDER BY order_index ASC, id ASC');
    return sendSuccess(res, services.map(formatService), 'All services retrieved.');
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/services/admin/:id
 */
router.get('/admin/:id', authenticateToken, requireRole('superadmin', 'admin', 'editor'), async (req, res, next) => {
  try {
    const service = await db.getOne('SELECT * FROM services WHERE id = ?', [req.params.id]);
    if (!service) {
      return sendError(res, 'Service not found.', 404);
    }
    return sendSuccess(res, formatService(service), 'Service details retrieved.');
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/services/admin/create
 */
router.post('/admin/create', authenticateToken, requireRole('superadmin', 'admin', 'editor'), async (req, res, next) => {
  try {
    const { slug, title, badge, tagline, description, image, icon_key, specs = {}, features = [], order_index = 0, status = 'published' } = req.body;

    if (!slug || !title) {
      return sendError(res, 'Slug and title are required.', 400);
    }

    const specsStr = typeof specs === 'object' ? JSON.stringify(specs) : specs;
    const featsStr = Array.isArray(features) ? JSON.stringify(features) : features;

    const result = await db.execute(
      `INSERT INTO services (slug, title, badge, tagline, description, image, icon_key, specs, features, order_index, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [slug, title, badge || null, tagline || null, description || null, image || null, icon_key || null, specsStr, featsStr, order_index, status]
    );

    const created = await db.getOne('SELECT * FROM services WHERE id = ?', [result.insertId]);
    return sendSuccess(res, formatService(created), 'Service created successfully.', 201);
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/services/admin/:id
 */
router.put('/admin/:id', authenticateToken, requireRole('superadmin', 'admin', 'editor'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await db.getOne('SELECT * FROM services WHERE id = ?', [id]);
    if (!existing) {
      return sendError(res, 'Service not found.', 404);
    }

    const {
      slug = existing.slug,
      title = existing.title,
      badge = existing.badge,
      tagline = existing.tagline,
      description = existing.description,
      image = existing.image,
      icon_key = existing.icon_key,
      specs,
      features,
      order_index = existing.order_index,
      status = existing.status
    } = req.body;

    const specsStr = specs !== undefined ? (typeof specs === 'object' ? JSON.stringify(specs) : specs) : existing.specs;
    const featsStr = features !== undefined ? (Array.isArray(features) ? JSON.stringify(features) : features) : existing.features;

    await db.execute(
      `UPDATE services SET slug = ?, title = ?, badge = ?, tagline = ?, description = ?, image = ?, icon_key = ?, specs = ?, features = ?, order_index = ?, status = ? WHERE id = ?`,
      [slug, title, badge, tagline, description, image, icon_key, specsStr, featsStr, order_index, status, id]
    );

    const updated = await db.getOne('SELECT * FROM services WHERE id = ?', [id]);
    return sendSuccess(res, formatService(updated), 'Service updated successfully.');
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/services/admin/:id
 */
router.delete('/admin/:id', authenticateToken, requireRole('superadmin', 'admin', 'editor'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await db.getOne('SELECT * FROM services WHERE id = ?', [id]);
    if (!existing) {
      return sendError(res, 'Service not found.', 404);
    }

    await db.execute('DELETE FROM services WHERE id = ?', [id]);
    return sendSuccess(res, null, 'Service deleted successfully.');
  } catch (err) {
    next(err);
  }
});

/* ==========================================================================
   PUBLIC SERVICES ENDPOINTS
   ========================================================================== */

/**
 * GET /api/services
 * Get all published services
 */
router.get('/', async (req, res, next) => {
  try {
    const services = await db.getAll(`SELECT * FROM services WHERE status = 'published' ORDER BY order_index ASC, id ASC`);
    return sendSuccess(res, services.map(formatService), 'Services retrieved.');
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/services/:idOrSlug
 * Get single service details by ID or slug
 */
router.get('/:idOrSlug', async (req, res, next) => {
  try {
    const param = req.params.idOrSlug;
    const isNum = /^\d+$/.test(param);
    const service = isNum
      ? await db.getOne('SELECT * FROM services WHERE id = ?', [parseInt(param, 10)])
      : await db.getOne('SELECT * FROM services WHERE slug = ?', [param]);

    if (!service) {
      return sendError(res, 'Service not found.', 404);
    }
    return sendSuccess(res, formatService(service), 'Service details retrieved.');
  } catch (err) {
    next(err);
  }
});

module.exports = router;
