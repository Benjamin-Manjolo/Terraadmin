import axios from 'axios';
import { supabase } from '../lib/supabase';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor to handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Content (Supabase-backed — mirrors the Flutter app's field_guide_articles table)
export const contentAPI = {
  list: async (params) => {
    let query = supabase
      .from('field_guide_articles')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false });

    if (params.category) query = query.eq('category', params.category);
    if (params.status) query = query.eq('status', params.status);
    if (params.search) query = query.ilike('title', `%${params.search}%`);

    const from = (params.page - 1) * params.limit;
    const to = from + params.limit - 1;
    query = query.range(from, to);

    const { data, error, count } = await query;
    if (error) throw error;
    return {
      data: {
        items: data,
        pagination: {
          page: params.page,
          pages: Math.ceil(count / params.limit),
          total: count,
        },
      },
    };
  },

  getById: async (id) => {
    const { data, error } = await supabase
      .from('field_guide_articles')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (error) throw error;
    return { data };
  },

  create: async (data) => {
    const { data: result, error } = await supabase
      .from('field_guide_articles')
      .insert([data])
      .select();
    if (error) throw error;
    return { data: result[0] };
  },

  update: async (id, data) => {
    const { data: result, error } = await supabase
      .from('field_guide_articles')
      .update({ ...data, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select();
    if (error) throw error;
    return { data: result[0] };
  },

  delete: async (id) => {
    const { error } = await supabase
      .from('field_guide_articles')
      .update({ status: 'archived' })
      .eq('id', id);
    if (error) throw error;
  },

  publish: async (id) => {
    const { error } = await supabase
      .from('field_guide_articles')
      .update({ status: 'published', updated_at: new Date().toISOString() })
      .eq('id', id);
    if (error) throw error;
  },

  unpublish: async (id) => {
    const { error } = await supabase
      .from('field_guide_articles')
      .update({ status: 'draft', updated_at: new Date().toISOString() })
      .eq('id', id);
    if (error) throw error;
  },

  upload: async (formData) => {
    const file = formData.get('file');
    const category = formData.get('category') || 'guide';

    if (!file) throw new Error('No file provided');

    const text = await file.text();
    const lines = text.split('\n');
    let title = '';
    let content = '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith('# ')) {
        title = trimmed.substring(2).trim();
        continue;
      }
      content += line + '\n';
    }

    if (!title) title = file.name.replace(/\.md$/, '');

    return contentAPI.create({
      title,
      content: content.trim(),
      category,
      status: 'draft',
      tags: [],
    });
  },
};

// Moderation
export const moderationAPI = {
  list: (params) => api.get('/moderation/queue', { params }),
  getById: (id) => api.get(`/moderation/queue/${id}`),
  update: (id, data) => api.put(`/moderation/queue/${id}`, data),
  resolve: (id, data) => api.post(`/moderation/queue/${id}/action`, data),
};

// Users
export const userAPI = {
  list: (params) => api.get('/users', { params }),
  getById: (id) => api.get(`/users/${id}`),
  suspend: (id, data) => api.put(`/users/${id}/suspend`, data),
  unsuspend: (id) => api.put(`/users/${id}/unsuspend`),
};

// Stats (Supabase-backed — aggregates over field_guide_articles)
export const statsAPI = {
  overview: async () => {
    const { count: totalContent, error: totalError } = await supabase
      .from('field_guide_articles')
      .select('*', { count: 'exact', head: true });
    const { count: publishedContent, error: publishedError } = await supabase
      .from('field_guide_articles')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'published');
    const { count: draftContent, error: draftError } = await supabase
      .from('field_guide_articles')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'draft');

    if (totalError || publishedError || draftError) {
      throw totalError || publishedError || draftError;
    }

    return {
      data: {
        totalContent,
        publishedContent,
        draftContent,
        pendingReports: 0,
      },
    };
  },

  content: async () => {
    const { data, error } = await supabase
      .from('field_guide_articles')
      .select('category,status');

    if (error) throw error;

    const byCategory = {};
    const byStatus = {};
    (data || []).forEach((row) => {
      byCategory[row.category] = (byCategory[row.category] || 0) + 1;
      byStatus[row.status] = (byStatus[row.status] || 0) + 1;
    });

    return { data: { byCategory, byStatus } };
  },

  reports: async () => {
    // Reports come from the moderation backend table — not yet in the admin's
    // Supabase-scoped content scope. Return an empty breakdown.
    return { data: { byStatus: {} } };
  },
};

export default api;