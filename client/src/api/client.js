const TOKEN_KEY = 'testdeck.token';

export const tokenStore = {
  get: () => {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set: (token) => {
    try {
      if (token) localStorage.setItem(TOKEN_KEY, token);
      else localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* storage unavailable (private mode) — session lasts for this tab only */
    }
  },
};

export class ApiError extends Error {
  constructor(status, message, details = []) {
    super(message);
    this.status = status;
    this.details = details;
  }

  /** Maps server validation details to { field: message } for forms. */
  get fieldErrors() {
    return Object.fromEntries(this.details.map((d) => [d.field, d.message]));
  }
}

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn;
};

export async function request(path, { method = 'GET', body, raw = false } = {}) {
  const headers = { Accept: 'application/json' };
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(`/api${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.');
  }

  if (res.status === 401 && token) onUnauthorized();
  if (res.status === 204) return null;
  if (raw && res.ok) return res;

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(res.status, data?.error?.message || `Request failed (${res.status})`, data?.error?.details);
  }
  return data;
}

const qs = (params = {}) => {
  const entries = Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null);
  return entries.length ? `?${new URLSearchParams(entries)}` : '';
};

export const api = {
  register: (body) => request('/auth/register', { method: 'POST', body }),
  login: (body) => request('/auth/login', { method: 'POST', body }),
  me: () => request('/auth/me'),

  listProjects: () => request('/projects'),
  createProject: (body) => request('/projects', { method: 'POST', body }),
  getProject: (id) => request(`/projects/${id}`),
  updateProject: (id, body) => request(`/projects/${id}`, { method: 'PATCH', body }),
  deleteProject: (id) => request(`/projects/${id}`, { method: 'DELETE' }),
  getSummary: (id) => request(`/projects/${id}/summary`),

  listTestCases: (pid, params) => request(`/projects/${pid}/test-cases${qs(params)}`),
  getTestCase: (pid, id) => request(`/projects/${pid}/test-cases/${id}`),
  createTestCase: (pid, body) => request(`/projects/${pid}/test-cases`, { method: 'POST', body }),
  updateTestCase: (pid, id, body) => request(`/projects/${pid}/test-cases/${id}`, { method: 'PATCH', body }),
  deleteTestCase: (pid, id) => request(`/projects/${pid}/test-cases/${id}`, { method: 'DELETE' }),
  recordRun: (pid, id, body) => request(`/projects/${pid}/test-cases/${id}/runs`, { method: 'POST', body }),

  listBugs: (pid, params) => request(`/projects/${pid}/bugs${qs(params)}`),
  getBug: (pid, id) => request(`/projects/${pid}/bugs/${id}`),
  createBug: (pid, body) => request(`/projects/${pid}/bugs`, { method: 'POST', body }),
  updateBug: (pid, id, body) => request(`/projects/${pid}/bugs/${id}`, { method: 'PATCH', body }),
  deleteBug: (pid, id) => request(`/projects/${pid}/bugs/${id}`, { method: 'DELETE' }),

  exportCsv: (pid, type) => request(`/projects/${pid}/export/${type}`, { raw: true }),
};
