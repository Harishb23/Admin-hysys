const express = require('express');
const router = express.Router();
const { db } = require('../database/db');
const { sendSuccess } = require('../middleware/errorHandler');
const { authenticateToken } = require('../middleware/auth');

/**
 * GET /api/admin/dashboard/stats
 * Aggregate key metrics for the Admin Dashboard overview
 */
router.get('/stats', authenticateToken, async (req, res, next) => {
  try {
    const [
      totalJobsRow,
      totalAppsRow,
      newAppsRow,
      totalInsightsRow,
      totalInquiriesRow,
      newInquiriesRow,
      totalServicesRow
    ] = await Promise.all([
      db.getOne("SELECT COUNT(*) as count FROM jobs WHERE status = 'published'"),
      db.getOne('SELECT COUNT(*) as count FROM applications'),
      db.getOne("SELECT COUNT(*) as count FROM applications WHERE status = 'New'"),
      db.getOne("SELECT COUNT(*) as count FROM insights WHERE status = 'published'"),
      db.getOne('SELECT COUNT(*) as count FROM inquiries'),
      db.getOne("SELECT COUNT(*) as count FROM inquiries WHERE status = 'New'"),
      db.getOne('SELECT COUNT(*) as count FROM services')
    ]);

    // Recent 5 applications
    const recentApplications = await db.getAll(
      `SELECT a.id, a.full_name, a.email, a.area_of_interest, a.status, a.created_at, j.title as job_title 
       FROM applications a 
       LEFT JOIN jobs j ON a.job_id = j.id 
       ORDER BY a.created_at DESC 
       LIMIT 5`
    );

    // Recent 5 inquiries
    const recentInquiries = await db.getAll(
      `SELECT id, name, email, service, status, created_at 
       FROM inquiries 
       ORDER BY created_at DESC 
       LIMIT 5`
    );

    return sendSuccess(
      res,
      {
        kpis: {
          activeJobs: totalJobsRow ? totalJobsRow.count : 0,
          totalApplications: totalAppsRow ? totalAppsRow.count : 0,
          unreadResumes: newAppsRow ? newAppsRow.count : 0,
          publishedInsights: totalInsightsRow ? totalInsightsRow.count : 0,
          totalInquiries: totalInquiriesRow ? totalInquiriesRow.count : 0,
          newInquiries: newInquiriesRow ? newInquiriesRow.count : 0,
          servicesCount: totalServicesRow ? totalServicesRow.count : 0
        },
        recentActivity: {
          applications: recentApplications,
          inquiries: recentInquiries
        }
      },
      'Dashboard statistics retrieved.'
    );
  } catch (err) {
    next(err);
  }
});

module.exports = router;
