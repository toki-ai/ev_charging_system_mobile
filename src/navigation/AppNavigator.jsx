import React from 'react'
import { createStackNavigator } from '@react-navigation/stack'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { useAuth } from '../context/AuthContext.jsx' // Back to real AuthContext

// Import screens
import SplashScreen from '../screens/SplashScreen.jsx'
import LoginScreen from '../screens/LoginScreen.jsx'
import RegisterScreen from '../screens/RegisterScreen.jsx'
import HomeScreen from '../screens/HomeScreen.jsx'
import MapScreen from '../screens/MapScreen.jsx'
import HistoryScreen from '../screens/HistoryScreen.jsx'
import SettingsScreen from '../screens/SettingsScreen.jsx'
import ChargingScreen from '../screens/ChargingScreen.jsx'
import PaymentScreen from '../screens/PaymentScreen.jsx'
import QRScannerScreen from '../screens/QRScannerScreen.jsx'

// Import icons
import { Ionicons } from '@expo/vector-icons'

const Stack = createStackNavigator()
const Tab = createBottomTabNavigator()

function TabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName = 'home-outline'

          if (route.name === 'Home') {
            iconName = focused ? 'home' : 'home-outline'
          } else if (route.name === 'Map') {
            iconName = focused ? 'map' : 'map-outline'
          } else if (route.name === 'History') {
            iconName = focused ? 'time' : 'time-outline'
          } else if (route.name === 'Settings') {
            iconName = focused ? 'settings' : 'settings-outline'
          }

          return <Ionicons name={iconName} size={size} color={color} />
        },
        tabBarActiveTintColor: '#3b82f6',
        tabBarInactiveTintColor: '#64748b',
        tabBarStyle: {
          backgroundColor: '#ffffff',
          borderTopWidth: 1,
          borderTopColor: '#e2e8f0',
          paddingBottom: 5,
          height: 60,
        },
        headerShown: false,
      })}
    >
      <Tab.Screen
        name='Home'
        component={HomeScreen}
        options={{ tabBarLabel: 'Trang chủ' }}
      />
      <Tab.Screen
        name='Map'
        component={MapScreen}
        options={{ tabBarLabel: 'Bản đồ' }}
      />
      <Tab.Screen
        name='History'
        component={HistoryScreen}
        options={{ tabBarLabel: 'Lịch sử' }}
      />
      <Tab.Screen
        name='Settings'
        component={SettingsScreen}
        options={{ tabBarLabel: 'Cài đặt' }}
      />
    </Tab.Navigator>
  )
}

function AuthNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name='Login' component={LoginScreen} />
      <Stack.Screen name='Register' component={RegisterScreen} />
    </Stack.Navigator>
  )
}

function MainNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name='Tabs' component={TabNavigator} />
      <Stack.Screen
        name='QRScanner'
        component={QRScannerScreen}
        options={{ presentation: 'modal' }}
      />
      <Stack.Screen name='Charging' component={ChargingScreen} />
      <Stack.Screen name='Payment' component={PaymentScreen} />
    </Stack.Navigator>
  )
}

export default function AppNavigator() {
  const { isAuthenticated, loading } = useAuth()

  console.log('🚦 AppNavigator state:', { isAuthenticated, loading })

  if (loading) {
    console.log('🔄 Showing splash screen (loading)')
    return <SplashScreen />
  }

  console.log(
    '🎯 Navigation decision:',
    isAuthenticated ? 'MainNavigator' : 'AuthNavigator'
  )
  return isAuthenticated ? <MainNavigator /> : <AuthNavigator />
}
