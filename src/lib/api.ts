export const API_URL =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") ||
  "http://localhost:3000";

const ACCESS_KEY = "quill.accessToken";
const REFRESH_KEY = "quill.refreshToken";
const USER_KEY = "quill.user";

export type AppRole = "ADMIN" | "AUTHOR";

export interface AuthUser {
  _id: string;
  name: string;
  email: string;
  role: AppRole;
}
export interface ResponseApi<T> {
  message: string;
  data: T;
}
export interface AuthResponse {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
}

export interface Post {
  _id: string;
  title: string;
  content: string;
  status: "DRAFT" | "PUBLISHED";
  tags: string[];
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  authorId: {
    email: string;
    name: string;
    role: AppRole;
    _id: string;
  } | null;
}

export interface Comment {
  _id: string;
  postId: string;
  content: string;
  createdAt: string;
  userId: {
    email: string;
    name: string;
    role: AppRole;
    _id: string;
  } | null;
}

export interface Paginated<T> {
  data: T[] & { total: number; page: number; pageSize: number };
  message: string;
}

export const tokenStore = {
  get access() {
    return localStorage.getItem(ACCESS_KEY);
  },
  get refresh() {
    return localStorage.getItem(REFRESH_KEY);
  },
  get user(): AuthUser | null {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  },
  set(auth: AuthResponse) {
    localStorage.setItem(ACCESS_KEY, auth.accessToken);
    localStorage.setItem(REFRESH_KEY, auth.refreshToken);
    localStorage.setItem(USER_KEY, JSON.stringify(auth.user));
  },
  setAccess(token: string) {
    localStorage.setItem(ACCESS_KEY, token);
  },
  setUser(user: AuthUser) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },
  clear() {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem(USER_KEY);
  },
};

class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

let refreshing: Promise<string | null> | null = null;

async function doRefresh(): Promise<string | null> {
  const refreshToken = tokenStore.refresh;
  if (!refreshToken) return null;
  try {
    const res = await fetch(`${API_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { accessToken: string };
    tokenStore.setAccess(data.accessToken);
    return data.accessToken;
  } catch {
    return null;
  }
}

async function request<T>(
  path: string,
  options: RequestInit & {
    auth?: boolean;
    query?: Record<string, unknown>;
  } = {},
): Promise<T> {
  const { auth = false, query, headers, ...rest } = options;

  const url = new URL(`${API_URL}${path}`);
  if (query) {
    Object.entries(query).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "")
        url.searchParams.set(k, String(v));
    });
  }

  const buildHeaders = (token: string | null): HeadersInit => {
    const h: Record<string, string> = {
      "Content-Type": "application/json",
      ...(headers as Record<string, string> | undefined),
    };
    if (auth && token) h.Authorization = `Bearer ${token}`;
    return h;
  };

  let token = tokenStore.access;
  let res = await fetch(url.toString(), {
    ...rest,
    headers: buildHeaders(token),
  });

  if (res.status === 401 && auth) {
    refreshing = refreshing ?? doRefresh();
    const newToken = await refreshing;
    refreshing = null;
    if (newToken) {
      token = newToken;
      res = await fetch(url.toString(), {
        ...rest,
        headers: buildHeaders(token),
      });
    } else {
      tokenStore.clear();
      window.dispatchEvent(new Event("auth:logout"));
    }
  }

  const text = await res.text();
  const body = text ? safeJson(text) : null;

  if (!res.ok) {
    const message =
      (body &&
        typeof body === "object" &&
        "message" in body &&
        String(body.message)) ||
      `Request failed (${res.status})`;
    throw new ApiError(message, res.status);
  }
  return body as T;
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

// ===== Auth =====
export const authApi = {
  register: (input: { name: string; email: string; password: string }) =>
    request<ResponseApi<AuthResponse>>("/auth/register", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  login: (input: { email: string; password: string }) =>
    request<ResponseApi<AuthResponse>>("/auth/login", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  refresh: doRefresh,
};

export const userApi = {
  dashboard: () =>
    request<
      ResponseApi<{
        totalPosts: number;
        totalDraftPosts: number;
        totalPublishedPosts: number;
      }>
    >("/user/dashboard", {
      auth: true,
      method: "GET",
    }),
};

// ===== Posts =====
export interface PostListParams {
  search?: string;
  tag?: string;
  page?: number;
  pageSize?: number;
}

export const postsApi = {
  list: (params: PostListParams = {}) =>
    request<ResponseApi<{ posts: Post[] }>>("/post", {
      query: params as Record<string, unknown>,
    }),
  mine: (params: PostListParams = {}) =>
    request<ResponseApi<{ posts: Post[] }>>("/post/my", {
      auth: true,
      query: params as Record<string, unknown>,
    }),
  get: (id: string) => request<ResponseApi<{ post: Post }>>(`/post/id/${id}`),
  create: (input: {
    title: string;
    content: string;
    tags: string[];
    status: "DRAFT" | "PUBLISHED";
  }) =>
    request<ResponseApi<{ post: Post }>>("/post", {
      auth: true,
      method: "POST",
      body: JSON.stringify(input),
    }),
  update: (
    id: string,
    input: Partial<{
      title: string;
      content: string;
      tags: string[];
    }>,
  ) =>
    request<ResponseApi<{ post: Post }>>(`/post/id/${id}`, {
      auth: true,
      method: "PUT",
      body: JSON.stringify(input),
    }),
  remove: (id: string) =>
    request<ResponseApi<{ success: true }>>(`/post/id/${id}`, {
      auth: true,
      method: "DELETE",
    }),
  setStatus: (id: string, status: "DRAFT" | "PUBLISHED") =>
    request<ResponseApi<{ post: Post }>>(`/post/id/${id}`, {
      auth: true,
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
};

// ===== Comments =====
export const commentsApi = {
  list: (postId: string) =>
    request<ResponseApi<{ comments: Comment[] }>>(`/comment/post/${postId}`, {
      auth: true,
    }),
  create: (postId: string, content: string) =>
    request<ResponseApi<{ comment: Comment }>>(`/comment/post/${postId}`, {
      auth: true,
      method: "POST",
      body: JSON.stringify({ content }),
    }),
};

export { ApiError };
