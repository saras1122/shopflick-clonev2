/**
 * The only way the frontend talks to the backend (ARCHITECTURE §4).
 * - Same origin: every path is under /api, which Next.js forwards to Spring Boot (ADR-0002).
 * - CSRF: unsafe requests echo the XSRF-TOKEN cookie in the X-XSRF-TOKEN header.
 * - Errors: RFC 9457 problem JSON becomes an ApiError with status, code, detail and field errors.
 */

export type FieldError = { field: string; message: string };

type Problem = {
  status?: number;
  code?: string;
  detail?: string;
  requestId?: string;
  errors?: FieldError[];
  [key: string]: unknown;
};

export const CSRF_COOKIE = "XSRF-TOKEN";
export const CSRF_HEADER = "X-XSRF-TOKEN";
/** Set by the server on a 403 caused by the CSRF check, not by missing rights. */
export const CSRF_REJECTED_HEADER = "X-Csrf-Rejected";
const GENERIC_ERROR = "Something went wrong. Please try again.";
const NETWORK_ERROR = "Could not reach the server. Check your connection and try again.";
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly detail: string;
  readonly errors: FieldError[];
  readonly requestId?: string;
  readonly problem: Problem;

  constructor(status: number, problem: Problem) {
    const detail = problem.detail ?? GENERIC_ERROR;
    super(detail);
    this.name = "ApiError";
    this.status = status;
    this.code = problem.code ?? (status === 0 ? "NETWORK_ERROR" : "INTERNAL_ERROR");
    this.detail = detail;
    this.errors = problem.errors ?? [];
    this.requestId = problem.requestId;
    this.problem = problem;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export type ApiOptions = {
  method?: string;
  body?: unknown;
  signal?: AbortSignal;
  headers?: Record<string, string>;
};

function url(path: string): string {
  const relative = `/api${path.startsWith("/") ? path : `/${path}`}`;
  return typeof window === "undefined" ? relative : `${window.location.origin}${relative}`;
}

export function readCookie(name: string): string | undefined {
  if (typeof document === "undefined") return undefined;
  const prefix = `${name}=`;
  const match = document.cookie.split("; ").find((part) => part.startsWith(prefix));
  return match ? decodeURIComponent(match.slice(prefix.length)) : undefined;
}

/** Asks the backend for a fresh CSRF cookie (A1, GET /api/auth/csrf). */
export async function refreshCsrfToken(): Promise<string | undefined> {
  await fetch(url("/auth/csrf"), { credentials: "same-origin" });
  return readCookie(CSRF_COOKIE);
}

async function toApiError(response: Response): Promise<ApiError> {
  const type = response.headers.get("content-type") ?? "";
  if (type.includes("json")) {
    try {
      return new ApiError(response.status, (await response.json()) as Problem);
    } catch {
      // fall through to the generic error
    }
  }
  return new ApiError(response.status, {});
}

async function send(path: string, options: ApiOptions, method: string): Promise<Response> {
  const headers: Record<string, string> = { Accept: "application/json, application/problem+json", ...options.headers };
  let body: BodyInit | undefined;
  if (options.body instanceof FormData) {
    body = options.body;
  } else if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(options.body);
  }
  if (!SAFE_METHODS.has(method)) {
    const token = readCookie(CSRF_COOKIE) ?? (await refreshCsrfToken());
    if (token) headers[CSRF_HEADER] = token;
  }
  return fetch(url(path), { method, headers, body, signal: options.signal, credentials: "same-origin" });
}

export async function apiFetch<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const method = (options.method ?? "GET").toUpperCase();
  let response: Response;
  try {
    response = await send(path, options, method);
    if (response.status === 403 && !SAFE_METHODS.has(method) && response.headers.get(CSRF_REJECTED_HEADER) === "true") {
      // The CSRF token was refused (expired or rotated): get a new one and try exactly once more.
      // Other 403s are real refusals, and resending them (an image upload, say) would only repeat the work.
      await refreshCsrfToken();
      response = await send(path, options, method);
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError(0, { detail: NETWORK_ERROR });
  }
  if (!response.ok) throw await toApiError(response);
  if (response.status === 204) return undefined as T;
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export const api = {
  get: <T>(path: string, options?: Omit<ApiOptions, "method" | "body">) => apiFetch<T>(path, options),
  post: <T>(path: string, body?: unknown, options?: ApiOptions) => apiFetch<T>(path, { ...options, method: "POST", body }),
  put: <T>(path: string, body?: unknown, options?: ApiOptions) => apiFetch<T>(path, { ...options, method: "PUT", body }),
  patch: <T>(path: string, body?: unknown, options?: ApiOptions) => apiFetch<T>(path, { ...options, method: "PATCH", body }),
  delete: <T>(path: string, options?: ApiOptions) => apiFetch<T>(path, { ...options, method: "DELETE" }),
};
