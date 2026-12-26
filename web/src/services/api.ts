const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'
const TOKEN_KEY = 'clubdues_token'
export const USER_KEY = 'clubdues_user'

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
  },
}

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export function toQuery(params: Record<string, string | number | boolean | undefined>): string {
  const q = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') q.set(key, String(value))
  }
  const text = q.toString()
  return text ? `?${text}` : ''
}

export function errorMessage(e: unknown): string {
  return e instanceof ApiError ? e.message : 'Could not reach the server'
}

interface Options {
  method?: string
  body?: unknown
}

export async function api<T>(path: string, options: Options = {}): Promise<T> {
  const headers: Record<string, string> = {}
  const token = tokenStorage.get()
  const isAuthCall = path.startsWith('/auth/')
  if (token && !isAuthCall) headers.Authorization = `Bearer ${token}`
  if (options.body !== undefined) headers['Content-Type'] = 'application/json'

  const res = await fetch(`${API_URL}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  })

  // expired or invalid token: log out and go to the login page
  if (res.status === 401 && token && !isAuthCall) {
    tokenStorage.clear()
    window.location.href = '/login'
  }

  if (!res.ok) {
    let message = 'Something went wrong'
    try {
      const data = await res.json()
      message = Array.isArray(data.message) ? data.message.join(', ') : (data.message ?? message)
    } catch {
      // keep the default message
    }
    throw new ApiError(res.status, message)
  }

  if (res.status === 204) return undefined as T
  return res.json()
}
