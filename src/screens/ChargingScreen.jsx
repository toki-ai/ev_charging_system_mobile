import React, { useState, useEffect } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'

export default function ChargingScreen({ route, navigation }) {
  const { stationId } = route.params || {}
  const [chargingData, setChargingData] = useState({
    currentPower: 0,
    energyConsumed: 0,
    sessionTime: 0,
    estimatedCost: 0,
    batteryLevel: 45, // Starting battery level
    isCharging: false,
  })
  const [sessionStarted, setSessionStarted] = useState(false)
  const [timer, setTimer] = useState(null)

  useEffect(() => {
    return () => {
      if (timer) {
        clearInterval(timer)
      }
    }
  }, [timer])

  const startCharging = () => {
    setSessionStarted(true)
    setChargingData((prev) => ({ ...prev, isCharging: true }))

    // Simulate charging data updates
    const interval = setInterval(() => {
      setChargingData((prev) => ({
        ...prev,
        currentPower: 25 + Math.random() * 10, // 25-35 kW
        energyConsumed: prev.energyConsumed + 0.5,
        sessionTime: prev.sessionTime + 1,
        estimatedCost: (prev.energyConsumed + 0.5) * 5000, // 5000 VND per kWh
        batteryLevel: Math.min(100, prev.batteryLevel + 0.2),
      }))
    }, 1000)

    setTimer(interval)
  }

  const stopCharging = () => {
    Alert.alert('Dừng sạc', 'Bạn có chắc chắn muốn dừng phiên sạc?', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Dừng',
        style: 'destructive',
        onPress: () => {
          if (timer) {
            clearInterval(timer)
            setTimer(null)
          }
          setChargingData((prev) => ({ ...prev, isCharging: false }))

          // Navigate to payment screen
          navigation.navigate('Payment', {
            sessionData: chargingData,
            stationId,
          })
        },
      },
    ])
  }

  const formatTime = (seconds) => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs
        .toString()
        .padStart(2, '0')}`
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`
  }

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(amount)
  }

  const getBatteryColor = (level) => {
    if (level >= 80) return '#10b981'
    if (level >= 50) return '#f59e0b'
    if (level >= 20) return '#ef4444'
    return '#dc2626'
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name='arrow-back' size={24} color='#374151' />
        </TouchableOpacity>
        <Text style={styles.title}>Đang sạc</Text>
        <View style={styles.placeholder} />
      </View>

      <View style={styles.content}>
        {/* Battery Level Display */}
        <View style={styles.batteryContainer}>
          <View style={styles.batteryWrapper}>
            <View style={styles.batteryOutline}>
              <View
                style={[
                  styles.batteryFill,
                  {
                    width: `${chargingData.batteryLevel}%`,
                    backgroundColor: getBatteryColor(chargingData.batteryLevel),
                  },
                ]}
              />
              <View style={styles.batteryTip} />
            </View>
            <Text style={styles.batteryPercentage}>
              {Math.round(chargingData.batteryLevel)}%
            </Text>
          </View>
        </View>

        {/* Charging Status */}
        <View style={styles.statusContainer}>
          {chargingData.isCharging ? (
            <View style={styles.chargingIndicator}>
              <ActivityIndicator size='large' color='#10b981' />
              <Text style={styles.statusText}>Đang sạc...</Text>
            </View>
          ) : (
            <Text style={styles.statusText}>
              {sessionStarted ? 'Đã dừng sạc' : 'Sẵn sàng sạc'}
            </Text>
          )}
        </View>

        {/* Charging Data */}
        <View style={styles.dataContainer}>
          <View style={styles.dataCard}>
            <Ionicons name='flash' size={24} color='#3b82f6' />
            <Text style={styles.dataLabel}>Công suất hiện tại</Text>
            <Text style={styles.dataValue}>
              {chargingData.currentPower.toFixed(1)} kW
            </Text>
          </View>

          <View style={styles.dataCard}>
            <Ionicons name='battery-charging' size={24} color='#10b981' />
            <Text style={styles.dataLabel}>Năng lượng đã sạc</Text>
            <Text style={styles.dataValue}>
              {chargingData.energyConsumed.toFixed(1)} kWh
            </Text>
          </View>

          <View style={styles.dataCard}>
            <Ionicons name='time' size={24} color='#f59e0b' />
            <Text style={styles.dataLabel}>Thời gian sạc</Text>
            <Text style={styles.dataValue}>
              {formatTime(chargingData.sessionTime)}
            </Text>
          </View>

          <View style={styles.dataCard}>
            <Ionicons name='card' size={24} color='#ef4444' />
            <Text style={styles.dataLabel}>Chi phí ước tính</Text>
            <Text style={styles.dataValue}>
              {formatCurrency(chargingData.estimatedCost)}
            </Text>
          </View>
        </View>

        {/* Control Button */}
        <View style={styles.controlContainer}>
          {!sessionStarted ? (
            <TouchableOpacity
              style={styles.startButton}
              onPress={startCharging}
            >
              <Ionicons name='play' size={24} color='#ffffff' />
              <Text style={styles.buttonText}>Bắt đầu sạc</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[
                styles.stopButton,
                !chargingData.isCharging && styles.disabledButton,
              ]}
              onPress={stopCharging}
              disabled={!chargingData.isCharging}
            >
              <Ionicons name='stop' size={24} color='#ffffff' />
              <Text style={styles.buttonText}>Dừng sạc</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 16,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  backButton: {
    padding: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  batteryContainer: {
    alignItems: 'center',
    marginBottom: 32,
  },
  batteryWrapper: {
    alignItems: 'center',
  },
  batteryOutline: {
    width: 200,
    height: 100,
    borderWidth: 3,
    borderColor: '#d1d5db',
    borderRadius: 12,
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: '#f3f4f6',
  },
  batteryFill: {
    height: '100%',
    borderRadius: 8,
    transition: 'width 0.3s ease',
  },
  batteryTip: {
    position: 'absolute',
    right: -8,
    top: '35%',
    width: 8,
    height: '30%',
    backgroundColor: '#d1d5db',
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
  },
  batteryPercentage: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1e293b',
    marginTop: 16,
  },
  statusContainer: {
    alignItems: 'center',
    marginBottom: 32,
  },
  chargingIndicator: {
    alignItems: 'center',
    gap: 12,
  },
  statusText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
  },
  dataContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 32,
  },
  dataCard: {
    width: '48%',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  dataLabel: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 8,
    textAlign: 'center',
  },
  dataValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1e293b',
    marginTop: 4,
  },
  controlContainer: {
    marginTop: 'auto',
  },
  startButton: {
    backgroundColor: '#10b981',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 8,
  },
  stopButton: {
    backgroundColor: '#ef4444',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 8,
  },
  disabledButton: {
    opacity: 0.5,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
})
