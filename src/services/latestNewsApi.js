import { getAdminToken } from './adminAuth';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000';

export const latestNewsApi = {
  async list() {
    const res = await fetch(`${API_BASE}/api/latest-news`);
    if (!res.ok) throw new Error('Failed to fetch latest news');
    return res.json();
  },

  async create(payload) {
    const token = getAdminToken();
    const res = await fetch(`${API_BASE}/api/latest-news`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    if (res.status === 401) {
      const err = new Error('Session expired');
      err.status = 401;
      throw err;
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Failed to save news');
    return data;
  },

  async remove(id) {
    const token = getAdminToken();
    const res = await fetch(`${API_BASE}/api/latest-news/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    if (res.status === 401) {
      const err = new Error('Session expired');
      err.status = 401;
      throw err;
    }
    if (!res.ok) throw new Error('Failed to delete news');
    return res.json();
  },
};