import React, { createContext, useState, useContext, useEffect } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { vehicleAPI, subscriptionAPI } from '../services/api.js'

const VehicleContext = createContext({})

export const useVehicles = () => {
  const context = useContext(VehicleContext)
  if (!context) {
    throw new Error('useVehicles must be used within a VehicleProvider')
  }
  return context
}

export const VehicleProvider = ({ children }) => {
  const [vehicles, setVehicles] = useState([])
  const [subscription, setSubscription] = useState(null)
  const [loading, setLoading] = useState(true)

  // Default vehicles
  const defaultVehicles = [
    {
      id: 1,
      type: 'tesla_model_s',
      name: 'Tesla Model S của tôi',
      model: 'Tesla Model S',
      year: 2023,
      batteryCapacity: 100,
      licensePlate: '30A-12345',
      image:
        'https://purepng.com/public/uploads/large/purepng.com-tesla-model-s-red-carcarvehicletransporttesla-961524657832miq7l.png',
      range: 400,
      batteryLevel: 85,
      isActive: true,
      dateAdded: '2024-01-15T10:30:00Z',
    },
    {
      id: 2,
      type: 'bmw_i4',
      name: 'BMW i4',
      model: 'BMW i4 eDrive40',
      year: 2024,
      batteryCapacity: 80,
      licensePlate: '29B-67890',
      image: 'https://i.ebayimg.com/images/g/098AAOSwqY9nh-i1/s-l500.jpg',
      range: 450,
      batteryLevel: 67,
      isActive: false,
      dateAdded: '2024-02-10T14:20:00Z',
    },
  ]

  // Default subscription
  const defaultSubscription = {
    plan: 'premium',
    planName: 'Gói Premium',
    price: 199000,
    startDate: '2024-01-01T00:00:00Z',
    endDate: '2024-02-01T00:00:00Z',
    features: [
      'Tối đa 3 xe',
      'Giảm 10% phí sạc',
      'Ưu tiên xếp hàng',
      'Đặt trước trạm sạc',
      'Thông báo thời gian thực',
      'Hỗ trợ 24/7',
    ],
    status: 'active',
  }

  // Load data from storage on mount
  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      console.log('📱 Loading vehicle and subscription data...')

      // Load vehicles with timeout protection
      try {
        console.log('🚗 Loading vehicles...')
        const vehiclesResult = await vehicleAPI.getUserVehicles()
        if (vehiclesResult.success && vehiclesResult.data) {
          console.log(
            '✅ Loaded vehicles from API:',
            vehiclesResult.data.length
          )
          setVehicles(vehiclesResult.data)
          await AsyncStorage.setItem(
            'userVehicles',
            JSON.stringify(vehiclesResult.data)
          )
        } else {
          throw new Error('API failed')
        }
      } catch (vehicleError) {
        console.log('🔄 Vehicle API failed, using local storage')
        const savedVehicles = await AsyncStorage.getItem('userVehicles')
        if (savedVehicles) {
          const parsedVehicles = JSON.parse(savedVehicles)
          console.log('✅ Loaded vehicles from storage:', parsedVehicles.length)
          setVehicles(parsedVehicles)
        } else {
          console.log('🚗 No saved vehicles, using defaults')
          setVehicles(defaultVehicles)
          await AsyncStorage.setItem(
            'userVehicles',
            JSON.stringify(defaultVehicles)
          )
        }
      }

      // Load subscription with timeout protection
      try {
        console.log('💎 Loading subscription...')
        const subscriptionResult = await subscriptionAPI.getUserSubscription()
        if (subscriptionResult.success && subscriptionResult.data) {
          console.log(
            '✅ Loaded subscription from API:',
            subscriptionResult.data.planName
          )
          setSubscription(subscriptionResult.data)
          await AsyncStorage.setItem(
            'userSubscription',
            JSON.stringify(subscriptionResult.data)
          )
        } else {
          throw new Error('API failed')
        }
      } catch (subscriptionError) {
        console.log('🔄 Subscription API failed, using local storage')
        const savedSubscription = await AsyncStorage.getItem('userSubscription')
        if (savedSubscription) {
          const parsedSubscription = JSON.parse(savedSubscription)
          console.log(
            '✅ Loaded subscription from storage:',
            parsedSubscription.planName
          )
          setSubscription(parsedSubscription)
        } else {
          console.log('💎 No saved subscription, using default')
          setSubscription(defaultSubscription)
          await AsyncStorage.setItem(
            'userSubscription',
            JSON.stringify(defaultSubscription)
          )
        }
      }
    } catch (error) {
      console.error('❌ Error loading data:', error)
      // Fallback to defaults
      setVehicles(defaultVehicles)
      setSubscription(defaultSubscription)
    } finally {
      setLoading(false)
    }
  }

  const addVehicle = async (vehicle) => {
    try {
      console.log('➕ Adding vehicle:', vehicle.name)

      // Try to add to API first
      const apiResult = await vehicleAPI.addVehicle(vehicle)

      const newVehicles = [...vehicles, vehicle]
      setVehicles(newVehicles)
      await AsyncStorage.setItem('userVehicles', JSON.stringify(newVehicles))
      console.log('✅ Vehicle added and saved')
    } catch (error) {
      console.error('❌ Error adding vehicle:', error)
    }
  }

  const removeVehicle = async (vehicleId) => {
    try {
      console.log('🗑️ Removing vehicle:', vehicleId)

      // Try to remove from API first
      await vehicleAPI.deleteVehicle(vehicleId)

      const newVehicles = vehicles.filter((v) => v.id !== vehicleId)
      setVehicles(newVehicles)
      await AsyncStorage.setItem('userVehicles', JSON.stringify(newVehicles))
      console.log('✅ Vehicle removed and saved')
    } catch (error) {
      console.error('❌ Error removing vehicle:', error)
    }
  }

  const updateVehicle = async (vehicleId, updates) => {
    try {
      console.log('✏️ Updating vehicle:', vehicleId, updates)

      // Try to update in API first
      await vehicleAPI.updateVehicle(vehicleId, updates)

      const newVehicles = vehicles.map((v) =>
        v.id === vehicleId ? { ...v, ...updates } : v
      )
      setVehicles(newVehicles)
      await AsyncStorage.setItem('userVehicles', JSON.stringify(newVehicles))
      console.log('✅ Vehicle updated and saved')
    } catch (error) {
      console.error('❌ Error updating vehicle:', error)
    }
  }

  const setActiveVehicle = async (vehicleId) => {
    try {
      console.log('🚗 Setting active vehicle:', vehicleId)

      // Try to update in API first
      await vehicleAPI.setActiveVehicle(vehicleId)

      const newVehicles = vehicles.map((v) => ({
        ...v,
        isActive: v.id === vehicleId,
      }))
      setVehicles(newVehicles)
      await AsyncStorage.setItem('userVehicles', JSON.stringify(newVehicles))
      console.log('✅ Active vehicle updated and saved')
    } catch (error) {
      console.error('❌ Error setting active vehicle:', error)
    }
  }

  const updateSubscription = async (newSubscription) => {
    try {
      console.log('💎 Updating subscription:', newSubscription.planName)

      // Try to update in API first
      await subscriptionAPI.updateSubscription(newSubscription)

      setSubscription(newSubscription)
      await AsyncStorage.setItem(
        'userSubscription',
        JSON.stringify(newSubscription)
      )
      console.log('✅ Subscription updated and saved')
    } catch (error) {
      console.error('❌ Error updating subscription:', error)
    }
  }

  const getActiveVehicle = () => {
    return vehicles.find((v) => v.isActive) || vehicles[0] || null
  }

  const value = {
    vehicles,
    subscription,
    loading,
    addVehicle,
    removeVehicle,
    updateVehicle,
    setActiveVehicle,
    updateSubscription,
    getActiveVehicle,
  }

  return (
    <VehicleContext.Provider value={value}>{children}</VehicleContext.Provider>
  )
}

export default VehicleContext
