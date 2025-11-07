import React, { createContext, useContext, useState, useEffect } from 'react'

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

  useEffect(() => {
    console.log('🔵 SimpleAuthProvider: Starting...')

    // Simple timeout to test splash screen behavior
    const timer = setTimeout(() => {
      console.log('🔵 SimpleAuthProvider: Setting loading to false')
      setLoading(false)
      setIsAuthenticated(false) // Force to login screen
    }, 2000) // 2 second delay

    return () => clearTimeout(timer)
  }, [])

  // Mock login function
  const login = async (email, password) => {
    console.log('🔵 SimpleAuthProvider: Mock login called')
    setLoading(true)

    // Simulate API call
    setTimeout(() => {
      setIsAuthenticated(true)
      setUser({ email, name: 'Test User' })
      setLoading(false)
    }, 1000)

    return { success: true }
  }

  const logout = async () => {
    setIsAuthenticated(false)
    setUser(null)
  }

  const value = {
    isAuthenticated,
    loading,
    user,
    login,
    logout,
    register: () => ({ success: false, error: 'Not implemented' }),
    getAuthToken: () => null,
    updateUserProfile: () => ({ success: false }),
    refreshUserProfile: () => ({ success: false }),
  }

  console.log('🔵 SimpleAuthProvider render:', { isAuthenticated, loading })

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
