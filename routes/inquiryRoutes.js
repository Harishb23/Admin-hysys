const express = require('express');
const router = express.Router();
const { db } = require('../database/db');
const { sendSuccess, sendError } = require('../middleware/errorHandler');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { intakeLimiter } = require('../middleware/rateLimiter');
const { sendInquiryNotification } = require('../services/emailService');

/* ==========================================================================
   PUBLIC INQUIRIES ENDPOINT
   ========================================================================== */

/**
 * POST /api/inquiries
 * Capture contact form or configurator submission
 */
router.post('/', intakeLimiter, async (req, res, next) => {
  try {
    const {
      name,
      fullName,
      firstName,
      lastName,
      email,
      workEmail,
      phone,
      phoneNumber,
      company,
      projectLocation,
      location,
      projectType,
      service,
      selectedService,
      industry,
      roomType,
      requirements,
      message,
      notes,
      configuration,
      configuratorData
    } = req.body;

    // Combine name fields
    let finalName = name || fullName;
    if (!finalName && (firstName || lastName)) {
      finalName = `${firstName || ''} ${lastName || ''}`.trim();
    }

    const finalEmail = email || workEmail;
    const finalPhone = phone || phoneNumber || null;
    const finalService = projectType || service || selectedService || (roomType ? `Lighting Solutions (${roomType})` : null) || (industry ? `${industry} AV & Automation` : 'General Inquiry');

    // Build rich message context
    const messageSegments = [];
    if (company) messageSegments.push(`Company / Organization: ${company}`);
    if (projectLocation || location) messageSegments.push(`Project Location: ${projectLocation || location}`);
    if (industry) messageSegments.push(`Industry Sector: ${industry}`);
    if (roomType) messageSegments.push(`Room Type / Architecture: ${roomType}`);

    const baseMessage = requirements || message || notes || '';
    if (baseMessage) {
      messageSegments.push(`\nMessage / Requirements:\n${baseMessage}`);
    }

    const customConfig = configuration || configuratorData;
    if (customConfig) {
      const configStr = typeof customConfig === 'object' ? JSON.stringify(customConfig, null, 2) : String(customConfig);
      messageSegments.push(`\n--- Configurator Specs ---\n${configStr}`);
    }

    const finalMessage = messageSegments.join('\n') || 'Project inquiry submitted without additional notes.';

    if (!finalName || !finalEmail) {
      return sendError(res, 'Name and work email are required fields.', 400);
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(finalEmail)) {
      return sendError(res, 'Please provide a valid email address.', 400);
    }

    const result = await db.execute(
      `INSERT INTO inquiries (name, email, phone, service, message, status)
       VALUES (?, ?, ?, ?, ?, 'New')`,
      [finalName.trim(), finalEmail.trim().toLowerCase(), finalPhone ? finalPhone.trim() : null, finalService, finalMessage.trim()]
    );

    const refId = `HY-${Math.floor(100000 + (result.insertId || 1))}`;

    const inquiryRecord = {
      id: result.insertId,
      referenceId: refId,
      name: finalName,
      email: finalEmail,
      phone: finalPhone,
      company: company || null,
      service: finalService,
      message: finalMessage
    };

    // Send email notification asynchronously
    sendInquiryNotification(inquiryRecord).catch(err => console.error('[EMAIL INQUIRY FAILED]', err));

    return sendSuccess(
      res,
      {
        id: result.insertId,
        referenceId: refId,
        status: 'Received',
        name: finalName,
        email: finalEmail
      },
      'Thank you for reaching out! Your project inquiry has been registered successfully.',
      201
    );
  } catch (err) {
    next(err);
  }
});

/* ==========================================================================
   ADMIN INQUIRIES MANAGEMENT (JWT Protected)
   ========================================================================== */

/**
 * GET /api/admin/inquiries
 * List inquiries with pagination, status filter, and search
 */
