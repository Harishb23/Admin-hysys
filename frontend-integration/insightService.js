/**
 * HYSYS Technologies — Insights & Articles API Service
 */

const API_URL = import.meta.env?.VITE_API_URL 
  ? import.meta.env.VITE_API_URL.replace(/\/+$/, '') 
  : (typeof process !== 'undefined' && process.env?.REACT_APP_API_URL?.replace(/\/+$/, '')) || '';

/**
 * Fetch all published articles with category and search filtering
 */
export const getInsights = async (params = {}) => {
  try {
    const query = new URLSearchParams(params).toString();
    const endpoint = `${API_URL}/api/insights${query ? '?' + query : ''}`;
    
    const response = await fetch(endpoint);
    if (!response.ok) {
      throw new Error(`Server returned status ${response.status}`);
    }

    const data = await response.json();
    return {
      success: true,
      articles: data.data || [],
      pagination: data.pagination || null
    };
  } catch (error) {
    console.warn('[InsightService Warning] Failed to fetch live articles, using fallback:', error.message);
    throw error;
  }
};

/**
 * Fetch single article by URL slug
 */
export const getInsightBySlug = async (slug) => {
  try {
    const endpoint = `${API_URL}/api/insights/${slug}`;
    const response = await fetch(endpoint);
    
    if (!response.ok) {
      throw new Error(`Article '${slug}' not found (${response.status})`);
    }

    const data = await response.json();
    return {
      success: true,
      article: data.data
    };
  } catch (error) {
    console.error('[InsightService Error] Failed to fetch single article:', error);
    throw error;
  }
};

/**
 * Fetch categories
 */
export const getInsightCategories = async () => {
  try {
    const endpoint = `${API_URL}/api/insights/categories`;
    const response = await fetch(endpoint);
    const data = await response.json();
    return data.data || [];
  } catch (error) {
    console.warn('[InsightService Warning] Failed to fetch categories:', error.message);
    return [];
  }
};

export default {
  getInsights,
  getInsightBySlug,
  getInsightCategories
};
