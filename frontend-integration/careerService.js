/**
 * HYSYS Technologies — Careers & Resume Intake API Service
 * 
 * Target Endpoints:
 * - GET  /api/careers/jobs (Fetch live job listings)
 * - POST /api/Careers      (Submit candidate application & resume)
 */

const API_URL = import.meta.env?.VITE_API_URL 
  ? import.meta.env.VITE_API_URL.replace(/\/+$/, '') 
  : (typeof process !== 'undefined' && process.env?.REACT_APP_API_URL?.replace(/\/+$/, '')) || '';

/**
 * Fetch published job openings from backend
 */
export const getOpenJobs = async (params = {}) => {
  try {
    const query = new URLSearchParams(params).toString();
    const endpoint = `${API_URL}/api/careers/jobs${query ? '?' + query : ''}`;
    
    const response = await fetch(endpoint);
    if (!response.ok) {
      throw new Error(`Failed to load jobs (Status: ${response.status})`);
    }

    const data = await response.json();
    return {
      success: true,
      jobs: data.data || []
    };
  } catch (err) {
    console.warn('[CareerService Warning] Live job fetch failed:', err.message);
    throw err;
  }
};

/**
 * Submits a candidate job/career application to the backend API.
 * 
 * @param {Object} rawFormData 
 * @param {File|null} resumeFile 
 * @returns {Promise<{success: boolean, message: string, data: any}>}
 */
export const submitCareerApplication = async (rawFormData, resumeFile = null) => {
  const fullName = (rawFormData.fullName || rawFormData.FullName || '').trim();
  const email = (rawFormData.email || rawFormData.Email || '').trim();
  const phoneNumber = (rawFormData.phoneNumber || rawFormData.phone || rawFormData.PhoneNumber || '').trim();
  const portfolioUrl = (rawFormData.portfolioUrl || rawFormData.portfolio || rawFormData.PortfolioUrl || '').trim();
  const areaOfInterest = (rawFormData.areaOfInterest || rawFormData.department || rawFormData.discipline || rawFormData.AreaOfInterest || '').trim();
  const experienceLevel = (rawFormData.experienceLevel || rawFormData.experience || rawFormData.experienceYears || rawFormData.ExperienceLevel || '').trim();
  const locationPreference = (rawFormData.locationPreference || rawFormData.workPreference || rawFormData.location || rawFormData.LocationPreference || '').trim();
  const coverNote = (rawFormData.coverNote || rawFormData.coverLetter || rawFormData.note || rawFormData.CoverNote || '').trim();
  const jobId = rawFormData.jobId || rawFormData.job_id || null;

  // Client-side validations
  if (!fullName) {
    throw new Error('Please provide your full name.');
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email || !emailRegex.test(email)) {
    throw new Error('Please provide a valid email address.');
  }

  if (!phoneNumber) {
    throw new Error('Please provide your phone number.');
  }

  if (!areaOfInterest) {
    throw new Error('Please select your area of interest / discipline.');
  }

  if (!experienceLevel) {
    throw new Error('Please select your experience level.');
  }

  if (!locationPreference) {
    throw new Error('Please select your preferred work location.');
  }

  const formData = new FormData();
  formData.append('FullName', fullName);
  formData.append('Email', email);
  formData.append('PhoneNumber', phoneNumber);
  
  if (portfolioUrl) {
    formData.append('PortfolioUrl', portfolioUrl);
  }
  
  formData.append('AreaOfInterest', areaOfInterest);
  formData.append('ExperienceLevel', experienceLevel);
  formData.append('LocationPreference', locationPreference);

  if (jobId) {
    formData.append('jobId', jobId);
  }

  const fileToUpload = resumeFile || rawFormData.resume || rawFormData.Resume;
  if (fileToUpload instanceof File) {
    formData.append('Resume', fileToUpload);
  }

  if (coverNote) {
    formData.append('CoverNote', coverNote);
  }

  try {
    const endpoint = `${API_URL}/api/Careers`;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Accept': '*/*'
      },
      body: formData
    });

    if (!response.ok) {
      let errorMessage = `Server returned status ${response.status}`;
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorData.title || (typeof errorData === 'string' ? errorData : JSON.stringify(errorData));
      } catch (e) {
        const errorText = await response.text();
        if (errorText) errorMessage = errorText;
      }
      throw new Error(errorMessage);
    }

    let responseData = null;
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      responseData = await response.json();
    } else {
      const text = await response.text();
      try {
        responseData = JSON.parse(text);
      } catch {
        responseData = { message: text };
      }
    }

    return {
      success: true,
      message: responseData?.message || 'Your application has been submitted successfully.',
      data: responseData
    };
  } catch (error) {
    console.error('API Error in submitCareerApplication:', error);
    throw new Error(
      error.message || 'Unable to submit application to the server. Please try again later.'
    );
  }
};

export default {
  getOpenJobs,
  submitCareerApplication
};
