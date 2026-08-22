const express = require('express');
const router = express.Router();
const { db } = require('../database/db');
const { sendSuccess, sendError } = require('../middleware/errorHandler');
const { authenticateToken, requireRole } = require('../middleware/auth');

/* ==========================================================================
   PUBLIC TESTIMONIALS
   ========================================================================== */

router.get('/', async (req, res, next) => {
  try {
    const testimonials = await db.getAll(
      `SELECT * FROM testimonials WHERE status = 'published' ORDER BY order_index ASC, id ASC`
    );
    return sendSuccess(res, testimonials, 'Testimonials retrieved.');
  } catch (err) {
    next(err);
  }
});

/* ==========================================================================
   ADMIN TESTIMONIALS
   ========================================================================== */

router.get('/admin/all', authenticateToken, requireRole('superadmin', 'admin', 'editor'), async (req, res, next) => {
  try {
    const testimonials = await db.getAll('SELECT * FROM testimonials ORDER BY order_index ASC, id ASC');
    return sendSuccess(res, testimonials, 'All testimonials retrieved.');
  } catch (err) {
    next(err);
  }
});

router.post('/admin/create', authenticateToken, requireRole('superadmin', 'admin', 'editor'), async (req, res, next) => {
  try {
    const { name, role, quote, avatar, rating = 5, department, order_index = 0, status = 'published' } = req.body;

    if (!name || !quote) {
      return sendError(res, 'Name and quote are required.', 400);
    }

    const result = await db.execute(
      `INSERT INTO testimonials (name, role, quote, avatar, rating, department, order_index, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [name, role || null, quote, avatar || null, parseInt(rating, 10), department || null, order_index, status]
    );

    const created = await db.getOne('SELECT * FROM testimonials WHERE id = ?', [result.insertId]);
    return sendSuccess(res, created, 'Testimonial added successfully.', 201);
  } catch (err) {
    next(err);
  }
});

router.put('/admin/:id', authenticateToken, requireRole('superadmin', 'admin', 'editor'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await db.getOne('SELECT * FROM testimonials WHERE id = ?', [id]);
    if (!existing) {
      return sendError(res, 'Testimonial not found.', 404);
    }

    const {
      name = existing.name,
      role = existing.role,
      quote = existing.quote,
      avatar = existing.avatar,
      rating = existing.rating,
      department = existing.department,
      order_index = existing.order_index,
      status = existing.status
    } = req.body;

    await db.execute(
      `UPDATE testimonials SET name = ?, role = ?, quote = ?, avatar = ?, rating = ?, department = ?, order_index = ?, status = ? WHERE id = ?`,
      [name, role, quote, avatar, parseInt(rating, 10), department, order_index, status, id]
    );

    const updated = await db.getOne('SELECT * FROM testimonials WHERE id = ?', [id]);
    return sendSuccess(res, updated, 'Testimonial updated successfully.');
  } catch (err) {
    next(err);
  }
});

router.delete('/admin/:id', authenticateToken, requireRole('superadmin', 'admin', 'editor'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await db.getOne('SELECT * FROM testimonials WHERE id = ?', [id]);
    if (!existing) {
      return sendError(res, 'Testimonial not found.', 404);
    }

    await db.execute('DELETE FROM testimonials WHERE id = ?', [id]);
    return sendSuccess(res, null, 'Testimonial deleted successfully.');
  } catch (err) {
    next(err);
  }
});

module.exports = router;
