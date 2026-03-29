import axios from 'axios'

const springApi = axios.create({
  baseURL: import.meta.env.VITE_SPRING_API_URL || 'http://localhost:8080',
  withCredentials: true,
})

const pythonApi = axios.create({
  baseURL: import.meta.env.VITE_PYTHON_API_URL || 'http://localhost:8000',
  withCredentials: true,
})

// ── Auth ─────────────────────────────────────────────────────
export const authApi = {
  getMe:    () => springApi.get('/api/auth/me'),
  logout:   () => springApi.post('/api/auth/logout'),
  loginUrl: () => '/oauth2/authorization/google',
}

// ── Executives ───────────────────────────────────────────────
export const executiveApi = {
  getAll:       ()                                => springApi.get('/api/executives'),
  getById:      (id)                              => springApi.get(`/api/executives/${id}`),
  add:          (data)                            => springApi.post('/api/executives', data),
  update:       (id, data)                        => springApi.patch(`/api/executives/${id}`, data),
  remove:       (id)                              => springApi.delete(`/api/executives/${id}`),
  reorder:      (ids)                             => springApi.post('/api/executives/reorder', ids),
}

// ── Calendar Events ──────────────────────────────────────────
export const calendarApi = {
  getEvents:    (start, end)                      => springApi.get('/api/calendar/events', { params: { start, end } }),
  getByExec:    (execId, from)                    => springApi.get(`/api/calendar/events/${execId}`, { params: { from } }),
  syncAll:      ()                                => springApi.post('/api/calendar/sync'),
  syncOne:      (execId)                          => springApi.post(`/api/calendar/sync/${execId}`),
  syncStatus:   ()                                => pythonApi.get('/calendar/sync/status'),
}

// ── Preferences (dashboard checkboxes) ───────────────────────
export const preferenceApi = {
  getAll:       ()                                => springApi.get('/api/preferences'),
  setVisibility:(execId, isVisible)               => springApi.put(`/api/preferences/executive/${execId}`, { isVisible }),
  bulkUpdate:   (updates)                         => springApi.put('/api/preferences/bulk', updates),
}

// ── Email Subscriptions ───────────────────────────────────────
export const subscriptionApi = {
  getAll:          ()                             => springApi.get('/api/subscriptions'),
  add:             (data)                         => springApi.post('/api/subscriptions', data),
  updatePeriodicity:(id, periodicity)             => springApi.patch(`/api/subscriptions/${id}/periodicity`, { periodicity }),
  unsubscribe:     (id)                           => springApi.post(`/api/subscriptions/${id}/unsubscribe`),
  delete:          (id)                           => springApi.delete(`/api/subscriptions/${id}`),
  sendNow:         ()                             => springApi.post('/api/subscriptions/digest/send-now'),
}

// ── AI Agent ─────────────────────────────────────────────────
export const agentApi = {
  query:           (question)                     => pythonApi.post('/agent/query', { question }),
  weeklySummary:   ()                             => pythonApi.get('/agent/summary/week'),
}
