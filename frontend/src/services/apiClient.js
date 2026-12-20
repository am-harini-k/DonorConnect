const SESSION_STORAGE_KEY = 'bloodflow.auth.session'
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '')

let unauthorizedHandler = null

export class ApiError extends Error {
  constructor(message, status, data = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.data = data
  }
}

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler
}

export function getStoredSession() {
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed.accessToken !== 'string' || !parsed.accessToken) {
      return null
    }
    return parsed
  } catch {
    return null
  }
}

export function setStoredSession(session) {
  if (!session?.access_token && !session?.accessToken) {
    clearStoredSession()
    return
  }
  const normalized = {
    accessToken: session.accessToken || session.access_token,
    refreshToken: session.refreshToken || session.refresh_token || null,
    expiresIn: session.expiresIn ?? session.expires_in ?? null,
  }
  try {
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(normalized))
  } catch {
    // Ignore storage quota errors in restricted browsing modes
  }
}

export function clearStoredSession() {
  try {
    window.localStorage.removeItem(SESSION_STORAGE_KEY)
  } catch {
    // Ignore storage errors
  }
}

function formatErrorDetail(data, status) {
  if (!data) return `Request failed (${status}).`
  if (typeof data.detail === 'string' && data.detail.trim()) {
    return data.detail
  }
  if (Array.isArray(data.detail) && data.detail.length > 0) {
    const first = data.detail[0]
    if (typeof first?.msg === 'string') {
      return first.msg.replace(/^Value error,\s*/i, '')
    }
  }
  if (typeof data.message === 'string' && data.message.trim()) {
    return data.message
  }
  return `Request failed (${status}).`
}

export async function apiRequest(
  path,
  { method = 'GET', body, token, auth = true, signal } = {}
) {
  const headers = {
    Accept: 'application/json',
  }

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  if (auth) {
    const accessToken = token || getStoredSession()?.accessToken
    if (accessToken) {
      headers.Authorization = `Bearer ${accessToken}`
    }
  }

  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    })
  } catch (err) {
    if (err?.name === 'AbortError') throw err
    throw new ApiError(
      'Unable to reach the BloodFlow server. Make sure the backend is running.',
      0
    )
  }

  let data = null
  const contentType = response.headers.get('content-type') || ''
  if (contentType.includes('application/json')) {
    try {
      data = await response.json()
    } catch {
      data = null
    }
  }

  if (!response.ok) {
    if (response.status === 401 && auth) {
      clearStoredSession()
      unauthorizedHandler?.()
    }
    throw new ApiError(formatErrorDetail(data, response.status), response.status, data)
  }

  return data
}
