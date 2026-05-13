import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('lms_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('lms_token');
      localStorage.removeItem('lms_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth
export const login = (email, password) => api.post('/auth/login', { email, password });
export const getMe = () => api.get('/auth/me');

// Admin - Users
export const getUsers = (params) => api.get('/admin/users', { params });
export const createUser = (data) => api.post('/admin/users', data);
export const updateUser = (id, data) => api.put(`/admin/users/${id}`, data);
export const deleteUser = (id) => api.delete(`/admin/users/${id}`);
export const bulkImportUsers = (file) => {
  const formData = new FormData();
  formData.append('file', file);
  return api.post('/admin/users/bulk-import', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

// Admin - Classes
export const getClasses = () => api.get('/admin/classes');
export const createClass = (data) => api.post('/admin/classes', data);
export const deleteClass = (id) => api.delete(`/admin/classes/${id}`);

// Admin - Subjects
export const getSubjects = (params) => api.get('/admin/subjects', { params });
export const createSubject = (data) => api.post('/admin/subjects', data);
export const deleteSubject = (id) => api.delete(`/admin/subjects/${id}`);

// Admin - Teacher Subjects
export const assignTeacherSubject = (data) => api.post('/admin/teacher-subjects', data);
export const getTeacherSubjects = (teacherId) => api.get(`/admin/teacher-subjects/${teacherId}`);
export const removeTeacherSubject = (teacherId, subjectId) => 
  api.delete(`/admin/teacher-subjects/${teacherId}/${subjectId}`);

// Admin - Dashboard
export const getDashboardStats = () => api.get('/admin/dashboard');

// Lectures
export const createLecture = (title, subjectId, video, onProgress) => {
  const formData = new FormData();
  formData.append('title', title);
  formData.append('subject_id', subjectId);
  formData.append('video', video);
  return api.post('/lectures', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (progressEvent) => {
      if (onProgress) {
        const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        onProgress(percent);
      }
    },
  });
};
export const getLectures = (params) => api.get('/lectures', { params });
export const getLecture = (id) => api.get(`/lectures/${id}`);
export const markLectureViewed = (id) => api.post(`/lectures/${id}/view`);
export const getLectureCompletions = (id) => api.get(`/lectures/${id}/completions`);

// Doubts
export const getDoubts = (lectureId) => api.get(`/doubts/${lectureId}`);
export const createDoubt = (lectureId, question) => api.post(`/doubts/${lectureId}`, { question });
export const answerDoubt = (doubtId, answer) => api.put(`/doubts/${doubtId}/answer`, { answer });

// Class Roster
export const getClassRoster = (classId) => api.get(`/class-roster/${classId}`);

// Student
export const getStudentSubjects = () => api.get('/student/subjects');

// Teacher
export const getTeacherSubjectsList = () => api.get('/teacher/subjects');

// Seed
export const seedDatabase = () => api.post('/seed');

// Health
export const healthCheck = () => api.get('/health');

export default api;
