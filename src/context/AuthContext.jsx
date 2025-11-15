import React, { createContext, useContext, useState, useEffect } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { authAPI, handleApiError } from '../services/api.js'
import { DeviceEventEmitter } from 'react-native'

const AuthContext = createContext()

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export const AuthProvider = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState(null)

  // Debug state changes
  useEffect(() => {
    console.log('🔄 Auth state changed:', {
      isAuthenticated,
      loading,
      user: !!user,
    })
  }, [isAuthenticated, loading, user])

  // Check for existing auth token on app startup
  useEffect(() => {
    console.log('🔍 Starting auth check...')
    checkAuthState()
  }, [])

  // Listen for token expiration events
  useEffect(() => {
    const subscription = DeviceEventEmitter.addListener('AUTH_EXPIRED', () => {
      console.log('🔓 Received auth expired event, logging out...')
      logout()
    })

    return () => subscription?.remove()
  }, [])

  const checkAuthState = async () => {
    try {
      console.log('� Getting stored auth data...')
      const token = await AsyncStorage.getItem('authToken')
      const userData = await AsyncStorage.getItem('userData')

      console.log('📱 Token exists:', !!token)
      console.log('📱 UserData exists:', !!userData)

      if (token && userData) {
        console.log('✅ Setting user as authenticated')
        setIsAuthenticated(true)
        setUser(JSON.parse(userData))
      } else {
        console.log('❌ No stored auth, user not authenticated')
        setIsAuthenticated(false)
        setUser(null)
      }
    } catch (error) {
      console.error('💥 Error checking auth state:', error)
      setIsAuthenticated(false)
      setUser(null)
    } finally {
      console.log('🏁 Auth check completed, setting loading to false')
      setLoading(false)
    }
  }

  const clearAuthData = async () => {
    await AsyncStorage.multiRemove(['authToken', 'userData'])
    setIsAuthenticated(false)
    setUser(null)
  }

  const login = async (email, password) => {
    try {
      console.log('🔐 Starting login process with UserService API...')
      const result = await authAPI.login(email, password)

      if (result.success) {
        console.log('✅ Login API successful, response:', result.data)

        // Check multiple possible response structures
        const token =
          result.data?.token ||
          result.data?.Token ||
          result.data?.accessToken ||
          result.data?.access_token
        const userEmail = result.data?.email || result.data?.Email || email
        const userId =
          result.data?.userId ||
          result.data?.UserId ||
          result.data?.id ||
          result.data?.Id

        console.log('🔍 Extracted token:', token ? 'Found' : 'Not found')
        console.log('🔍 Extracted email:', userEmail)
        console.log('🔍 Extracted userId:', userId)

        if (!token) {
          console.error('❌ No token found in response:', result.data)
          return {
            success: false,
            error: 'No authentication token received from server',
          }
        }

        // Store auth data
        await AsyncStorage.setItem('authToken', token)
        await AsyncStorage.setItem(
          'userData',
          JSON.stringify({
            email: userEmail,
            userId: userId,
          })
        )

        const userData = {
          email: userEmail,
          userId: userId,
        }

        setIsAuthenticated(true)
        setUser(userData)

        return { success: true }
      } else {
        console.log('❌ Login API failed:', result.error)
        console.log('❌ Full error response:', result)
        return { success: false, error: handleApiError(result.error) }
      }
    } catch (error) {
      console.error('💥 Login error:', error)
      return { success: false, error: handleApiError(error.message) }
    }
  }

  const register = async (userData) => {
    try {
      console.log('📝 Starting register with UserService API...')
      const result = await authAPI.register({
        email: userData.email,
        password: userData.password,
        fullName: userData.fullName,
        phone: userData.phone,
        stationId: userData.stationId || null,
      })

      if (result.success) {
        console.log('✅ Register API successful')
        return {
          success: true,
          message: result.data.message || 'Đăng ký thành công',
        }
      } else {
        console.log('❌ Register API failed:', result.error)
        return { success: false, error: handleApiError(result.error) }
      }
    } catch (error) {
      console.error('💥 Registration error:', error)
      return { success: false, error: handleApiError(error.message) }
    }
  }

  const logout = async () => {
    try {
      await authAPI.logout()
      await clearAuthData()
    } catch (error) {
      console.error('Logout error:', error)
      // Still clear local data even if logout request fails
      await clearAuthData()
    }
  }

  const getAuthToken = async () => {
    try {
      return await AsyncStorage.getItem('authToken')
    } catch (error) {
      console.error('Error getting auth token:', error)
      return null
    }
  }

  const refreshUserProfile = async () => {
    try {
      const result = await authAPI.getProfile()
      if (result.success) {
        const currentUserData = await AsyncStorage.getItem('userData')
        if (currentUserData) {
          const userData = { ...JSON.parse(currentUserData), ...result.data }
          await AsyncStorage.setItem('userData', JSON.stringify(userData))
          setUser(userData)
          return { success: true, data: userData }
        }
      }
      return { success: false, error: result.error }
    } catch (error) {
      console.error('Refresh profile error:', error)
      return { success: false, error: handleApiError(error.message) }
    }
  }

  const updateUserProfile = async (updatedData) => {
    try {
      // Update local storage
      const currentUser = await AsyncStorage.getItem('userData')
      if (currentUser) {
        const userData = JSON.parse(currentUser)
        const updatedUserData = { ...userData, ...updatedData }
        await AsyncStorage.setItem('userData', JSON.stringify(updatedUserData))
        setUser(updatedUserData)
      }

      return { success: true }
    } catch (error) {
      console.error('Update profile error:', error)
      return { success: false, error: 'Cập nhật thông tin thất bại' }
    }
  }

  const value = {
    isAuthenticated,
    loading,
    user,
    login,
    register,
    logout,
    getAuthToken,
    updateUserProfile,
    refreshUserProfile,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
