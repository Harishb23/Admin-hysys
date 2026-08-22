/**
 * Hysys Admin Control Panel - Core Application Logic
 */

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  checkAuthAndRender();
});

// Current active view state
let currentTab = 'dashboard';

function initTheme() {
  const savedTheme = localStorage.getItem('hysys_admin_theme') || 'dark';
  document.documentElement.setAttribute('data-theme', savedTheme);
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'dark';
  const newTheme = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', newTheme);
  localStorage.setItem('hysys_admin_theme', newTheme);
}

function togglePasswordVisibility() {
  const passInput = document.getElementById('loginPassword');
  const eyeOpen = document.getElementById('eyeIconOpen');
  const eyeClosed = document.getElementById('eyeIconClosed');
  if (!passInput) return;

  if (passInput.type === 'password') {
    passInput.type = 'text';
    if (eyeOpen) eyeOpen.style.display = 'none';
    if (eyeClosed) eyeClosed.style.display = 'block';
  } else {
    passInput.type = 'password';
    if (eyeOpen) eyeOpen.style.display = 'block';
    if (eyeClosed) eyeClosed.style.display = 'none';
  }
}

async function checkAuthAndRender() {
  const token = API.getToken();
  const authWrapper = document.getElementById('authWrapper');
  const appContainer = document.getElementById('appContainer');

  if (!token) {
    authWrapper.style.display = 'flex';
    appContainer.style.display = 'none';
    setupLoginForm();
    return;
  }

  try {
    const meRes = await API.getMe();
    if (meRes && meRes.success) {
      authWrapper.style.display = 'none';
      appContainer.style.display = 'flex';
      setupUserDisplay(meRes.data.admin);
      setupNavigation();
      switchTab('dashboard');
    }
  } catch (e) {
    authWrapper.style.display = 'flex';
    appContainer.style.display = 'none';
    setupLoginForm();
  }
}

let currentAdminUser = null;

const ROLE_PERMISSIONS = {
  superadmin: ['dashboard', 'jobs', 'applications', 'stats', 'insights', 'services', 'testimonials', 'inquiries', 'settings', 'users'],
  admin: ['dashboard', 'jobs', 'applications', 'stats', 'insights', 'services', 'testimonials', 'inquiries', 'settings', 'users'],
  editor: ['dashboard', 'stats', 'insights', 'services', 'testimonials', 'inquiries'],
  hr: ['dashboard', 'jobs', 'applications', 'inquiries']
};

function hasAccess(tab) {
  if (!currentAdminUser) return true;
  const role = (currentAdminUser.role || 'admin').toLowerCase();
  const allowedTabs = ROLE_PERMISSIONS[role] || ROLE_PERMISSIONS.admin;
  return allowedTabs.includes(tab);
}

function applyRoleBasedUI(admin) {
  currentAdminUser = admin;
  const role = (admin.role || 'admin').toLowerCase();
  const allowedTabs = ROLE_PERMISSIONS[role] || ROLE_PERMISSIONS.admin;

  // Filter sidebar navigation links
  const menuLinks = document.querySelectorAll('.sidebar-menu .menu-link[data-tab]');
  menuLinks.forEach(link => {
    const tab = link.getAttribute('data-tab');
    const li = link.closest('.menu-item');
    if (li) {
      if (allowedTabs.includes(tab)) {
        li.style.display = '';
      } else {
        li.style.display = 'none';
      }
    }
  });

  // Hide empty section headers if all children are hidden
  const menuSections = document.querySelectorAll('.sidebar-menu .menu-section');
  menuSections.forEach(section => {
    let nextEl = section.nextElementSibling;
    let hasVisibleItems = false;
    while (nextEl && !nextEl.classList.contains('menu-section')) {
      if (nextEl.classList.contains('menu-item') && nextEl.style.display !== 'none') {
        hasVisibleItems = true;
        break;
      }
      nextEl = nextEl.nextElementSibling;
    }
    section.style.display = hasVisibleItems ? '' : 'none';
  });
}

function setupUserDisplay(admin) {
  currentAdminUser = admin;
  const nameEl = document.getElementById('adminUsername');
  const roleEl = document.getElementById('adminRole');
  const avatarEl = document.getElementById('adminAvatar');
  if (nameEl) nameEl.textContent = admin.username;
  
  const roleLabels = {
    superadmin: 'Super Admin',
    admin: 'Administrator',
    editor: 'Content Editor',
    hr: 'HR Recruitment'
  };
  if (roleEl) roleEl.textContent = roleLabels[admin.role?.toLowerCase()] || admin.role || 'Admin';
  if (avatarEl) avatarEl.textContent = admin.username.charAt(0).toUpperCase();

  applyRoleBasedUI(admin);
}

function setupLoginForm() {
  const form = document.getElementById('loginForm');
  if (!form) return;

  form.onsubmit = async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]');
    const username = document.getElementById('loginUsername').value;
    const password = document.getElementById('loginPassword').value;

    btn.disabled = true;
    btn.textContent = 'Authenticating...';

    try {
      await API.login(username, password);
      showToast('Logged in successfully!');
      checkAuthAndRender();
    } catch (err) {
      showToast(err.message || 'Login failed. Please check credentials.', 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Sign In to Dashboard';
    }
  };
}

function setupNavigation() {
  const navLinks = document.querySelectorAll('.menu-link[data-tab]');
  navLinks.forEach(link => {
    link.onclick = (e) => {
      e.preventDefault();
      const tab = link.getAttribute('data-tab');
      switchTab(tab);
    };
  });
}

function switchTab(tab) {
  if (!hasAccess(tab)) {
    showToast(`Access restricted: Your '${currentAdminUser?.role || 'user'}' role cannot access this section.`, 'error');
    tab = 'dashboard';
  }

  currentTab = tab;
  document.querySelectorAll('.menu-link').forEach(l => l.classList.remove('active'));
  const activeLink = document.querySelector(`.menu-link[data-tab="${tab}"]`);
  if (activeLink) activeLink.classList.add('active');

  const titleEl = document.getElementById('pageTitle');
  const contentEl = document.getElementById('tabContent');

  if (!contentEl) return;

  contentEl.innerHTML = `
    <div style="text-align: center; padding: 60px 0; color: var(--text-muted);">
      <div style="font-size: 24px; margin-bottom: 8px;">⏳</div>
      <div>Loading module data...</div>
    </div>
  `;

  switch (tab) {
    case 'dashboard':
      if (titleEl) titleEl.textContent = 'Dashboard Overview';
      renderDashboard();
      break;
    case 'jobs':
      if (titleEl) titleEl.textContent = 'Careers & Openings';
      renderJobs();
      break;
    case 'applications':
      if (titleEl) titleEl.textContent = 'Candidate Applications & Resumes';
      renderApplications();
      break;
    case 'stats':
      if (titleEl) titleEl.textContent = 'Homepage Metrics & Stats Widgets';
      renderHomepageStats();
      break;
    case 'insights':
      if (titleEl) titleEl.textContent = 'Insights & Articles';
      renderInsights();
      break;
    case 'services':
      if (titleEl) titleEl.textContent = 'Services & Solutions';
      renderServices();
      break;
    case 'testimonials':
      if (titleEl) titleEl.textContent = 'Client Testimonials';
      renderTestimonials();
      break;
    case 'inquiries':
      if (titleEl) titleEl.textContent = 'Contact Inquiries & Leads';
      renderInquiries();
      break;
    case 'settings':
      if (titleEl) titleEl.textContent = 'Global Site Settings';
      renderSettings();
      break;
    case 'users':
      if (titleEl) titleEl.textContent = 'Admin Logins & User Management';
      renderUsers();
      break;
  }
}

