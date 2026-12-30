// Address of the backend. VITE_API_URL is only set for local testing against
// a test server; production builds use the live server.
export const API_BASE = import.meta.env.VITE_API_URL || 'https://book-ocean-bd-server.vercel.app';
