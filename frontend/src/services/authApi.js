import { apiRequest } from './apiClient'

export function parseRadiusKm(radiusValue) {
  if (typeof radiusValue === 'number' && [5, 10, 15].includes(radiusValue)) {
    return radiusValue
  }
  const num = Number.parseInt(String(radiusValue || ''), 10)
  return [5, 10, 15].includes(num) ? num : 5
}

export function formatRadiusLabel(radiusKm) {
  return `${parseRadiusKm(radiusKm)} km`
}

export function toDisplayBloodGroup(value) {
  if (!value) return ''
  return String(value).replace(/-/g, '\u2212')
}

export function sanitizeRedirectPath(candidate, fallback = '/dashboard') {
  if (typeof candidate !== 'string') return fallback
  const trimmed = candidate.trim()
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return fallback
  if (trimmed === '/' || trimmed === '/sign-in' || trimmed === '/register') {
    return fallback
  }
  return trimmed
}

export function registerMember(payload) {
  return apiRequest('/api/v1/auth/member/register', {
    method: 'POST',
    auth: false,
    body: payload,
  })
}

export function loginMember(payload) {
  return apiRequest('/api/v1/auth/member/login', {
    method: 'POST',
    auth: false,
    body: payload,
  })
}

export function loginStaff(payload) {
  return apiRequest('/api/v1/auth/staff/login', {
    method: 'POST',
    auth: false,
    body: payload,
  })
}

export function verifyEmailOtp(payload) {
  return apiRequest('/api/v1/auth/verify-email', {
    method: 'POST',
    auth: false,
    body: payload,
  })
}

export function resendVerificationEmail(payload) {
  return apiRequest('/api/v1/auth/verify-email/resend', {
    method: 'POST',
    auth: false,
    body: payload,
  })
}

export function requestPasswordReset(payload) {
  return apiRequest('/api/v1/auth/password-reset/request', {
    method: 'POST',
    auth: false,
    body: payload,
  })
}

export function confirmPasswordReset(payload) {
  return apiRequest('/api/v1/auth/password-reset/confirm', {
    method: 'POST',
    auth: false,
    body: payload,
  })
}

export function changePassword(payload) {
  return apiRequest('/api/v1/auth/password/change', {
    method: 'POST',
    body: payload,
  })
}

export function logoutSession(payload = { scope: 'local' }) {
  return apiRequest('/api/v1/auth/logout', {
    method: 'POST',
    body: payload,
  })
}

export function getAuthMe(token) {
  return apiRequest('/api/v1/auth/me', {
    method: 'GET',
    token,
  })
}

export function getMyProfile() {
  return apiRequest('/api/v1/members/me', {
    method: 'GET',
  })
}

export function updateMyProfile(payload) {
  return apiRequest('/api/v1/members/me', {
    method: 'PATCH',
    body: payload,
  })
}

export function updateMyAvailability(payload) {
  return apiRequest('/api/v1/members/me/availability', {
    method: 'PATCH',
    body: payload,
  })
}

export function updateMySecurity(payload) {
  return apiRequest('/api/v1/members/me/security', {
    method: 'PATCH',
    body: payload,
  })
}

export function getStaffStatus(token) {
  return apiRequest('/api/v1/staff/me/status', {
    method: 'GET',
    token,
  })
}

export function getApprovedHospitalProfile(token) {
  return apiRequest('/api/v1/hospital/me', {
    method: 'GET',
    token,
  })
}
