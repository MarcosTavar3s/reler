const env = import.meta.env ?? {};

export const API_BASE_URL = (env.VITE_API_URL || env.VITE_API_BASE_URL || 'http://localhost:3001').replace(/\/+$/, '');
