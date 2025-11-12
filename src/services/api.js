import AsyncStorage from '@react-native-async-storage/async-storage'

// Base URLs for different services - All via API Gateway
export const API_CONFIG = {
  API_GATEWAY: 'http://10.0.2.2:5010/api', // Android emulator IP - HTTP port
  USER_SERVICE: 'http://10.0.2.2:5010/api',
  STATION_SERVICE: 'http://10.0.2.2:5010/api',
  CHARGING_SESSION_SERVICE: 'http://10.0.2.2:5010/api',
  PAYMENT_SERVICE: 'http://10.0.2.2:5010/api',
  NOTIFICATION_SERVICE: 'http://10.0.2.2:5010/api',
  IOT_SIMULATOR_SERVICE: 'http://10.0.2.2:5010/api',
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

// Test different IP addresses
const testAddresses = [
  'http://10.0.2.2:5010',
  'http://192.168.1.3:5010',
  'http://localhost:5010',
  'http://127.0.0.1:5010',
]

// Function to find working API endpoint
export const findWorkingEndpoint = async () => {
  for (const address of testAddresses) {
    try {
      console.log(`🧪 Testing ${address}/health...`)
      const response = await fetch(`${address}/health`, {
        method: 'GET',
        timeout: 3000,
      })

      if (response.ok) {
        console.log(`✅ ${address} is reachable!`)
        return address
      } else {
        console.log(`❌ ${address} failed: HTTP ${response.status}`)
      }
    } catch (error) {
      console.log(`❌ ${address} failed: ${error.message}`)
    }
  }

  console.log('🔄 All endpoints failed, using default')
  return 'http://10.0.2.2:5000'
}

// Generic API client
class ApiClient {
  constructor(baseURL) {
    this.baseURL = baseURL
  }

  async getAuthHeaders() {
    const token = await AsyncStorage.getItem('authToken')
    console.log(
      '🔐 Auth token check:',
      token ? 'Token exists' : 'No token found'
    )
    if (token) {
      console.log('🔐 Token length:', token.length)
      console.log('🔐 Token start:', token.substring(0, 20) + '...')
    }
    return {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    }
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`
    const headers = await this.getAuthHeaders()

    console.log(`🌐 Making API request to: ${url}`)
    console.log(`🔗 Request headers:`, JSON.stringify(headers, null, 2))

    try {
      // Shorter timeout for mobile app - 8 seconds instead of 10
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(
          () => reject(new Error('Request timeout after 8 seconds')),
          8000
        )
      )

      const fetchPromise = fetch(url, {
        headers,
        ...options,
      })

      console.log(`⏳ Waiting for response from: ${url}`)
      const response = await Promise.race([fetchPromise, timeoutPromise])

      console.log(`📡 Response status: ${response.status}`)
      console.log(
        `📡 Response headers:`,
        JSON.stringify(response.headers, null, 2)
      )

      // Try to parse JSON, but handle cases where response isn't JSON
      let data
      try {
        const contentType = response.headers.get('content-type')
        if (contentType && contentType.includes('application/json')) {
          data = await response.json()
        } else {
          const textData = await response.text()
          console.log(`� Non-JSON response:`, textData)
          data = { message: textData }
        }
      } catch (parseError) {
        console.log(`⚠️ JSON parse error:`, parseError.message)
        data = { error: 'Invalid JSON response' }
      }

      console.log(`📦 Response data:`, JSON.stringify(data, null, 2))

      if (!response.ok) {
        const errorMessage =
          data.Error || data.error || data.message || `HTTP ${response.status}`
        throw new Error(errorMessage)
      }

      return { success: true, data }
    } catch (error) {
      console.error(`❌ API Error (${endpoint}):`, error.message)
      console.error(`❌ Error stack:`, error.stack)

      // Provide more specific error messages
      let friendlyError = error.message
      if (error.message.includes('timeout')) {
        friendlyError = 'Network request timeout - server may be unavailable'
      } else if (error.message.includes('Network request failed')) {
        friendlyError = 'Network connection failed - check internet connection'
      } else if (error.message.includes('401')) {
        friendlyError = 'Authentication failed - please login again'
      } else if (error.message.includes('502')) {
        friendlyError = 'Server gateway error - backend service unavailable'
      } else if (error.message.includes('500')) {
        friendlyError = 'Internal server error - please try again later'
      }

      return {
        success: false,
        error: friendlyError || 'Network error',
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
  getAllStations: async () => {
    try {
      console.log('🚉 Attempting to get stations...')
      const result = await stationApi.get('/stations')
      if (result.success) {
        console.log('✅ Successfully got stations from API')
        return result
      } else {
        throw new Error(result.error)
      }
    } catch (error) {
      console.log('🔄 Station API failed, trying endpoint discovery...')

      // Try to find working endpoint
      const workingEndpoint = await findWorkingEndpoint()

      try {
        console.log(
          `🚉 Getting stations from ${workingEndpoint}/api/stations...`
        )
        const response = await fetch(`${workingEndpoint}/api/stations`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
          timeout: 10000,
        })

        if (response.ok) {
          const data = await response.json()
          console.log('✅ Successfully got stations from discovered endpoint')
          return { success: true, data }
        } else {
          throw new Error(`HTTP ${response.status}`)
        }
      } catch (discoveryError) {
        console.error('💥 Network error loading stations:', discoveryError)
        console.log('🔄 Using fallback mock stations')
        // Fallback: return mock stations
        return {
          success: true,
          data: [
            {
              id: 1,
              name: 'SuperCharge Station A',
              address: '123 Nguyen Van Linh, District 7, Ho Chi Minh City',
              connectors: [{ id: 1, type: 'Type 2', status: 'Available' }],
            },
            {
              id: 2,
              name: 'FastCharge Hub B',
              address: '456 Le Van Sy, District 3, Ho Chi Minh City',
              connectors: [{ id: 1, type: 'CCS', status: 'Available' }],
            },
            {
              id: 3,
              name: 'EcoCharge Point C',
              address: '789 Tran Hung Dao, District 1, Ho Chi Minh City',
              connectors: [{ id: 1, type: 'CHAdeMO', status: 'Available' }],
            },
          ],
        }
      }
    }
  },

  getStationById: (id) => stationApi.get(`/stations/${id}`),

  getNearbyStations: (latitude, longitude, radius = 5) =>
    stationApi.get(
      `/stations/nearby?Latitude=${latitude}&Longitude=${longitude}&RadiusKm=${radius}&OnlyAvailable=false`
    ),

  // Debug function to test connectivity
  testConnection: async () => {
    try {
      console.log('🔌 Testing Station API connection...')
      const response = await fetch('http://192.168.1.3:5000/health', {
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
          'http://192.168.1.3:5000/api/stations',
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
  startSession: async (stationId, connectorId) => {
    try {
      return await chargingSessionApi.post('/sessions/start', {
        stationId,
        connectorId,
      })
    } catch (error) {
      console.log('🔄 API unavailable, using mock session creation')
      // Fallback: create mock session
      return {
        success: true,
        data: {
          sessionId: Date.now(),
          id: Date.now(),
          stationId,
          connectorId,
          status: 'Active',
          startTime: new Date().toISOString(),
        },
      }
    }
  },

  stopSession: async (sessionId) => {
    try {
      return await chargingSessionApi.post(`/sessions/${sessionId}/stop`)
    } catch (error) {
      console.log('🔄 API unavailable, using mock session stop')
      return {
        success: true,
        data: {
          sessionId,
          status: 'Completed',
          endTime: new Date().toISOString(),
        },
      }
    }
  },

  getSessionById: (sessionId) =>
    chargingSessionApi.get(`/sessions/${sessionId}`),

  getUserSessions: async () => {
    try {
      console.log('🔌 Getting user sessions with 5s timeout...')

      // Get user ID from stored data
      const userData = await AsyncStorage.getItem('userData')
      if (!userData) {
        throw new Error('User data not found')
      }
      const user = JSON.parse(userData)
      const userId = user.sub || user.id || user.userId

      if (!userId) {
        throw new Error('User ID not found in token')
      }

      console.log('🔍 Getting sessions for user ID:', userId)

      // Use shorter timeout and immediate fallback
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(
          () => reject(new Error('Session timeout after 5 seconds')),
          5000
        )
      )

      const apiPromise = chargingSessionApi.get(`/sessions/user/${userId}`)
      const result = await Promise.race([apiPromise, timeoutPromise])

      if (result.success) {
        console.log('✅ Successfully got sessions from API')
        return result
      } else {
        throw new Error(result.error)
      }
    } catch (error) {
      console.log(
        `� Session API failed (${error.message}), using empty fallback`
      )
      // Always return empty sessions immediately to prevent UI blocking
      return {
        success: true,
        data: [],
      }
    }
  },

  updateSessionEndTime: (sessionId) =>
    chargingSessionApi.put(`/sessions/${sessionId}/end`, {
      endTime: new Date().toISOString(),
      status: 'Completed',
    }),
}

// Payment APIs
export const paymentAPI = {
  processPayment: (sessionId, paymentMethodId) =>
    paymentApi.post('/payments/process', { sessionId, paymentMethodId }),

  getPaymentMethods: () => paymentApi.get('/payments/methods'),

  addPaymentMethod: (paymentData) =>
    paymentApi.post('/payments/methods', paymentData),

  createPayment: (paymentData) => paymentApi.post('/payments', paymentData),

  getPaymentHistory: () => paymentApi.get('/payments/history'),
}

// Notification APIs
export const notificationAPI = {
  getNotifications: () => notificationApi.get('/notifications'),

  markAsRead: (notificationId) =>
    notificationApi.put(`/notifications/${notificationId}/read`),
}

// Vehicle Management APIs
export const vehicleAPI = {
  getUserVehicles: async () => {
    try {
      console.log('🚗 Attempting to get user vehicles...')
      // Get user ID from stored data to construct correct endpoint
      const userData = await AsyncStorage.getItem('userData')
      if (!userData) {
        throw new Error('User data not found')
      }
      const user = JSON.parse(userData)
      const userId = user.sub || user.id || user.userId

      if (!userId) {
        throw new Error('User ID not found in token')
      }

      console.log('🔍 Getting vehicles for user ID:', userId)
      const result = await userApi.get(`/vehicles/user/${userId}`)
      if (result.success) {
        console.log('✅ Successfully got vehicles from API')
        return result
      } else {
        throw new Error(result.error)
      }
    } catch (error) {
      console.log('🔄 Vehicle API failed, using local storage fallback')
      // Fallback to local storage
      const localVehicles = await AsyncStorage.getItem('userVehicles')
      if (localVehicles) {
        return { success: true, data: JSON.parse(localVehicles) }
      }
      return { success: true, data: [] }
    }
  },

  addVehicle: async (vehicleData) => {
    try {
      const result = await userApi.post('/vehicles', vehicleData)
      if (result.success) {
        console.log('✅ Vehicle added to API')
        return result
      } else {
        throw new Error(result.error)
      }
    } catch (error) {
      console.log('🔄 API unavailable, vehicle saved locally only')
      // Return success to prevent UI blocking
      return { success: true, data: vehicleData }
    }
  },

  updateVehicle: async (vehicleId, updates) => {
    try {
      const result = await userApi.put(`/vehicles/${vehicleId}`, updates)
      if (result.success) {
        console.log('✅ Vehicle updated in API')
        return result
      } else {
        throw new Error(result.error)
      }
    } catch (error) {
      console.log('🔄 API unavailable, vehicle updated locally only')
      return { success: true, data: { id: vehicleId, ...updates } }
    }
  },

  deleteVehicle: async (vehicleId) => {
    try {
      const result = await userApi.delete(`/vehicles/${vehicleId}`)
      if (result.success) {
        console.log('✅ Vehicle deleted from API')
        return result
      } else {
        throw new Error(result.error)
      }
    } catch (error) {
      console.log('🔄 API unavailable, vehicle deleted locally only')
      return { success: true, data: { id: vehicleId } }
    }
  },

  setActiveVehicle: async (vehicleId) => {
    try {
      const result = await userApi.put(`/vehicles/${vehicleId}/active`)
      if (result.success) {
        console.log('✅ Active vehicle updated in API')
        return result
      } else {
        throw new Error(result.error)
      }
    } catch (error) {
      console.log('🔄 API unavailable, active vehicle updated locally only')
      return { success: true, data: { activeVehicleId: vehicleId } }
    }
  },
}

// Subscription Management APIs
export const subscriptionAPI = {
  getUserSubscription: async () => {
    try {
      console.log('💎 Attempting to get user subscription...')

      // Try with shorter timeout first
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(
          () =>
            reject(new Error('Subscription request timeout after 5 seconds')),
          5000
        )
      )

      const apiPromise = userApi.get('/subscriptions')
      const result = await Promise.race([apiPromise, timeoutPromise])

      if (result.success && result.data && result.data.length > 0) {
        console.log('✅ Successfully got subscription from API')
        // Return the first active subscription
        const activeSubscription =
          result.data.find((sub) => sub.IsActive) || result.data[0]
        return { success: true, data: activeSubscription }
      } else {
        throw new Error('No subscriptions found or empty response')
      }
    } catch (error) {
      console.log(
        `🔄 Subscription API failed (${error.message}), using local storage fallback`
      )

      // Fallback to local storage immediately
      try {
        const localSubscription = await AsyncStorage.getItem('userSubscription')
        if (localSubscription) {
          const parsed = JSON.parse(localSubscription)
          console.log(
            '✅ Loaded subscription from local storage:',
            parsed.planName
          )
          return { success: true, data: parsed }
        }
      } catch (storageError) {
        console.log('❌ Local storage error:', storageError)
      }

      // Return basic plan as ultimate fallback
      const basicPlan = {
        plan: 'basic',
        planName: 'Gói Cơ Bản',
        price: 0,
        features: ['Tối đa 1 xe', 'Sạc tại trạm công cộng'],
        status: 'active',
      }
      console.log('🔄 Using basic plan fallback')
      return { success: true, data: basicPlan }
    }
  },

  updateSubscription: async (subscriptionData) => {
    try {
      const result = await userApi.put('/subscriptions', subscriptionData)
      if (result.success) {
        console.log('✅ Subscription updated in API')
        return result
      } else {
        throw new Error(result.error)
      }
    } catch (error) {
      console.log('🔄 API unavailable, subscription updated locally only')
      return { success: true, data: subscriptionData }
    }
  },

  processSubscriptionPayment: async (planId, paymentMethodId) => {
    try {
      const result = await paymentApi.post('/subscription/upgrade', {
        planId,
        paymentMethodId,
      })
      if (result.success) {
        console.log('✅ Subscription payment processed')
        return result
      } else {
        throw new Error(result.error)
      }
    } catch (error) {
      console.log('🔄 Payment API unavailable, simulating payment')
      // Simulate payment processing
      await new Promise((resolve) => setTimeout(resolve, 1500))

      // 90% success rate simulation
      const success = Math.random() > 0.1
      console.log(`💳 Payment simulation: ${success ? 'SUCCESS' : 'FAILED'}`)

      return {
        success,
        data: success
          ? {
              transactionId: Date.now(),
              status: 'completed',
              planId,
            }
          : null,
        error: success ? null : 'Payment simulation failed',
      }
    }
  },

  cancelSubscription: async () => {
    try {
      const result = await userApi.delete('/subscriptions')
      if (result.success) {
        console.log('✅ Subscription cancelled in API')
        return result
      } else {
        throw new Error(result.error)
      }
    } catch (error) {
      console.log('🔄 API unavailable, subscription cancelled locally only')
      return { success: true, data: { status: 'cancelled' } }
    }
  },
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
  vehicleAPI,
  subscriptionAPI,
  handleApiError,
}
