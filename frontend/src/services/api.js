import axios from 'axios';
import { openDB } from 'idb';

const BASE_URL = '/api';

// ── Axios instance ──────────────────────────────────────────────
const api = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.response.use(
  res => res.data,
  err => {
    const msg = err.response?.data?.error || err.response?.data?.errors?.[0]?.msg || err.message || 'Network error';
    return Promise.reject(new Error(msg));
  }
);

// ── IndexedDB for offline caching ──────────────────────────────
let _db = null;
async function getDB() {
  if (_db) return _db;
  _db = await openDB('drivelegal-cache', 2, {
    upgrade(db, oldVersion) {
      if (!db.objectStoreNames.contains('rules')) {
        db.createObjectStore('rules', { keyPath: 'cacheKey' });
      }
      if (!db.objectStoreNames.contains('meta')) {
        db.createObjectStore('meta', { keyPath: 'key' });
      }
    },
  });
  return _db;
}

const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

async function cacheGet(key) {
  try {
    const db = await getDB();
    const entry = await db.get('rules', key);
    if (!entry) return null;
    if (Date.now() - entry.ts > CACHE_TTL_MS) {
      await db.delete('rules', key);
      return null;
    }
    return entry.data;
  } catch { return null; }
}

async function cacheSet(key, data) {
  try {
    const db = await getDB();
    await db.put('rules', { cacheKey: key, data, ts: Date.now() });
  } catch { /* silent fail */ }
}

// ── Location APIs ───────────────────────────────────────────────
export const locationApi = {
  detect: () => api.get('/location/detect'),
  countries: () => api.get('/location/countries'),
  states: (countryCode = 'IN') => api.get(`/location/states?countryCode=${countryCode}`),
  reverse: (lat, lng) => api.post('/location/reverse', { lat, lng }),
};

// ── Rules APIs ──────────────────────────────────────────────────
export const rulesApi = {
  async getRules({ stateCode, countryCode = 'IN' }) {
    const key = `rules_${countryCode}_${stateCode || 'national'}`;
    const cached = await cacheGet(key);
    if (cached) return { ...cached, fromCache: true };
    const data = await api.get(`/rules?countryCode=${countryCode}${stateCode ? `&stateCode=${stateCode}` : ''}`);
    await cacheSet(key, data);
    return data;
  },

  async getViolations() {
    const cached = await cacheGet('violations');
    if (cached) return cached;
    const data = await api.get('/rules/violations');
    await cacheSet('violations', data);
    return data;
  },

  async getVehicles() {
    const cached = await cacheGet('vehicles');
    if (cached) return cached;
    const data = await api.get('/rules/vehicles');
    await cacheSet('vehicles', data);
    return data;
  },

  async getCategories() {
    const cached = await cacheGet('categories');
    if (cached) return cached;
    const data = await api.get('/rules/categories');
    await cacheSet('categories', data);
    return data;
  },
};

// ── Fine calculation API ────────────────────────────────────────
export const fineApi = {
  calculate: ({ violationCode, vehicleTypeCode, stateCode, countryCode = 'IN', isRepeatOffender = false }) =>
    api.post('/calculate-fine', { violationCode, vehicleTypeCode, stateCode, countryCode, isRepeatOffender }),
};

// ── Chat API ────────────────────────────────────────────────────
export const chatApi = {
  send: ({ message, history = [], locationContext = {}, sessionId }) =>
    api.post('/chat', { message, history, locationContext, sessionId }),
};

// ── Health ──────────────────────────────────────────────────────
export const healthApi = {
  check: () => api.get('/health'),
};

export default api;
