import React from 'react'
import { StatusBar } from 'expo-status-bar'
import { NavigationContainer } from '@react-navigation/native'
import { AuthProvider } from './src/context/AuthContext.jsx' // Back to real AuthContext
import { VehicleProvider } from './src/context/VehicleContext.jsx'
import AppNavigator from './src/navigation/AppNavigator.jsx'

// Import debug utils for development
import './src/utils/debugStorage.js'

console.log('🟢 App.jsx: Starting app with real AuthContext...')

export default function App() {
  return (
    <AuthProvider>
      <VehicleProvider>
        <NavigationContainer>
          <AppNavigator />
          <StatusBar style='auto' />
        </NavigationContainer>
      </VehicleProvider>
    </AuthProvider>
  )
}
