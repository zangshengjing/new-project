const BASE = '/api';

async function request(url, options = {}) {
  const res = await fetch(`${BASE}${url}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || res.statusText);
  }
  return res.json();
}

// --- Keywords ---
export const getKeywords = () => request('/keywords');
export const addKeyword = (keyword, category) =>
  request('/keywords', { method: 'POST', body: JSON.stringify({ keyword, category }) });
export const deleteKeyword = (id) =>
  request(`/keywords/${id}`, { method: 'DELETE' });
export const toggleKeyword = (id) =>
  request(`/keywords/${id}/toggle`, { method: 'PATCH' });

// --- Hotspots ---
export const getHotspots = (params = {}) => {
  const qs = new URLSearchParams(params).toString();
  return request(`/hotspots${qs ? `?${qs}` : ''}`);
};
export const getHotspotDetail = (id) => request(`/hotspots/${id}`);

// --- Discover ---
export const triggerDiscover = (query, category) =>
  request('/discover', { method: 'POST', body: JSON.stringify({ query, category }) });

// --- Alerts ---
export const getAlerts = (params = {}) => {
  const qs = new URLSearchParams(params).toString();
  return request(`/alerts${qs ? `?${qs}` : ''}`);
};
export const markAlertRead = (id) =>
  request(`/alerts/${id}/read`, { method: 'PATCH' });
export const markAllAlertsRead = () =>
  request('/alerts/read-all', { method: 'PATCH' });

// --- Settings ---
export const getSettings = () => request('/settings');
export const updateSettings = (data) =>
  request('/settings', { method: 'PUT', body: JSON.stringify(data) });

// --- Stats ---
export const getStats = () => request('/stats');

// --- Health ---
export const checkHealth = () => request('/health');
