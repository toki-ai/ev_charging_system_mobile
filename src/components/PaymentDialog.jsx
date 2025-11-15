import React, { useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  ScrollView,
  SafeAreaView,
  StyleSheet,
  TextInput,
  ActivityIndicator,
  Alert,
  Dimensions,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'

const { width } = Dimensions.get('window')

export default function PaymentDialog({
  visible,
  onClose,
  onPaymentSuccess,
  amount,
  sessionData,
  paymentPurpose = 'session', // 'session' or 'subscription'
  customerInfo = null,
}) {
  const [selectedMethod, setSelectedMethod] = useState('')
  const [showPaymentForm, setShowPaymentForm] = useState(false)
  const [loading, setLoading] = useState(false)
  const [paymentError, setPaymentError] = useState('')
  const [formData, setFormData] = useState({
    // Card payment
    cardNumber: '',
    expiryDate: '',
    cvv: '',
    cardHolderName: '',
    pin: '',

    // E-wallet
    phoneNumber: '',
    otp: '',
  })

  // Valid test data for payments
  const validTestData = {
    cards: [
      {
        number: '1234567890123456',
        cvv: '123',
        name: 'NGUYEN VAN A',
        pin: '123456',
      },
      {
        number: '4111111111111111',
        cvv: '456',
        name: 'TRAN THI B',
        pin: '654321',
      },
      {
        number: '5555555555554444',
        cvv: '789',
        name: 'LE VAN C',
        pin: '111111',
      },
    ],
    wallets: [
      { phone: '0901234567', otp: '123456' },
      { phone: '0987654321', otp: '654321' },
      { phone: '0912345678', otp: '111111' },
    ],
  }

  const validatePaymentData = () => {
    setPaymentError('')

    if (selectedMethod === 'card') {
      const cardNumber = formData.cardNumber.replace(/\s/g, '')

      const isValidCard = validTestData.cards.some(
        (card) =>
          card.number === cardNumber &&
          card.cvv === formData.cvv &&
          card.name.toUpperCase() === formData.cardHolderName.toUpperCase() &&
          card.pin === formData.pin
      )

      if (!isValidCard) {
        setPaymentError(
          '❌ Thông tin thẻ không hợp lệ. Vui lòng kiểm tra lại dữ liệu test.'
        )
        return false
      }
    }

    if (selectedMethod === 'momo' || selectedMethod === 'zalopay') {
      const isValidWallet = validTestData.wallets.some(
        (wallet) =>
          wallet.phone === formData.phoneNumber && wallet.otp === formData.otp
      )

      if (!isValidWallet) {
        setPaymentError(
          '❌ Số điện thoại hoặc OTP không hợp lệ. Vui lòng kiểm tra lại dữ liệu test.'
        )
        return false
      }
    }

    return true
  }

  const paymentMethods = [
    {
      id: 'cash',
      name: 'Tiền mặt',
      icon: 'cash-outline',
      description: 'Thanh toán trực tiếp bằng tiền mặt',
    },
    {
      id: 'card',
      name: 'Thẻ tín dụng/ghi nợ',
      icon: 'card-outline',
      description: 'Thanh toán bằng thẻ Visa, MasterCard',
    },
    {
      id: 'momo',
      name: 'MoMo',
      icon: 'wallet-outline',
      description: 'Thanh toán qua ví MoMo',
    },
    {
      id: 'zalopay',
      name: 'ZaloPay',
      icon: 'phone-portrait-outline',
      description: 'Thanh toán qua ví ZaloPay',
    },
  ]

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(amount)
  }

  const createPaymentData = (method, transactionId) => {
    // Map payment methods to appropriate gateways
    const getPaymentGateway = (method) => {
      switch (method) {
        case 'card':
          return 'Stripe'
        case 'momo':
          return 'Momo'
        case 'zalopay':
          return 'ZaloPay'
        case 'cash':
        default:
          return 'VNPay' // Default gateway for cash payments
      }
    }

    const getPaymentMethodId = (method, userId) => {
      // Map payment methods to existing PaymentMethod IDs
      switch (method) {
        case 'card':
          return userId === 'driver-001' ? '1' : '3'
        case 'momo':
        case 'zalopay':
          return '2'
        case 'cash':
        default:
          return null
      }
    }

    const basePaymentData = {
      method,
      amount,
      status: 'Completed',
      transactionId,
      gateway: getPaymentGateway(method),
      paymentMethodId: getPaymentMethodId(method, sessionData?.userId),
    }

    let paymentData
    if (paymentPurpose === 'session' && sessionData) {
      paymentData = {
        ...basePaymentData,
        sessionId: sessionData.id.toString(),
        userId: sessionData.userId,
        description: `Thanh toán phiên sạc #${sessionData.id}`,
        paymentType: 'ChargingSession',
      }
    } else {
      paymentData = {
        ...basePaymentData,
        sessionId: customerInfo?.userId?.toString() || null,
        userId: customerInfo?.userId,
        description: `Upgrade subscription from ${customerInfo?.currentType} to ${customerInfo?.newType}`,
        paymentType: 'SubscriptionUpgrade',
      }
    }

    return paymentData
  }

  const handleMethodSelect = (methodId) => {
    setSelectedMethod(methodId)
    if (methodId === 'cash') {
      handleCashPayment()
    } else {
      setShowPaymentForm(true)
    }
  }

  const handleCashPayment = async () => {
    setLoading(true)
    setTimeout(() => {
      setLoading(false)

      const transactionId = `CASH_${Date.now()}_${Math.random()
        .toString(36)
        .substring(2, 9)
        .toUpperCase()}`

      const paymentData = createPaymentData('cash', transactionId)

      console.log('💰 Cash payment submitted for processing')
      console.log('Calling onPaymentSuccess with:', paymentData)

      onPaymentSuccess(paymentData)

      Alert.alert(
        '✅ Thanh toán đã được ghi nhận!',
        `Số tiền: ${formatCurrency(
          amount
        )}\nPhương thức: Tiền mặt\nTrạng thái: Hoàn thành`,
        [{ text: 'OK' }]
      )

      handleClose()
    }, 1000)
  }

  const handleFormSubmit = async () => {
    setPaymentError('')

    console.log('=== PaymentDialog: Form submitted ===')
    console.log('Selected method:', selectedMethod)
    console.log('Amount:', amount)
    console.log('Form data:', formData)

    if (!validatePaymentData()) {
      console.log('Payment validation failed')
      return
    }

    console.log('Payment validation passed, processing...')
    setLoading(true)

    setTimeout(() => {
      setLoading(false)
      const methodName = paymentMethods.find(
        (m) => m.id === selectedMethod
      )?.name

      const transactionId = `TXN_${Date.now()}_${Math.random()
        .toString(36)
        .substring(2, 9)
        .toUpperCase()}`

      const paymentData = createPaymentData(selectedMethod, transactionId)

      console.log('💳 Payment submitted for processing with valid data')
      console.log('Calling onPaymentSuccess with:', paymentData)

      onPaymentSuccess(paymentData)

      Alert.alert(
        '✅ Thanh toán đã được ghi nhận!',
        `Số tiền: ${formatCurrency(
          amount
        )}\nPhương thức: ${methodName}\nTrạng thái: Hoàn thành`,
        [{ text: 'OK' }]
      )

      handleClose()
    }, 1500)
  }

  const handleClose = () => {
    setSelectedMethod('')
    setShowPaymentForm(false)
    setPaymentError('')
    setFormData({
      cardNumber: '',
      expiryDate: '',
      cvv: '',
      cardHolderName: '',
      pin: '',
      phoneNumber: '',
      otp: '',
    })
    onClose()
  }

  const renderPaymentForm = () => {
    if (selectedMethod === 'card') {
      return (
        <View style={styles.formContainer}>
          <Text style={styles.formTitle}>Thông tin thẻ</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Số thẻ</Text>
            <TextInput
              style={styles.input}
              value={formData.cardNumber}
              onChangeText={(text) =>
                setFormData({ ...formData, cardNumber: text })
              }
              placeholder='1234 5678 9012 3456'
              keyboardType='numeric'
              maxLength={19}
            />
          </View>

          <View style={styles.inputRow}>
            <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
              <Text style={styles.inputLabel}>MM/YY</Text>
              <TextInput
                style={styles.input}
                value={formData.expiryDate}
                onChangeText={(text) =>
                  setFormData({ ...formData, expiryDate: text })
                }
                placeholder='12/25'
                maxLength={5}
              />
            </View>

            <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
              <Text style={styles.inputLabel}>CVV</Text>
              <TextInput
                style={styles.input}
                value={formData.cvv}
                onChangeText={(text) => setFormData({ ...formData, cvv: text })}
                placeholder='123'
                keyboardType='numeric'
                maxLength={4}
                secureTextEntry
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Tên chủ thẻ</Text>
            <TextInput
              style={styles.input}
              value={formData.cardHolderName}
              onChangeText={(text) =>
                setFormData({ ...formData, cardHolderName: text })
              }
              placeholder='NGUYEN VAN A'
              autoCapitalize='characters'
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>PIN</Text>
            <TextInput
              style={styles.input}
              value={formData.pin}
              onChangeText={(text) => setFormData({ ...formData, pin: text })}
              placeholder='123456'
              keyboardType='numeric'
              maxLength={6}
              secureTextEntry
            />
          </View>

          <TouchableOpacity
            style={[
              styles.submitButton,
              loading && styles.submitButtonDisabled,
            ]}
            onPress={handleFormSubmit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator size='small' color='#ffffff' />
            ) : (
              <Text style={styles.submitButtonText}>Thanh toán</Text>
            )}
          </TouchableOpacity>
        </View>
      )
    }

    if (selectedMethod === 'momo' || selectedMethod === 'zalopay') {
      return (
        <View style={styles.formContainer}>
          <Text style={styles.formTitle}>
            Thông tin {selectedMethod === 'momo' ? 'MoMo' : 'ZaloPay'}
          </Text>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Số điện thoại</Text>
            <TextInput
              style={styles.input}
              value={formData.phoneNumber}
              onChangeText={(text) =>
                setFormData({ ...formData, phoneNumber: text })
              }
              placeholder='0901234567'
              keyboardType='phone-pad'
              maxLength={10}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Mã OTP</Text>
            <TextInput
              style={styles.input}
              value={formData.otp}
              onChangeText={(text) => setFormData({ ...formData, otp: text })}
              placeholder='123456'
              keyboardType='numeric'
              maxLength={6}
              secureTextEntry
            />
          </View>

          <TouchableOpacity
            style={[
              styles.submitButton,
              loading && styles.submitButtonDisabled,
            ]}
            onPress={handleFormSubmit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator size='small' color='#ffffff' />
            ) : (
              <Text style={styles.submitButtonText}>Thanh toán</Text>
            )}
          </TouchableOpacity>
        </View>
      )
    }

    return null
  }

  return (
    <Modal
      visible={visible}
      animationType='slide'
      presentationStyle='pageSheet'
      onRequestClose={handleClose}
    >
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>
            {paymentPurpose === 'session'
              ? 'Thanh toán phiên sạc'
              : 'Thanh toán nâng cấp'}
          </Text>
          <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
            <Ionicons name='close' size={24} color='#64748b' />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content}>
          {/* Payment Summary */}
          <View style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>Thông tin thanh toán</Text>
            <View style={styles.summaryContent}>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Phiên sạc:</Text>
                <Text style={styles.summaryValue}>
                  #{sessionData?.id || 'N/A'}
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Gateway:</Text>
                <Text style={styles.summaryValue}>
                  {sessionData && createPaymentData('cash', 'temp').gateway}
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Payment Method:</Text>
                <Text style={styles.summaryValue}>
                  {(sessionData &&
                    createPaymentData('cash', 'temp').paymentMethodId) ||
                    'Cash (No Method)'}
                </Text>
              </View>
              <View style={[styles.summaryRow, styles.totalRow]}>
                <Text style={styles.totalLabel}>Số tiền:</Text>
                <Text style={styles.totalValue}>{formatCurrency(amount)}</Text>
              </View>
            </View>
          </View>

          {!showPaymentForm ? (
            /* Payment Method Selection */
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>
                Chọn phương thức thanh toán
              </Text>

              {/* Test Data Info */}
              <View style={styles.testDataInfo}>
                <Text style={styles.testDataTitle}>
                  🧪 Dữ liệu test (Sandbox)
                </Text>
                <Text style={styles.testDataItem}>
                  <Text style={styles.bold}>Thẻ hợp lệ:</Text> 1234567890123456,
                  CVV: 123, PIN: 123456
                </Text>
                <Text style={styles.testDataItem}>
                  <Text style={styles.bold}>Ví điện tử:</Text> 0901234567, OTP:
                  123456
                </Text>
                <Text style={styles.testDataNote}>
                  Nhập sai thông tin sẽ hiển thị lỗi thanh toán
                </Text>
              </View>

              <View style={styles.methodsContainer}>
                {paymentMethods.map((method) => (
                  <TouchableOpacity
                    key={method.id}
                    style={[
                      styles.methodCard,
                      loading && styles.methodCardDisabled,
                    ]}
                    onPress={() => handleMethodSelect(method.id)}
                    disabled={loading}
                  >
                    <Ionicons
                      name={method.icon}
                      size={24}
                      color='#64748b'
                      style={styles.methodIcon}
                    />
                    <View style={styles.methodInfo}>
                      <Text style={styles.methodName}>{method.name}</Text>
                      <Text style={styles.methodDescription}>
                        {method.description}
                      </Text>
                    </View>
                    <Ionicons
                      name='chevron-forward'
                      size={20}
                      color='#64748b'
                    />
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ) : (
            /* Payment Form */
            <View style={styles.section}>
              <TouchableOpacity
                onPress={() => setShowPaymentForm(false)}
                style={styles.backButton}
              >
                <Ionicons name='arrow-back' size={20} color='#3b82f6' />
                <Text style={styles.backButtonText}>
                  Quay lại chọn phương thức khác
                </Text>
              </TouchableOpacity>

              {paymentError ? (
                <View style={styles.errorContainer}>
                  <Text style={styles.errorText}>{paymentError}</Text>
                </View>
              ) : null}

              {renderPaymentForm()}
            </View>
          )}

          {loading && selectedMethod === 'cash' && (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size='large' color='#3b82f6' />
              <Text style={styles.loadingText}>
                Đang hoàn tất thanh toán tiền mặt...
              </Text>
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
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
    padding: 20,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
  },
  closeButton: {
    padding: 4,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  summaryCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 12,
  },
  summaryContent: {
    gap: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 14,
    color: '#64748b',
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1e293b',
  },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    paddingTop: 12,
    marginTop: 8,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
  },
  totalValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#3b82f6',
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 16,
  },
  testDataInfo: {
    backgroundColor: '#eff6ff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  testDataTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e40af',
    marginBottom: 8,
  },
  testDataItem: {
    fontSize: 12,
    color: '#1e40af',
    marginBottom: 4,
  },
  testDataNote: {
    fontSize: 11,
    color: '#1e40af',
    fontStyle: 'italic',
  },
  bold: {
    fontWeight: '600',
  },
  methodsContainer: {
    gap: 12,
  },
  methodCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  methodCardDisabled: {
    opacity: 0.6,
  },
  methodIcon: {
    marginRight: 12,
  },
  methodInfo: {
    flex: 1,
  },
  methodName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 4,
  },
  methodDescription: {
    fontSize: 14,
    color: '#64748b',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    gap: 8,
  },
  backButtonText: {
    fontSize: 14,
    color: '#3b82f6',
    fontWeight: '500',
  },
  errorContainer: {
    backgroundColor: '#fef2f2',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  errorText: {
    fontSize: 14,
    color: '#dc2626',
    textAlign: 'center',
  },
  formContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    gap: 16,
  },
  formTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 8,
  },
  inputGroup: {
    gap: 8,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#1e293b',
    backgroundColor: '#ffffff',
  },
  inputRow: {
    flexDirection: 'row',
  },
  submitButton: {
    backgroundColor: '#3b82f6',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  submitButtonDisabled: {
    backgroundColor: '#9ca3af',
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  loadingContainer: {
    alignItems: 'center',
    padding: 20,
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
  },
})
