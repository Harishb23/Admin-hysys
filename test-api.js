/**
 * Automated Verification Script for Hysys Technologies Backend API & CMS
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:5000';
let authToken = '';

function request(method, pathUrl, body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(pathUrl, BASE_URL);
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method: method,
      headers: {
        'Content-Type': 'application/json',
        ...headers
      }
    };

    if (authToken && !headers['Authorization']) {
      options.headers['Authorization'] = `Bearer ${authToken}`;
    }

    let postData = null;
    if (body) {
      if (typeof body === 'string') {
        postData = body;
      } else {
        postData = JSON.stringify(body);
      }
      options.headers['Content-Length'] = Buffer.byteLength(postData);
    }

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve({ status: res.statusCode, headers: res.headers, body: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, headers: res.headers, raw: data });
        }
      });
    });

    req.on('error', (err) => reject(err));

    if (postData) {
      req.write(postData);
    }
    req.end();
  });
}

// Multipart form-data generator
function sendMultipart(pathUrl, fields, filePath, fieldName = 'Resume') {
  return new Promise((resolve, reject) => {
    const boundary = '----WebKitFormBoundary' + Math.random().toString(36).substring(2);
    const url = new URL(pathUrl, BASE_URL);

    let bodyBuffers = [];

    // Add text fields
    for (const [key, val] of Object.entries(fields)) {
      bodyBuffers.push(Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="${key}"\r\n\r\n${val}\r\n`
      ));
    }

    // Add file
    if (filePath && fs.existsSync(filePath)) {
      const fileName = path.basename(filePath);
      const fileData = fs.readFileSync(filePath);
      bodyBuffers.push(Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="${fieldName}"; filename="${fileName}"\r\nContent-Type: application/pdf\r\n\r\n`
      ));
      bodyBuffers.push(fileData);
      bodyBuffers.push(Buffer.from('\r\n'));
    }

    bodyBuffers.push(Buffer.from(`--${boundary}--\r\n`));
    const fullBody = Buffer.concat(bodyBuffers);

    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method: 'POST',
      headers: {
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
        'Content-Length': fullBody.length
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(data) });
        } catch (e) {
          resolve({ status: res.statusCode, raw: data });
        }
      });
    });

    req.on('error', reject);
    req.write(fullBody);
    req.end();
  });
}

async function runTests() {
  console.log('===============================================================');
  console.log('🧪 Starting Automated Backend Verification for Hysys API');
  console.log('===============================================================');

  let passed = 0;
  let failed = 0;

  function assert(condition, testName, extraInfo = '') {
    if (condition) {
      console.log(` ✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(` ❌ FAIL: ${testName} ${extraInfo}`);
      failed++;
    }
  }

  try {
    // 1. Health check
    console.log('\n--- 1. Health & Server Status ---');
    const health = await request('GET', '/api/health');
    assert(health.status === 200 && health.body.success === true, 'GET /api/health returned 200 OK');
    console.log(`    Database in use: ${health.body.data.database.toUpperCase()}`);

    // 2. Public Careers
    console.log('\n--- 2. Public Careers Endpoints ---');
    const jobsRes = await request('GET', '/api/careers/jobs');
    assert(jobsRes.status === 200 && Array.isArray(jobsRes.body.data), 'GET /api/careers/jobs returned jobs list');
    assert(jobsRes.body.data.length > 0, `Found ${jobsRes.body.data.length} published jobs in database`);

    const firstJobId = jobsRes.body.data[0].id;
    const singleJobRes = await request('GET', `/api/careers/jobs/${firstJobId}`);
    assert(singleJobRes.status === 200 && singleJobRes.body.data.id === firstJobId, `GET /api/careers/jobs/${firstJobId} returned specific job details`);

    // 3. Resume intake (Multipart upload)
    console.log('\n--- 3. Career Resume Intake (POST /api/Careers) ---');
    // Create a dummy resume PDF for testing
    const testResumePath = path.join(__dirname, 'test-resume.pdf');
    fs.writeFileSync(testResumePath, '%PDF-1.4 test dummy resume content for Hysys candidate application');

    const appIntakeRes = await sendMultipart('/api/Careers', {
      FullName: 'Aarav Sharma',
      Email: 'aarav.sharma@example.com',
      PhoneNumber: '+91 98765 43210',
      AreaOfInterest: 'Engineering',
      ExperienceLevel: '4 Years',
      LocationPreference: 'Bangalore',
      CoverNote: 'Excited about the High-End AV engineering role at Hysys.',
      jobId: firstJobId.toString()
    }, testResumePath, 'Resume');

    assert(appIntakeRes.status === 201 && appIntakeRes.body.success === true, 'POST /api/Careers uploaded resume & created candidate record');

    // 4. Public Insights & Articles
    console.log('\n--- 4. Public Insights & Articles Endpoints ---');
    const insightsRes = await request('GET', '/api/insights');
    assert(insightsRes.status === 200 && Array.isArray(insightsRes.body.data), 'GET /api/insights returned article list');
    assert(insightsRes.body.pagination && insightsRes.body.pagination.total > 0, 'Pagination envelope validated');

    if (insightsRes.body.data.length > 0) {
      const slug = insightsRes.body.data[0].slug;
      const singleArticleRes = await request('GET', `/api/insights/${slug}`);
      assert(singleArticleRes.status === 200 && singleArticleRes.body.data.slug === slug, `GET /api/insights/${slug} returned article`);
    }

    const categoriesRes = await request('GET', '/api/insights/categories');
    assert(categoriesRes.status === 200 && categoriesRes.body.data.length > 0, 'GET /api/insights/categories returned categories');

    // 5. Public Services, Testimonials & Settings
    console.log('\n--- 5. Public Services, Testimonials & Settings ---');
    const servicesRes = await request('GET', '/api/services');
    assert(servicesRes.status === 200 && servicesRes.body.data.length > 0, 'GET /api/services returned solutions list');

    const testimonialsRes = await request('GET', '/api/testimonials');
    assert(testimonialsRes.status === 200 && testimonialsRes.body.data.length > 0, 'GET /api/testimonials returned testimonials');

    const settingsRes = await request('GET', '/api/settings');
    assert(settingsRes.status === 200 && typeof settingsRes.body.data === 'object', 'GET /api/settings returned site configuration map');

    // 6. Public Contact Inquiries
    console.log('\n--- 6. Contact Form Intake ---');
    const inquiryRes = await request('POST', '/api/inquiries', {
      name: 'Priya Sundaram',
      email: 'priya.sundaram@luxuryresidences.com',
      phone: '+91 99887 76655',
      service: 'Home Cinema',
      message: 'Looking to build a 12-seat Dolby Atmos screening room in our Whitefield villa.'
    });
    assert(inquiryRes.status === 201 && inquiryRes.body.success === true, 'POST /api/inquiries captured lead');

    // 7. Admin Authentication & JWT
    console.log('\n--- 7. Admin Authentication & JWT Issuance ---');
    const loginRes = await request('POST', '/api/auth/login', {
      username: 'admin',
      password: 'Admin@123456'
    });
    assert(loginRes.status === 200 && !!loginRes.body.data.token, 'POST /api/auth/login authenticated default admin and issued JWT token');
    authToken = loginRes.body.data.token;

    const meRes = await request('GET', '/api/auth/me');
    assert(meRes.status === 200 && meRes.body.data.admin.username === 'admin', 'GET /api/auth/me verified JWT signature and admin claims');

    // 8. Admin Protected Endpoints & Dashboard
    console.log('\n--- 8. Admin CMS Protected Endpoints ---');
    const dashRes = await request('GET', '/api/admin/dashboard/stats');
    assert(dashRes.status === 200 && dashRes.body.data.kpis.totalApplications >= 1, 'GET /api/admin/dashboard/stats returned KPI aggregation');

    const adminAppsRes = await request('GET', '/api/careers/admin/applications');
    assert(adminAppsRes.status === 200 && adminAppsRes.body.data.length >= 1, 'GET /api/careers/admin/applications retrieved candidate list');

    const candidateId = adminAppsRes.body.data[0].id;
    const statusUpdateRes = await request('PUT', `/api/careers/admin/applications/${candidateId}/status`, {
      status: 'Shortlisted'
    });
    assert(statusUpdateRes.status === 200 && statusUpdateRes.body.data.status === 'Shortlisted', 'PUT /api/careers/admin/applications/:id/status updated candidate to Shortlisted');

    // 9. Separate Admin User Creation & Independent Login Test
    console.log('\n--- 9. Separate Admin User Creation & Independent Login ---');
    const testUsername = `manager_${Date.now()}`;
    const testEmail = `${testUsername}@hysys.com`;
    const testPass = 'Manager@123456';

    const createUserRes = await request('POST', '/api/auth/users', {
      username: testUsername,
      email: testEmail,
      password: testPass,
      role: 'admin'
    });
    assert(createUserRes.status === 201 && createUserRes.body.success === true, 'POST /api/auth/users created separate admin account');

    // Test separate login for the new manager user
    authToken = ''; // clear token
    const managerLoginRes = await request('POST', '/api/auth/login', {
      username: testUsername,
      password: testPass
    });
    assert(managerLoginRes.status === 200 && !!managerLoginRes.body.data.token, 'POST /api/auth/login authenticated new separate user and issued dedicated JWT');
    
    // Verify authenticated profile for new user
    authToken = managerLoginRes.body.data.token;
    const managerMeRes = await request('GET', '/api/auth/me');
    assert(managerMeRes.status === 200 && managerMeRes.body.data.admin.username === testUsername, 'GET /api/auth/me confirmed independent session for new manager');

    // Clean up temporary test file
    if (fs.existsSync(testResumePath)) {
      fs.unlinkSync(testResumePath);
    }

    console.log('\n===============================================================');
    console.log(`📊 TEST RESULTS: ${passed} Passed, ${failed} Failed`);
    console.log('===============================================================');

    if (failed > 0) {
      process.exit(1);
    } else {
      console.log('🎉 ALL BACKEND API & CMS TESTS PASSED SUCCESSFULLY!\n');
      process.exit(0);
    }
  } catch (err) {
    console.error('Fatal test error:', err);
    process.exit(1);
  }
}

// Start server in-process if not already running
const server = require('./server');
setTimeout(() => {
  runTests();
}, 1500);
