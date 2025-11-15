import React, { useState, useEffect, useRef } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  Image,
  Dimensions,
  Modal,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { useAuth } from '../context/AuthContext.jsx'
import {
  chargingAPI,
  stationAPI,
  vehicleAPI,
  paymentAPI,
} from '../services/api.js'
import { getVehiclesByUserId } from '../api/vehicleAPI.js'
import PaymentDialog from '../components/PaymentDialog.jsx'

export default function HomeScreen({ navigation }) {
  const { user, logout } = useAuth()
  const [currentSession, setCurrentSession] = useState(null)
  const [vehicles, setVehicles] = useState([])
  const [currentVehicleIndex, setCurrentVehicleIndex] = useState(0)
  const [loadingVehicles, setLoadingVehicles] = useState(true)

  // Charging session modal states
  const [showSessionModal, setShowSessionModal] = useState(false)
  const [stations, setStations] = useState([])
  const [selectedVehicle, setSelectedVehicle] = useState(null)
  const [selectedStation, setSelectedStation] = useState(null)
  const [loadingStations, setLoadingStations] = useState(false)
  const [creatingSession, setCreatingSession] = useState(false)

  // Payment dialog states
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [stoppingSession, setStoppingSession] = useState(false)
  const [sessionToStop, setSessionToStop] = useState(null)

  // Stats and active sessions
  const [hasActiveSession, setHasActiveSession] = useState(false)
  const [activeSessions, setActiveSessions] = useState([])

  // Battery update interval
  const batteryUpdateInterval = useRef(null)
  const [isCharging, setIsCharging] = useState(false)

  // Predefined list of car images for random selection
  const carImages = [
    'https://p.turbosquid.com/ts-thumb/pz/n0Jwg1/8s/ext_a01/jpg/1741139135/300x300/sharp_fit_q85/34dcb4088299cec9bd0817ef284ac2dfae1b46c6/ext_a01.jpg',
    'https://cdn.houseofmodelcars.com/fit-in/1000x1000/filters:quality(100)/images/porsche5622185.jpg',
    'https://carsales.pxcrush.net/general/car/spec/S000F0C9.jpg?width=618&height=412&watermark=881609488',
    'https://imgd.aeplcdn.com/642x336/n/cw/ec/56265/f-pace-exterior-right-front-three-quarter-5.png?isig=0&q=80',
    'https://www.hobbytoys.co/cdn/shop/files/mercedesbenzmodel_2048x.png?v=1753595445',
  ]

  // Function to get random car image based on vehicle index or ID
  const getRandomCarImage = (vehicle, index) => {
    if (!vehicle) return carImages[0]

    // Use vehicle ID or index to consistently select the same image for the same vehicle
    const seed = vehicle.id ? vehicle.id : index
    const imageIndex = seed % carImages.length
    return carImages[imageIndex]
  }

  // Get active vehicle data
  const activeVehicle =
    vehicles.length > 0 ? vehicles[currentVehicleIndex] : null
  // Try different possible field names for battery level
  const batteryLevel =
    activeVehicle?.currentBattery ||
    activeVehicle?.CurrentBattery ||
    activeVehicle?.batteryLevel ||
    activeVehicle?.BatteryLevel ||
    75 // Default fallback for testing
  const carImage = activeVehicle
    ? getRandomCarImage(activeVehicle, currentVehicleIndex)
    : ''

  useEffect(() => {
    // Check for current charging session with timeout
    checkCurrentSession()
    // Load user vehicles
    loadUserVehicles()

    // Cleanup battery update interval on unmount
    return () => {
      if (batteryUpdateInterval.current) {
        clearInterval(batteryUpdateInterval.current)
      }
    }
  }, [])

  // Effect to handle battery updates during charging
  useEffect(() => {
    if (currentSession && isCharging && activeVehicle) {
      console.log('🔋 Starting battery update timer for charging session')

      batteryUpdateInterval.current = setInterval(async () => {
        const currentBattery =
          activeVehicle?.currentBattery ||
          activeVehicle?.CurrentBattery ||
          activeVehicle?.batteryLevel ||
          activeVehicle?.BatteryLevel ||
          75

        // Stop charging if battery is already at 100%
        if (currentBattery >= 100) {
          console.log('🔋 Battery already full, stopping charging timer')
          setIsCharging(false)
          return
        }

        console.log(`🔋 Increasing battery by 1% from ${currentBattery}%`)

        try {
          // Backend will automatically increase battery by 1%
          const result = await vehicleAPI.updateVehicleBattery(activeVehicle.id)

          // Update local vehicles state with the result from backend
          if (result.success && result.data) {
            const newBatteryLevel = result.data.NewBattery || currentBattery + 1

            setVehicles((prevVehicles) =>
              prevVehicles.map((vehicle) =>
                vehicle.id === activeVehicle.id
                  ? {
                      ...vehicle,
                      currentBattery: newBatteryLevel,
                      CurrentBattery: newBatteryLevel,
                    }
                  : vehicle
              )
            )

            console.log(`🔋 Battery updated to ${newBatteryLevel}%`)

            // Stop charging if battery reaches 100%
            if (newBatteryLevel >= 100) {
              console.log('🔋 Battery full, stopping charging timer')
              setIsCharging(false)
            }
          }
        } catch (error) {
          console.log('Failed to update vehicle battery:', error)

          // Fallback: update locally
          const newBatteryLevel = Math.min(currentBattery + 1, 100)
          setVehicles((prevVehicles) =>
            prevVehicles.map((vehicle) =>
              vehicle.id === activeVehicle.id
                ? {
                    ...vehicle,
                    currentBattery: newBatteryLevel,
                    CurrentBattery: newBatteryLevel,
                  }
                : vehicle
            )
          )

          if (newBatteryLevel >= 100) {
            setIsCharging(false)
          }
        }
      }, 60000) // 1 minute = 60,000ms

      return () => {
        if (batteryUpdateInterval.current) {
          clearInterval(batteryUpdateInterval.current)
        }
      }
    } else {
      // Clear interval if not charging
      if (batteryUpdateInterval.current) {
        clearInterval(batteryUpdateInterval.current)
        batteryUpdateInterval.current = null
      }
    }
  }, [currentSession, isCharging, activeVehicle])

  const loadUserVehicles = async () => {
    try {
      setLoadingVehicles(true)
      console.log('🚗 Loading user vehicles...')

      const vehiclesData = await getVehiclesByUserId()
      console.log('✅ Vehicles loaded:', vehiclesData)

      // Debug: Log the structure of the first vehicle
      if (vehiclesData && vehiclesData.length > 0) {
        console.log(
          '🔍 First vehicle structure:',
          JSON.stringify(vehiclesData[0], null, 2)
        )
        console.log(
          '🔍 Available vehicle fields:',
          Object.keys(vehiclesData[0])
        )
      }

      if (vehiclesData && vehiclesData.length > 0) {
        setVehicles(vehiclesData)
        setCurrentVehicleIndex(0)
      } else {
        setVehicles([])
      }
    } catch (error) {
      console.error('❌ Error loading vehicles:', error)
      setVehicles([])
    } finally {
      setLoadingVehicles(false)
    }
  }

  const handlePreviousVehicle = () => {
    if (vehicles.length > 1) {
      setCurrentVehicleIndex((prev) =>
        prev === 0 ? vehicles.length - 1 : prev - 1
      )
    }
  }

  const handleNextVehicle = () => {
    if (vehicles.length > 1) {
      setCurrentVehicleIndex((prev) =>
        prev === vehicles.length - 1 ? 0 : prev + 1
      )
    }
  }

  const checkCurrentSession = async () => {
    try {
      const response = await chargingAPI.getUserSessions()
      if (response.success && response.data.length > 0) {
        // Find the most recent active session
        const activeSessions = response.data.filter(
          (session) =>
            session.status === 'InProgress' || session.status === 'Active'
        )

        setActiveSessions(activeSessions)
        setHasActiveSession(activeSessions.length > 0)

        if (activeSessions.length > 0) {
          const session = activeSessions[0]
          console.log('✅ Found active session:', session)
          setCurrentSession(session)
          setIsCharging(true) // Start battery updates
        } else {
          console.log('ℹ️ No active charging sessions found')
          setCurrentSession(null)
          setIsCharging(false) // Stop battery updates
        }
      } else {
        console.log('ℹ️ No sessions found or API unavailable')
        setCurrentSession(null)
        setIsCharging(false)
      }
    } catch (error) {
      console.error('❌ Error checking current session:', error)
      setCurrentSession(null)
      setIsCharging(false)
    }
  }

  const handleStartSession = async () => {
    // Check if there's already an active session
    if (hasActiveSession) {
      Alert.alert(
        'Phiên sạc đang hoạt động',
        'Bạn đã có phiên sạc đang chạy. Vui lòng kết thúc phiên hiện tại trước khi bắt đầu phiên mới.',
        [{ text: 'OK' }]
      )
      return
    }

    if (vehicles.length === 0) {
      Alert.alert(
        'Chưa có xe',
        'Bạn cần thêm xe trước khi bắt đầu phiên sạc.',
        [
          { text: 'Hủy', style: 'cancel' },
          { text: 'Thêm xe', onPress: () => navigation.navigate('Profile') },
        ]
      )
      return
    }

    // Set default selected vehicle to current displayed vehicle
    setSelectedVehicle(vehicles[currentVehicleIndex])
    setSelectedStation(null)
    setShowSessionModal(true)

    // Load stations
    await loadStations()
  }

  const loadStations = async () => {
    try {
      setLoadingStations(true)
      console.log('🏭 Loading stations...')

      const result = await stationAPI.getAllStations()
      if (result.success && result.data) {
        setStations(result.data)
        console.log('✅ Stations loaded:', result.data.length)
      } else {
        console.log('⚠️ No stations found')
        setStations([])
      }
    } catch (error) {
      console.error('❌ Error loading stations:', error)
      setStations([])
    } finally {
      setLoadingStations(false)
    }
  }

  const handleDetectNearbyStation = () => {
    if (stations.length === 0) {
      Alert.alert('Lỗi', 'Không tìm thấy trạm sạc nào')
      return
    }

    // Random select a station
    const randomIndex = Math.floor(Math.random() * stations.length)
    const nearbyStation = stations[randomIndex]
    setSelectedStation(nearbyStation)

    Alert.alert(
      'Tìm thấy trạm sạc',
      `Đã phát hiện trạm sạc: ${nearbyStation.name}\nĐịa chỉ: ${nearbyStation.address}`
    )
  }

  const handleCreateSession = async () => {
    if (!selectedVehicle || !selectedStation) {
      Alert.alert('Lỗi', 'Vui lòng chọn xe và trạm sạc')
      return
    }

    try {
      setCreatingSession(true)
      console.log('🔌 Creating charging session...')

      // Get vehicle's current battery level for SOC (State of Charge)
      const currentSOC =
        selectedVehicle.currentBattery ||
        selectedVehicle.CurrentBattery ||
        selectedVehicle.batteryLevel ||
        selectedVehicle.BatteryLevel ||
        75

      console.log('📊 Session data:', {
        vehicleId: selectedVehicle.id,
        stationId: selectedStation.id,
        currentSOC: currentSOC,
      })

      // Use the updated startSession function
      const result = await chargingAPI.startSession(
        selectedStation.id,
        1, // connector ID - could be dynamic
        selectedVehicle.id
      )

      if (result.success) {
        Alert.alert(
          'Thành công',
          `Phiên sạc đã được tạo thành công!\n\nXe: ${selectedVehicle.model}\nTrạm: ${selectedStation.name}\nPin hiện tại: ${currentSOC}%`,
          [{ text: 'OK', onPress: () => setShowSessionModal(false) }]
        )

        // Set charging state to true and refresh current session
        setIsCharging(true)
        checkCurrentSession()
      } else {
        Alert.alert('Lỗi', result.error || 'Không thể tạo phiên sạc')
      }
    } catch (error) {
      console.error('❌ Error creating session:', error)
      Alert.alert('Lỗi', `Có lỗi xảy ra khi tạo phiên sạc: ${error.message}`)
    } finally {
      setCreatingSession(false)
    }
  }

  const handleStopSession = () => {
    if (!currentSession) return

    Alert.alert(
      'Dừng sạc',
      'Bạn có muốn dừng phiên sạc hiện tại và thanh toán?',
      [
        { text: 'Hủy' },
        {
          text: 'Dừng & Thanh toán',
          onPress: () => {
            setSessionToStop(currentSession)
            setShowPaymentModal(true)
          },
        },
      ]
    )
  }

  const handlePaymentSuccess = async (paymentData) => {
    console.log(
      '💳 Payment successful, completing session stop...',
      paymentData
    )

    try {
      setStoppingSession(true)

      if (!sessionToStop) {
        throw new Error('No session to stop')
      }

      // Calculate final SOC (current battery level)
      const finalSOC = activeVehicle
        ? activeVehicle?.currentBattery ||
          activeVehicle?.CurrentBattery ||
          activeVehicle?.batteryLevel ||
          activeVehicle?.BatteryLevel ||
          75
        : 100

      // Stop the session with final SOC
      const stopResponse = await chargingAPI.stopSession(
        sessionToStop.id,
        finalSOC
      )

      if (stopResponse.success) {
        // Create payment record
        const sessionData = {
          ...sessionToStop,
          ...stopResponse.data,
          cost: stopResponse.data?.cost || paymentData.amount || 50000,
        }

        const paymentResponse = await paymentAPI.createSessionPayment(
          sessionData,
          paymentData
        )

        if (paymentResponse.success) {
          console.log('✅ Session stopped and payment created successfully')

          // Clear current session and stop charging
          setCurrentSession(null)
          setIsCharging(false)
          setSessionToStop(null)
          setShowPaymentModal(false)

          // Refresh session state to update UI
          checkCurrentSession()

          Alert.alert(
            '✅ Thành công!',
            `Phiên sạc đã kết thúc và thanh toán hoàn tất.\nSố tiền: ${paymentData.amount?.toLocaleString(
              'vi-VN'
            )} VND\nMã giao dịch: ${paymentData.transactionId}`,
            [{ text: 'OK' }]
          )
        } else {
          throw new Error(paymentResponse.error || 'Payment creation failed')
        }
      } else {
        throw new Error(stopResponse.error || 'Failed to stop session')
      }
    } catch (error) {
      console.error('❌ Error completing session stop:', error)
      Alert.alert(
        '❌ Lỗi',
        `Có lỗi xảy ra khi hoàn tất phiên sạc: ${error.message}`,
        [{ text: 'OK' }]
      )
    } finally {
      setStoppingSession(false)
    }
  }

  const handleLogout = () => {
    Alert.alert('Đăng xuất', 'Bạn có chắc chắn muốn đăng xuất?', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Đăng xuất',
        style: 'destructive',
        onPress: logout,
      },
    ])
  }

  const quickActions = [
    {
      id: 'start_session',
      title: 'Bắt đầu sạc',
      subtitle: hasActiveSession ? 'Đã có phiên đang sạc' : 'Tạo phiên sạc mới',
      icon: 'flash',
      color: hasActiveSession ? '#9ca3af' : '#10b981',
      onPress: handleStartSession,
      disabled: hasActiveSession,
    },
    {
      id: 'stop_session',
      title: 'Kết thúc sạc',
      subtitle: 'Dừng phiên hiện tại',
      icon: 'stop',
      color: '#ef4444',
      onPress: handleStopSession,
      disabled: !currentSession,
    },
  ]

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.userInfo}>
            <View style={styles.avatar}>
              <Ionicons name='person' size={24} color='#64748b' />
            </View>
            <View style={styles.userDetails}>
              <Text style={styles.greeting}>Xin chào,</Text>
              <Text style={styles.userName}>
                {user?.fullName || user?.email || 'User'}
              </Text>
            </View>
          </View>
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <Ionicons name='log-out-outline' size={24} color='#ef4444' />
          </TouchableOpacity>
        </View>

        {/* Car Display Section */}
        <View style={styles.carSection}>
          {vehicles.length === 0 ? (
            // Empty state - no vehicles
            <View style={styles.noVehicleContainer}>
              <View style={styles.noVehicleIcon}>
                <Ionicons name='car-outline' size={48} color='#9ca3af' />
              </View>
              <Text style={styles.noVehicleTitle}>Chưa có xe nào</Text>
              <Text style={styles.noVehicleSubtitle}>
                Hãy thêm xe của bạn trong trang Profile để bắt đầu sử dụng
              </Text>
              <TouchableOpacity
                style={styles.addVehicleButton}
                onPress={() => navigation.navigate('Profile')}
              >
                <Ionicons name='add' size={20} color='#ffffff' />
                <Text style={styles.addVehicleButtonText}>Thêm xe</Text>
              </TouchableOpacity>
            </View>
          ) : (
            // Vehicle display with navigation
            <>
              <View style={styles.carImageContainer}>
                {/* Navigation arrows */}
                {vehicles.length > 1 && (
                  <TouchableOpacity
                    style={[styles.navArrow, styles.leftArrow]}
                    onPress={handlePreviousVehicle}
                  >
                    <Ionicons name='chevron-back' size={24} color='#64748b' />
                  </TouchableOpacity>
                )}

                {carImage ? (
                  <Image
                    source={{ uri: carImage }}
                    style={styles.carImage}
                    resizeMode='contain'
                  />
                ) : (
                  <View style={[styles.carImage, styles.placeholderImage]}>
                    <Ionicons name='car' size={60} color='#9ca3af' />
                  </View>
                )}

                {/* Navigation arrows */}
                {vehicles.length > 1 && (
                  <TouchableOpacity
                    style={[styles.navArrow, styles.rightArrow]}
                    onPress={handleNextVehicle}
                  >
                    <Ionicons
                      name='chevron-forward'
                      size={24}
                      color='#64748b'
                    />
                  </TouchableOpacity>
                )}
              </View>

              {/* Vehicle indicator dots */}
              {vehicles.length > 1 && (
                <View style={styles.vehicleIndicators}>
                  {vehicles.map((_, index) => (
                    <View
                      key={index}
                      style={[
                        styles.indicator,
                        index === currentVehicleIndex && styles.activeIndicator,
                      ]}
                    />
                  ))}
                </View>
              )}

              {/* Battery Status - New Layout */}
              <View style={styles.newBatteryContainer}>
                {/* Car title */}
                <Text style={styles.carTitle}>
                  {activeVehicle ? activeVehicle.model : 'Xe của tôi'}
                </Text>

                {/* Battery display with circular indicator and info */}
                <View style={styles.batteryMainDisplay}>
                  {/* Circular Battery Indicator */}
                  <View style={styles.circularBatteryContainer}>
                    <View style={styles.circularBattery}>
                      <View style={styles.circularBatteryBackground}>
                        <View
                          style={[
                            styles.circularBatteryFill,
                            {
                              transform: [
                                {
                                  rotate: `${batteryLevel * 3.6 - 90}deg`,
                                },
                              ],
                            },
                          ]}
                        />
                      </View>
                      <View style={styles.circularBatteryCenter}>
                        <Text style={styles.circularBatteryText}>
                          {batteryLevel}%
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.batteryLabel}>Battery Information</Text>
                  </View>

                  {/* Battery Info */}
                  <View style={styles.batteryInfoContainer}>
                    <View style={styles.batteryInfoRow}>
                      <Text style={styles.batteryInfoLabel}>
                        Mức pin hiện tại
                      </Text>
                      <Text style={styles.batteryInfoValue}>
                        {batteryLevel}%
                      </Text>
                    </View>

                    <View style={styles.batteryInfoRow}>
                      <Text style={styles.batteryInfoLabel}>
                        Phạm vi di chuyển
                      </Text>
                      <Text style={styles.batteryInfoValue}>
                        {batteryLevel * 2} km
                      </Text>
                    </View>
                  </View>
                </View>
              </View>
            </>
          )}
        </View>

        {/* Current Session Status */}
        {currentSession && (
          <View style={styles.sessionStatusCard}>
            <View style={styles.sessionHeader}>
              <Ionicons name='flash' size={20} color='#10b981' />
              <Text style={styles.sessionTitle}>Đang sạc</Text>
              <View style={styles.sessionStatusBadge}>
                <Text style={styles.sessionStatusText}>HOẠT ĐỘNG</Text>
              </View>
            </View>

            <View style={styles.sessionDetails}>
              <View style={styles.sessionDetailItem}>
                <Text style={styles.sessionDetailLabel}>Trạm sạc:</Text>
                <Text style={styles.sessionDetailValue}>
                  #{currentSession?.stationId || 'N/A'}
                </Text>
              </View>
              <View style={styles.sessionDetailItem}>
                <Text style={styles.sessionDetailLabel}>Bắt đầu:</Text>
                <Text style={styles.sessionDetailValue}>
                  {currentSession?.startTime
                    ? new Date(currentSession.startTime).toLocaleTimeString(
                        'vi-VN'
                      )
                    : 'N/A'}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Thao tác nhanh</Text>
          <View style={styles.quickActionsGrid}>
            {quickActions.map((action) => (
              <TouchableOpacity
                key={action.id}
                style={[
                  styles.quickActionCard,
                  action.disabled && styles.disabledAction,
                ]}
                onPress={action.disabled ? null : action.onPress}
                disabled={action.disabled}
              >
                <View
                  style={[
                    styles.quickActionIcon,
                    { backgroundColor: action.color + '20' },
                    action.disabled && styles.disabledIcon,
                  ]}
                >
                  <Ionicons
                    name={action.icon}
                    size={24}
                    color={action.disabled ? '#9ca3af' : action.color}
                  />
                </View>
                <Text
                  style={[
                    styles.quickActionTitle,
                    action.disabled && styles.disabledText,
                  ]}
                >
                  {action.title}
                </Text>
                <Text
                  style={[
                    styles.quickActionSubtitle,
                    action.disabled && styles.disabledText,
                  ]}
                >
                  {action.subtitle}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </ScrollView>

      {/* Charging Session Modal */}
      <Modal
        visible={showSessionModal}
        animationType='slide'
        presentationStyle='pageSheet'
        onRequestClose={() => setShowSessionModal(false)}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Tạo phiên sạc mới</Text>
            <TouchableOpacity
              onPress={() => setShowSessionModal(false)}
              style={styles.modalCloseButton}
            >
              <Ionicons name='close' size={24} color='#64748b' />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            {/* Vehicle Selection */}
            <View style={styles.modalSection}>
              <Text style={styles.modalSectionTitle}>Chọn xe</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.vehicleSelector}
              >
                {vehicles.map((vehicle, index) => (
                  <TouchableOpacity
                    key={vehicle.id}
                    style={[
                      styles.vehicleOption,
                      selectedVehicle?.id === vehicle.id &&
                        styles.selectedVehicleOption,
                    ]}
                    onPress={() => setSelectedVehicle(vehicle)}
                  >
                    <Image
                      source={{ uri: getRandomCarImage(vehicle, index) }}
                      style={styles.vehicleOptionImage}
                      resizeMode='contain'
                    />
                    <Text
                      style={[
                        styles.vehicleOptionText,
                        selectedVehicle?.id === vehicle.id &&
                          styles.selectedVehicleOptionText,
                      ]}
                    >
                      {vehicle.model}
                    </Text>
                    <Text
                      style={[
                        styles.vehicleOptionBattery,
                        selectedVehicle?.id === vehicle.id &&
                          styles.selectedVehicleOptionText,
                      ]}
                    >
                      Pin:{' '}
                      {vehicle.currentBattery ||
                        vehicle.CurrentBattery ||
                        vehicle.batteryLevel ||
                        vehicle.BatteryLevel ||
                        'N/A'}
                      %
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Station Selection */}
            <View style={styles.modalSection}>
              <Text style={styles.modalSectionTitle}>Chọn trạm sạc</Text>

              {/* Detect Nearby Button */}
              <TouchableOpacity
                style={styles.detectButton}
                onPress={handleDetectNearbyStation}
                disabled={loadingStations}
              >
                <Ionicons name='location' size={20} color='#ffffff' />
                <Text style={styles.detectButtonText}>
                  {loadingStations ? 'Đang tìm...' : 'Phát hiện trạm gần đây'}
                </Text>
              </TouchableOpacity>

              {/* Selected Station Display */}
              {selectedStation && (
                <View style={styles.selectedStationCard}>
                  <Ionicons name='flash' size={20} color='#10b981' />
                  <View style={styles.selectedStationInfo}>
                    <Text style={styles.selectedStationName}>
                      {selectedStation.name}
                    </Text>
                    <Text style={styles.selectedStationAddress}>
                      {selectedStation.address}
                    </Text>
                  </View>
                  <TouchableOpacity onPress={() => setSelectedStation(null)}>
                    <Ionicons name='close-circle' size={20} color='#ef4444' />
                  </TouchableOpacity>
                </View>
              )}

              {/* Station List */}
              {!selectedStation && stations.length > 0 && (
                <View style={styles.stationList}>
                  <Text style={styles.stationListTitle}>
                    Hoặc chọn từ danh sách:
                  </Text>
                  {stations.slice(0, 5).map((station) => (
                    <TouchableOpacity
                      key={station.id}
                      style={styles.stationListItem}
                      onPress={() => setSelectedStation(station)}
                    >
                      <Ionicons name='business' size={16} color='#64748b' />
                      <View style={styles.stationListInfo}>
                        <Text style={styles.stationListName}>
                          {station.name}
                        </Text>
                        <Text style={styles.stationListAddress}>
                          {station.address}
                        </Text>
                      </View>
                      <Ionicons
                        name='chevron-forward'
                        size={16}
                        color='#64748b'
                      />
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
          </ScrollView>

          {/* Action Buttons */}
          <View style={styles.modalActions}>
            <TouchableOpacity
              style={styles.modalCancelButton}
              onPress={() => setShowSessionModal(false)}
            >
              <Text style={styles.modalCancelButtonText}>Hủy</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.modalCreateButton,
                (!selectedVehicle || !selectedStation || creatingSession) &&
                  styles.modalCreateButtonDisabled,
              ]}
              onPress={handleCreateSession}
              disabled={!selectedVehicle || !selectedStation || creatingSession}
            >
              {creatingSession ? (
                <ActivityIndicator size='small' color='#ffffff' />
              ) : (
                <>
                  <Ionicons name='flash' size={16} color='#ffffff' />
                  <Text style={styles.modalCreateButtonText}>Bắt đầu sạc</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Modal>

      {/* Payment Dialog for Session Stop */}
      {sessionToStop && (
        <PaymentDialog
          visible={showPaymentModal}
          onClose={() => {
            setShowPaymentModal(false)
            setSessionToStop(null)
          }}
          onPaymentSuccess={handlePaymentSuccess}
          amount={sessionToStop?.cost || 50000} // Default cost or from session
          sessionData={{
            id: sessionToStop.id,
            userId: sessionToStop.userId,
            stationId: sessionToStop.stationId,
          }}
          paymentPurpose='session'
        />
      )}
    </SafeAreaView>
  )
}

const { width } = Dimensions.get('window')

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  scrollContent: {
    padding: 16,
    paddingTop: 8,
    paddingBottom: 100, // Extra space for bottom navigation
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  userDetails: {
    flex: 1,
  },
  greeting: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 2,
  },
  userName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
  },
  logoutButton: {
    padding: 8,
  },

  // Car Display Styles
  carSection: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 6,
  },
  carImageContainer: {
    alignItems: 'center',
    marginBottom: 20,
    position: 'relative',
  },
  carImage: {
    width: width - 80,
    height: 150,
  },
  placeholderImage: {
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
  },

  // Navigation arrows
  navArrow: {
    position: 'absolute',
    top: '50%',
    backgroundColor: '#ffffff',
    borderRadius: 20,
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    zIndex: 1,
  },
  leftArrow: {
    left: -20,
    marginTop: -20,
  },
  rightArrow: {
    right: -20,
    marginTop: -20,
  },

  // Vehicle indicators (dots)
  vehicleIndicators: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 16,
    gap: 8,
  },
  indicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#e2e8f0',
  },
  activeIndicator: {
    backgroundColor: '#3b82f6',
  },

  // No vehicle state
  noVehicleContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  noVehicleIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  noVehicleTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  noVehicleSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
    paddingHorizontal: 20,
  },
  addVehicleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3b82f6',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 24,
    gap: 8,
  },
  addVehicleButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },

  // New Battery Display Styles
  newBatteryContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 20,
  },
  carTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 20,
    textAlign: 'center',
  },
  batteryMainDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  // Circular Battery Indicator
  circularBatteryContainer: {
    alignItems: 'center',
    marginRight: 20,
  },
  circularBattery: {
    width: 80,
    height: 80,
    position: 'relative',
  },
  circularBatteryBackground: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#f1f5f9',
    position: 'absolute',
  },
  circularBatteryFill: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 6,
    borderColor: '#3b82f6',
    borderTopColor: 'transparent',
    borderRightColor: 'transparent',
    position: 'absolute',
    transformOrigin: 'center',
  },
  circularBatteryCenter: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'absolute',
  },
  circularBatteryText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  batteryLabel: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 8,
    textAlign: 'center',
  },

  // Battery Info
  batteryInfoContainer: {
    flex: 1,
  },
  batteryInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  batteryInfoLabel: {
    fontSize: 13,
    color: '#64748b',
    flex: 1,
  },
  batteryInfoValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
    textAlign: 'right',
  },

  // Session Status Styles
  sessionStatusCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#10b981',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  sessionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  sessionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginLeft: 8,
    flex: 1,
  },
  sessionStatusBadge: {
    backgroundColor: '#dcfce7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  sessionStatusText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#166534',
  },
  sessionDetails: {
    gap: 8,
  },
  sessionDetailItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  sessionDetailLabel: {
    fontSize: 14,
    color: '#64748b',
  },
  sessionDetailValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1e293b',
  },

  statsCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  statsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1e293b',
    marginTop: 8,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#64748b',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 16,
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  quickActionCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    width: '48%',
    marginBottom: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  disabledAction: {
    backgroundColor: '#f1f5f9',
    opacity: 0.6,
  },
  quickActionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  disabledIcon: {
    backgroundColor: '#e2e8f0',
  },
  quickActionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
    textAlign: 'center',
    marginBottom: 4,
  },
  quickActionSubtitle: {
    fontSize: 12,
    color: '#64748b',
    textAlign: 'center',
  },
  disabledText: {
    color: '#9ca3af',
  },
  emptyState: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 32,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  emptyStateText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
  },

  // Modal Styles
  modalContainer: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    backgroundColor: '#ffffff',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
  },
  modalCloseButton: {
    padding: 4,
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  modalSection: {
    marginBottom: 24,
  },
  modalSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 12,
  },

  // Vehicle Selection
  vehicleSelector: {
    marginBottom: 8,
  },
  vehicleOption: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 12,
    marginRight: 12,
    alignItems: 'center',
    minWidth: 120,
    borderWidth: 2,
    borderColor: '#e2e8f0',
  },
  selectedVehicleOption: {
    borderColor: '#3b82f6',
    backgroundColor: '#eff6ff',
  },
  vehicleOptionImage: {
    width: 80,
    height: 50,
    marginBottom: 8,
  },
  vehicleOptionText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1e293b',
    textAlign: 'center',
    marginBottom: 4,
  },
  selectedVehicleOptionText: {
    color: '#3b82f6',
  },
  vehicleOptionBattery: {
    fontSize: 12,
    color: '#64748b',
    textAlign: 'center',
  },

  // Station Selection
  detectButton: {
    backgroundColor: '#3b82f6',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    gap: 8,
  },
  detectButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  selectedStationCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#10b981',
  },
  selectedStationInfo: {
    flex: 1,
    marginLeft: 12,
  },
  selectedStationName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 4,
  },
  selectedStationAddress: {
    fontSize: 14,
    color: '#64748b',
  },
  stationList: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
  },
  stationListTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#64748b',
    marginBottom: 12,
  },
  stationListItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  stationListInfo: {
    flex: 1,
    marginLeft: 12,
  },
  stationListName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1e293b',
    marginBottom: 2,
  },
  stationListAddress: {
    fontSize: 12,
    color: '#64748b',
  },

  // Modal Actions
  modalActions: {
    flexDirection: 'row',
    padding: 20,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    gap: 12,
  },
  modalCancelButton: {
    flex: 1,
    backgroundColor: '#f1f5f9',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalCancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#64748b',
  },
  modalCreateButton: {
    flex: 2,
    backgroundColor: '#10b981',
    padding: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  modalCreateButtonDisabled: {
    backgroundColor: '#9ca3af',
  },
  modalCreateButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
})
