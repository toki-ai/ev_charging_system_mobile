import React, { useState, useEffect, useRef } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  Alert,
  Dimensions,
  StyleSheet,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Camera } from 'expo-camera'
import { Ionicons } from '@expo/vector-icons'

const { width, height } = Dimensions.get('window')

export default function QRScannerScreen({ navigation }) {
  const [hasPermission, setHasPermission] = useState(null)
  const [scanned, setScanned] = useState(false)

  useEffect(() => {
    const getCameraPermissions = async () => {
      const { status } = await Camera.requestCameraPermissionsAsync()
      setHasPermission(status === 'granted')
    }

    getCameraPermissions()
  }, [])

  const handleBarcodeScanned = ({ type, data }) => {
    setScanned(true)

    // Simulate station code validation
    if (data.startsWith('STATION_')) {
      Alert.alert(
        'Tìm thấy trạm sạc!',
        `Mã trạm: ${data}\nBạn có muốn bắt đầu sạc?`,
        [
          { text: 'Hủy', onPress: () => setScanned(false) },
          {
            text: 'Bắt đầu sạc',
            onPress: () => {
              navigation.replace('Charging', { stationCode: data })
            },
          },
        ]
      )
    } else {
      Alert.alert(
        'Mã QR không hợp lệ',
        'Vui lòng quét mã QR của trạm sạc SmartEV',
        [{ text: 'Thử lại', onPress: () => setScanned(false) }]
      )
    }
  }

  if (hasPermission === null) {
    return (
      <View className='flex-1 justify-center items-center bg-black'>
        <Text className='text-white'>Đang xin quyền truy cập camera...</Text>
      </View>
    )
  }

  if (hasPermission === false) {
    return (
      <SafeAreaView className='flex-1 justify-center items-center bg-black px-6'>
        <Ionicons name='camera-outline' size={64} color='white' />
        <Text className='text-white text-xl font-semibold text-center mt-4 mb-6'>
          Cần quyền truy cập camera
        </Text>
        <Text className='text-gray-300 text-center mb-8'>
          Ứng dụng cần quyền truy cập camera để quét mã QR trạm sạc
        </Text>
        <TouchableOpacity
          className='bg-primary-500 px-6 py-3 rounded-lg'
          onPress={() => navigation.goBack()}
        >
          <Text className='text-white font-semibold'>Quay lại</Text>
        </TouchableOpacity>
      </SafeAreaView>
    )
  }

  return (
    <View className='flex-1 bg-black'>
      <Camera
        style={{ width, height }}
        type={Camera.Constants.Type.back}
        onBarCodeScanned={scanned ? undefined : handleBarcodeScanned}
      />

      {/* Overlay */}
      <View className='absolute inset-0'>
        {/* Header */}
        <SafeAreaView>
          <View className='flex-row justify-between items-center px-6 py-4'>
            <TouchableOpacity
              className='w-10 h-10 bg-black/50 rounded-full justify-center items-center'
              onPress={() => navigation.goBack()}
            >
              <Ionicons name='arrow-back' size={24} color='white' />
            </TouchableOpacity>
            <Text className='text-white text-lg font-semibold'>Quét mã QR</Text>
            <View className='w-10' />
          </View>
        </SafeAreaView>

        {/* Scanning Frame */}
        <View className='flex-1 justify-center items-center'>
          <View className='relative'>
            <View className='w-64 h-64 border-2 border-white/30 rounded-lg' />

            {/* Corner borders */}
            <View className='absolute top-0 left-0 w-8 h-8 border-l-4 border-t-4 border-white rounded-tl-lg' />
            <View className='absolute top-0 right-0 w-8 h-8 border-r-4 border-t-4 border-white rounded-tr-lg' />
            <View className='absolute bottom-0 left-0 w-8 h-8 border-l-4 border-b-4 border-white rounded-bl-lg' />
            <View className='absolute bottom-0 right-0 w-8 h-8 border-r-4 border-b-4 border-white rounded-br-lg' />
          </View>

          <Text className='text-white text-center mt-8 px-8'>
            Đưa camera gần mã QR trên trạm sạc để quét
          </Text>
        </View>

        {/* Bottom Instructions */}
        <View className='px-6 pb-8'>
          <View className='bg-black/70 rounded-lg p-4'>
            <View className='flex-row items-center mb-2'>
              <Ionicons name='information-circle' size={20} color='#60a5fa' />
              <Text className='text-blue-300 font-medium ml-2'>
                Hướng dẫn sử dụng
              </Text>
            </View>
            <Text className='text-white text-sm'>
              • Tìm mã QR trên màn hình hoặc bảng của trạm sạc{'\n'}• Giữ camera
              ổn định và đưa gần mã QR{'\n'}• Đợi ứng dụng tự động nhận diện
            </Text>
          </View>
        </View>
      </View>

      {/* Rescan Button */}
      {scanned && (
        <View className='absolute bottom-20 left-0 right-0 items-center'>
          <TouchableOpacity
            className='bg-primary-500 px-6 py-3 rounded-lg'
            onPress={() => setScanned(false)}
          >
            <Text className='text-white font-semibold'>Quét lại</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  )
}
