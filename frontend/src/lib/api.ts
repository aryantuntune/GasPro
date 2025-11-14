// API configuration
const API_BASE_URL = 'http://localhost:3001/api/v1'

// Get token from localStorage
const getToken = () => {
  try {
    // First try the direct apiToken key
    let token = localStorage.getItem('apiToken')
    if (token) {
      return token
    }

    // Fall back to auth-storage for Zustand store
    const authStorage = localStorage.getItem('auth-storage')
    if (authStorage) {
      const parsed = JSON.parse(authStorage)
      return parsed.state?.apiToken || null
    }
  } catch (error) {
    console.error('Failed to get token from storage:', error)
  }
  return null
}

export const api = {
  get: async (endpoint: string, options: RequestInit = {}) => {
    const token = getToken()
    console.log('GET request to:', `${API_BASE_URL}${endpoint}`)
    console.log('Token:', token ? `${token.substring(0, 20)}...` : 'NO TOKEN')
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        ...options.headers,
      },
    })
    return response
  },

  post: async (endpoint: string, data: any, options: RequestInit = {}) => {
    const token = getToken()
    console.log('POST request to:', `${API_BASE_URL}${endpoint}`)
    console.log('Token:', token ? `${token.substring(0, 20)}...` : 'NO TOKEN')
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        ...options.headers,
      },
      body: JSON.stringify(data),
      ...options,
    })
    return response
  },

  put: async (endpoint: string, data: any, options: RequestInit = {}) => {
    const token = getToken()
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        ...options.headers,
      },
      body: JSON.stringify(data),
      ...options,
    })
    return response
  },

  delete: async (endpoint: string, options: RequestInit = {}) => {
    const token = getToken()
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        ...options.headers,
      },
      ...options,
    })
    return response
  },
}

export default api