router.get('/admin/all', authenticateToken, requireRole('superadmin', 'admin', 'editor', 'hr'), async (req, res, next) => {
  try {
    const { status, search, page = 1, limit = 25 } = req.query;
    const offset = (Math.max(1, parseInt(page, 10)) - 1) * parseInt(limit, 10);

    let baseSql = `FROM inquiries WHERE 1=1`;
    const params = [];

    if (status && status !== 'all') {
      baseSql += ` AND status = ?`;
      params.push(status);
    }

    if (search) {
      baseSql += ` AND (LOWER(name) LIKE LOWER(?) OR LOWER(email) LIKE LOWER(?) OR LOWER(phone) LIKE LOWER(?) OR LOWER(message) LIKE LOWER(?))`;
      const s = `%${search}%`;
      params.push(s, s, s, s);
    }

    const countRow = await db.getOne(`SELECT COUNT(*) as total ${baseSql}`, params);
    const total = countRow ? countRow.total : 0;

    const dataSql = `SELECT * ${baseSql} ORDER BY created_at DESC LIMIT ${parseInt(limit, 10)} OFFSET ${offset}`;
    const inquiries = await db.getAll(dataSql, params);

    return sendSuccess(
      res,
      inquiries,
      'Inquiries retrieved successfully.',
      200,
      {
        total,
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        totalPages: Math.ceil(total / parseInt(limit, 10)) || 1
      }
    );
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/admin/inquiries/:id/status
 * Update inquiry status ('New', 'Contacted', 'Closed')
 */
router.put('/admin/:id/status', authenticateToken, requireRole('superadmin', 'admin', 'editor', 'hr'), async (req, res, next) => {
  try {
    const { status } = req.body;
    const valid = ['New', 'Contacted', 'Closed'];

    if (!valid.includes(status)) {
      return sendError(res, `Invalid status. Must be one of: ${valid.join(', ')}`, 400);
    }

    const existing = await db.getOne('SELECT id FROM inquiries WHERE id = ?', [req.params.id]);
    if (!existing) {
      return sendError(res, 'Inquiry record not found.', 404);
    }

    await db.execute('UPDATE inquiries SET status = ? WHERE id = ?', [status, req.params.id]);
    return sendSuccess(res, { id: req.params.id, status }, `Status updated to ${status}.`);
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/admin/inquiries/:id
 */
router.delete('/admin/:id', authenticateToken, requireRole('superadmin', 'admin'), async (req, res, next) => {
  try {
    const existing = await db.getOne('SELECT id FROM inquiries WHERE id = ?', [req.params.id]);
    if (!existing) {
      return sendError(res, 'Inquiry not found.', 404);
    }

    await db.execute('DELETE FROM inquiries WHERE id = ?', [req.params.id]);
    return sendSuccess(res, null, 'Inquiry deleted successfully.');
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/admin/inquiries/export/csv
 * Export all inquiries as a CSV spreadsheet
 */
router.get('/admin/export/csv', authenticateToken, requireRole('superadmin', 'admin', 'editor', 'hr'), async (req, res, next) => {
  try {
    const inquiries = await db.getAll('SELECT * FROM inquiries ORDER BY created_at DESC');

    const headers = ['ID', 'Date', 'Name', 'Email', 'Phone', 'Service', 'Status', 'Message'];
    const rows = inquiries.map(i => [
      i.id,
      `"${new Date(i.created_at).toISOString().split('T')[0]}"`,
      `"${(i.name || '').replace(/"/g, '""')}"`,
      `"${(i.email || '').replace(/"/g, '""')}"`,
      `"${(i.phone || '').replace(/"/g, '""')}"`,
      `"${(i.service || '').replace(/"/g, '""')}"`,
      `"${i.status}"`,
      `"${(i.message || '').replace(/"/g, '""').replace(/\n/g, ' ')}"`
    ]);

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\r\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="hysys-inquiries-${Date.now()}.csv"`);
    return res.status(200).send(csvContent);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
