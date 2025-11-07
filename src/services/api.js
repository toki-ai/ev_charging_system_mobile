import AsyncStorage from '@react-native-async-storage/async-storage'

// Base URLs for different services through API Gateway
export const API_CONFIG = {
  API_GATEWAY: 'http://192.168.1.3:5010/api', // API Gateway HTTP port
  USER_SERVICE: 'http://192.168.1.3:5010/api', // Through API Gateway
  STATION_SERVICE: 'http://192.168.1.3:5010/api', // Through API Gateway
  CHARGING_SESSION_SERVICE: 'http://192.168.1.3:5010/api', // Through API Gateway
  PAYMENT_SERVICE: 'http://192.168.1.3:5010/api', // Through API Gateway
  NOTIFICATION_SERVICE: 'http://192.168.1.3:5010/api', // Through API Gateway
  IOT_SIMULATOR_SERVICE: 'http://192.168.1.3:5010/api', // Through API Gateway
}

// Alternative config for localhost testing
export const API_CONFIG_LOCALHOST = {
  API_GATEWAY: 'http://localhost:5010/api',
  USER_SERVICE: 'http://localhost:5010/api',
  STATION_SERVICE: 'http://localhost:5010/api',
  CHARGING_SESSION_SERVICE: 'http://localhost:5010/api',
  PAYMENT_SERVICE: 'http://localhost:5010/api',
  NOTIFICATION_SERVICE: 'http://localhost:5010/api',
  IOT_SIMULATOR_SERVICE: 'http://localhost:5010/api',
}

// Generic API client
class ApiClient {
  constructor(baseURL) {
    this.baseURL = baseURL
  }

  async getAuthHeaders() {
    const token = await AsyncStorage.getItem('authToken')
    return {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    }
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`
    const headers = await this.getAuthHeaders()

    console.log(`🌐 Making API request to: ${url}`)
    console.log(`📋 Headers:`, headers)

    try {
      // Increase timeout for mobile app
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(
          () => reject(new Error('Request timeout after 30 seconds')),
          30000
        )
      )

      const fetchPromise = fetch(url, {
        headers,
        ...options,
      })

      console.log(`⏳ Waiting for response from: ${url}`)
      const response = await Promise.race([fetchPromise, timeoutPromise])

      console.log(`📡 Response status: ${response.status}`)
      console.log(`📡 Response headers:`, response.headers)

      const data = await response.json()
      console.log(`📦 Response data:`, data)

      if (!response.ok) {
        throw new Error(data.error || data.message || `HTTP ${response.status}`)
      }

      return { success: true, data }
    } catch (error) {
      console.error(`❌ API Error (${endpoint}):`, error)
      return {
        success: false,
        error: error.message || 'Network error',
      }
    }
  }

  async get(endpoint) {
    return this.request(endpoint, { method: 'GET' })
  }

  async post(endpoint, body) {
    return this.request(endpoint, {
      method: 'POST',
      body: JSON.stringify(body),
    })
  }

  async put(endpoint, body) {
    return this.request(endpoint, {
      method: 'PUT',
      body: JSON.stringify(body),
    })
  }

  async delete(endpoint) {
    return this.request(endpoint, { method: 'DELETE' })
  }
}

// Service-specific API clients
export const userApi = new ApiClient(API_CONFIG.USER_SERVICE)
export const stationApi = new ApiClient(API_CONFIG.STATION_SERVICE)
export const chargingSessionApi = new ApiClient(
  API_CONFIG.CHARGING_SESSION_SERVICE
)
export const paymentApi = new ApiClient(API_CONFIG.PAYMENT_SERVICE)
export const notificationApi = new ApiClient(API_CONFIG.NOTIFICATION_SERVICE)
export const iotApi = new ApiClient(API_CONFIG.IOT_SIMULATOR_SERVICE)

// User Service APIs
export const authAPI = {
  login: (email, password) => userApi.post('/auth/login', { email, password }),

  register: (userData) => userApi.post('/auth/register', userData),

  getProfile: () => userApi.get('/auth/profile'),

  logout: () => {
    // Clear local storage
    return AsyncStorage.multiRemove(['authToken', 'userData'])
  },
}

// Station Service APIs
export const stationAPI = {
  getAllStations: () => stationApi.get('/stations'),

  getStationById: (id) => stationApi.get(`/stations/${id}`),

  getNearbyStations: (latitude, longitude, radius = 5) =>
    stationApi.get(
      `/stations/nearby?Latitude=${latitude}&Longitude=${longitude}&RadiusKm=${radius}&OnlyAvailable=false`
    ),

  // Debug function to test connectivity
  testConnection: async () => {
    try {
      console.log('🔌 Testing Station API connection...')
      const response = await fetch('http://192.168.1.3:5010/health', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        timeout: 5000,
      })

      if (response.ok) {
        console.log('✅ API Gateway is reachable')
        // Now test stations endpoint
        const stationsResponse = await fetch(
          'http://192.168.1.3:5010/api/stations',
          {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
            },
            timeout: 10000,
          }
        )

        if (stationsResponse.ok) {
          const data = await stationsResponse.json()
          console.log('✅ Stations API working, data:', data)
          return { success: true, data }
        } else {
          console.log('❌ Stations API failed:', stationsResponse.status)
          return { success: false, error: `HTTP ${stationsResponse.status}` }
        }
      } else {
        console.log('❌ API Gateway not reachable:', response.status)
        return { success: false, error: `HTTP ${response.status}` }
      }
    } catch (error) {
      console.error('💥 Connection test failed:', error)
      return { success: false, error: error.message }
    }
  },
}

// Charging Session APIs
export const chargingAPI = {
  startSession: (stationId, connectorId) =>
    chargingSessionApi.post('/sessions/start', { stationId, connectorId }),

  stopSession: (sessionId) =>
    chargingSessionApi.post(`/sessions/${sessionId}/stop`),

  getSessionById: (sessionId) =>
    chargingSessionApi.get(`/sessions/${sessionId}`),

  getUserSessions: () => chargingSessionApi.get('/sessions/user'),
}

// Payment APIs
export const paymentAPI = {
  processPayment: (sessionId, paymentMethodId) =>
    paymentApi.post('/payments/process', { sessionId, paymentMethodId }),

  getPaymentMethods: () => paymentApi.get('/payments/methods'),

  addPaymentMethod: (paymentData) =>
    paymentApi.post('/payments/methods', paymentData),
}

// Notification APIs
export const notificationAPI = {
  getNotifications: () => notificationApi.get('/notifications'),

  markAsRead: (notificationId) =>
    notificationApi.put(`/notifications/${notificationId}/read`),
}

// Utility functions
export const handleApiError = (error) => {
  if (error.includes('401') || error.includes('Unauthorized')) {
    // Handle unauthorized - redirect to login
    return 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại'
  }

  if (error.includes('Network')) {
    return 'Không thể kết nối đến server, vui lòng kiểm tra kết nối mạng'
  }

  if (error.includes('500')) {
    return 'Lỗi server, vui lòng thử lại sau'
  }

  return error || 'Có lỗi xảy ra, vui lòng thử lại'
}

export default {
  userApi,
  stationApi,
  chargingSessionApi,
  paymentApi,
  notificationApi,
  iotApi,
  authAPI,
  stationAPI,
  chargingAPI,
  paymentAPI,
  notificationAPI,
  handleApiError,
}
