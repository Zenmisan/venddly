import { copy } from '../copy/en';

/**
 * Typed client for docs/API_CONTRACT.md (`/api/v1`).
 * Sends the Neon Auth session cookie, the active store header, and turns the
 * contract error shape into ApiError so screens can show plain-language messages.
 */

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export type QueryValue = string | number | boolean | null | undefined;

export interface RequestOptions {
  query?: Record<string, QueryValue>;
  signal?: AbortSignal;
}

export interface ApiClientConfig {
  baseUrl?: string;
  fetchImpl?: FetchLike;
  getStoreId?: () => string | null;
  /** Every failed request, e.g. to show the app-wide signed-out or maintenance screens. */
  onError?: (error: ApiError) => void;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fieldErrors: Record<string, string[]>;

  constructor(status: number, code: string, message: string, fieldErrors: Record<string, string[]> = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

interface ContractErrorBody {
  error?: { code?: string; message?: string; fieldErrors?: Record<string, string[]> };
}

function buildUrl(baseUrl: string, path: string, query?: Record<string, QueryValue>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
  }
  const qs = params.toString();
  return `${baseUrl}${path}${qs ? `?${qs}` : ''}`;
}

async function toApiError(response: Response): Promise<ApiError> {
  let body: ContractErrorBody | null = null;
  try {
    body = (await response.json()) as ContractErrorBody;
  } catch {
    body = null;
  }
  const err = body?.error;
  if (err?.code && err.message) {
    return new ApiError(response.status, err.code, err.message, err.fieldErrors ?? {});
  }
  return new ApiError(response.status, `HTTP_${response.status}`, copy.errors.generic);
}

export function createApiClient(config: ApiClientConfig = {}) {
  const baseUrl = config.baseUrl ?? '/api/v1';
  const fetchImpl: FetchLike = config.fetchImpl ?? ((input, init) => fetch(input, init));
  const getStoreId = config.getStoreId ?? (() => null);

  async function request<T>(method: string, path: string, body?: unknown, options: RequestOptions = {}): Promise<T> {
    const headers = new Headers({ Accept: 'application/json' });
    const storeId = getStoreId();
    if (storeId) headers.set('X-Store-Id', storeId);

    const init: RequestInit = { method, headers, credentials: 'include', signal: options.signal };
    if (body !== undefined) {
      if (body instanceof FormData) {
        init.body = body;
      } else {
        headers.set('Content-Type', 'application/json');
        init.body = JSON.stringify(body);
      }
    }

    let response: Response;
    try {
      response = await fetchImpl(buildUrl(baseUrl, path, options.query), init);
    } catch (cause) {
      if (cause instanceof DOMException && cause.name === 'AbortError') throw cause;
      throw new ApiError(0, 'NETWORK_OFFLINE', copy.errors.offline);
    }

    if (!response.ok) {
      const error = await toApiError(response);
      config.onError?.(error);
      throw error;
    }
    if (response.status === 204) return undefined as T;
    return (await response.json()) as T;
  }

  return {
    get: <T>(path: string, options?: RequestOptions) => request<T>('GET', path, undefined, options),
    post: <T>(path: string, body?: unknown, options?: RequestOptions) => request<T>('POST', path, body, options),
    patch: <T>(path: string, body?: unknown, options?: RequestOptions) => request<T>('PATCH', path, body, options),
    delete: <T>(path: string, options?: RequestOptions) => request<T>('DELETE', path, undefined, options),
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;
