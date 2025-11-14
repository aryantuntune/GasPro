import axios from 'axios';

// Set base URL
axios.defaults.baseURL = 'http://localhost:3001';

// Get token from localStorage
const getToken = () => {
  try {
    // First try the direct apiToken key
    let token = localStorage.getItem('apiToken');
    if (token) {
      return token;
    }

    // Fall back to auth-storage for Zustand store
    const authStorage = localStorage.getItem('auth-storage');
    if (authStorage) {
      const parsed = JSON.parse(authStorage);
      return parsed.state?.apiToken || null;
    }
  } catch (error) {
    console.error('Failed to get token from storage:', error);
  }
  return null;
};

// Request interceptor to add auth token
axios.interceptors.request.use(
  (config) => {
    const token = getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      console.error('Authentication failed');
      // You could redirect to login here if needed
      // window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default axios;
