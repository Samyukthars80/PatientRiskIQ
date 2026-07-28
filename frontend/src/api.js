import axios from 'axios';

// Base API URL for FastAPI server
const API_BASE_URL = 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

export const loginUser = async (username, password) => {
  const response = await api.post('/auth/login', { username, password });
  return response.data;
};

export const getPopulationSummary = async () => {
  const response = await api.get('/population/summary');
  return response.data;
};

export const getDashboardData = async () => {
  const response = await api.get('/dashboard');
  return response.data;
};

export const getPopulationDiseases = async () => {
  const response = await api.get('/population/diseases');
  return response.data;
};

export const getRiskHeatmap = async () => {
  const response = await api.get('/population/risk-heatmap');
  return response.data;
};

export const getKnowledgeGraph = async () => {
  const response = await api.get('/graph/knowledge');
  return response.data;
};

export const getMemberRisk = async (memberId) => {
  const response = await api.get(`/members/${memberId}/risk`);
  return response.data;
};

export const getMemberPreventive = async (memberId) => {
  const response = await api.get(`/members/${memberId}/preventive`);
  return response.data;
};

export const getMemberTimeline = async (memberId) => {
  const response = await api.get(`/members/${memberId}/timeline`);
  return response.data;
};

export const runPipeline = async () => {
  const response = await api.post('/pipeline/run');
  return response.data;
};

export const uploadCSVs = async (formData) => {
  const response = await axios.post(`${API_BASE_URL}/members/upload`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

export const getPatients = async (limit = 50) => {
  const response = await api.get('/patients', { params: { limit } });
  return response.data;
};

export const searchPatients = async (query, limit = 10) => {
  const response = await api.get('/patients/search', { params: { query, limit } });
  return response.data;
};

export const getPatientDetails = async (subjectId) => {
  const response = await api.get(`/patient/${subjectId}`);
  return response.data;
};

export default api;
