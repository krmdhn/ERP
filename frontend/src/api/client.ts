/**
 * Centralized API client (PRD section 9.1).
 *
 * - UI components never call fetch directly; they go through services.
 * - The backend API contract has not been supplied yet, so the HTTP
 *   adapter is implemented generically but every concrete service call
 *   will fail with `ApiNotConfiguredError` until VITE_API_BASE_URL is set.
 * - Standardized error handling for 400/401/403/404/409/422/429/500 and
 *   network errors (PRD section 9.4). Internal details are never shown
 *   to users.
 */

import { env } from '@/config'

/** Union of HTTP status codes the frontend handles explicitly. */
export type ApiErrorStatus =
  | 400
  | 401
  | 403
  | 404
  | 409
  | 422
  | 429
  | 500
  | 'NETWORK'

/** Indonesian, user-safe messages per status (no stack traces). */
const STATUS_MESSAGES: Record<ApiErrorStatus, string> = {
  400: 'Permintaan tidak valid.',
  401: 'Sesi tidak valid atau telah berakhir. Silakan masuk kembali.',
  403: 'Anda tidak memiliki izin untuk aksi ini.',
  404: 'Data tidak ditemukan.',
  409: 'Terjadi konflik data. Muat ulang dan coba lagi.',
  422: 'Data yang dikirim tidak valid. Periksa kembali isian form.',
  429: 'Terlalu banyak permintaan. Coba beberapa saat lagi.',
  500: 'Terjadi kesalahan pada server. Coba beberapa saat lagi.',
  NETWORK: 'Koneksi ke server gagal. Periksa jaringan Anda.',
}

export class ApiError extends Error {
  readonly status: ApiErrorStatus
  /** Field-level validation errors from a 422 response, if any. */
  readonly fieldErrors?: Record<string, string[]>

  constructor(
    status: ApiErrorStatus,
    message: string,
    fieldErrors?: Record<string, string[]>,
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fieldErrors = fieldErrors
  }

  /** Safe user-facing message (never leaks internals). */
  get userMessage(): string {
    return STATUS_MESSAGES[this.status]
  }
}

/** Thrown when a service is invoked without a configured API base URL. */
export class ApiNotConfiguredError extends Error {
  constructor() {
    super(
      'Backend API belum dikonfigurasi. Set VITE_API_BASE_URL untuk menghubungkan layanan.',
    )
    this.name = 'ApiNotConfiguredError'
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  /** Query string parameters. */
  params?: Record<string, string | number | boolean | undefined>
  signal?: AbortSignal
}

function buildUrl(path: string, params?: RequestOptions['params']): string {
  // When apiBaseUrl is empty, use relative paths (Vite proxy handles routing)
  const base = env.apiBaseUrl.replace(/\/+$/, '')
  const url = base ? `${base}${path}` : path
  if (!params) return url
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) search.set(key, String(value))
  }
  const qs = search.toString()
  return qs ? `${url}?${qs}` : url
}

async function parseErrorResponse(res: Response): Promise<ApiError> {
  let fieldErrors: Record<string, string[]> | undefined
  let backendMessage: string | undefined
  try {
    const body: unknown = await res.json()
    if (typeof body === 'object' && body !== null) {
      // Ambil pesan backend jika ada (RuntimeException, InvalidArgumentException, dll)
      if ('message' in body && typeof (body as { message?: unknown }).message === 'string') {
        backendMessage = (body as { message: string }).message
      }
      if (
        res.status === 422 &&
        'errors' in body &&
        typeof (body as { errors?: unknown }).errors === 'object' &&
        (body as { errors?: unknown }).errors !== null
      ) {
        fieldErrors = (body as { errors: Record<string, string[]> }).errors
      }
    }
  } catch {
    // Ignore non-JSON error bodies.
  }

  // Untuk 422 tanpa field errors (RuntimeException): tampilkan pesan backend langsung
  const message = (res.status === 422 && !fieldErrors && backendMessage)
    ? backendMessage
    : STATUS_MESSAGES[(res.status as ApiErrorStatus) in STATUS_MESSAGES
        ? (res.status as ApiErrorStatus)
        : 500]

  return new ApiError(
    res.status as ApiErrorStatus,
    message,
    fieldErrors,
  )
}

/**
 * Perform a request against the configured Laravel backend.
 * Throws `ApiNotConfiguredError` when no base URL is configured and
 * `ApiError` for all HTTP/network failures.
 */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  // Allow empty apiBaseUrl when Vite proxy is configured (relative URL mode)
  if (!env.apiBaseUrl && !path.startsWith('/')) {
    throw new ApiNotConfiguredError()
  }

  const { method = 'GET', body, params, signal } = options

  const headers: Record<string, string> = {
    'Accept': 'application/json',
  }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method ?? 'GET')) {
    const xsrf = document.cookie
      .split('; ')
      .find(row => row.startsWith('XSRF-TOKEN='))
      ?.split('=')[1]
    if (xsrf) {
      headers['X-XSRF-TOKEN'] = decodeURIComponent(xsrf)
    }
  }

  let res: Response
  try {
    res = await fetch(buildUrl(path, params), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
      credentials: 'include',
    })
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err
    throw new ApiError('NETWORK', STATUS_MESSAGES.NETWORK)
  }

  if (!res.ok) {
    throw await parseErrorResponse(res)
  }

  if (res.status === 204) {
    return undefined as T
  }
  return (await res.json()) as T
}
