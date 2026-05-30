import type {
  AuthResponse,
  Dashboard,
  Model,
  Tag,
  CreateDashboardInput,
  UpdateDashboardInput,
  CreateTagInput,
  UpdateTagInput,
  LoginInput,
  RegisterInput,
  TagLive,
  PreviewApiInput,
  ApiPreviewResult,
} from '@digi-twin/shared';

const BASE_URL =
  typeof window !== 'undefined'
    ? '/api/v1'
    : (process.env.INTERNAL_API_URL || 'http://api:3001') + '/api/v1';

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('dt_token');
}

async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });

  if (!res.ok) {
    let errBody: { error?: string; message?: string } = {};
    try {
      errBody = await res.json();
    } catch {}
    throw new ApiError(
      res.status,
      errBody.error || 'Request failed',
      errBody.message
    );
  }

  if (res.status === 204) return undefined as T;
  const json = await res.json();
  return json.data !== undefined ? json.data : json;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public error: string,
    message?: string
  ) {
    super(message || error);
    this.name = 'ApiError';
  }
}

export const authApi = {
  register: (data: RegisterInput) =>
    apiFetch<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  login: (data: LoginInput) =>
    apiFetch<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

export const dashboardApi = {
  list: () => apiFetch<Dashboard[]>('/dashboards'),

  get: (id: string) => apiFetch<Dashboard & { models: (Model & { tags: Tag[] })[] }>(`/dashboards/${id}`),

  create: (data: CreateDashboardInput) =>
    apiFetch<Dashboard>('/dashboards', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: string, data: UpdateDashboardInput) =>
    apiFetch<Dashboard>(`/dashboards/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  delete: (id: string) =>
    apiFetch<void>(`/dashboards/${id}`, { method: 'DELETE' }),

  uploadModel: (id: string, file: File, name?: string) => {
    const token = getToken();
    const form = new FormData();
    form.append('file', file);
    if (name) form.append('name', name);

    return fetch(`${BASE_URL}/dashboards/${id}/model`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    }).then(async (res) => {
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new ApiError(res.status, err.error || 'Upload failed', err.message);
      }
      const json = await res.json();
      return json.data as Model & { tags: Tag[] };
    });
  },
};

export const modelApi = {
  // Drei's useGLTF cannot set custom headers, so we pass the token as a query
  // string. The backend's requireAuth middleware accepts both forms.
  fileUrl: (id: string) => {
    const token = getToken();
    const qs = token ? `?token=${encodeURIComponent(token)}` : '';
    return `${BASE_URL}/models/${id}/file${qs}`;
  },

  getTags: (id: string) => apiFetch<Tag[]>(`/models/${id}/tags`),

  createTag: (id: string, data: CreateTagInput) =>
    apiFetch<Tag>(`/models/${id}/tags`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

export const tagApi = {
  preview: (data: PreviewApiInput) =>
    apiFetch<ApiPreviewResult>('/tags/preview', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: string, data: UpdateTagInput) =>
    apiFetch<Tag>(`/tags/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  delete: (id: string) =>
    apiFetch<void>(`/tags/${id}`, { method: 'DELETE' }),

  getLive: (id: string) => apiFetch<TagLive>(`/tags/${id}/live`),
};
