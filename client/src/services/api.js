const TOKEN_STORAGE_KEY = 'evento_jwt_token';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

export async function apiRequest(endpoint, { method = 'GET', body, isFormData = false, headers = {} } = {}) {
  const token = getStoredToken();
  const requestHeaders = { ...headers };

  if (token) {
    requestHeaders.Authorization = `Bearer ${token}`;
  }

  if (!isFormData && body !== undefined) {
    requestHeaders['Content-Type'] = 'application/json';
  }

  const response = await fetch(`/api${endpoint}`, {
    method,
    headers: requestHeaders,
    body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : await response.text();

  if (!response.ok) {
    const message =
      (typeof data === 'object' && data?.message) ||
      `Request failed with status ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export const api = {
  // Auth
  signup: (payload) => apiRequest('/auth/signup', { method: 'POST', body: payload }),
  login: (payload) => apiRequest('/auth/login', { method: 'POST', body: payload }),
  logout: () => apiRequest('/auth/logout', { method: 'POST' }),
  getMe: () => apiRequest('/auth/me'),
  updateProfile: (payload) => apiRequest('/auth/profile', { method: 'PUT', body: payload }),
  changePassword: (payload) => apiRequest('/auth/password', { method: 'PUT', body: payload }),

  // Events
  getEvents: (params = {}) => {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '' && val !== 'All') {
        search.set(key, String(val));
      }
    });
    const qs = search.toString();
    return apiRequest(`/events${qs ? `?${qs}` : ''}`);
  },
  getFeaturedEvents: () => apiRequest('/events/featured'),
  getCategories: () => apiRequest('/events/categories'),
  getPlatformStats: () => apiRequest('/events/stats'),
  getEventById: (id) => apiRequest(`/events/${id}`),
  getOrganizerEvents: (all = false) => apiRequest(`/events/organizer/mine${all ? '?all=true' : ''}`),
  createEvent: (formData) => apiRequest('/events', { method: 'POST', body: formData, isFormData: true }),
  updateEvent: (id, formData) => apiRequest(`/events/${id}`, { method: 'PUT', body: formData, isFormData: true }),
  updateEventStatus: (id, status) => apiRequest(`/events/${id}/publish`, { method: 'PATCH', body: { status } }),
  deleteEvent: (id) => apiRequest(`/events/${id}`, { method: 'DELETE' }),

  // Bookings
  createBooking: (payload) => apiRequest('/bookings', { method: 'POST', body: payload }),
  getMyBookings: () => apiRequest('/bookings/my'),
  getOrganizerBookings: (params = {}) => {
    const search = new URLSearchParams(params).toString();
    return apiRequest(`/bookings/organizer${search ? `?${search}` : ''}`);
  },
  getBookingById: (id) => apiRequest(`/bookings/${id}`),
  cancelBooking: (id) => apiRequest(`/bookings/${id}/cancel`, { method: 'PATCH' }),
  verifyBookingCode: (code) => apiRequest(`/bookings/verify/${encodeURIComponent(code)}`),
  checkInBooking: (id) => apiRequest(`/bookings/${id}/checkin`, { method: 'PATCH' }),

  // Reviews
  getEventReviews: (eventId) => apiRequest(`/reviews/event/${eventId}`),
  submitReview: (eventId, payload) => apiRequest(`/reviews/event/${eventId}`, { method: 'POST', body: payload }),
  deleteReview: (reviewId) => apiRequest(`/reviews/${reviewId}`, { method: 'DELETE' }),

  // Wishlist
  getWishlist: () => apiRequest('/wishlist'),
  toggleWishlist: (eventId) => apiRequest(`/wishlist/${eventId}/toggle`, { method: 'POST' }),

  // Admin
  getAdminStats: () => apiRequest('/admin/stats'),
  getAdminUsers: (params = {}) => {
    const search = new URLSearchParams(params).toString();
    return apiRequest(`/admin/users${search ? `?${search}` : ''}`);
  },
  updateUserRole: (id, role) => apiRequest(`/admin/users/${id}/role`, { method: 'PATCH', body: { role } }),
  updateUserStatus: (id, isActive) => apiRequest(`/admin/users/${id}/status`, { method: 'PATCH', body: { isActive } }),
  getAdminEvents: () => apiRequest('/admin/events'),
  toggleFeatureEvent: (id, isFeatured) => apiRequest(`/admin/events/${id}/feature`, { method: 'PATCH', body: { isFeatured } }),
  adminUpdateEventStatus: (id, status) => apiRequest(`/admin/events/${id}/status`, { method: 'PATCH', body: { status } }),
  getAdminBookings: () => apiRequest('/admin/bookings'),
  getAdminMessages: () => apiRequest('/admin/messages'),
  updateMessageStatus: (id, status) => apiRequest(`/admin/messages/${id}`, { method: 'PATCH', body: { status } }),

  // Contact
  submitContact: (payload) => apiRequest('/contact', { method: 'POST', body: payload }),
};
