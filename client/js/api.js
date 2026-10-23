/* ============================================================
   BidDrive — api.js
   Central API client: REST fetch wrapper, JWT storage, Socket.IO
============================================================ */

const API_BASE = 'http://localhost:5000/api';
const SOCKET_URL = 'http://localhost:5000';

// Get this from https://console.cloud.google.com/apis/credentials — see README
// for the full "Continue with Google" setup steps.
const GOOGLE_CLIENT_ID = '596561892309-h355f2tshlkv716qiei1i70889v25vei.apps.googleusercontent.com';

/* ── Token storage ── */
function getToken() { return localStorage.getItem('bd_token'); }
function setToken(t) { localStorage.setItem('bd_token', t); }
function clearToken() { localStorage.removeItem('bd_token'); }

/* ── REST wrapper ── */
async function api(path, opts = {}) {
  const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
  const token = getToken();
  if (token) headers.Authorization = 'Bearer ' + token;

  let res;
  try {
    res = await fetch(API_BASE + path, { ...opts, headers });
  } catch (err) {
    throw new Error('Cannot reach BidDrive server. Is the backend running on http://localhost:5000?');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Request failed.');
  return data;
}

/* ── REST wrapper (FormData variant, for real file uploads) ── */
async function apiUpload(path, formData) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = 'Bearer ' + token;

  let res;
  try {
    res = await fetch(API_BASE + path, { method: 'POST', headers, body: formData });
  } catch (err) {
    throw new Error('Cannot reach BidDrive server. Is the backend running on http://localhost:5000?');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Upload failed.');
  return data;
}

/* Converts a stored relative path like "/uploads/vehicles/x.jpg" into a full URL */
function fileUrl(relativePath) {
  return SOCKET_URL + relativePath;
}

/* ── Socket.IO singleton ── */
let _socket = null;
function getSocket() {
  if (typeof io === 'undefined') {
    throw new Error('Live bidding connection unavailable (socket.io client failed to load — check your internet connection).');
  }
  if (!_socket) {
    _socket = io(SOCKET_URL, { transports: ['websocket', 'polling'] });
  }
  return _socket;
}