/* ==========================================================================
   DASHBOARD OVERVIEW TAB
   ========================================================================== */async function renderDashboard() {
  try {
    const res = await API.getDashboardStats();
    const stats = res.data.kpis;
    const recent = res.data.recentActivity;

    const contentEl = document.getElementById('tabContent');
    contentEl.innerHTML = `
      <div class="kpi-grid">
        ${hasAccess('applications') ? `
          <div class="kpi-card" onclick="switchTab('applications')" style="cursor: pointer;">
            <div class="kpi-header">
              <span class="kpi-title">Candidate Applications</span>
              <div class="kpi-icon" style="background: rgba(59, 130, 246, 0.15); color: #3b82f6;">📄</div>
            </div>
            <div class="kpi-value">${stats.totalApplications}</div>
            <div class="kpi-footer" style="color: ${stats.unreadResumes > 0 ? 'var(--info)' : 'var(--text-dim)'};">
              ${stats.unreadResumes} unreviewed resumes
            </div>
          </div>
        ` : ''}

        ${hasAccess('jobs') ? `
          <div class="kpi-card" onclick="switchTab('jobs')" style="cursor: pointer;">
            <div class="kpi-header">
              <span class="kpi-title">Active Job Postings</span>
              <div class="kpi-icon" style="background: rgba(16, 185, 129, 0.15); color: #10b981;">💼</div>
            </div>
            <div class="kpi-value">${stats.activeJobs}</div>
            <div class="kpi-footer">Careers page listings</div>
          </div>
        ` : ''}

        ${hasAccess('insights') ? `
          <div class="kpi-card" onclick="switchTab('insights')" style="cursor: pointer;">
            <div class="kpi-header">
              <span class="kpi-title">Published Articles</span>
              <div class="kpi-icon" style="background: rgba(168, 85, 247, 0.15); color: #a855f7;">✍️</div>
            </div>
            <div class="kpi-value">${stats.publishedInsights}</div>
            <div class="kpi-footer">Insights & Case Studies</div>
          </div>
        ` : ''}

        ${hasAccess('inquiries') ? `
          <div class="kpi-card" onclick="switchTab('inquiries')" style="cursor: pointer;">
            <div class="kpi-header">
              <span class="kpi-title">Inquiries & Leads</span>
              <div class="kpi-icon" style="background: rgba(245, 158, 11, 0.15); color: #f59e0b;">💬</div>
            </div>
            <div class="kpi-value">${stats.totalInquiries}</div>
            <div class="kpi-footer" style="color: ${stats.newInquiries > 0 ? 'var(--warning)' : 'var(--text-dim)'};">
              ${stats.newInquiries} new client contacts
            </div>
          </div>
        ` : ''}
      </div>

      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(400px, 1fr)); gap: 24px;">
        ${hasAccess('applications') ? `
          <!-- Recent Applications -->
          <div class="panel">
            <div class="panel-header">
              <h3 class="panel-title">Recent Career Applications</h3>
              <button class="btn btn-sm btn-secondary" onclick="switchTab('applications')">View All</button>
            </div>
            <div class="table-responsive">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Candidate</th>
                    <th>Position</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  ${recent.applications.length === 0 ? `<tr><td colspan="3" style="text-align: center; color: var(--text-dim);">No applications received yet.</td></tr>` : 
                    recent.applications.map(a => `
                      <tr>
                        <td>
                          <strong>${escapeHtml(a.full_name)}</strong><br/>
                          <span style="font-size: 12px; color: var(--text-muted);">${escapeHtml(a.email)}</span>
                        </td>
                        <td>${escapeHtml(a.job_title || a.area_of_interest || 'General')}</td>
                        <td><span class="badge-status badge-${(a.status || 'new').toLowerCase()}">${a.status}</span></td>
                      </tr>
                    `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        ` : ''}

        ${hasAccess('inquiries') ? `
          <!-- Recent Inquiries -->
          <div class="panel">
            <div class="panel-header">
              <h3 class="panel-title">Recent Website Leads</h3>
              <button class="btn btn-sm btn-secondary" onclick="switchTab('inquiries')">View All</button>
            </div>
            <div class="table-responsive">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Contact</th>
                    <th>Service</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  ${recent.inquiries.length === 0 ? `<tr><td colspan="3" style="text-align: center; color: var(--text-dim);">No inquiries yet.</td></tr>` : 
                    recent.inquiries.map(i => `
                      <tr>
                        <td>
                          <strong>${escapeHtml(i.name)}</strong><br/>
                          <span style="font-size: 12px; color: var(--text-muted);">${escapeHtml(i.email)}</span>
                        </td>
                        <td>${escapeHtml(i.service || 'General')}</td>
                        <td><span class="badge-status badge-${(i.status || 'new').toLowerCase()}">${i.status}</span></td>
                      </tr>
                    `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        ` : ''}
      </div>
    `;
  } catch (err) {
    showToast('Failed to load dashboard statistics', 'error');
  }
}

/* ==========================================================================
   CAREERS / JOB OPENINGS TAB
   ========================================================================== */
async function renderJobs() {
  try {
    const res = await API.getJobs();
    const jobs = res.data;

    const contentEl = document.getElementById('tabContent');
    contentEl.innerHTML = `
      <div class="panel">
        <div class="panel-header">
          <div>
            <h3 class="panel-title">Job Openings Management</h3>
            <p style="font-size: 13px; color: var(--text-muted); margin-top: 4px;">Create, edit, or archive careers published on the Hysys website.</p>
          </div>
          <button class="btn btn-primary" onclick="openJobModal()">
            <span>+</span> Post New Job
          </button>
        </div>

        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Title & Discipline</th>
                <th>Experience & Type</th>
                <th>Location</th>
                <th>Status</th>
                <th style="text-align: right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${jobs.length === 0 ? `<tr><td colspan="5" style="text-align: center; color: var(--text-dim); padding: 30px;">No job postings available.</td></tr>` :
                jobs.map(j => `
                  <tr>
                    <td>
                      <strong>${escapeHtml(j.title)}</strong><br/>
                      <span style="font-size: 12px; color: var(--accent-primary);">${escapeHtml(j.department)}</span>
                    </td>
                    <td>
                      ${escapeHtml(j.experienceLevel)}<br/>
                      <span style="font-size: 12px; color: var(--text-muted);">${escapeHtml(j.jobType || 'Full-time')}</span>
                    </td>
                    <td>${escapeHtml(j.location)}</td>
                    <td><span class="badge-status badge-${j.status}">${j.status}</span></td>
                    <td style="text-align: right;">
                      <button class="btn btn-sm btn-secondary" onclick="openJobModal(${j.id})">Edit</button>
                      <button class="btn btn-sm btn-danger" onclick="deleteJob(${j.id})">Delete</button>
                    </td>
                  </tr>
                `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  } catch (err) {
    showToast('Failed to load job listings', 'error');
  }
}

async function openJobModal(jobId = null) {
  let job = {
    title: '',
    department: 'Engineering',
    experienceLevel: '3-5 Years',
    location: 'Bangalore / Hybrid',
    jobType: 'Full-time',
    summary: '',
    responsibilities: [],
    requirements: [],
    status: 'published'
  };

  if (jobId) {
    const res = await API.request(`/careers/jobs/${jobId}`);
    job = res.data;
  }

  const modalHtml = `
    <div class="modal-backdrop show" id="jobModalBackdrop">
      <div class="modal modal-lg">
        <div class="modal-header">
          <h3 class="modal-title">${jobId ? 'Edit Job Opening' : 'Create Job Opening'}</h3>
          <button class="btn-icon" onclick="closeModal('jobModalBackdrop')">✕</button>
        </div>
        <form id="jobForm">
          <div class="modal-body">
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
              <div class="form-group">
                <label class="form-label">Job Title *</label>
                <input type="text" class="form-control" id="jobTitleInput" value="${escapeHtml(job.title)}" required placeholder="e.g. Senior AV Systems Integration Engineer" />
              </div>
              <div class="form-group">
                <label class="form-label">Department / Discipline *</label>
                <input type="text" class="form-control" id="jobDeptInput" value="${escapeHtml(job.department)}" required placeholder="e.g. Engineering" />
              </div>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 16px;">
              <div class="form-group">
                <label class="form-label">Experience Level *</label>
                <input type="text" class="form-control" id="jobExpInput" value="${escapeHtml(job.experienceLevel)}" required placeholder="e.g. 5+ Years" />
              </div>
              <div class="form-group">
                <label class="form-label">Location *</label>
                <input type="text" class="form-control" id="jobLocInput" value="${escapeHtml(job.location)}" required placeholder="e.g. Bangalore / On-site" />
              </div>
              <div class="form-group">
                <label class="form-label">Job Type</label>
                <select class="form-control" id="jobTypeInput">
                  <option value="Full-time" ${job.jobType === 'Full-time' ? 'selected' : ''}>Full-time</option>
                  <option value="Part-time" ${job.jobType === 'Part-time' ? 'selected' : ''}>Part-time</option>
                  <option value="Contract" ${job.jobType === 'Contract' ? 'selected' : ''}>Contract</option>
                  <option value="Internship" ${job.jobType === 'Internship' ? 'selected' : ''}>Internship</option>
                </select>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Role Summary</label>
              <textarea class="form-control" id="jobSummaryInput" rows="3" placeholder="Brief summary of the role...">${escapeHtml(job.summary || '')}</textarea>
            </div>

            <div class="form-group">
              <label class="form-label">Responsibilities (One item per line)</label>
              <textarea class="form-control" id="jobRespInput" rows="4" placeholder="Enter key responsibilities...">${Array.isArray(job.responsibilities) ? job.responsibilities.join('\n') : ''}</textarea>
            </div>

            <div class="form-group">
              <label class="form-label">Requirements (One item per line)</label>
              <textarea class="form-control" id="jobReqInput" rows="4" placeholder="Enter candidate qualifications...">${Array.isArray(job.requirements) ? job.requirements.join('\n') : ''}</textarea>
            </div>

            <div class="form-group">
              <label class="form-label">Publishing Status</label>
              <select class="form-control" id="jobStatusInput">
                <option value="published" ${job.status === 'published' ? 'selected' : ''}>Published (Active on website)</option>
                <option value="draft" ${job.status === 'draft' ? 'selected' : ''}>Draft</option>
                <option value="archived" ${job.status === 'archived' ? 'selected' : ''}>Archived</option>
              </select>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" onclick="closeModal('jobModalBackdrop')">Cancel</button>
            <button type="submit" class="btn btn-primary">${jobId ? 'Save Changes' : 'Create Job'}</button>
          </div>
        </form>
      </div>
    </div>
  `;

  renderModalContainer(modalHtml);

  document.getElementById('jobForm').onsubmit = async (e) => {
    e.preventDefault();
    const payload = {
      title: document.getElementById('jobTitleInput').value.trim(),
      department: document.getElementById('jobDeptInput').value.trim(),
      experienceLevel: document.getElementById('jobExpInput').value.trim(),
      location: document.getElementById('jobLocInput').value.trim(),
      jobType: document.getElementById('jobTypeInput').value,
      summary: document.getElementById('jobSummaryInput').value.trim(),
      responsibilities: document.getElementById('jobRespInput').value.split('\n').map(s => s.trim()).filter(Boolean),
      requirements: document.getElementById('jobReqInput').value.split('\n').map(s => s.trim()).filter(Boolean),
      status: document.getElementById('jobStatusInput').value
    };

    try {
      if (jobId) {
        await API.updateJob(jobId, payload);
        showToast('Job opening updated successfully!');
      } else {
        await API.createJob(payload);
        showToast('New job opening published!');
      }
      closeModal('jobModalBackdrop');
      renderJobs();
    } catch (err) {
      showToast(err.message || 'Failed to save job', 'error');
    }
  };
}

async function deleteJob(id) {
  const confirmed = await confirmDialog({
    title: 'Delete Job Opening',
    message: 'Are you sure you want to delete this job opening? Candidates will no longer be able to view or apply for this role.',
    confirmText: 'Delete Opening'
  });
  if (!confirmed) return;
  try {
    await API.deleteJob(id);
    showToast('Job opening deleted.');
    renderJobs();
  } catch (err) {
    showToast(err.message || 'Failed to delete job', 'error');
  }
}

/* ==========================================================================
   APPLICATIONS & RESUMES TAB
   ========================================================================== */
async function renderApplications(statusFilter = '') {
  try {
    const res = await API.getApplications({ status: statusFilter, limit: 50 });
    const apps = res.data;

    const contentEl = document.getElementById('tabContent');
    contentEl.innerHTML = `
      <div class="panel">
        <div class="panel-header">
          <div>
            <h3 class="panel-title">Received Applications & Resumes</h3>
            <p style="font-size: 13px; color: var(--text-muted); margin-top: 4px;">Candidate profiles, contact info, and uploaded PDF/DOCX resumes.</p>
          </div>
          <div class="panel-actions">
            <select class="form-control" style="width: 160px;" onchange="renderApplications(this.value)">
              <option value="" ${!statusFilter ? 'selected' : ''}>All Statuses</option>
              <option value="New" ${statusFilter === 'New' ? 'selected' : ''}>New Only</option>
              <option value="Reviewed" ${statusFilter === 'Reviewed' ? 'selected' : ''}>Reviewed</option>
              <option value="Shortlisted" ${statusFilter === 'Shortlisted' ? 'selected' : ''}>Shortlisted</option>
              <option value="Rejected" ${statusFilter === 'Rejected' ? 'selected' : ''}>Rejected</option>
            </select>
          </div>
        </div>

        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Candidate Name & Contact</th>
                <th>Role / Area</th>
                <th>Experience & Location</th>
                <th>Status</th>
                <th>Resume</th>
                <th style="text-align: right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${apps.length === 0 ? `<tr><td colspan="6" style="text-align: center; color: var(--text-dim); padding: 30px;">No applications found.</td></tr>` :
                apps.map(a => `
                  <tr>
                    <td>
                      <strong>${escapeHtml(a.full_name)}</strong><br/>
                      <span style="font-size: 12px; color: var(--text-muted);">${escapeHtml(a.email)}</span><br/>
                      <span style="font-size: 12px; color: var(--text-dim);">${escapeHtml(a.phone_number || 'No phone')}</span>
                    </td>
                    <td>
                      <strong>${escapeHtml(a.job_title || a.area_of_interest || 'General')}</strong>
                      ${a.portfolio_url ? `<br/><a href="${escapeHtml(a.portfolio_url)}" target="_blank" style="font-size: 12px; color: var(--accent-primary);">View Portfolio ↗</a>` : ''}
                    </td>
                    <td>
                      ${escapeHtml(a.experience_level || 'N/A')}<br/>
                      <span style="font-size: 12px; color: var(--text-dim);">${escapeHtml(a.location_preference || '')}</span>
                    </td>
                    <td>
                      <select class="form-control" style="padding: 4px 8px; font-size: 12px;" onchange="updateApplicantStatus(${a.id}, this.value)">
                        <option value="New" ${a.status === 'New' ? 'selected' : ''}>New</option>
                        <option value="Reviewed" ${a.status === 'Reviewed' ? 'selected' : ''}>Reviewed</option>
                        <option value="Shortlisted" ${a.status === 'Shortlisted' ? 'selected' : ''}>Shortlisted</option>
                        <option value="Rejected" ${a.status === 'Rejected' ? 'selected' : ''}>Rejected</option>
                      </select>
                    </td>
                    <td>
                      <a href="${API.getResumeDownloadUrl(a.id)}" target="_blank" class="btn btn-sm btn-primary" style="font-size: 11px;">
                        📥 Download
                      </a>
                    </td>
                    <td style="text-align: right;">
                      <button class="btn btn-sm btn-secondary" onclick="viewApplicantDetails(${a.id})">Details</button>
                      <button class="btn btn-sm btn-danger" onclick="deleteApplicant(${a.id})">✕</button>
                    </td>
                  </tr>
                `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  } catch (err) {
    showToast('Failed to load candidate applications', 'error');
  }
}

async function updateApplicantStatus(id, status) {
  try {
    await API.updateApplicationStatus(id, status);
    showToast(`Status updated to ${status}`);
  } catch (err) {
    showToast(err.message || 'Failed to update status', 'error');
  }
}

async function viewApplicantDetails(id) {
  try {
    const res = await API.request(`/careers/admin/applications/${id}`);
    const app = res.data;

    const modalHtml = `
      <div class="modal-backdrop show" id="appDetailsBackdrop">
        <div class="modal">
          <div class="modal-header">
            <h3 class="modal-title">Candidate Profile: ${escapeHtml(app.full_name)}</h3>
            <button class="btn-icon" onclick="closeModal('appDetailsBackdrop')">✕</button>
          </div>
          <div class="modal-body">
            <div style="background: var(--bg-card); padding: 16px; border-radius: 8px; margin-bottom: 16px; border: 1px solid var(--border-color);">
              <p><strong>Email:</strong> <a href="mailto:${escapeHtml(app.email)}" style="color: var(--accent-primary);">${escapeHtml(app.email)}</a></p>
              <p><strong>Phone:</strong> ${escapeHtml(app.phone_number || 'N/A')}</p>
              <p><strong>Applied Role:</strong> ${escapeHtml(app.job_title || app.area_of_interest || 'General')}</p>
              <p><strong>Experience:</strong> ${escapeHtml(app.experience_level || 'N/A')}</p>
              <p><strong>Location:</strong> ${escapeHtml(app.location_preference || 'N/A')}</p>
              ${app.portfolio_url ? `<p><strong>Portfolio:</strong> <a href="${escapeHtml(app.portfolio_url)}" target="_blank" style="color: var(--accent-primary);">${escapeHtml(app.portfolio_url)}</a></p>` : ''}
              <p><strong>Submitted:</strong> ${new Date(app.created_at).toLocaleString()}</p>
            </div>

            <div class="form-group">
              <label class="form-label">Cover Note / Message</label>
              <div style="background: var(--bg-input); padding: 12px; border-radius: 6px; font-size: 14px; line-height: 1.5; color: var(--text-main); max-height: 150px; overflow-y: auto;">
                ${app.cover_note ? escapeHtml(app.cover_note).replace(/\n/g, '<br/>') : '<em>No cover note provided.</em>'}
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <a href="${API.getResumeDownloadUrl(app.id)}" target="_blank" class="btn btn-primary">
              📥 Download Resume (${app.resume_original_name || 'File'})
            </a>
            <button type="button" class="btn btn-secondary" onclick="closeModal('appDetailsBackdrop')">Close</button>
          </div>
        </div>
      </div>
    `;

    renderModalContainer(modalHtml);
  } catch (err) {
    showToast('Failed to load application details', 'error');
  }
}

async function deleteApplicant(id) {
  const confirmed = await confirmDialog({
    title: 'Delete Applicant',
    message: 'Are you sure you want to delete this applicant and their attached resume document? This action cannot be undone.',
    confirmText: 'Delete Applicant'
  });
  if (!confirmed) return;
  try {
    await API.deleteApplication(id);
    showToast('Applicant record deleted.');
    renderApplications();
  } catch (err) {
    showToast(err.message || 'Failed to delete applicant', 'error');
  }
}

/* ==========================================================================
   INSIGHTS / ARTICLES TAB
   ========================================================================== */
async function renderInsights() {
  try {
    const res = await API.getArticles({ limit: 50 });
    const articles = res.data;

    const contentEl = document.getElementById('tabContent');
    contentEl.innerHTML = `
      <div class="panel">
        <div class="panel-header">
          <div>
            <h3 class="panel-title">Insights & Articles CMS</h3>
            <p style="font-size: 13px; color: var(--text-muted); margin-top: 4px;">Publish case studies, technical articles, and acoustic engineering breakthroughs.</p>
          </div>
          <button class="btn btn-primary" onclick="openArticleModal()">
            <span>+</span> Write New Article
          </button>
        </div>

        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Title & Slug</th>
                <th>Category</th>
                <th>Read Time & Views</th>
                <th>Status</th>
                <th style="text-align: right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${articles.length === 0 ? `<tr><td colspan="5" style="text-align: center; color: var(--text-dim); padding: 30px;">No articles yet.</td></tr>` :
                articles.map(art => `
                  <tr>
                    <td>
                      <strong>${escapeHtml(art.title)}</strong>
                      ${art.isFeatured ? '<span style="font-size: 10px; background: rgba(245, 158, 11, 0.2); color: #f59e0b; padding: 2px 6px; border-radius: 4px; margin-left: 6px; font-weight: 700;">FEATURED</span>' : ''}
                      <br/>
                      <span style="font-size: 12px; color: var(--text-dim);">${escapeHtml(art.slug)}</span>
                    </td>
                    <td><span class="badge-status" style="background: rgba(59, 130, 246, 0.15); color: #3b82f6;">${escapeHtml(art.category)}</span></td>
                    <td>
                      ${escapeHtml(art.readTime || '5 min')}<br/>
                      <span style="font-size: 12px; color: var(--text-muted);">👁️ ${art.views_count || 0} views</span>
                    </td>
                    <td><span class="badge-status badge-${art.status}">${art.status}</span></td>
                    <td style="text-align: right;">
                      <button class="btn btn-sm btn-secondary" onclick="openArticleModal(${art.id})">Edit</button>
                      <button class="btn btn-sm btn-danger" onclick="deleteArticle(${art.id})">Delete</button>
                    </td>
                  </tr>
                `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  } catch (err) {
    showToast('Failed to load articles', 'error');
  }
}

async function openArticleModal(artId = null) {
  let art = {
    title: '',
    slug: '',
    category: 'Home Cinema',
    categorySlug: 'home-cinema',
    date: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
    readTime: '5 min read',
    featuredImage: '',
    isFeatured: 0,
    excerpt: '',
    content: '',
    seoTitle: '',
    seoDescription: '',
    status: 'published'
  };

  if (artId) {
    const res = await API.getArticle(artId);
    art = res.data;
  }

  const modalHtml = `
    <div class="modal-backdrop show" id="articleModalBackdrop">
      <div class="modal modal-lg">
        <div class="modal-header">
          <h3 class="modal-title">${artId ? 'Edit Article' : 'Write New Article'}</h3>
          <button class="btn-icon" onclick="closeModal('articleModalBackdrop')">✕</button>
        </div>
        <form id="articleForm">
          <div class="modal-body">
            <div class="form-group">
              <label class="form-label">Article Title *</label>
              <input type="text" class="form-control" id="artTitleInput" value="${escapeHtml(art.title)}" required placeholder="e.g. Architectural Acoustics & Immersive Sound" />
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
              <div class="form-group">
                <label class="form-label">Category *</label>
                <select class="form-control" id="artCatInput">
                  <option value="Home Cinema" ${art.category === 'Home Cinema' ? 'selected' : ''}>Home Cinema</option>
                  <option value="Smart Automation" ${art.category === 'Smart Automation' ? 'selected' : ''}>Smart Automation</option>
                  <option value="Corporate AV" ${art.category === 'Corporate AV' ? 'selected' : ''}>Corporate AV</option>
                  <option value="Spatial Audio" ${art.category === 'Spatial Audio' ? 'selected' : ''}>Spatial Audio</option>
                  <option value="Architectural Lighting" ${art.category === 'Architectural Lighting' ? 'selected' : ''}>Architectural Lighting</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Read Time</label>
                <input type="text" class="form-control" id="artReadTimeInput" value="${escapeHtml(art.readTime || '5 min read')}" placeholder="e.g. 6 min read" />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Featured Image URL or Upload</label>
              <div style="display: flex; gap: 10px;">
                <input type="text" class="form-control" id="artImgInput" value="${escapeHtml(art.featuredImage || '')}" placeholder="https://images.unsplash.com/... or upload" />
                <label class="btn btn-secondary" style="cursor: pointer; white-space: nowrap;">
                  Upload Image
                  <input type="file" id="artImgFile" accept="image/*" style="display: none;" onchange="handleImageUpload(this, 'artImgInput')" />
                </label>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Short Excerpt / Summary</label>
              <textarea class="form-control" id="artExcerptInput" rows="2" placeholder="Brief 2-sentence summary for previews...">${escapeHtml(art.excerpt || '')}</textarea>
            </div>

            <div class="form-group">
              <label class="form-label">Article Body (Markdown / Rich Content) *</label>
              <textarea class="form-control" id="artContentInput" rows="10" required placeholder="# Write article content in Markdown or HTML...">${escapeHtml(art.content || '')}</textarea>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
              <div class="form-group">
                <label class="form-label">Publishing Status</label>
                <select class="form-control" id="artStatusInput">
                  <option value="published" ${art.status === 'published' ? 'selected' : ''}>Published</option>
                  <option value="draft" ${art.status === 'draft' ? 'selected' : ''}>Draft</option>
                </select>
              </div>
              <div class="form-group" style="display: flex; align-items: center; gap: 10px; margin-top: 28px;">
                <input type="checkbox" id="artFeaturedInput" ${art.isFeatured ? 'checked' : ''} style="width: 18px; height: 18px;" />
                <label for="artFeaturedInput" style="font-size: 14px; font-weight: 600; cursor: pointer;">Featured on Homepage</label>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" onclick="closeModal('articleModalBackdrop')">Cancel</button>
            <button type="submit" class="btn btn-primary">${artId ? 'Update Article' : 'Publish Article'}</button>
          </div>
        </form>
      </div>
    </div>
  `;

  renderModalContainer(modalHtml);

  document.getElementById('articleForm').onsubmit = async (e) => {
    e.preventDefault();
    const payload = {
      title: document.getElementById('artTitleInput').value.trim(),
      category: document.getElementById('artCatInput').value,
      readTime: document.getElementById('artReadTimeInput').value.trim(),
      featuredImage: document.getElementById('artImgInput').value.trim(),
      excerpt: document.getElementById('artExcerptInput').value.trim(),
      content: document.getElementById('artContentInput').value.trim(),
      status: document.getElementById('artStatusInput').value,
      isFeatured: document.getElementById('artFeaturedInput').checked ? 1 : 0
    };

    try {
      if (artId) {
        await API.updateArticle(artId, payload);
        showToast('Article updated successfully!');
      } else {
        await API.createArticle(payload);
        showToast('New article published!');
      }
      closeModal('articleModalBackdrop');
      renderInsights();
    } catch (err) {
      showToast(err.message || 'Failed to save article', 'error');
    }
  };
}

async function handleImageUpload(inputEl, targetInputId) {
  if (!inputEl.files || !inputEl.files[0]) return;
  const file = inputEl.files[0];
  try {
    showToast('Uploading image...', 'info');
    const res = await API.uploadImage(file);
    document.getElementById(targetInputId).value = res.data.url;
    showToast('Image uploaded successfully!');
  } catch (err) {
    showToast(err.message || 'Failed to upload image', 'error');
  }
}

async function deleteArticle(id) {
  const confirmed = await confirmDialog({
    title: 'Delete Article',
    message: 'Are you sure you want to delete this article? It will be permanently removed from both the Admin CMS and the public Knowledge Hub.',
    confirmText: 'Delete Article'
  });
  if (!confirmed) return;
  try {
    await API.deleteArticle(id);
    showToast('Article deleted.');
    renderInsights();
  } catch (err) {
    showToast(err.message || 'Failed to delete article', 'error');
  }
}

/* ==========================================================================
   INQUIRIES & CONTACTS TAB (WITH CSV EXPORT)
   ========================================================================== */
async function renderInquiries(statusFilter = '') {
  try {
    const res = await API.getInquiries({ status: statusFilter, limit: 50 });
    const inquiries = res.data;

    const contentEl = document.getElementById('tabContent');
    contentEl.innerHTML = `
      <div class="panel">
        <div class="panel-header">
          <div>
            <h3 class="panel-title">Contact Inquiries & Incoming Leads</h3>
            <p style="font-size: 13px; color: var(--text-muted); margin-top: 4px;">Potential customer leads captured from contact & consultation forms.</p>
          </div>
          <div class="panel-actions">
            <button class="btn btn-secondary" onclick="API.exportInquiriesCsv()">
              📊 Export CSV
            </button>
            <select class="form-control" style="width: 150px;" onchange="renderInquiries(this.value)">
              <option value="" ${!statusFilter ? 'selected' : ''}>All Leads</option>
              <option value="New" ${statusFilter === 'New' ? 'selected' : ''}>New</option>
              <option value="Contacted" ${statusFilter === 'Contacted' ? 'selected' : ''}>Contacted</option>
              <option value="Closed" ${statusFilter === 'Closed' ? 'selected' : ''}>Closed</option>
            </select>
          </div>
        </div>

        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Client Name & Email</th>
                <th>Phone</th>
                <th>Service Interest</th>
                <th>Message</th>
                <th>Status</th>
                <th style="text-align: right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${inquiries.length === 0 ? `<tr><td colspan="6" style="text-align: center; color: var(--text-dim); padding: 30px;">No inquiries recorded.</td></tr>` :
                inquiries.map(inq => `
                  <tr>
                    <td>
                      <strong>${escapeHtml(inq.name)}</strong><br/>
                      <a href="mailto:${escapeHtml(inq.email)}" style="font-size: 12px; color: var(--accent-primary);">${escapeHtml(inq.email)}</a>
                    </td>
                    <td>${escapeHtml(inq.phone || 'N/A')}</td>
                    <td><span class="badge-status" style="background: rgba(14, 165, 233, 0.15); color: #0ea5e9;">${escapeHtml(inq.service || 'General')}</span></td>
                    <td style="max-width: 250px;">
                      <div style="font-size: 13px; color: var(--text-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                        ${escapeHtml(inq.message)}
                      </div>
                    </td>
                    <td>
                      <select class="form-control" style="padding: 4px 8px; font-size: 12px;" onchange="updateInquiryStatus(${inq.id}, this.value)">
                        <option value="New" ${inq.status === 'New' ? 'selected' : ''}>New</option>
                        <option value="Contacted" ${inq.status === 'Contacted' ? 'selected' : ''}>Contacted</option>
                        <option value="Closed" ${inq.status === 'Closed' ? 'selected' : ''}>Closed</option>
                      </select>
                    </td>
                    <td style="text-align: right;">
                      <button class="btn btn-sm btn-danger" onclick="deleteInquiry(${inq.id})">✕</button>
                    </td>
                  </tr>
                `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  } catch (err) {
    showToast('Failed to load inquiries', 'error');
  }
}

async function updateInquiryStatus(id, status) {
  try {
    await API.updateInquiryStatus(id, status);
    showToast(`Inquiry status updated to ${status}`);
  } catch (err) {
    showToast(err.message || 'Failed to update status', 'error');
  }
}

async function deleteInquiry(id) {
  const confirmed = await confirmDialog({
    title: 'Delete Inquiry Lead',
    message: 'Are you sure you want to delete this customer contact inquiry? All requirement details will be erased.',
    confirmText: 'Delete Lead'
  });
  if (!confirmed) return;
  try {
    await API.deleteInquiry(id);
    showToast('Inquiry deleted.');
    renderInquiries();
  } catch (err) {
    showToast(err.message || 'Failed to delete inquiry', 'error');
  }
}

/* ==========================================================================
   SERVICES & SOLUTIONS TAB
   ========================================================================== */
let currentServicesCache = [];

async function renderServices() {
  try {
    const res = await API.getServices();
    const services = res.data || [];
    currentServicesCache = services;

    const contentEl = document.getElementById('tabContent');
    contentEl.innerHTML = `
      <div class="panel">
        <div class="panel-header">
          <div>
            <h3 class="panel-title">Services & Solutions</h3>
            <p style="font-size: 13px; color: var(--text-muted); margin-top: 4px;">Architectural audio, cinema acoustics, and enterprise solutions.</p>
          </div>
          <button class="btn btn-primary" onclick="openServiceModal()">
            <span>+</span> Add Service
          </button>
        </div>

        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th style="width: 70px;">Image</th>
                <th>Title & Slug</th>
                <th>Badge</th>
                <th>Tagline & Disciplines</th>
                <th>Status</th>
                <th style="text-align: right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${services.length === 0 ? `<tr><td colspan="6" style="text-align: center; color: var(--text-dim); padding: 30px;">No services added yet.</td></tr>` :
                services.map(s => `
                  <tr>
                    <td>
                      <div style="width: 50px; height: 50px; border-radius: 8px; overflow: hidden; background: var(--bg-input); border: 1px solid var(--border-color); display: flex; align-items: center; justify-content: center;">
                        ${s.image ? `<img src="${escapeHtml(s.image)}" alt="" style="width: 100%; height: 100%; object-fit: cover;" onerror="this.src='https://images.unsplash.com/photo-1517502884422-41eaead166d4?auto=format&fit=crop&w=120&q=80'" />` : `<span style="font-size: 20px;">🛠️</span>`}
                      </div>
                    </td>
                    <td>
                      <strong>${escapeHtml(s.title)}</strong><br/>
                      <span style="font-size: 12px; color: var(--text-dim);">${escapeHtml(s.slug)}</span>
                    </td>
                    <td><span class="badge-status badge-new">${escapeHtml(s.badge || 'Solution')}</span></td>
                    <td style="max-width: 280px; font-size: 13px; color: var(--text-muted);">
                      <div>${escapeHtml(s.tagline || '')}</div>
                      ${Array.isArray(s.features) && s.features.length > 0 ? `
                        <div style="display: flex; flex-wrap: wrap; gap: 4px; margin-top: 4px;">
                          ${s.features.map(f => `<span style="font-size: 10px; background: rgba(59, 130, 246, 0.1); color: var(--accent-primary); padding: 1px 6px; border-radius: 4px;">${escapeHtml(f)}</span>`).join('')}
                        </div>
                      ` : ''}
                    </td>
                    <td><span class="badge-status badge-${s.status}">${s.status}</span></td>
                    <td style="text-align: right; white-space: nowrap;">
                      <button class="btn btn-sm btn-secondary" onclick="openServiceModal(${s.id})">Edit</button>
                      <button class="btn btn-sm btn-danger" onclick="deleteService(${s.id})">Delete</button>
                    </td>
                  </tr>
                `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  } catch (err) {
    showToast('Failed to load services', 'error');
  }
}

async function openServiceModal(serviceId = null) {
  let service = {
    title: '',
    slug: '',
    badge: 'Architectural Synergy',
    tagline: '01 / DESIGN',
    description: '',
    image: '',
    features: [],
    status: 'published'
  };

  if (serviceId) {
    const fromCache = currentServicesCache.find(s => String(s.id) === String(serviceId));
    if (fromCache) {
      service = { ...fromCache };
    } else {
      try {
        const res = await API.getService(serviceId);
        if (res && res.data) {
          service = res.data;
        }
      } catch (e) {
        console.warn('Failed to fetch service details from API:', e);
      }
    }
  }

  const featuresCsv = Array.isArray(service.features) ? service.features.join(', ') : (service.features || '');

  const modalHtml = `
    <div class="modal-backdrop show" id="serviceModalBackdrop">
      <div class="modal" style="max-width: 650px; max-height: 90vh; overflow-y: auto;">
        <div class="modal-header">
          <h3 class="modal-title">${serviceId ? 'Edit Service' : 'Add Service'}</h3>
          <button class="btn-icon" onclick="closeModal('serviceModalBackdrop')">✕</button>
        </div>
        <form id="serviceForm">
          <div class="modal-body">
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
              <div class="form-group">
                <label class="form-label">Service Title *</label>
                <input type="text" class="form-control" id="servTitle" value="${escapeHtml(service.title)}" required placeholder="e.g. AV Design & Consulting" oninput="if (!${Boolean(serviceId)}) document.getElementById('servSlug').value = generateSlug(this.value);" />
              </div>
              <div class="form-group">
                <label class="form-label">URL Slug *</label>
                <input type="text" class="form-control" id="servSlug" value="${escapeHtml(service.slug)}" required placeholder="e.g. av-design-consulting" />
              </div>
            </div>

            <!-- Featured Image Upload -->
            <div class="form-group">
              <label class="form-label">Showcase Image (URL or Upload)</label>
              <div style="display: flex; gap: 10px;">
                <input type="text" class="form-control" id="servImage" value="${escapeHtml(service.image || '')}" placeholder="https://... or upload below" />
                <button type="button" class="btn btn-secondary" onclick="triggerImageUpload('servImage')" style="white-space: nowrap;">
                  📁 Upload Image
                </button>
              </div>
              <input type="file" id="servImageFile" style="display: none;" accept="image/*" onchange="uploadImageFile(this, 'servImage')" />
              <small style="color: var(--text-dim); display: block; margin-top: 4px;">Recommended: 1200x800 high-resolution architectural photo.</small>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
              <div class="form-group">
                <label class="form-label">Badge Tag</label>
                <input type="text" class="form-control" id="servBadge" value="${escapeHtml(service.badge || '')}" placeholder="e.g. Architectural Synergy" />
              </div>
              <div class="form-group">
                <label class="form-label">Eyebrow / Step Tagline</label>
                <input type="text" class="form-control" id="servTagline" value="${escapeHtml(service.tagline || '')}" placeholder="e.g. 01 / DESIGN" />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Core Disciplines / Capabilities (Comma separated)</label>
              <input type="text" class="form-control" id="servFeatures" value="${escapeHtml(featuresCsv)}" placeholder="Space Planning, AV Strategy, System Design, Technology Consulting" />
            </div>

            <div class="form-group">
              <label class="form-label">Service Description</label>
              <textarea class="form-control" id="servDesc" rows="4" placeholder="Detailed description of the service and customer value...">${escapeHtml(service.description || '')}</textarea>
            </div>

            <div class="form-group">
              <label class="form-label">Publishing Status</label>
              <select class="form-control" id="servStatus">
                <option value="published" ${service.status === 'published' ? 'selected' : ''}>Published (Visible on Website)</option>
                <option value="draft" ${service.status === 'draft' ? 'selected' : ''}>Draft (Hidden)</option>
              </select>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" onclick="closeModal('serviceModalBackdrop')">Cancel</button>
            <button type="submit" class="btn btn-primary">${serviceId ? 'Update Service' : 'Save & Publish Service'}</button>
          </div>
        </form>
      </div>
    </div>
  `;

  renderModalContainer(modalHtml);

  document.getElementById('serviceForm').onsubmit = async (e) => {
    e.preventDefault();
    const rawFeats = document.getElementById('servFeatures').value;
    const features = rawFeats.split(',').map(f => f.trim()).filter(Boolean);

    const payload = {
      title: document.getElementById('servTitle').value.trim(),
      slug: document.getElementById('servSlug').value.trim(),
      image: document.getElementById('servImage').value.trim(),
      badge: document.getElementById('servBadge').value.trim(),
      tagline: document.getElementById('servTagline').value.trim(),
      description: document.getElementById('servDesc').value.trim(),
      features: features,
      status: document.getElementById('servStatus').value
    };

    try {
      if (serviceId) {
        await API.updateService(serviceId, payload);
        showToast('Service updated successfully!');
      } else {
        await API.createService(payload);
        showToast('Service created successfully!');
      }
      closeModal('serviceModalBackdrop');
      renderServices();
    } catch (err) {
      showToast(err.message || 'Failed to save service', 'error');
    }
  };
}

async function deleteService(id) {
  const confirmed = await confirmDialog({
    title: 'Delete Service Solution',
    message: 'Are you sure you want to delete this service solution entry?',
    confirmText: 'Delete Service'
  });
  if (!confirmed) return;
  try {
    await API.deleteService(id);
    showToast('Service deleted.');
    renderServices();
  } catch (err) {
    showToast(err.message || 'Failed to delete service', 'error');
  }
}

/* ==========================================================================
   TESTIMONIALS TAB
   ========================================================================== */
async function renderTestimonials() {
  try {
    const res = await API.getTestimonials();
    const testimonials = res.data;

    const contentEl = document.getElementById('tabContent');
    contentEl.innerHTML = `
      <div class="panel">
        <div class="panel-header">
          <div>
            <h3 class="panel-title">Client & Partner Testimonials</h3>
            <p style="font-size: 13px; color: var(--text-muted); margin-top: 4px;">Manage client feedback and luxury architectural reviews.</p>
          </div>
          <button class="btn btn-primary" onclick="openTestimonialModal()">
            <span>+</span> Add Testimonial
          </button>
        </div>

        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Client Name & Role</th>
                <th>Quote</th>
                <th>Rating</th>
                <th>Department</th>
                <th style="text-align: right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${testimonials.length === 0 ? `<tr><td colspan="5" style="text-align: center; color: var(--text-dim); padding: 30px;">No testimonials yet.</td></tr>` :
                testimonials.map(t => `
                  <tr>
                    <td>
                      <strong>${escapeHtml(t.name)}</strong><br/>
                      <span style="font-size: 12px; color: var(--text-muted);">${escapeHtml(t.role || '')}</span>
                    </td>
                    <td style="max-width: 300px; font-size: 13px; color: var(--text-muted);">
                      "${escapeHtml(t.quote)}"
                    </td>
                    <td>${'⭐'.repeat(t.rating || 5)}</td>
                    <td>${escapeHtml(t.department || 'General')}</td>
                    <td style="text-align: right;">
                      <button class="btn btn-sm btn-danger" onclick="deleteTestimonial(${t.id})">Delete</button>
                    </td>
                  </tr>
                `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  } catch (err) {
    showToast('Failed to load testimonials', 'error');
  }
}

async function openTestimonialModal() {
  const modalHtml = `
    <div class="modal-backdrop show" id="testModalBackdrop">
      <div class="modal">
        <div class="modal-header">
          <h3 class="modal-title">Add Client Testimonial</h3>
          <button class="btn-icon" onclick="closeModal('testModalBackdrop')">✕</button>
        </div>
        <form id="testimonialForm">
          <div class="modal-body">
            <div class="form-group">
              <label class="form-label">Client / Partner Name *</label>
              <input type="text" class="form-control" id="testName" required placeholder="e.g. Rajesh Varma" />
            </div>
            <div class="form-group">
              <label class="form-label">Role & Company</label>
              <input type="text" class="form-control" id="testRole" placeholder="e.g. Principal Architect, Studio Forma" />
            </div>
            <div class="form-group">
              <label class="form-label">Quote *</label>
              <textarea class="form-control" id="testQuote" rows="4" required placeholder="Testimonial text..."></textarea>
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
              <div class="form-group">
                <label class="form-label">Rating (Stars)</label>
                <select class="form-control" id="testRating">
                  <option value="5">5 Stars (⭐⭐⭐⭐⭐)</option>
                  <option value="4">4 Stars (⭐⭐⭐⭐)</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Department / Tag</label>
                <input type="text" class="form-control" id="testDept" placeholder="e.g. Residential Cinema" />
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" onclick="closeModal('testModalBackdrop')">Cancel</button>
            <button type="submit" class="btn btn-primary">Save Testimonial</button>
          </div>
        </form>
      </div>
    </div>
  `;

  renderModalContainer(modalHtml);

  document.getElementById('testimonialForm').onsubmit = async (e) => {
    e.preventDefault();
    const payload = {
      name: document.getElementById('testName').value.trim(),
      role: document.getElementById('testRole').value.trim(),
      quote: document.getElementById('testQuote').value.trim(),
      rating: parseInt(document.getElementById('testRating').value, 10),
      department: document.getElementById('testDept').value.trim()
    };

    try {
      await API.createTestimonial(payload);
      showToast('Testimonial added successfully!');
      closeModal('testModalBackdrop');
      renderTestimonials();
    } catch (err) {
      showToast(err.message || 'Failed to save testimonial', 'error');
    }
  };
}

async function deleteTestimonial(id) {
  const confirmed = await confirmDialog({
    title: 'Delete Testimonial',
    message: 'Are you sure you want to delete this client testimonial?',
    confirmText: 'Delete Testimonial'
  });
  if (!confirmed) return;
  try {
    await API.deleteTestimonial(id);
    showToast('Testimonial deleted.');
    renderTestimonials();
  } catch (err) {
    showToast(err.message || 'Failed to delete testimonial', 'error');
  }
}

/* ==========================================================================
   HOMEPAGE STATS & METRICS WIDGETS TAB
   ========================================================================== */
async function renderHomepageStats() {
  try {
    const res = await API.getSettings();
    const settingsList = res.data;
    const settings = {};
    settingsList.forEach(s => settings[s.key_name] = s.key_value);

    const contentEl = document.getElementById('tabContent');
    contentEl.innerHTML = `
      <div class="panel">
        <div class="panel-header">
          <div>
            <h3 class="panel-title">Homepage Impact & Metric Widgets</h3>
            <p style="font-size: 13px; color: var(--text-muted); margin-top: 4px;">
              Customize the 4 numerical stats cards displayed directly below the hero section on your live homepage.
            </p>
          </div>
          <a href="http://localhost:5173" target="_blank" class="btn btn-sm btn-secondary">
            <span>👁️</span> Preview Live Website
          </a>
        </div>

        <form id="statsWidgetsForm">
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 20px; margin-bottom: 24px;">
            <!-- Stat Card 1 -->
            <div style="background: var(--bg-input); padding: 20px; border-radius: 10px; border: 1px solid var(--border-color); display: flex; flex-direction: column; justify-content: space-between;">
              <div>
                <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px;">
                  <span style="font-weight: 700; font-size: 14px; color: var(--accent-primary);">🏆 Stat Card 1</span>
                  <span style="font-size: 11px; padding: 2px 8px; border-radius: 4px; background: rgba(59, 130, 246, 0.15); color: #3b82f6; font-weight: 600;">Position #1</span>
                </div>

                <div class="form-group" style="margin-bottom: 12px;">
                  <label class="form-label">Metric / Number *</label>
                  <input type="text" class="form-control" name="stat1_num" value="${escapeHtml(settings.stat1_num || '15+')}" placeholder="e.g. 15+" required style="font-weight: 700; font-size: 18px; color: var(--accent-primary);" />
                </div>

                <div class="form-group" style="margin-bottom: 12px;">
                  <label class="form-label">Title / Label *</label>
                  <input type="text" class="form-control" name="stat1_label" value="${escapeHtml(settings.stat1_label || 'Years Engineering Mastery')}" placeholder="e.g. Years Engineering Mastery" required />
                </div>

                <div class="form-group" style="margin-bottom: 0;">
                  <label class="form-label">Description</label>
                  <textarea class="form-control" name="stat1_desc" rows="3" placeholder="Brief summary...">${escapeHtml(settings.stat1_desc || 'Specialized in mission-critical commercial & luxury residential spaces.')}</textarea>
                </div>
              </div>
            </div>

            <!-- Stat Card 2 -->
            <div style="background: var(--bg-input); padding: 20px; border-radius: 10px; border: 1px solid var(--border-color); display: flex; flex-direction: column; justify-content: space-between;">
              <div>
                <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px;">
                  <span style="font-weight: 700; font-size: 14px; color: var(--accent-primary);">🏢 Stat Card 2</span>
                  <span style="font-size: 11px; padding: 2px 8px; border-radius: 4px; background: rgba(16, 185, 129, 0.15); color: #10b981; font-weight: 600;">Position #2</span>
                </div>

                <div class="form-group" style="margin-bottom: 12px;">
                  <label class="form-label">Metric / Number *</label>
                  <input type="text" class="form-control" name="stat2_num" value="${escapeHtml(settings.stat2_num || '500+')}" placeholder="e.g. 500+" required style="font-weight: 700; font-size: 18px; color: var(--accent-primary);" />
                </div>

                <div class="form-group" style="margin-bottom: 12px;">
                  <label class="form-label">Title / Label *</label>
                  <input type="text" class="form-control" name="stat2_label" value="${escapeHtml(settings.stat2_label || 'Enterprise & Luxury Spaces')}" placeholder="e.g. Enterprise & Luxury Spaces" required />
                </div>

                <div class="form-group" style="margin-bottom: 0;">
                  <label class="form-label">Description</label>
                  <textarea class="form-control" name="stat2_desc" rows="3" placeholder="Brief summary...">${escapeHtml(settings.stat2_desc || 'Boardrooms, NOCs, private screening theatres and automated architectural estates.')}</textarea>
                </div>
              </div>
            </div>

            <!-- Stat Card 3 -->
            <div style="background: var(--bg-input); padding: 20px; border-radius: 10px; border: 1px solid var(--border-color); display: flex; flex-direction: column; justify-content: space-between;">
              <div>
                <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px;">
                  <span style="font-weight: 700; font-size: 14px; color: var(--accent-primary);">📜 Stat Card 3</span>
                  <span style="font-size: 11px; padding: 2px 8px; border-radius: 4px; background: rgba(168, 85, 247, 0.15); color: #a855f7; font-weight: 600;">Position #3</span>
                </div>

                <div class="form-group" style="margin-bottom: 12px;">
                  <label class="form-label">Metric / Number *</label>
                  <input type="text" class="form-control" name="stat3_num" value="${escapeHtml(settings.stat3_num || '100%')}" placeholder="e.g. 100%" required style="font-weight: 700; font-size: 18px; color: var(--accent-primary);" />
                </div>

                <div class="form-group" style="margin-bottom: 12px;">
                  <label class="form-label">Title / Label *</label>
                  <input type="text" class="form-control" name="stat3_label" value="${escapeHtml(settings.stat3_label || 'Certified Global Protocols')}" placeholder="e.g. Certified Global Protocols" required />
                </div>

                <div class="form-group" style="margin-bottom: 0;">
                  <label class="form-label">Description</label>
                  <textarea class="form-control" name="stat3_desc" rows="3" placeholder="Brief summary...">${escapeHtml(settings.stat3_desc || 'Certified across Crestron Master, KNX International, Dante Level 3 and THX.')}</textarea>
                </div>
              </div>
            </div>

            <!-- Stat Card 4 -->
            <div style="background: var(--bg-input); padding: 20px; border-radius: 10px; border: 1px solid var(--border-color); display: flex; flex-direction: column; justify-content: space-between;">
              <div>
                <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px;">
                  <span style="font-weight: 700; font-size: 14px; color: var(--accent-primary);">📡 Stat Card 4</span>
                  <span style="font-size: 11px; padding: 2px 8px; border-radius: 4px; background: rgba(245, 158, 11, 0.15); color: #f59e0b; font-weight: 600;">Position #4</span>
                </div>

                <div class="form-group" style="margin-bottom: 12px;">
                  <label class="form-label">Metric / Number *</label>
                  <input type="text" class="form-control" name="stat4_num" value="${escapeHtml(settings.stat4_num || '24/7')}" placeholder="e.g. 24/7" required style="font-weight: 700; font-size: 18px; color: var(--accent-primary);" />
                </div>

                <div class="form-group" style="margin-bottom: 12px;">
                  <label class="form-label">Title / Label *</label>
                  <input type="text" class="form-control" name="stat4_label" value="${escapeHtml(settings.stat4_label || 'Proactive System Monitoring')}" placeholder="e.g. Proactive System Monitoring" required />
                </div>

                <div class="form-group" style="margin-bottom: 0;">
                  <label class="form-label">Description</label>
                  <textarea class="form-control" name="stat4_desc" rows="3" placeholder="Brief summary...">${escapeHtml(settings.stat4_desc || 'Telemetry diagnostics, remote management and dedicated field engineering.')}</textarea>
                </div>
              </div>
            </div>
          </div>

          <div style="display: flex; justify-content: flex-end; align-items: center; gap: 12px; padding-top: 10px; border-top: 1px solid var(--border-color);">
            <button type="submit" class="btn btn-primary" style="padding: 12px 32px; font-weight: 600; font-size: 15px;">
              💾 Save Homepage Metrics
            </button>
          </div>
        </form>
      </div>
    `;

    document.getElementById('statsWidgetsForm').onsubmit = async (e) => {
      e.preventDefault();
      const form = e.target;
      const formData = new FormData(form);
      const batchObj = {};
      for (const [key, val] of formData.entries()) {
        batchObj[key] = val;
      }

      const submitBtn = form.querySelector('button[type="submit"]');
      submitBtn.disabled = true;
      submitBtn.textContent = 'Saving Metrics...';

      try {
        await API.updateSettings(batchObj);
        showToast('Homepage metrics saved successfully!');
      } catch (err) {
        showToast(err.message || 'Failed to update homepage metrics', 'error');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = '💾 Save Homepage Metrics';
      }
    };
  } catch (err) {
    showToast('Failed to load homepage metrics', 'error');
  }
}

/* ==========================================================================
   GLOBAL SITE SETTINGS TAB
   ========================================================================== */
async function renderSettings() {
  try {
    const res = await API.getSettings();
    const settingsList = res.data;
    const settings = {};
    settingsList.forEach(s => settings[s.key_name] = s.key_value);

    const contentEl = document.getElementById('tabContent');
    contentEl.innerHTML = `
      <div class="panel">
        <div class="panel-header">
          <div>
            <h3 class="panel-title">Global Site Settings</h3>
            <p style="font-size: 13px; color: var(--text-muted); margin-top: 4px;">Update contact phone, emails, address, announcement banner, and hero stats.</p>
          </div>
        </div>

        <form id="settingsForm">
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 24px;">
            <!-- Contact Details -->
            <div style="background: var(--bg-input); padding: 20px; border-radius: 10px; border: 1px solid var(--border-color);">
              <h4 style="margin-bottom: 16px; font-size: 15px; color: var(--accent-primary);">📞 Contact & Company Info</h4>
              
              <div class="form-group">
                <label class="form-label">Company Name</label>
                <input type="text" class="form-control" name="company_name" value="${escapeHtml(settings.company_name || '')}" />
              </div>

              <div class="form-group">
                <label class="form-label">Phone Number</label>
                <input type="text" class="form-control" name="company_phone" value="${escapeHtml(settings.company_phone || '')}" />
              </div>

              <div class="form-group">
                <label class="form-label">Contact / General Email</label>
                <input type="email" class="form-control" name="company_email" value="${escapeHtml(settings.company_email || '')}" />
              </div>

              <div class="form-group">
                <label class="form-label">Office Address</label>
                <textarea class="form-control" name="office_address" rows="3">${escapeHtml(settings.office_address || '')}</textarea>
              </div>
            </div>

            <!-- Announcement Banner -->
            <div style="background: var(--bg-input); padding: 20px; border-radius: 10px; border: 1px solid var(--border-color);">
              <h4 style="margin-bottom: 16px; font-size: 15px; color: var(--accent-primary);">✨ Announcement Banner</h4>
              
              <div class="form-group">
                <label class="form-label">Announcement Banner Text</label>
                <input type="text" class="form-control" name="announcement_banner_text" value="${escapeHtml(settings.announcement_banner_text || '')}" />
              </div>

              <div class="form-group">
                <label class="form-label">Banner Link URL</label>
                <input type="text" class="form-control" name="announcement_banner_link" value="${escapeHtml(settings.announcement_banner_link || '')}" />
              </div>
            </div>
          </div>

          <div style="text-align: right; margin-top: 16px;">
            <button type="submit" class="btn btn-primary" style="padding: 12px 28px;">
              💾 Save Site Settings
            </button>
          </div>
        </form>
      </div>
    `;

    document.getElementById('settingsForm').onsubmit = async (e) => {
      e.preventDefault();
      const form = e.target;
      const formData = new FormData(form);
      const batchObj = {};
      for (const [key, val] of formData.entries()) {
        batchObj[key] = val;
      }

      try {
        await API.updateSettings(batchObj);
        showToast('Site settings updated successfully!');
      } catch (err) {
        showToast(err.message || 'Failed to update settings', 'error');
      }
    };
  } catch (err) {
    showToast('Failed to load settings', 'error');
  }
}

/* ==========================================================================
   ADMIN USERS & ACCESS TAB
   ========================================================================== */
async function renderUsers() {
  try {
    const res = await API.getUsers();
    const users = res.data;

    const contentEl = document.getElementById('tabContent');
    contentEl.innerHTML = `
      <div class="panel">
        <div class="panel-header">
          <div>
            <h3 class="panel-title">Administrator Accounts & Access</h3>
            <p style="font-size: 13px; color: var(--text-muted); margin-top: 4px;">Create and manage separate administrative logins for your team.</p>
          </div>
          <button class="btn btn-primary" onclick="openUserModal()">
            <span>+</span> Create New Admin
          </button>
        </div>

        <div class="table-responsive">
          <table class="data-table">
            <thead>
                <tr>
                <th>Username</th>
                <th>Email Address</th>
                <th>Role</th>
                <th>Created Date</th>
                <th style="text-align: right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${users.map(u => `
                <tr>
                  <td>
                    <strong>${escapeHtml(u.username)}</strong>
                  </td>
                  <td>${escapeHtml(u.email)}</td>
                  <td>
                    <span class="badge-status badge-${(u.role === 'admin' || u.role === 'superadmin') ? 'published' : u.role === 'editor' ? 'featured' : 'new'}">
                      ${u.role === 'superadmin' ? 'Super Admin' : u.role === 'admin' ? 'Administrator' : u.role === 'editor' ? 'Content Editor' : u.role === 'hr' ? 'HR Recruitment' : u.role}
                    </span>
                  </td>
                  <td style="font-size: 13px; color: var(--text-muted);">${new Date(u.created_at).toLocaleDateString()}</td>
                  <td style="text-align: right;">
                    ${u.id !== 1 && u.username !== 'admin' ? `
                      <button class="btn-icon text-danger" title="Delete User" onclick="deleteUser(${u.id}, '${escapeHtml(u.username)}')">🗑️</button>
                    ` : '<span style="color: var(--text-dim); font-size: 12px;">Primary Root</span>'}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  } catch (err) {
    showToast('Failed to load admin users', 'error');
  }
}

function openUserModal() {
  const modalHtml = `
    <div class="modal-backdrop show" id="userModalBackdrop">
      <div class="modal">
        <div class="modal-header">
          <h3 class="modal-title">Create Separate Admin Account</h3>
          <button class="btn-icon" onclick="closeModal('userModalBackdrop')">✕</button>
        </div>
        <form id="userForm">
          <div class="modal-body">
            <div class="form-group">
              <label class="form-label">Username *</label>
              <input type="text" class="form-control" id="newUsername" required placeholder="e.g. editor_john" />
            </div>
            <div class="form-group">
              <label class="form-label">Email Address *</label>
              <input type="email" class="form-control" id="newUserEmail" required placeholder="e.g. john@hysys.com" />
            </div>
            <div class="form-group">
              <label class="form-label">Password * (Min 6 chars)</label>
              <input type="password" class="form-control" id="newUserPass" required minlength="6" placeholder="••••••••" />
            </div>
            <div class="form-group">
              <label class="form-label">Role & System Access Permissions *</label>
              <select class="form-control" id="newUserRole">
                <option value="admin">Administrator (Full Access to All Sections)</option>
                <option value="editor">Content Editor (Articles, Services, Testimonials, Stats Widgets & Leads)</option>
                <option value="hr">HR Recruitment (Job Openings, Candidate Resumes & Leads)</option>
              </select>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" onclick="closeModal('userModalBackdrop')">Cancel</button>
            <button type="submit" class="btn btn-primary">Create Admin User</button>
          </div>
        </form>
      </div>
    </div>
  `;

  renderModalContainer(modalHtml);

  document.getElementById('userForm').onsubmit = async (e) => {
    e.preventDefault();
    const payload = {
      username: document.getElementById('newUsername').value.trim(),
      email: document.getElementById('newUserEmail').value.trim(),
      password: document.getElementById('newUserPass').value,
      role: document.getElementById('newUserRole').value
    };

    try {
      await API.createUser(payload);
      showToast('New administrator created successfully!');
      closeModal('userModalBackdrop');
      renderUsers();
    } catch (err) {
      showToast(err.message || 'Failed to create admin user', 'error');
    }
  };
}

async function deleteUser(id, username) {
  const confirmed = await confirmDialog({
    title: 'Delete Administrator',
    message: `Are you sure you want to delete administrator account '${username}'? This user will immediately lose access to the Admin CMS.`,
    confirmText: 'Delete Administrator'
  });
  if (!confirmed) return;
  try {
    await API.deleteUser(id);
    showToast('Administrator deleted.');
    renderUsers();
  } catch (err) {
    showToast(err.message || 'Failed to delete user', 'error');
  }
}

/* ==========================================================================
   PASSWORD MODAL & HELPER UTILITIES
   ========================================================================== */
function openPasswordModal() {
  const modalHtml = `
    <div class="modal-backdrop show" id="passModalBackdrop">
      <div class="modal">
        <div class="modal-header">
          <h3 class="modal-title">Change Admin Password</h3>
          <button class="btn-icon" onclick="closeModal('passModalBackdrop')">✕</button>
        </div>
        <form id="passForm">
          <div class="modal-body">
            <div class="form-group">
              <label class="form-label">Current Password *</label>
              <input type="password" class="form-control" id="currPass" required />
            </div>
            <div class="form-group">
              <label class="form-label">New Password * (Min 6 chars)</label>
              <input type="password" class="form-control" id="newPass" required minlength="6" />
            </div>
            <div class="form-group">
              <label class="form-label">Confirm New Password *</label>
              <input type="password" class="form-control" id="confPass" required minlength="6" />
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" onclick="closeModal('passModalBackdrop')">Cancel</button>
            <button type="submit" class="btn btn-primary">Update Password</button>
          </div>
        </form>
      </div>
    </div>
  `;

  renderModalContainer(modalHtml);

  document.getElementById('passForm').onsubmit = async (e) => {
    e.preventDefault();
    const curr = document.getElementById('currPass').value;
    const next = document.getElementById('newPass').value;
    const conf = document.getElementById('confPass').value;

    if (next !== conf) {
      showToast('New passwords do not match.', 'error');
      return;
    }

    try {
      await API.changePassword(curr, next);
      showToast('Password changed successfully!');
      closeModal('passModalBackdrop');
    } catch (err) {
      showToast(err.message || 'Failed to change password', 'error');
    }
  };
}

/**
 * Premium Custom Confirmation Dialog Modal
 */
function confirmDialog({
  title = 'Are you sure?',
  message = 'Are you sure you want to proceed with this action? This action cannot be undone.',
  confirmText = 'Delete',
  cancelText = 'Cancel',
  danger = true
}) {
  return new Promise((resolve) => {
    const modalId = 'confirmModalBackdrop';
    const modalHtml = `
      <div class="modal-backdrop show" id="${modalId}" style="z-index: 9999;">
        <div class="modal" style="max-width: 440px; box-shadow: 0 20px 40px rgba(0, 0, 0, 0.5); border: 1px solid var(--border-color);">
          <div class="modal-header" style="padding: 20px 24px 16px; border-bottom: 1px solid var(--border-color); display: flex; align-items: center; justify-content: space-between;">
            <div style="display: flex; align-items: center; gap: 12px;">
              <div style="width: 38px; height: 38px; border-radius: 10px; background: ${danger ? 'rgba(239, 68, 68, 0.15)' : 'rgba(59, 130, 246, 0.15)'}; display: flex; align-items: center; justify-content: center; font-size: 18px;">
                ${danger ? '⚠️' : 'ℹ️'}
              </div>
              <h3 class="modal-title" style="font-size: 17px; font-weight: 700; margin: 0; color: var(--text-main);">${escapeHtml(title)}</h3>
            </div>
            <button class="btn-icon" onclick="window._resolveConfirm(false)" style="width: 32px; height: 32px;">✕</button>
          </div>
          <div class="modal-body" style="padding: 20px 24px; color: var(--text-muted); font-size: 14px; line-height: 1.6;">
            ${escapeHtml(message)}
          </div>
          <div class="modal-footer" style="padding: 16px 24px 20px; border-top: 1px solid var(--border-color); display: flex; justify-content: flex-end; gap: 10px; background: transparent;">
            <button type="button" class="btn btn-secondary" onclick="window._resolveConfirm(false)" style="padding: 9px 18px; font-weight: 500;">
              ${escapeHtml(cancelText)}
            </button>
            <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" onclick="window._resolveConfirm(true)" style="padding: 9px 20px; font-weight: 600; ${danger ? 'background: #ef4444; color: #fff; box-shadow: 0 4px 12px rgba(239, 68, 68, 0.35);' : ''}">
              ${escapeHtml(confirmText)}
            </button>
          </div>
        </div>
      </div>
    `;

    renderModalContainer(modalHtml);

    window._resolveConfirm = (result) => {
      closeModal(modalId);
      delete window._resolveConfirm;
      resolve(result);
    };
  });
}

function renderModalContainer(html) {
  let container = document.getElementById('modalRoot');
  if (!container) {
    container = document.createElement('div');
    container.id = 'modalRoot';
    document.body.appendChild(container);
  }
  container.innerHTML = html;
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.remove();
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Image Upload Helpers for Modals
 */
function triggerImageUpload(targetInputId) {
  let fileInput = document.getElementById(targetInputId + 'File');
  if (!fileInput) {
    fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.id = targetInputId + 'File';
    fileInput.style.display = 'none';
    fileInput.accept = 'image/*';
    fileInput.onchange = function () {
      uploadImageFile(this, targetInputId);
    };
    document.body.appendChild(fileInput);
  }
  fileInput.click();
}

async function uploadImageFile(inputEl, targetInputId) {
  if (!inputEl || !inputEl.files || !inputEl.files[0]) return;
  const file = inputEl.files[0];

  // Quick client validation
  if (!file.type.startsWith('image/')) {
    showToast('Please select a valid image file (PNG, JPG, WebP, GIF)', 'error');
    return;
  }

  showToast('Uploading image...', 'info');

  try {
    const res = await API.uploadImage(file);
    if (res && res.data && (res.data.relativePath || res.data.url)) {
      const imgPath = res.data.relativePath || res.data.url;
      const targetInput = document.getElementById(targetInputId);
      if (targetInput) {
        targetInput.value = imgPath;
        targetInput.dispatchEvent(new Event('input', { bubbles: true }));
      }
      showToast('Image uploaded successfully! ✨');
    } else {
      throw new Error(res.message || 'Upload failed');
    }
  } catch (err) {
    showToast(err.message || 'Failed to upload image. Please try again.', 'error');
  } finally {
    inputEl.value = '';
  }
}

// Alias for file input onchange handler
function handleImageUpload(inputEl, targetInputId) {
  uploadImageFile(inputEl, targetInputId);
}
