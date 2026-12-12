// src/config.js
export const API_URL = (
  import.meta.env.VITE_API_URL || 'https://kapi.itrcpak.com/api'
).replace(/\/+$/, '');

export const BRAND_MODE =
  (import.meta.env.VITE_BRAND || 'kap').toLowerCase() === 'generic' ? 'generic' : 'kap';
