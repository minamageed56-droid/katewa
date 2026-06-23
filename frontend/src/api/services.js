// src/api/services.js
// All API calls in one place — organized by domain.
// Every function returns response.data.data (the actual payload).
// Error handling is done by the axios interceptor + individual catch blocks.

import api from './axios';

// ── Helper ────────────────────────────────────────────────────────────────────
const getData = (res) => res.data.data;

// ══════════════════════════════════════════════════════════════════════════════
// AUTH
// ══════════════════════════════════════════════════════════════════════════════
export const authAPI = {
  login:   (code)  => api.post('/auth/login', { code }).then(getData),
  refresh: ()      => api.post('/auth/refresh').then(getData),
  logout:  ()      => api.post('/auth/logout'),
  me:      ()      => api.get('/auth/me').then(getData),
};

// ══════════════════════════════════════════════════════════════════════════════
// STUDENTS (teacher)
// ══════════════════════════════════════════════════════════════════════════════
export const studentsAPI = {
  getAll:       (params)      => api.get('/students', { params }).then(getData),
  getByYear:    ()            => api.get('/students/by-year').then(getData),
  getOne:       (id)          => api.get(`/students/${id}`).then(getData),
  getReport:    (id)          => api.get(`/students/${id}/report`).then(getData),
  create:       (data)        => api.post('/students', data).then(getData),
  update:       (id, data)    => api.put(`/students/${id}`, data).then(getData),
  remove:       (id)          => api.delete(`/students/${id}`).then(getData),
  toggleStatus: (id)          => api.patch(`/students/${id}/toggle-status`).then(getData),
  resetCode:    (id)          => api.post(`/students/${id}/reset-code`).then(getData),
};

// ══════════════════════════════════════════════════════════════════════════════
// GROUPS (teacher)
// ══════════════════════════════════════════════════════════════════════════════
export const groupsAPI = {
  getAll:      (params)   => api.get('/groups', { params }).then(getData),
  getOne:      (id)       => api.get(`/groups/${id}`).then(getData),
  getStudents: (id)       => api.get(`/groups/${id}/students`).then(getData),
  create:      (data)     => api.post('/groups', data).then(getData),
  update:      (id, data) => api.put(`/groups/${id}`, data).then(getData),
  remove:      (id)       => api.delete(`/groups/${id}`).then(getData),
};

// ══════════════════════════════════════════════════════════════════════════════
// ATTENDANCE
// ══════════════════════════════════════════════════════════════════════════════
export const attendanceAPI = {
  getSheet:       (groupId, date) => api.get('/attendance', { params: { group: groupId, date } }).then(getData),
  getDates:       (groupId)       => api.get('/attendance/dates', { params: { group: groupId } }).then(getData),
  getStudentHistory: (studentId, params) => api.get(`/attendance/student/${studentId}`, { params }).then(getData),
  getGroupStats:  (groupId, params) => api.get(`/attendance/stats/${groupId}`, { params }).then(getData),
  bulkSubmit:     (data)          => api.post('/attendance/bulk', data).then(getData),
  updateRecord:   (id, data)      => api.patch(`/attendance/${id}`, data).then(getData),
};

// ══════════════════════════════════════════════════════════════════════════════
// PAYMENTS
// ══════════════════════════════════════════════════════════════════════════════
export const paymentsAPI = {
  getGroup:         (params)             => api.get('/payments', { params }).then(getData),
  getStudent:       (studentId)          => api.get(`/payments/student/${studentId}`).then(getData),
  getSummary:       (year)               => api.get('/payments/summary', { params: { year } }).then(getData),
  create:           (data)               => api.post('/payments', data).then(getData),
  update:           (paymentId, data)    => api.patch(`/payments/${paymentId}`, data).then(getData),
  addInstallment:   (paymentId, data)    => api.post(`/payments/${paymentId}/installments`, data).then(getData),
  updateInstallment:(paymentId, instId, data) => api.patch(`/payments/${paymentId}/installments/${instId}`, data).then(getData),
  deleteInstallment:(paymentId, instId)  => api.delete(`/payments/${paymentId}/installments/${instId}`).then(getData),
};

