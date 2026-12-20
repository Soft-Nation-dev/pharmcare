import medicationCatalogue from '../data/medicationCatalogue.json'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'https://pharmcare-backend.onrender.com').replace(/\/$/, '')

export class ApiError extends Error {
  constructor(message, status = 0, details = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
  }
}

const buildUrl = (path, query) => {
  const url = new URL(`${API_BASE_URL}${path}`)
  Object.entries(query || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, String(value))
  })
  return url.toString()
}

export async function apiRequest(path, { method = 'GET', query, body, token, signal } = {}) {
  const controller = signal ? null : new AbortController()
  const timeout = controller ? setTimeout(() => controller.abort(), 25000) : null

  try {
    const response = await fetch(buildUrl(path, query), {
      method,
      headers: {
        Accept: 'application/json',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: signal || controller.signal,
    })

    const payload = await response.json().catch(() => null)
    if (!response.ok || payload?.success === false) {
      const validationMessage = Array.isArray(payload?.errors)
        ? payload.errors.map((item) => item?.message).filter(Boolean).join(' ')
        : ''
      throw new ApiError(
        validationMessage || payload?.message || `Request failed with status ${response.status}`,
        response.status,
        payload?.errors || payload?.data || null,
      )
    }
    return payload?.data ?? payload
  } catch (error) {
    if (error instanceof ApiError) throw error
    if (error.name === 'AbortError') throw new ApiError('The request timed out. Please try again.', 408)
    throw new ApiError('Unable to reach PharmCare. Check your connection and try again.', 0)
  } finally {
    if (timeout) clearTimeout(timeout)
  }
}

export const authApi = {
  register: (body) => apiRequest('/api/auth/register', { method: 'POST', body }),
  login: (body) => apiRequest('/api/auth/login', { method: 'POST', body }),
  verifyEmail: (token) => apiRequest('/api/auth/verify-email', { query: { token } }),
  resendVerification: (email) => apiRequest('/api/auth/resend-verification', { method: 'POST', body: { email } }),
  forgotPassword: (email) => apiRequest('/api/auth/forgot-password', { method: 'POST', body: { email } }),
  resetPassword: (token, password) => apiRequest('/api/auth/reset-password', { method: 'POST', body: { token, password } }),
}

export const userApi = {
  me: (token) => apiRequest('/api/users/me', { token }),
  updateMe: (token, body) => apiRequest('/api/users/me', { method: 'PATCH', token, body }),
  list: (token, query) => apiRequest('/api/users', { token, query }),
  setStatus: (token, id, isActive) => apiRequest(`/api/users/${id}/status`, { method: 'PATCH', token, body: { isActive } }),
}

export const productApi = {
  list: (query) => apiRequest('/api/products', { query }),
  get: (id) => apiRequest(`/api/products/${id}`),
}

export const discoveryApi = {
  medicines: (query) => apiRequest('/api/discovery/medicines', { query }),
  compare: (productId, query) => apiRequest(`/api/discovery/medicines/${productId}/pharmacies`, { query }),
  pharmacies: (query) => apiRequest('/api/discovery/pharmacies', { query }),
  pharmacy: (id) => apiRequest(`/api/discovery/pharmacies/${id}`),
}

export const pharmacyApi = {
  me: (token) => apiRequest('/api/pharmacies/me', { token }),
  register: (token, body) => apiRequest('/api/pharmacies/register', { method: 'POST', token, body }),
  updateMe: (token, body) => apiRequest('/api/pharmacies/me', { method: 'PATCH', token, body }),
  list: (token, query) => apiRequest('/api/pharmacies', { token, query }),
  pending: (token) => apiRequest('/api/pharmacies/pending', { token }),
  decide: (token, id, action, reason) => apiRequest(`/api/pharmacies/${id}/${action}`, {
    method: 'PATCH', token, body: reason ? { reason } : undefined,
  }),
}

export const inventoryApi = {
  list: (token, query) => apiRequest('/api/inventory/mine', { token, query }),
  create: (token, body) => apiRequest('/api/inventory', { method: 'POST', token, body }),
  update: (token, id, body) => apiRequest(`/api/inventory/${id}`, { method: 'PATCH', token, body }),
  batches: (token, id) => apiRequest(`/api/inventory/${id}/batches`, { token }),
  addBatch: (token, id, body) => apiRequest(`/api/inventory/${id}/batches`, { method: 'POST', token, body }),
  updateBatch: (token, id, batchId, body) => apiRequest(`/api/inventory/${id}/batches/${batchId}`, { method: 'PATCH', token, body }),
}

export const intelligenceApi = {
  verifyDrug: (nrn, productName) => apiRequest('/api/intelligence/verify-drug', {
    method: 'POST',
    body: { nrn, productName },
  }),
  marketInsights: () => apiRequest('/api/intelligence/market-insights'),
}


const catalogueReviewHold = new Set([2, 15, 45, 67, 72])
const visibleCatalogue = medicationCatalogue.filter((item) => item.brandName?.trim() && item.genericName?.trim() && !catalogueReviewHold.has(item.catalogueNumber) && item.imagePath?.trim() && Number.isFinite(Number(item.cataloguePrice)) && Number(item.cataloguePrice) > 0)
const catalogueMatches = (item, query = '') => {
  const needle = query.trim().toLowerCase()
  return !needle || [item.brandName, item.genericName, item.category, item.strength, item.dosageForm, item.manufacturer]
    .some((value) => String(value || '').toLowerCase().includes(needle))
}
const catalogueClassMatches = (item, prescriptionClass = '') => {
  const status = String(item.prescriptionStatus || '').toLowerCase()
  if (!prescriptionClass) return true
  if (prescriptionClass === 'otc') return status === 'otc'
  if (prescriptionClass === 'prescription_only') return status === 'pom'
  if (prescriptionClass === 'pharmacy_only') return status === 'pharmacy'
  return true
}
export const catalogueApi = {
  list: (query = {}) => {
    const matches = visibleCatalogue.filter((item) =>
      catalogueMatches(item, query.q || '') && catalogueClassMatches(item, query.prescriptionClass || '')
    )
    const limit = Math.max(1, Number(query.limit) || 100)
    const page = Math.max(1, Number(query.page) || 1)
    const items = matches.slice((page - 1) * limit, page * limit)
    return Promise.resolve({ items, pagination: { total: matches.length, limit, page, pages: Math.ceil(matches.length / limit) }, source: 'catalogue' })
  },
  search: (query = {}) => {
    const matches = visibleCatalogue.filter((item) =>
      catalogueMatches(item, query.q || '') && catalogueClassMatches(item, query.prescriptionClass || '')
    )
    const limit = Math.max(1, Number(query.limit) || 8)
    const page = Math.max(1, Number(query.page) || 1)
    const items = matches.slice((page - 1) * limit, page * limit)
    return Promise.resolve({ items, pagination: { total: matches.length, limit, page, pages: Math.ceil(matches.length / limit) }, source: 'catalogue' })
  },
  get: (id) => {
    const item = visibleCatalogue.find((entry) => entry.catalogueId === String(id) || String(entry.catalogueNumber) === String(id))
    return item ? Promise.resolve(item) : Promise.reject(new ApiError('Medicine not found in the PharmCare catalogue.', 404))
  },
}

export { API_BASE_URL }
