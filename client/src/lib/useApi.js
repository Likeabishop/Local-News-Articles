export const baseURL = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
  ? import.meta.env.VITE_API_URL // Local environment
  : import.meta.env.VITE_REMOTE_API_URL || `https://${window.location.hostname}`; // Remote machine

export const WSURL = import.meta.env.VITE_REMOTE_WS_URL;