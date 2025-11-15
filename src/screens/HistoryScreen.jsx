import React, { useState, useEffect } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  StyleSheet,
  Dimensions,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { chargingAPI, paymentAPI } from '../services/api.js'

const { width } = Dimensions.get('window')

export default function HistoryScreen() {
  const [activeTab, setActiveTab] = useState('all')
  const [sessions, setSessions] = useState([])
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      console.log('📊 Loading history data...')

      // Load sessions and payments concurrently
      const [sessionsResult, paymentsResult] = await Promise.all([
        chargingAPI.getUserSessions(),
        paymentAPI.getPaymentHistory(),
      ])

      if (sessionsResult.success) {
        setSessions(sessionsResult.data || [])
        console.log('✅ Sessions loaded:', sessionsResult.data?.length || 0)
      } else {
        console.log('⚠️ Failed to load sessions:', sessionsResult.error)
        setSessions([])
      }

      if (paymentsResult.success) {
        setPayments(paymentsResult.data || [])
        console.log('✅ Payments loaded:', paymentsResult.data?.length || 0)
      } else {
        console.log('⚠️ Failed to load payments:', paymentsResult.error)
        setPayments([])
      }
    } catch (error) {
      console.error('❌ Error loading history:', error)
      setSessions([])
      setPayments([])
    } finally {
      setLoading(false)
    }
  }

  const onRefresh = async () => {
    setRefreshing(true)
    await loadData()
    setRefreshing(false)
  }

  const formatDate = (dateString) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('vi-VN', {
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

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'completed':
      case 'success':
        return '#10b981'
      case 'inprogress':
      case 'active':
      case 'pending':
      case 'processing':
        return '#f59e0b'
      case 'failed':
      case 'cancelled':
        return '#ef4444'
      default:
        return '#64748b'
    }
  }

  const getStatusText = (status) => {
    switch (status?.toLowerCase()) {
      case 'completed':
        return 'Hoàn thành'
      case 'inprogress':
        return 'Đang sạc'
      case 'active':
        return 'Đang hoạt động'
      case 'pending':
        return 'Đang xử lý'
      case 'processing':
        return 'Đang xử lý'
      case 'success':
        return 'Thành công'
      case 'failed':
        return 'Thất bại'
      case 'cancelled':
        return 'Đã hủy'
      default:
        return status || 'Không xác định'
    }
  }

  const renderSessionItem = (session) => {
    const isActive =
      session.status === 'InProgress' || session.status === 'Active'

    return (
      <View key={`session-${session.id}`} style={styles.itemCard}>
        <View style={styles.itemHeader}>
          <View style={styles.itemTitleContainer}>
            <Ionicons name='flash' size={20} color='#3b82f6' />
            <Text style={styles.itemTitle}>Phiên sạc #{session.id}</Text>
          </View>
          <View
            style={[
              styles.statusBadge,
              { backgroundColor: getStatusColor(session.status) + '20' },
            ]}
          >
            <Text
              style={[
                styles.statusText,
                { color: getStatusColor(session.status) },
              ]}
            >
              {getStatusText(session.status)}
            </Text>
          </View>
        </View>

        <View style={styles.itemContent}>
          <View style={styles.infoRow}>
            <Ionicons name='calendar-outline' size={16} color='#64748b' />
            <Text style={styles.infoLabel}>Bắt đầu:</Text>
            <Text style={styles.infoValue}>
              {formatDate(session.startTime)}
            </Text>
          </View>

          {session.endTime && (
            <View style={styles.infoRow}>
              <Ionicons
                name='checkmark-circle-outline'
                size={16}
                color='#64748b'
              />
              <Text style={styles.infoLabel}>Kết thúc:</Text>
              <Text style={styles.infoValue}>
                {formatDate(session.endTime)}
              </Text>
            </View>
          )}

          <View style={styles.infoRow}>
            <Ionicons name='location-outline' size={16} color='#64748b' />
            <Text style={styles.infoLabel}>Trạm:</Text>
            <Text style={styles.infoValue}>Trạm #{session.stationId}</Text>
          </View>

          {session.socStart && (
            <View style={styles.infoRow}>
              <Ionicons
                name='battery-charging-outline'
                size={16}
                color='#64748b'
              />
              <Text style={styles.infoLabel}>Pin:</Text>
              <Text style={styles.infoValue}>
                {session.socStart}% →{' '}
                {session.socEnd || (isActive ? 'Đang sạc...' : 'N/A')}
              </Text>
            </View>
          )}

          {session.energyConsumed > 0 && (
            <View style={styles.infoRow}>
              <Ionicons name='speedometer-outline' size={16} color='#64748b' />
              <Text style={styles.infoLabel}>Năng lượng:</Text>
              <Text style={styles.infoValue}>
                {session.energyConsumed.toFixed(2)} kWh
              </Text>
            </View>
          )}

          {session.cost > 0 && (
            <View style={styles.costRow}>
              <Text style={styles.costLabel}>Chi phí:</Text>
              <Text style={styles.costValue}>
                {formatCurrency(session.cost)}
              </Text>
            </View>
          )}
        </View>
      </View>
    )
  }

  const renderPaymentItem = (payment) => {
    const isProcessing =
      payment.status &&
      ['pending', 'processing'].includes(payment.status.toLowerCase())

    return (
      <View key={`payment-${payment.id}`} style={styles.itemCard}>
        <View style={styles.itemHeader}>
          <View style={styles.itemTitleContainer}>
            <Ionicons name='card' size={20} color='#10b981' />
            <Text style={styles.itemTitle}>Thanh toán #{payment.id}</Text>
            {isProcessing && (
              <ActivityIndicator
                size='small'
                color='#f59e0b'
                style={{ marginLeft: 8 }}
              />
            )}
          </View>
          <View
            style={[
              styles.statusBadge,
              { backgroundColor: getStatusColor(payment.status) + '20' },
            ]}
          >
            <Text
              style={[
                styles.statusText,
                { color: getStatusColor(payment.status) },
              ]}
            >
              {getStatusText(payment.status)}
            </Text>
          </View>
        </View>

        <View style={styles.itemContent}>
          <View style={styles.infoRow}>
            <Ionicons name='calendar-outline' size={16} color='#64748b' />
            <Text style={styles.infoLabel}>Ngày:</Text>
            <Text style={styles.infoValue}>
              {formatDate(payment.createdAt)}
            </Text>
          </View>

          <View style={styles.infoRow}>
            <Ionicons name='receipt-outline' size={16} color='#64748b' />
            <Text style={styles.infoLabel}>Mã GD:</Text>
            <Text style={styles.infoValue}>{payment.transactionId}</Text>
          </View>

          <View style={styles.infoRow}>
            <Ionicons name='card-outline' size={16} color='#64748b' />
            <Text style={styles.infoLabel}>Phương thức:</Text>
            <Text style={styles.infoValue}>
              {payment.paymentMethod || 'N/A'}
            </Text>
          </View>

          {payment.sessionId && (
            <View style={styles.infoRow}>
              <Ionicons name='flash-outline' size={16} color='#64748b' />
              <Text style={styles.infoLabel}>Phiên sạc:</Text>
              <Text style={styles.infoValue}>#{payment.sessionId}</Text>
            </View>
          )}

          {payment.description && (
            <View style={styles.infoRow}>
              <Ionicons
                name='document-text-outline'
                size={16}
                color='#64748b'
              />
              <Text style={styles.infoLabel}>Mô tả:</Text>
              <Text style={styles.infoValue}>{payment.description}</Text>
            </View>
          )}

          <View style={styles.costRow}>
            <Text style={styles.costLabel}>Số tiền:</Text>
            <Text style={styles.costValue}>
              {formatCurrency(payment.amount || payment.totalAmount || 0)}
            </Text>
          </View>
        </View>
      </View>
    )
  }

  const getFilteredData = () => {
    switch (activeTab) {
      case 'sessions':
        return sessions
      case 'payments':
        return payments
      case 'all':
      default:
        // Combine and sort by date
        const allItems = [
          ...sessions.map((s) => ({
            ...s,
            type: 'session',
            date: s.startTime,
          })),
          ...payments.map((p) => ({
            ...p,
            type: 'payment',
            date: p.createdAt,
          })),
        ].sort((a, b) => new Date(b.date) - new Date(a.date))
        return allItems
    }
  }

  const tabs = [
    { id: 'all', name: 'Tất cả', icon: 'list' },
    { id: 'sessions', name: 'Phiên sạc', icon: 'flash' },
    { id: 'payments', name: 'Thanh toán', icon: 'card' },
  ]

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Lịch sử</Text>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size='large' color='#3b82f6' />
          <Text style={styles.loadingText}>Đang tải lịch sử...</Text>
        </View>
      </SafeAreaView>
    )
  }

  const filteredData = getFilteredData()

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <Text style={styles.title}>Lịch sử</Text>
          {payments.some(
            (p) =>
              p.status &&
              ['pending', 'processing'].includes(p.status.toLowerCase())
          ) && (
            <View style={styles.pendingIndicator}>
              <View style={styles.pendingDot} />
              <Text style={styles.pendingText}>
                {
                  payments.filter(
                    (p) =>
                      p.status &&
                      ['pending', 'processing'].includes(p.status.toLowerCase())
                  ).length
                }{' '}
                đang xử lý
              </Text>
            </View>
          )}
        </View>
        <TouchableOpacity
          onPress={() => !refreshing && loadData()}
          style={styles.refreshButton}
          disabled={refreshing}
        >
          <Ionicons
            name='refresh'
            size={24}
            color={refreshing ? '#9ca3af' : '#3b82f6'}
          />
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabContainer}>
        {tabs.map((tab) => (
          <TouchableOpacity
            key={tab.id}
            style={[styles.tab, activeTab === tab.id && styles.activeTab]}
            onPress={() => setActiveTab(tab.id)}
          >
            <Ionicons
              name={tab.icon}
              size={20}
              color={activeTab === tab.id ? '#3b82f6' : '#64748b'}
            />
            <Text
              style={[
                styles.tabText,
                activeTab === tab.id && styles.activeTabText,
              ]}
            >
              {tab.name}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Content */}
      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {filteredData.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name='document-outline' size={64} color='#cbd5e1' />
            <Text style={styles.emptyTitle}>Chưa có dữ liệu</Text>
            <Text style={styles.emptySubtitle}>
              {activeTab === 'sessions' && 'Bạn chưa có phiên sạc nào'}
              {activeTab === 'payments' &&
                'Bạn chưa có giao dịch thanh toán nào'}
              {activeTab === 'all' && 'Chưa có lịch sử hoạt động nào'}
            </Text>
          </View>
        ) : (
          <View style={styles.listContainer}>
            {filteredData.map((item) => {
              if (activeTab === 'all') {
                return item.type === 'session'
                  ? renderSessionItem(item)
                  : renderPaymentItem(item)
              } else if (activeTab === 'sessions') {
                return renderSessionItem(item)
              } else {
                return renderPaymentItem(item)
              }
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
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
    backgroundColor: '#ffffff',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  titleContainer: {
    flex: 1,
  },
  pendingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 6,
  },
  pendingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#f59e0b',
  },
  pendingText: {
    fontSize: 12,
    color: '#f59e0b',
    fontWeight: '500',
  },
  refreshButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  loadingText: {
    fontSize: 16,
    color: '#64748b',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginHorizontal: 4,
    borderRadius: 8,
    gap: 6,
  },
  activeTab: {
    backgroundColor: '#eff6ff',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#64748b',
  },
  activeTabText: {
    color: '#3b82f6',
    fontWeight: '600',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  listContainer: {
    gap: 16,
    paddingBottom: 100, // Extra space for bottom navigation
  },
  itemCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  itemTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  itemContent: {
    gap: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoLabel: {
    fontSize: 14,
    color: '#64748b',
    minWidth: 70,
  },
  infoValue: {
    fontSize: 14,
    color: '#1e293b',
    fontWeight: '500',
    flex: 1,
  },
  costRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  costLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
  },
  costValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#10b981',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 20,
  },
})
