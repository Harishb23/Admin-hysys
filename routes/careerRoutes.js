const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const { db } = require('../database/db');
const { sendSuccess, sendError } = require('../middleware/errorHandler');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { uploadResume, resumesDir } = require('../middleware/upload');
const { intakeLimiter } = require('../middleware/rateLimiter');
const { sendApplicationNotification } = require('../services/emailService');

// Helper to parse JSON fields safely
function parseJsonField(val, defaultVal = []) {
  if (!val) return defaultVal;
  if (typeof val === 'object') return val;
  try {
    return JSON.parse(val);
  } catch (e) {
    return defaultVal;
  }
}

function formatJob(job) {
  if (!job) return null;
  return {
    ...job,
    responsibilities: parseJsonField(job.responsibilities, []),
    requirements: parseJsonField(job.requirements, [])
  };
}

/* ==========================================================================
   PUBLIC CAREERS ENDPOINTS
   ========================================================================== */

/**
 * GET /api/careers/jobs
 * List all active/published jobs
 */
router.get('/jobs', async (req, res, next) => {
  try {
    const { department, location, jobType, search } = req.query;
    let sql = `SELECT * FROM jobs WHERE status = 'published'`;
    const params = [];

    if (department) {
      sql += ` AND LOWER(department) = LOWER(?)`;
      params.push(department);
    }
    if (location) {
      sql += ` AND LOWER(location) LIKE LOWER(?)`;
      params.push(`%${location}%`);
    }
    if (jobType) {
      sql += ` AND LOWER(jobType) = LOWER(?)`;
      params.push(jobType);
    }
    if (search) {
      sql += ` AND (LOWER(title) LIKE LOWER(?) OR LOWER(summary) LIKE LOWER(?) OR LOWER(department) LIKE LOWER(?))`;
      const s = `%${search}%`;
      params.push(s, s, s);
    }

    sql += ` ORDER BY order_index ASC, created_at DESC`;

    const jobs = await db.getAll(sql, params);
    const formatted = jobs.map(formatJob);

    return sendSuccess(res, formatted, 'Published job openings retrieved.');
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/careers/jobs/:id
 * Retrieve single job opening
 */
router.get('/jobs/:id', async (req, res, next) => {
  try {
    const job = await db.getOne('SELECT * FROM jobs WHERE id = ?', [req.params.id]);
    if (!job) {
      return sendError(res, 'Job opening not found.', 404);
    }
    return sendSuccess(res, formatJob(job), 'Job opening details retrieved.');
  } catch (err) {
    next(err);
  }
});

/**
 * Intake handler function for job applications and resumes
 */
async function handleApplicationIntake(req, res, next) {
  try {
    const body = req.body;
    const file = req.file;

    const fullName = body.FullName || body.fullName || body.name;
    const email = body.Email || body.email;
    const phoneNumber = body.PhoneNumber || body.phoneNumber || body.phone || null;
    const portfolioUrl = body.PortfolioUrl || body.portfolioUrl || body.portfolio || null;
    const areaOfInterest = body.AreaOfInterest || body.areaOfInterest || body.discipline || body.department || null;
    const experienceLevel = body.ExperienceLevel || body.experienceLevel || null;
    const locationPreference = body.LocationPreference || body.locationPreference || body.location || null;
    const coverNote = body.CoverNote || body.coverNote || body.message || body.notes || null;
    const jobId = body.jobId || body.job_id || null;

    if (!fullName || !email) {
      // If a file was uploaded, clean it up
      if (file && fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
      }
      return sendError(res, 'Full Name and Email are required fields.', 400);
    }

    if (!file) {
      return sendError(res, 'Resume file is required (PDF, DOC, or DOCX up to 10MB).', 400);
    }

    // Lookup job title if jobId provided
    let jobTitle = null;
    if (jobId) {
      const matchedJob = await db.getOne('SELECT title FROM jobs WHERE id = ?', [jobId]);
      if (matchedJob) {
        jobTitle = matchedJob.title;
      }
    }

    // Relative path for database
    const relativeResumePath = path.join('uploads', 'resumes', file.filename).replace(/\\/g, '/');

    const result = await db.execute(
      `INSERT INTO applications (
        job_id, full_name, email, phone_number, portfolio_url,
        area_of_interest, experience_level, location_preference, cover_note,
        resume_path, resume_original_name, resume_mime_type, resume_size, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'New')`,
      [
        jobId ? parseInt(jobId, 10) : null,
        fullName.trim(),
        email.trim().toLowerCase(),
        phoneNumber,
        portfolioUrl,
        areaOfInterest || jobTitle,
        experienceLevel,
        locationPreference,
        coverNote,
        relativeResumePath,
        file.originalname,
        file.mimetype,
        file.size
      ]
    );

    const newAppId = result.insertId;

    // Send email notification asynchronously
    sendApplicationNotification(
      {
        id: newAppId,
        full_name: fullName,
        email,
        phone_number: phoneNumber,
        portfolio_url: portfolioUrl,
        area_of_interest: areaOfInterest || jobTitle,
        experience_level: experienceLevel,
        location_preference: locationPreference,
        cover_note: coverNote
      },
      jobTitle
    ).catch(err => console.error('[EMAIL NOTIFICATION FAILED]', err));

    return sendSuccess(
      res,
      {
        applicationId: newAppId,
        candidateName: fullName,
        status: 'Submitted'
      },
      'Thank you! Your application and resume have been successfully submitted.',
      201
    );
  } catch (err) {
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    next(err);
  }
}

/**
 * POST /api/Careers and POST /api/careers/apply
 * Accept multipart file upload (fields 'Resume', 'resume', or 'file')
 */
router.post('/apply', intakeLimiter, uploadResume.single('Resume'), handleApplicationIntake);

/* ==========================================================================
   ADMIN CAREERS & APPLICATIONS ENDPOINTS (JWT Protected)
   ========================================================================== */

/**
 * GET /api/admin/careers/jobs
 * List all jobs (published, draft, archived)
 */
router.get('/admin/jobs', authenticateToken, requireRole('superadmin', 'admin', 'hr'), async (req, res, next) => {
  try {
    const jobs = await db.getAll('SELECT * FROM jobs ORDER BY order_index ASC, created_at DESC');
    const formatted = jobs.map(formatJob);
    return sendSuccess(res, formatted, 'All job postings retrieved.');
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/admin/careers/jobs
 * Create a new job opening
 */
router.post('/admin/jobs', authenticateToken, requireRole('superadmin', 'admin', 'hr'), async (req, res, next) => {
  try {
    const {
      title,
      department,
      experienceLevel,
      location,
      jobType = 'Full-time',
      summary,
      responsibilities = [],
      requirements = [],
      status = 'published',
      order_index = 0
    } = req.body;

    if (!title || !department || !experienceLevel || !location) {
      return sendError(res, 'Title, department, experience level, and location are required.', 400);
    }

    const respStr = Array.isArray(responsibilities) ? JSON.stringify(responsibilities) : responsibilities;
    const reqStr = Array.isArray(requirements) ? JSON.stringify(requirements) : requirements;

    const result = await db.execute(
      `INSERT INTO jobs (title, department, experienceLevel, location, jobType, summary, responsibilities, requirements, status, order_index)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [title, department, experienceLevel, location, jobType, summary, respStr, reqStr, status, order_index]
    );

    const created = await db.getOne('SELECT * FROM jobs WHERE id = ?', [result.insertId]);
    return sendSuccess(res, formatJob(created), 'Job posting created successfully.', 201);
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/admin/careers/jobs/:id
 * Update job opening
 */
router.put('/admin/jobs/:id', authenticateToken, requireRole('superadmin', 'admin', 'hr'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await db.getOne('SELECT * FROM jobs WHERE id = ?', [id]);
    if (!existing) {
      return sendError(res, 'Job posting not found.', 404);
    }

    const {
      title = existing.title,
      department = existing.department,
      experienceLevel = existing.experienceLevel,
      location = existing.location,
      jobType = existing.jobType,
      summary = existing.summary,
      responsibilities,
      requirements,
      status = existing.status,
      order_index = existing.order_index
    } = req.body;

    const respStr = responsibilities !== undefined
      ? (Array.isArray(responsibilities) ? JSON.stringify(responsibilities) : responsibilities)
      : existing.responsibilities;

    const reqStr = requirements !== undefined
      ? (Array.isArray(requirements) ? JSON.stringify(requirements) : requirements)
      : existing.requirements;

    await db.execute(
      `UPDATE jobs SET 
        title = ?, department = ?, experienceLevel = ?, location = ?,
        jobType = ?, summary = ?, responsibilities = ?, requirements = ?,
        status = ?, order_index = ?
       WHERE id = ?`,
      [title, department, experienceLevel, location, jobType, summary, respStr, reqStr, status, order_index, id]
    );

    const updated = await db.getOne('SELECT * FROM jobs WHERE id = ?', [id]);
    return sendSuccess(res, formatJob(updated), 'Job posting updated successfully.');
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/admin/careers/jobs/:id
 * Delete or archive job opening
 */
router.delete('/admin/jobs/:id', authenticateToken, requireRole('superadmin', 'admin', 'hr'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await db.getOne('SELECT * FROM jobs WHERE id = ?', [id]);
    if (!existing) {
      return sendError(res, 'Job posting not found.', 404);
    }

    await db.execute('DELETE FROM jobs WHERE id = ?', [id]);
    return sendSuccess(res, null, 'Job posting deleted successfully.');
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/admin/careers/applications
 * List candidates with pagination and filters
 */
router.get('/admin/applications', authenticateToken, requireRole('superadmin', 'admin', 'hr'), async (req, res, next) => {
  try {
    const { status, search, department, page = 1, limit = 20 } = req.query;
    const offset = (Math.max(1, parseInt(page, 10)) - 1) * parseInt(limit, 10);

    let baseSql = `FROM applications a LEFT JOIN jobs j ON a.job_id = j.id WHERE 1=1`;
    const params = [];

    if (status && status !== 'all') {
      baseSql += ` AND a.status = ?`;
      params.push(status);
    }

    if (department) {
      baseSql += ` AND (LOWER(a.area_of_interest) LIKE LOWER(?) OR LOWER(j.department) LIKE LOWER(?))`;
      params.push(`%${department}%`, `%${department}%`);
    }

    if (search) {
      baseSql += ` AND (LOWER(a.full_name) LIKE LOWER(?) OR LOWER(a.email) LIKE LOWER(?) OR LOWER(a.phone_number) LIKE LOWER(?))`;
      const s = `%${search}%`;
      params.push(s, s, s);
    }

    // Get total count
    const countQuery = `SELECT COUNT(*) as total ${baseSql}`;
    const totalRow = await db.getOne(countQuery, params);
    const total = totalRow ? totalRow.total : 0;

    // Fetch records
    const dataQuery = `
      SELECT 
        a.*, 
        j.title as job_title, 
        j.department as job_department
      ${baseSql}
      ORDER BY a.created_at DESC
      LIMIT ${parseInt(limit, 10)} OFFSET ${offset}
    `;

    const applications = await db.getAll(dataQuery, params);

    return sendSuccess(
      res,
      applications,
      'Applications retrieved successfully.',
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
 * GET /api/admin/careers/applications/:id
 * Retrieve candidate details
 */
router.get('/admin/applications/:id', authenticateToken, requireRole('superadmin', 'admin', 'hr'), async (req, res, next) => {
  try {
    const app = await db.getOne(
      `SELECT a.*, j.title as job_title, j.department as job_department 
       FROM applications a 
       LEFT JOIN jobs j ON a.job_id = j.id 
       WHERE a.id = ?`,
      [req.params.id]
    );

    if (!app) {
      return sendError(res, 'Application record not found.', 404);
    }

    return sendSuccess(res, app, 'Application details retrieved.');
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/admin/careers/applications/:id/status
 * Update applicant status ('New', 'Reviewed', 'Shortlisted', 'Rejected')
 */
router.put('/admin/applications/:id/status', authenticateToken, requireRole('superadmin', 'admin', 'hr'), async (req, res, next) => {
  try {
    const { status } = req.body;
    const validStatuses = ['New', 'Reviewed', 'Shortlisted', 'Rejected'];

    if (!validStatuses.includes(status)) {
      return sendError(res, `Invalid status. Must be one of: ${validStatuses.join(', ')}`, 400);
    }

    const app = await db.getOne('SELECT id FROM applications WHERE id = ?', [req.params.id]);
    if (!app) {
      return sendError(res, 'Application record not found.', 404);
    }

    await db.execute('UPDATE applications SET status = ? WHERE id = ?', [status, req.params.id]);
    return sendSuccess(res, { id: req.params.id, status }, `Status updated to ${status}.`);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/admin/careers/applications/:id/resume
 * Securely download candidate resume with original filename
 */
router.get('/admin/applications/:id/resume', authenticateToken, requireRole('superadmin', 'admin', 'hr'), async (req, res, next) => {
  try {
    const app = await db.getOne('SELECT resume_path, resume_original_name FROM applications WHERE id = ?', [req.params.id]);
    if (!app || !app.resume_path) {
      return sendError(res, 'Resume file record not found.', 404);
    }

    const fullPath = path.join(__dirname, '..', app.resume_path);
    if (!fs.existsSync(fullPath)) {
      return sendError(res, 'Resume file does not exist on disk.', 404);
    }

    const downloadName = app.resume_original_name || path.basename(app.resume_path);
    res.download(fullPath, downloadName);
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/admin/careers/applications/:id
 * Delete candidate application and purge uploaded resume
 */
router.delete('/admin/applications/:id', authenticateToken, requireRole('superadmin', 'admin', 'hr'), async (req, res, next) => {
  try {
    const app = await db.getOne('SELECT resume_path FROM applications WHERE id = ?', [req.params.id]);
    if (!app) {
      return sendError(res, 'Application record not found.', 404);
    }

    if (app.resume_path) {
      const fullPath = path.join(__dirname, '..', app.resume_path);
      if (fs.existsSync(fullPath)) {
        try {
          fs.unlinkSync(fullPath);
        } catch (e) {
          console.warn('[CLEANUP WARNING] Failed to delete file:', e.message);
        }
      }
    }

    await db.execute('DELETE FROM applications WHERE id = ?', [req.params.id]);
    return sendSuccess(res, null, 'Application and resume file deleted.');
  } catch (err) {
    next(err);
  }
});

module.exports = {
  router,
  handleApplicationIntake
};
