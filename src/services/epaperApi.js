import { getAdminAuthHeaders } from './adminAuth';

const RAW_API_BASE =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL) ||
  'http://localhost:4000';

// Normalize base URL so trailing '/' or '/api' never produces '/api/api/...'
const API_BASE = RAW_API_BASE.replace(/\/+$/, '').replace(/\/api$/i, '');

async function request(path, options = {}, requiresAuth = false) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${API_BASE}${normalizedPath}`;
  const baseHeaders = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  const headers = requiresAuth ? getAdminAuthHeaders(baseHeaders) : baseHeaders;

  const res = await fetch(url, {
    ...options,
    headers,
  });

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!res.ok) {
    if (res.status === 401 && typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem('dpj_admin_token');
    }
    const message =
      typeof data === 'object' && data?.error
        ? JSON.stringify(data)
        : text || res.statusText;
    const err = new Error(`API ${res.status}: ${message}`);
    err.status = res.status;
    throw err;
  }

  return data;
}

export const epaperApi = {
  // Editions (TiDB Cloud)
  async getEditions() {
    const data = await request('/api/editions');
    return Array.isArray(data) ? data : data?.editions || [];
  },

  async saveEdition(docId, payload) {
    const encodedId = encodeURIComponent(docId);
    return request(
      `/api/editions/${encodedId}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      },
      true
    );
  },

  // Upload HD page images to server/uploads and get back URLs
  async uploadPages(docId, pages) {
    const data = await request(
      '/api/upload-pages',
      {
        method: 'POST',
        body: JSON.stringify({ docId, pages }),
      },
      true
    );
    if (!data?.ok || !Array.isArray(data.pages)) {
      throw new Error(data?.error || 'Failed to upload pages to server');
    }
    return data.pages;
  },

  // Bottom News Ticker
  async getTicker() {
    const data = await request('/api/ticker');
    return Array.isArray(data) ? data : data?.items || [];
  },

  async saveTicker(id, item) {
    const encodedId = encodeURIComponent(id);
    return request(
      `/api/ticker/${encodedId}`,
      {
        method: 'PUT',
        body: JSON.stringify(item),
      },
      true
    );
  },

  async deleteTicker(id) {
    const encodedId = encodeURIComponent(id);
    return request(
      `/api/ticker/${encodedId}`,
      {
        method: 'DELETE',
      },
      true
    );
  },

  // Site Settings (customLogo, breakingNews, adsList, uploadHistory)
  async getSetting(key) {
    const encodedKey = encodeURIComponent(key);
    return request(`/api/settings/${encodedKey}`);
  },

  async saveSetting(key, value) {
    const encodedKey = encodeURIComponent(key);
    return request(
      `/api/settings/${encodedKey}`,
      {
        method: 'PUT',
        body: JSON.stringify({ value }),
      },
      true
    );
  },
};