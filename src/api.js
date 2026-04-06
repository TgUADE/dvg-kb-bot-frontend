const BASE = '/api';

function getToken() {
  return localStorage.getItem('token');
}

async function request(path, options = {}) {
  const token = getToken();
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      ...(options.body && !(options.body instanceof FormData)
        ? { 'Content-Type': 'application/json' }
        : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (res.status === 401) {
    localStorage.removeItem('token');
    window.location.href = '/login';
    return;
  }

  const data = res.headers.get('content-type')?.includes('application/json')
    ? await res.json()
    : null;

  if (!res.ok) throw new Error(data?.error || `Error ${res.status}`);
  return data;
}

// Auth
export const auth = {
  login: (email, password) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  me: () => request('/auth/me'),
  register: (data) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  users: () => request('/auth/users'),
  deleteUser: (id) => request(`/auth/users/${id}`, { method: 'DELETE' }),
};

// Clients
export const clients = {
  list: (q) => request(`/clients${q ? `?q=${encodeURIComponent(q)}` : ''}`),
  get: (id) => request(`/clients/${id}`),
  create: (data) => request('/clients', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) => request(`/clients/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id) => request(`/clients/${id}`, { method: 'DELETE' }),
};

// Files
export const files = {
  list: (clientId) => request(`/clients/${clientId}/files`),
  upload: (clientId, file) => {
    const fd = new FormData();
    fd.append('file', file);
    return request(`/clients/${clientId}/files`, { method: 'POST', body: fd });
  },
  delete: (clientId, fileId) =>
    request(`/clients/${clientId}/files/${fileId}`, { method: 'DELETE' }),
};

// Chat (SSE streaming)
export function streamChat(messages, signal) {
  const token = getToken();
  return fetch(`${BASE}/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ messages }),
    signal,
  });
}
