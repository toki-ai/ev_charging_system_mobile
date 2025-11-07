import React, { useState, useEffect } from 'react'
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  RefreshControl,
  TouchableOpacity,
  Alert,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'

export default function HistoryScreen() {
  const [chargingSessions, setChargingSessions] = useState([])
  const [loading, setLoading] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    loadChargingHistory()
  }, [])

  const loadChargingHistory = async () => {
    setLoading(true)
    try {
      // TODO: Replace with actual API call
      // Simulate API call with dummy data
      setTimeout(() => {
        const dummyData = [
          {
            id: '1',
            stationName: 'Trạm sạc Vincom',
            address: '191 Bà Triệu, Hai Bà Trưng, Hà Nội',
            startTime: '2024-11-07T08:30:00Z',
            endTime: '2024-11-07T09:15:00Z',
            energyConsumed: 25.5,
            cost: 127500,
            status: 'completed',
          },
          {
            id: '2',
            stationName: 'Trạm sạc AEON Mall',
            address: 'Số 27 Cổ Linh, Long Biên, Hà Nội',
            startTime: '2024-11-06T14:20:00Z',
            endTime: '2024-11-06T15:30:00Z',
            energyConsumed: 32.8,
            cost: 164000,
            status: 'completed',
          },
          {
            id: '3',
            stationName: 'Trạm sạc Times City',
            address: '458 Minh Khai, Hai Bà Trưng, Hà Nội',
            startTime: '2024-11-05T16:45:00Z',
            endTime: '2024-11-05T17:50:00Z',
            energyConsumed: 28.2,
            cost: 141000,
            status: 'completed',
          },
        ]
        setChargingSessions(dummyData)
        setLoading(false)
      }, 1000)
    } catch (error) {
      console.error('Error loading charging history:', error)
      Alert.alert('Lỗi', 'Không thể tải lịch sử sạc')
      setLoading(false)
    }
  }

  const onRefresh = async () => {
    setRefreshing(true)
    await loadChargingHistory()
    setRefreshing(false)
  }

  const formatDateTime = (dateString) => {
    const date = new Date(dateString)
    return date.toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(amount)
  }

  const calculateDuration = (startTime, endTime) => {
    const start = new Date(startTime)
    const end = new Date(endTime)
    const duration = Math.round((end - start) / (1000 * 60)) // in minutes
    const hours = Math.floor(duration / 60)
    const minutes = duration % 60
    return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed':
        return '#10b981'
      case 'failed':
        return '#ef4444'
      case 'cancelled':
        return '#f59e0b'
      default:
        return '#6b7280'
    }
  }

  const getStatusText = (status) => {
    switch (status) {
      case 'completed':
        return 'Hoàn thành'
      case 'failed':
        return 'Thất bại'
      case 'cancelled':
        return 'Đã hủy'
      default:
        return 'Không xác định'
    }
  }

  const renderSessionItem = ({ item }) => (
    <View style={styles.sessionCard}>
      <View style={styles.sessionHeader}>
        <Text style={styles.stationName}>{item.stationName}</Text>
        <View
          style={[
            styles.statusBadge,
            { backgroundColor: getStatusColor(item.status) + '20' },
          ]}
        >
          <Text
            style={[styles.statusText, { color: getStatusColor(item.status) }]}
          >
            {getStatusText(item.status)}
          </Text>
        </View>
      </View>

      <Text style={styles.address} numberOfLines={2}>
        {item.address}
      </Text>

      <View style={styles.sessionDetails}>
        <View style={styles.detailRow}>
          <Ionicons name='time-outline' size={16} color='#64748b' />
          <Text style={styles.detailText}>
            {formatDateTime(item.startTime)} - {formatDateTime(item.endTime)}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Ionicons name='hourglass-outline' size={16} color='#64748b' />
          <Text style={styles.detailText}>
            Thời gian: {calculateDuration(item.startTime, item.endTime)}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Ionicons name='flash-outline' size={16} color='#64748b' />
          <Text style={styles.detailText}>
            Năng lượng: {item.energyConsumed} kWh
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Ionicons name='card-outline' size={16} color='#64748b' />
          <Text style={styles.detailText}>
            Chi phí: {formatCurrency(item.cost)}
          </Text>
        </View>
      </View>
    </View>
  )

  if (loading && !refreshing) {
    return (
      <View style={styles.centerContainer}>
        <Text>Đang tải lịch sử sạc...</Text>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Lịch sử sạc</Text>
      </View>

      {chargingSessions.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name='time-outline' size={64} color='#d1d5db' />
          <Text style={styles.emptyText}>Chưa có lịch sử sạc</Text>
          <Text style={styles.emptySubtext}>
            Các phiên sạc của bạn sẽ được hiển thị ở đây
          </Text>
        </View>
      ) : (
        <FlatList
          data={chargingSessions}
          renderItem={renderSessionItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContainer}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    backgroundColor: '#ffffff',
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  listContainer: {
    padding: 16,
  },
  sessionCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  sessionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  stationName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  address: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 12,
  },
  sessionDetails: {
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailText: {
    fontSize: 14,
    color: '#374151',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    marginTop: 8,
  },
})
