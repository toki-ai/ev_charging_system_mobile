import React, { useState } from 'react'
import { View, Text, TouchableOpacity, ScrollView, Alert } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'

export default function PaymentScreen({ navigation, route }) {
  const { chargingData } = route.params || {}
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('cash')
  const [paymentMethods] = useState([
    {
      id: 'cash',
      name: 'Tiền mặt',
      icon: 'cash-outline',
      description: 'Thanh toán trực tiếp tại trạm',
      disabled: false,
    },
    {
      id: 'wallet',
      name: 'Ví điện tử',
      icon: 'wallet-outline',
      description: 'MoMo, ZaloPay, ViettelPay',
      disabled: true,
    },
    {
      id: 'card',
      name: 'Thẻ ngân hàng',
      icon: 'card-outline',
      description: 'Visa, Mastercard',
      disabled: true,
    },
  ])

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(amount)
  }

  const formatDuration = (minutes) => {
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`
  }

  const handlePayment = () => {
    if (selectedPaymentMethod === 'cash') {
      Alert.alert(
        'Thanh toán thành công',
        'Vui lòng thanh toán bằng tiền mặt tại quầy lễ tân của trạm sạc.',
        [
          {
            text: 'Hoàn tất',
            onPress: () => {
              navigation.reset({
                index: 0,
                routes: [
                  { name: 'Tabs', state: { routes: [{ name: 'Home' }] } },
                ],
              })
            },
          },
        ]
      )
    } else {
      Alert.alert(
        'Thông báo',
        'Phương thức thanh toán này sẽ có sẵn trong phiên bản tiếp theo'
      )
    }
  }

  const sessionData = chargingData || {
    energyDelivered: 25.5,
    cost: 127500,
    stationCode: 'STATION_001',
    endTime: new Date().toISOString(),
    chargingDuration: 45,
  }

  return (
    <SafeAreaView className='flex-1 bg-white'>
      <ScrollView className='flex-1'>
        {/* Header */}
        <View className='px-6 py-4 border-b border-slate-200'>
          <View className='flex-row justify-between items-center'>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Ionicons name='arrow-back' size={24} color='#334155' />
            </TouchableOpacity>
            <Text className='text-xl font-bold text-slate-900'>Thanh toán</Text>
            <View className='w-6' />
          </View>
        </View>

        {/* Session Summary */}
        <View className='px-6 py-6'>
          <View className='bg-electric-50 rounded-2xl p-6 mb-6'>
            <View className='flex-row items-center mb-4'>
              <View className='w-12 h-12 bg-electric-500 rounded-full justify-center items-center mr-4'>
                <Ionicons name='checkmark' size={24} color='white' />
              </View>
              <View className='flex-1'>
                <Text className='text-electric-900 font-bold text-lg'>
                  Sạc hoàn tất!
                </Text>
                <Text className='text-electric-700'>
                  Phiên sạc đã kết thúc thành công
                </Text>
              </View>
            </View>

            <View className='border-t border-electric-200 pt-4'>
              <View className='flex-row justify-between mb-2'>
                <Text className='text-electric-700'>Trạm sạc:</Text>
                <Text className='text-electric-900 font-semibold'>
                  SuperCharge Station A
                </Text>
              </View>
              <View className='flex-row justify-between mb-2'>
                <Text className='text-electric-700'>Mã trạm:</Text>
                <Text className='text-electric-900 font-semibold'>
                  {sessionData.stationCode}
                </Text>
              </View>
              <View className='flex-row justify-between'>
                <Text className='text-electric-700'>Thời gian:</Text>
                <Text className='text-electric-900 font-semibold'>
                  {new Date(sessionData.endTime).toLocaleString('vi-VN')}
                </Text>
              </View>
            </View>
          </View>

          {/* Cost Breakdown */}
          <View className='bg-slate-50 rounded-2xl p-6 mb-6'>
            <Text className='text-lg font-bold text-slate-900 mb-4'>
              Chi tiết thanh toán
            </Text>

            <View className='space-y-3'>
              <View className='flex-row justify-between'>
                <Text className='text-slate-600'>Năng lượng sạc:</Text>
                <Text className='text-slate-900 font-semibold'>
                  {sessionData.energyDelivered.toFixed(1)} kWh
                </Text>
              </View>

              <View className='flex-row justify-between'>
                <Text className='text-slate-600'>Thời gian sạc:</Text>
                <Text className='text-slate-900 font-semibold'>
                  {formatDuration(sessionData.chargingDuration)}
                </Text>
              </View>

              <View className='flex-row justify-between'>
                <Text className='text-slate-600'>Đơn giá:</Text>
                <Text className='text-slate-900 font-semibold'>
                  {formatCurrency(5000)}/kWh
                </Text>
              </View>

              <View className='border-t border-slate-200 pt-3'>
                <View className='flex-row justify-between'>
                  <Text className='text-lg font-bold text-slate-900'>
                    Tổng cộng:
                  </Text>
                  <Text className='text-xl font-bold text-primary-600'>
                    {formatCurrency(sessionData.cost)}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* Payment Methods */}
          <View className='mb-6'>
            <Text className='text-lg font-bold text-slate-900 mb-4'>
              Phương thức thanh toán
            </Text>

            <View className='space-y-3'>
              {paymentMethods.map((method) => (
                <TouchableOpacity
                  key={method.id}
                  className={`p-4 rounded-xl border-2 ${
                    selectedPaymentMethod === method.id
                      ? 'border-primary-500 bg-primary-50'
                      : 'border-slate-200 bg-white'
                  } ${method.disabled ? 'opacity-50' : ''}`}
                  onPress={() =>
                    !method.disabled && setSelectedPaymentMethod(method.id)
                  }
                  disabled={method.disabled}
                >
                  <View className='flex-row items-center'>
                    <View
                      className={`w-12 h-12 rounded-full justify-center items-center mr-4 ${
                        selectedPaymentMethod === method.id
                          ? 'bg-primary-500'
                          : 'bg-slate-100'
                      }`}
                    >
                      <Ionicons
                        name={method.icon}
                        size={24}
                        color={
                          selectedPaymentMethod === method.id
                            ? 'white'
                            : '#64748b'
                        }
                      />
                    </View>
                    <View className='flex-1'>
                      <Text
                        className={`font-semibold ${
                          selectedPaymentMethod === method.id
                            ? 'text-primary-900'
                            : 'text-slate-900'
                        }`}
                      >
                        {method.name}
                        {method.disabled && ' (Sắp có)'}
                      </Text>
                      <Text
                        className={`text-sm ${
                          selectedPaymentMethod === method.id
                            ? 'text-primary-700'
                            : 'text-slate-600'
                        }`}
                      >
                        {method.description}
                      </Text>
                    </View>
                    {selectedPaymentMethod === method.id && (
                      <Ionicons
                        name='checkmark-circle'
                        size={24}
                        color='#3b82f6'
                      />
                    )}
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Payment Button */}
          <TouchableOpacity
            className='bg-primary-500 rounded-2xl py-4 mb-4'
            onPress={handlePayment}
          >
            <Text className='text-white text-center font-bold text-lg'>
              Thanh toán {formatCurrency(sessionData.cost)}
            </Text>
          </TouchableOpacity>

          {/* Cancel Button */}
          <TouchableOpacity
            className='bg-slate-100 rounded-2xl py-4'
            onPress={() => navigation.goBack()}
          >
            <Text className='text-slate-700 text-center font-semibold'>
              Thanh toán sau
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}
