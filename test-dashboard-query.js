const { db, initDatabase } = require('./database/db');

async function testDashboard() {
  await initDatabase();
  console.log('Testing dashboard queries...');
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
    console.log('Counts:', { totalJobsRow, totalAppsRow, totalInsightsRow, totalInquiriesRow, totalServicesRow });

    const recentApplications = await db.getAll(
      `SELECT a.id, a.full_name, a.email, a.area_of_interest, a.status, a.created_at, j.title as job_title 
       FROM applications a 
       LEFT JOIN jobs j ON a.job_id = j.id 
       ORDER BY a.created_at DESC 
       LIMIT 5`
    );
    console.log('Recent apps:', recentApplications);

    const recentInquiries = await db.getAll(
      `SELECT id, name, email, service, status, created_at 
       FROM inquiries 
       ORDER BY created_at DESC 
       LIMIT 5`
    );
    console.log('Recent inquiries:', recentInquiries);
    console.log('✅ Dashboard query passed without errors!');
  } catch (err) {
    console.error('❌ Dashboard query failed:', err.message);
  }
  process.exit(0);
}

testDashboard();
