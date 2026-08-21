/**
 * Hysys Admin CMS - Unified API Client
 */

const API = {
  baseUrl: '/api',

  getToken() {
    return localStorage.getItem('hysys_admin_token');
  },

  setToken(token) {
    if (token) {
      localStorage.setItem('hysys_admin_token', token);
    } else {
      localStorage.removeItem('hysys_admin_token');
    }
  },

  getAdminUser() {
    const raw = localStorage.getItem('hysys_admin_user');
    try {
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  },

  setAdminUser(user) {
    if (user) {
      localStorage.setItem('hysys_admin_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('hysys_admin_user');
    }
  },

  async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint.startsWith('/') ? endpoint : '/' + endpoint}`;
    const headers = {
      ...(options.headers || {})
    };

    const token = this.getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    if (!(options.body instanceof FormData) && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers
      });

      if (response.status === 401 && !endpoint.includes('/auth/login')) {
        this.setToken(null);
        this.setAdminUser(null);
        window.location.reload();
        throw new Error('Session expired. Please log in again.');
      }

      // Check if file download (e.g. CSV export or resume)
      const contentType = response.headers.get('content-type');
      if (contentType && (contentType.includes('text/csv') || contentType.includes('application/octet-stream') || contentType.includes('application/pdf'))) {
        return response;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'API request failed');
      }

      return data;
    } catch (err) {
      console.error(`[API Error] ${endpoint}:`, err.message);
      throw err;
    }
  },

  // Auth
  async login(username, password) {
    const res = await this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password })
    });
    if (res.success && res.data.token) {
      this.setToken(res.data.token);
      this.setAdminUser(res.data.admin);
    }
    return res;
  },

  async getMe() {
    return this.request('/auth/me');
  },

  async changePassword(currentPassword, newPassword) {
    return this.request('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword })
    });
  },

  async getUsers() {
    return this.request('/auth/users');
  },

  async createUser(userData) {
    return this.request('/auth/users', {
      method: 'POST',
      body: JSON.stringify(userData)
    });
  },

  async deleteUser(id) {
    return this.request(`/auth/users/${id}`, {
      method: 'DELETE'
    });
  },

  logout() {
    this.setToken(null);
    this.setAdminUser(null);
    window.location.reload();
  },

  // Dashboard Stats
  async getDashboardStats() {
    return this.request('/admin/dashboard/stats');
  },

  // Jobs
  async getJobs() {
    return this.request('/careers/admin/jobs');
  },

  async createJob(jobData) {
    return this.request('/careers/admin/jobs', {
      method: 'POST',
      body: JSON.stringify(jobData)
    });
  },

  async updateJob(id, jobData) {
    return this.request(`/careers/admin/jobs/${id}`, {
      method: 'PUT',
      body: JSON.stringify(jobData)
    });
  },

  async deleteJob(id) {
    return this.request(`/careers/admin/jobs/${id}`, {
      method: 'DELETE'
    });
  },

  // Applications
  async getApplications(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/careers/admin/applications${query ? '?' + query : ''}`);
  },

  async updateApplicationStatus(id, status) {
    return this.request(`/careers/admin/applications/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status })
    });
  },

  async deleteApplication(id) {
    return this.request(`/careers/admin/applications/${id}`, {
      method: 'DELETE'
    });
  },

  getResumeDownloadUrl(id) {
    return `${this.baseUrl}/careers/admin/applications/${id}/resume?token=${this.getToken()}`;
  },

  // Insights / Articles
  async getArticles(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/insights/admin/all${query ? '?' + query : ''}`);
  },

  async getArticle(id) {
    return this.request(`/insights/admin/${id}`);
  },

  async createArticle(data) {
    return this.request('/insights/admin/create', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  async updateArticle(id, data) {
    return this.request(`/insights/admin/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  },

  async deleteArticle(id) {
    return this.request(`/insights/admin/${id}`, {
      method: 'DELETE'
    });
  },

  async getCategories() {
    return this.request('/insights/categories');
  },

  async createCategory(catData) {
    return this.request('/insights/admin/categories', {
      method: 'POST',
      body: JSON.stringify(catData)
    });
  },

  // Services
  async getServices() {
    return this.request('/services/admin/all');
  },

  async getService(id) {
    return this.request(`/services/admin/${id}`);
  },

  async createService(data) {
    return this.request('/services/admin/create', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  async updateService(id, data) {
    return this.request(`/services/admin/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  },

  async deleteService(id) {
    return this.request(`/services/admin/${id}`, {
      method: 'DELETE'
    });
  },

  // File & Image Uploads
  async uploadImage(file) {
    const formData = new FormData();
    formData.append('image', file);
    return this.request('/upload/image', {
      method: 'POST',
      body: formData
    });
  },

  // Testimonials
  async getTestimonials() {
    return this.request('/testimonials/admin/all');
  },

  async createTestimonial(data) {
    return this.request('/testimonials/admin/create', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  async updateTestimonial(id, data) {
    return this.request(`/testimonials/admin/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  },

  async deleteTestimonial(id) {
    return this.request(`/testimonials/admin/${id}`, {
      method: 'DELETE'
    });
  },

  // Inquiries
  async getInquiries(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/inquiries/admin/all${query ? '?' + query : ''}`);
  },

  async updateInquiryStatus(id, status) {
    return this.request(`/inquiries/admin/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status })
    });
  },

  async deleteInquiry(id) {
    return this.request(`/inquiries/admin/${id}`, {
      method: 'DELETE'
    });
  },

  async exportInquiriesCsv() {
    const token = this.getToken();
    const res = await fetch(`${this.baseUrl}/inquiries/admin/export/csv`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    const blob = await res.blob();
    const downloadUrl = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = downloadUrl;
    a.download = `hysys-inquiries-${Date.now()}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  },

  // Settings
  async getSettings() {
    return this.request('/settings/admin/all');
  },

  async updateSettings(batchObj) {
    return this.request('/settings/admin/batch', {
      method: 'PUT',
      body: JSON.stringify(batchObj)
    });
  },

  // Upload Image
  async uploadImage(file) {
    const formData = new FormData();
    formData.append('image', file);
    return this.request('/upload/image', {
      method: 'POST',
      body: formData
    });
  }
};

// UI Notification Toast
function showToast(message, type = 'success') {
  let container = document.getElementById('toastContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <span>${type === 'success' ? '✓' : type === 'error' ? '✕' : 'ℹ'}</span>
    <div>${message}</div>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}
