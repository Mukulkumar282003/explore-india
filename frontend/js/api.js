/* API client, session storage and small shared helpers. */
(function () {
  'use strict';

  // To point at a deployed API, set window.EXPLORE_INDIA_API before this script.
  const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
  const API_BASE = (window.EXPLORE_INDIA_API ||
    (isLocal ? 'http://127.0.0.1:8000' : 'https://explore-india-api.onrender.com')).replace(/\/$/, '');

  const store = {
    get(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage blocked */ } },
    remove(key) { try { localStorage.removeItem(key); } catch { /* storage blocked */ } },
  };

  const session = {
    get token() { return store.get('ei_token'); },
    get user() { return store.get('ei_user'); },
    save(data) { store.set('ei_token', data.access_token); store.set('ei_user', data.user); },
    clear() { store.remove('ei_token'); store.remove('ei_user'); },
  };

  class ApiError extends Error {
    constructor(message, status, fields) {
      super(message);
      this.status = status;
      this.fields = fields || {};
    }
  }

  async function request(path, { method = 'GET', body, auth = false } = {}) {
    const headers = {};
    if (body) headers['Content-Type'] = 'application/json';
    if (auth && session.token) headers.Authorization = `Bearer ${session.token}`;

    let response;
    try {
      response = await fetch(API_BASE + path, {
        method, headers, body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(15000),
      });
    } catch {
      throw new ApiError('Cannot reach the server. Please check your internet connection or try again shortly.', 0);
    }

    const data = await response.json().catch(() => null);
    if (response.ok) return data;

    if (response.status === 401 && auth) session.clear();
    const fields = {};
    let message = 'Something went wrong. Please try again.';
    if (typeof data?.detail === 'string') {
      message = data.detail;
    } else if (Array.isArray(data?.detail)) {
      data.detail.forEach((item) => {
        const name = item.loc?.[1];
        const text = item.msg.replace(/^Value error, /, '');
        if (name) fields[name] = text; else message = text;
      });
      if (Object.keys(fields).length) message = 'Please check the highlighted fields.';
    }
    throw new ApiError(message, response.status, fields);
  }

  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const money = (amount) => new Intl.NumberFormat('en-IN',
    { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);

  // Unsplash resizes on the fly; other URLs are left alone.
  const img = (url, width = 800) => url.startsWith('https://images.unsplash.com/')
    ? `${url}?auto=format&fit=crop&q=75&w=${width}` : url;

  window.EI = { request, session, escapeHtml, money, img, ApiError };
})();
