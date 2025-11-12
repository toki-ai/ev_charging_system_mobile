import React, { useState, useEffect } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  Image,
  Dimensions,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { useAuth } from '../context/AuthContext.jsx'
import { useVehicles } from '../context/VehicleContext.jsx'
import { chargingAPI } from '../services/api.js'

export default function HomeScreen({ navigation }) {
  const { user, logout } = useAuth()
  const { getActiveVehicle } = useVehicles()
  const [currentSession, setCurrentSession] = useState(null)

  // Get active vehicle data
  const activeVehicle = getActiveVehicle()
  const batteryLevel = activeVehicle?.batteryLevel || 85
  const carImage = activeVehicle?.image || ''

  useEffect(() => {
    // Check for current charging session with timeout
    checkCurrentSession()
  }, [])

  const checkCurrentSession = async () => {
    try {
      console.log('🔍 Checking for current sessions...')
      const result = await chargingAPI.getUserSessions()

      if (result.success && result.data) {
        // Find active session
        const activeSession = result.data.find(
          (session) =>
            session.status === 'Active' || session.status === 'InProgress'
        )
        setCurrentSession(activeSession)
        console.log(
          '✅ Session check completed, active session:',
          !!activeSession
        )
      } else {
        console.log('⚠️ No sessions found or API error')
        setCurrentSession(null)
      }
    } catch (error) {
      console.error('❌ Error checking current session:', error)
      // Don't show error to user, just continue without session data
      setCurrentSession(null)
    }
  }

  const handleStartSession = () => {
    navigation.navigate('CarSelection', {
      onSessionCreated: (sessionData) => {
        setCurrentSession(sessionData)
      },
    })
  }

  const handleStopSession = () => {
    if (!currentSession) return

    navigation.navigate('Payment', {
      sessionData: currentSession,
      onPaymentComplete: (paymentData) => {
        setCurrentSession(null)
        checkCurrentSession() // Refresh session status
      },
    })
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
      subtitle: 'Tạo phiên sạc mới',
      icon: 'flash',
      color: '#10b981',
      onPress: handleStartSession,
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
          <View style={styles.carImageContainer}>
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
          </View>

          {/* Battery Status */}
          <View style={styles.batteryContainer}>
            <View style={styles.batteryHeader}>
              <Ionicons name='battery-charging' size={20} color='#10b981' />
              <Text style={styles.batteryTitle}>
                {activeVehicle ? activeVehicle.name : 'Xe của tôi'}
              </Text>
            </View>

            <View style={styles.batteryDisplay}>
              <View style={styles.batteryBar}>
                <View
                  style={[styles.batteryFill, { width: `${batteryLevel}%` }]}
                />
              </View>
              <Text style={styles.batteryPercentage}>{batteryLevel}%</Text>
            </View>

            <View style={styles.carDetails}>
              <Text style={styles.batterySubtitle}>
                Phạm vi: ~{Math.round(batteryLevel * 4.5)}km
              </Text>
              {activeVehicle && (
                <Text style={styles.licensePlate}>
                  {activeVehicle.licensePlate}
                </Text>
              )}
            </View>
          </View>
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

        {/* Stats Card */}
        <View style={styles.statsCard}>
          <Text style={styles.statsTitle}>Thống kê hôm nay</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <Ionicons name='flash' size={20} color='#3b82f6' />
              <Text style={styles.statValue}>0</Text>
              <Text style={styles.statLabel}>Phiên sạc</Text>
            </View>
            <View style={styles.statItem}>
              <Ionicons name='time' size={20} color='#10b981' />
              <Text style={styles.statValue}>0h</Text>
              <Text style={styles.statLabel}>Thời gian</Text>
            </View>
            <View style={styles.statItem}>
              <Ionicons name='card' size={20} color='#f59e0b' />
              <Text style={styles.statValue}>0₫</Text>
              <Text style={styles.statLabel}>Chi phí</Text>
            </View>
          </View>
        </View>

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

        {/* Recent Activity */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Hoạt động gần đây</Text>
          <View style={styles.emptyState}>
            <Ionicons
              name='battery-charging-outline'
              size={48}
              color='#d1d5db'
            />
            <Text style={styles.emptyStateText}>Chưa có hoạt động nào</Text>
            <Text style={styles.emptyStateSubtext}>
              Bắt đầu sạc xe để xem lịch sử tại đây
            </Text>
          </View>
        </View>
      </ScrollView>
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
    paddingBottom: 32,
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
  batteryContainer: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 16,
  },
  batteryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  batteryTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginLeft: 8,
  },
  batteryDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  batteryBar: {
    flex: 1,
    height: 8,
    backgroundColor: '#e2e8f0',
    borderRadius: 4,
    marginRight: 12,
    overflow: 'hidden',
  },
  batteryFill: {
    height: '100%',
    backgroundColor: '#10b981',
    borderRadius: 4,
  },
  batteryPercentage: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#10b981',
    minWidth: 45,
  },
  batterySubtitle: {
    fontSize: 12,
    color: '#64748b',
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
})
