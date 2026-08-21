/**
 * ==============================================================================
 * HYSYS REACT HOOKS - CUSTOM DATA FETCHING & SUBMISSION HOOKS
 * ==============================================================================
 * Copy into your React project: `src/hooks/useHysys.js`
 */

import { useState, useEffect, useCallback } from 'react';
import HysysApi from './hysysApi';

/**
 * Hook to fetch published Careers / Job Openings
 */
export function useJobs(params = {}) {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await HysysApi.getJobs(params);
      setJobs(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [JSON.stringify(params)]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  return { jobs, loading, error, refetch: fetchJobs };
}

/**
 * Hook to fetch Insights / Articles with pagination and filters
 */
export function useInsights(params = {}) {
  const [articles, setArticles] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchInsights = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await HysysApi.getInsights(params);
      setArticles(data.articles);
      setPagination(data.pagination);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [JSON.stringify(params)]);

  useEffect(() => {
    fetchInsights();
  }, [fetchInsights]);

  return { articles, pagination, loading, error, refetch: fetchInsights };
}

/**
 * Hook to fetch single Article by slug
 */
export function useArticle(slug) {
  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    HysysApi.getArticleBySlug(slug)
      .then(setArticle)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [slug]);

  return { article, loading, error };
}

/**
 * Hook to fetch Services & Solutions
 */
export function useServices() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    HysysApi.getServices()
      .then(setServices)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return { services, loading, error };
}

/**
 * Hook to fetch Global Site Settings
 */
export function useSettings() {
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    HysysApi.getSettings()
      .then(setSettings)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return { settings, loading, error };
}

/**
 * Hook to submit career application with resume
 */
export function useCareerApply() {
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const apply = async (formData, resumeFile) => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await HysysApi.submitApplication(formData, resumeFile);
      setResult(res);
      return res;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setSubmitting(false);
    }
  };

  return { apply, submitting, result, error };
}

/**
 * Hook to submit Lighting Configurator & Contact Form
 */
export function useInquirySubmit() {
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState(null);

  const submit = async (payload) => {
    setSubmitting(true);
    setError(null);
    setSuccess(false);
    try {
      const res = await HysysApi.submitInquiry(payload);
      setSuccess(true);
      return res;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setSubmitting(false);
    }
  };

  const submitConfigurator = async (payload) => {
    setSubmitting(true);
    setError(null);
    setSuccess(false);
    try {
      const res = await HysysApi.submitConfigurator(payload);
      setSuccess(true);
      return res;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setSubmitting(false);
    }
  };

  return { submit, submitConfigurator, submitting, success, error };
}
