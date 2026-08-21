/**
 * ==============================================================================
 * HYSYS TECHNOLOGIES - REACT FRONTEND API CLIENT
 * ==============================================================================
 * Copy or import this file into your React project:
 * e.g. `src/api/hysysApi.js` or `src/services/api.js`
 */

const API_BASE_URL = 
  (typeof process !== 'undefined' && process.env?.REACT_APP_API_URL) ||
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL) ||
  'http://localhost:5000/api';

async function fetchJson(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : '/' + endpoint}`;
  
  const headers = {
    'Accept': 'application/json',
    ...(options.headers || {})
  };

  // If not FormData, default to application/json
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  try {
    const response = await fetch(url, {
      ...options,
      headers
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || `API Error (${response.status})`);
    }

    return data;
  } catch (error) {
    console.error(`[HYSYS API ERROR] ${endpoint}:`, error.message);
    throw error;
  }
}

export const HysysApi = {
  baseUrl: API_BASE_URL,

  /* --------------------------------------------------------------------------
     1. CAREERS & JOB APPLICATIONS
     -------------------------------------------------------------------------- */
  /**
   * Fetch list of active published job openings
   * @param {Object} params - { department, location, jobType, search }
   */
  async getJobs(params = {}) {
    const query = new URLSearchParams(params).toString();
    const res = await fetchJson(`/careers/jobs${query ? '?' + query : ''}`);
    return res.data; // Array of jobs
  },

  /**
   * Fetch single job opening details
   * @param {string|number} id
   */
  async getJobById(id) {
    const res = await fetchJson(`/careers/jobs/${id}`);
    return res.data;
  },

  /**
   * Submit career application with PDF/DOCX resume file
   * @param {Object} applicationData - { FullName, Email, PhoneNumber, PortfolioUrl, AreaOfInterest, ExperienceLevel, LocationPreference, CoverNote, jobId }
   * @param {File} resumeFile - File object from <input type="file" />
   */
  async submitApplication(applicationData, resumeFile) {
    const formData = new FormData();
    
    // Append form fields
    for (const [key, val] of Object.entries(applicationData)) {
      if (val !== undefined && val !== null) {
        formData.append(key, val);
      }
    }

    // Append Resume file
    if (resumeFile) {
      formData.append('Resume', resumeFile);
    }

    const res = await fetchJson('/Careers', {
      method: 'POST',
      body: formData
    });

    return res;
  },

  /* --------------------------------------------------------------------------
     2. INSIGHTS, ARTICLES & CASE STUDIES
     -------------------------------------------------------------------------- */
  /**
   * Fetch published insights articles with pagination & filter support
   * @param {Object} params - { category, search, isFeatured, page, limit }
   */
  async getInsights(params = {}) {
    const query = new URLSearchParams(params).toString();
    const res = await fetchJson(`/insights${query ? '?' + query : ''}`);
    return {
      articles: res.data,
      pagination: res.pagination
    };
  },

  /**
   * Fetch single article by URL slug
   * @param {string} slug
   */
  async getArticleBySlug(slug) {
    const res = await fetchJson(`/insights/${slug}`);
    return res.data;
  },

  /**
   * Fetch list of article categories
   */
  async getCategories() {
    const res = await fetchJson('/insights/categories');
    return res.data;
  },

  /* --------------------------------------------------------------------------
     3. SERVICES & SOLUTIONS
     -------------------------------------------------------------------------- */
  /**
   * Fetch all published services
   */
  async getServices() {
    const res = await fetchJson('/services');
    return res.data;
  },

  /**
   * Fetch single service details by slug
   * @param {string} slug
   */
  async getServiceBySlug(slug) {
    const res = await fetchJson(`/services/${slug}`);
    return res.data;
  },

  /* --------------------------------------------------------------------------
     4. TESTIMONIALS
     -------------------------------------------------------------------------- */
  /**
   * Fetch published client testimonials
   */
  async getTestimonials() {
    const res = await fetchJson('/testimonials');
    return res.data;
  },

  /* --------------------------------------------------------------------------
     5. CONTACT FORM & LIGHTING CONFIGURATOR INTAKE
     -------------------------------------------------------------------------- */
  /**
   * Submit contact inquiry or general lead
   * @param {Object} inquiryData - { name, email, phone, service, message }
   */
  async submitInquiry(inquiryData) {
    return fetchJson('/inquiries', {
      method: 'POST',
      body: JSON.stringify(inquiryData)
    });
  },

  /**
   * Submit Lighting Configurator or Room Customization specs
   * @param {Object} configuratorPayload - { fullName, email, phone, roomType, configuration, notes }
   */
  async submitConfigurator(configuratorPayload) {
    return fetchJson('/configurator', {
      method: 'POST',
      body: JSON.stringify(configuratorPayload)
    });
  },

  /* --------------------------------------------------------------------------
     6. GLOBAL SITE SETTINGS & METRICS
     -------------------------------------------------------------------------- */
  /**
   * Fetch site phone, email, banner text, and hero metrics
   */
  async getSettings() {
    const res = await fetchJson('/settings');
    return res.data;
  }
};

export default HysysApi;