// ══════════════════════════════════════════════════════════════════════════════
// EXAMS
// ══════════════════════════════════════════════════════════════════════════════
export const examsAPI = {
  getAll:            (params)      => api.get('/exams', { params }).then(getData),
  getOne:            (id)          => api.get(`/exams/${id}`).then(getData),
  create:            (data)        => api.post('/exams', data).then(getData),
  update:            (id, data)    => api.put(`/exams/${id}`, data).then(getData),
  remove:            (id)          => api.delete(`/exams/${id}`).then(getData),
  changeStatus:      (id, status)  => api.patch(`/exams/${id}/status`, { status }).then(getData),
  uploadModelAnswer: (id, formData) => api.post(`/exams/${id}/model-answer`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then(getData),
  deleteModelAnswer: (id)           => api.delete(`/exams/${id}/model-answer`).then(getData),
  submit:            (id, answers)  => api.post(`/exams/${id}/submit`, { answers }).then(getData),
};

// ══════════════════════════════════════════════════════════════════════════════
// GRADES
// ══════════════════════════════════════════════════════════════════════════════
export const gradesAPI = {
  getExamSheet:   (examId)        => api.get('/grades', { params: { exam: examId } }).then(getData),
  getStudent:     (studentId)     => api.get(`/grades/student/${studentId}`).then(getData),
  getRankings:    (year)          => api.get('/grades/rankings', { params: { year } }).then(getData),
  enter:          (data)          => api.post('/grades', data).then(getData),
  bulkEnter:      (data)          => api.post('/grades/bulk', data).then(getData),
  update:         (id, data)      => api.put(`/grades/${id}`, data).then(getData),
};

// ══════════════════════════════════════════════════════════════════════════════
// POINTS
// ══════════════════════════════════════════════════════════════════════════════
export const pointsAPI = {
  getLeaderboard: (params)    => api.get('/points', { params }).then(getData),
  getStudent:     (studentId, params) => api.get(`/points/student/${studentId}`, { params }).then(getData),
  add:            (data)      => api.post('/points', data).then(getData),
  remove:         (id)        => api.delete(`/points/${id}`).then(getData),
};

// ══════════════════════════════════════════════════════════════════════════════
// NOTES
// ══════════════════════════════════════════════════════════════════════════════
export const notesAPI = {
  getAll:        (params)  => api.get('/notes', { params }).then(getData),
  getForStudent: (studentId) => api.get(`/notes/student/${studentId}`).then(getData),
  create:        (data)    => api.post('/notes', data).then(getData),
  remove:        (id)      => api.delete(`/notes/${id}`).then(getData),
};

// ══════════════════════════════════════════════════════════════════════════════
// LESSONS (online)
// ══════════════════════════════════════════════════════════════════════════════
export const lessonsAPI = {
  getAll:       (params)      => api.get('/lessons', { params }).then(getData),
  getOne:       (id)          => api.get(`/lessons/${id}`).then(getData),
  getViewers:   (id)          => api.get(`/lessons/${id}/viewers`).then(getData),
  create:       (data)        => api.post('/lessons', data).then(getData),
  update:       (id, data)    => api.put(`/lessons/${id}`, data).then(getData),
  remove:       (id)          => api.delete(`/lessons/${id}`).then(getData),
  togglePublish:(id)          => api.patch(`/lessons/${id}/publish`).then(getData),
  reorder:      (lessons)     => api.patch('/lessons/reorder', { lessons }).then(getData),
  markWatched:  (id, data)    => api.post(`/lessons/${id}/watch`, data).then(getData),
};

// ══════════════════════════════════════════════════════════════════════════════
// HEROES
// ══════════════════════════════════════════════════════════════════════════════
export const heroesAPI = {
  getAll:  ()           => api.get('/heroes').then(getData),
  getOne:  (id)         => api.get(`/heroes/${id}`).then(getData),
  create:  (formData)   => api.post('/heroes', formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then(getData),
  update:  (id, formData) => api.put(`/heroes/${id}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then(getData),
  remove:  (id)         => api.delete(`/heroes/${id}`).then(getData),
};

// ══════════════════════════════════════════════════════════════════════════════
// STUDENT SELF (student-facing)
// ══════════════════════════════════════════════════════════════════════════════
export const studentAPI = {
  me:           ()        => api.get('/student/me').then(getData),
  attendance:   (params)  => api.get('/student/attendance', { params }).then(getData),
  payments:     ()        => api.get('/student/payments').then(getData),
  grades:       ()        => api.get('/student/grades').then(getData),
  points:       (params)  => api.get('/student/points', { params }).then(getData),
  rank:         ()        => api.get('/student/rank').then(getData),
  notes:        ()        => api.get('/student/notes').then(getData),
  unreadCount:  ()        => api.get('/student/notes/unread-count').then(getData),
  readAllNotes: ()        => api.patch('/student/notes/read-all').then(getData),
  lessons:      (params)  => api.get('/student/lessons', { params }).then(getData),
  report:       ()        => api.get('/student/report').then(getData),
};

// ══════════════════════════════════════════════════════════════════════════════
// PROFILE & TEACHER ACCOUNT
// ══════════════════════════════════════════════════════════════════════════════
export const profileAPI = {
  update:     (formData) => api.put('/auth/profile', formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then(getData),
  changeCode: (data)     => api.put('/auth/change-code', data).then(getData),
};