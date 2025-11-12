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
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: '#000000',
        }}
      >
        <Text style={{ color: '#ffffff' }}>
          Đang xin quyền truy cập camera...
        </Text>
      </View>
    )
  }

  if (hasPermission === false) {
    return (
      <SafeAreaView
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: '#000000',
          paddingHorizontal: 24,
        }}
      >
        <Ionicons name='camera-outline' size={64} color='white' />
        <Text
          style={{
            color: '#ffffff',
            fontSize: 20,
            fontWeight: '600',
            textAlign: 'center',
            marginTop: 16,
            marginBottom: 24,
          }}
        >
          Cần quyền truy cập camera
        </Text>
        <Text
          style={{
            color: '#d1d5db',
            textAlign: 'center',
            marginBottom: 32,
          }}
        >
          Ứng dụng cần quyền truy cập camera để quét mã QR trạm sạc
        </Text>
        <TouchableOpacity
          style={{
            backgroundColor: '#3b82f6',
            paddingHorizontal: 24,
            paddingVertical: 12,
            borderRadius: 8,
          }}
          onPress={() => navigation.goBack()}
        >
          <Text style={{ color: '#ffffff', fontWeight: '600' }}>Quay lại</Text>
        </TouchableOpacity>
      </SafeAreaView>
    )
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#000000' }}>
      <Camera
        style={{ width, height }}
        type={Camera.Constants.Type.back}
        onBarCodeScanned={scanned ? undefined : handleBarcodeScanned}
      />

      {/* Overlay */}
      <View
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
      >
        {/* Header */}
        <SafeAreaView>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingHorizontal: 24,
              paddingVertical: 16,
            }}
          >
            <TouchableOpacity
              style={{
                width: 40,
                height: 40,
                backgroundColor: 'rgba(0, 0, 0, 0.5)',
                borderRadius: 20,
                justifyContent: 'center',
                alignItems: 'center',
              }}
              onPress={() => navigation.goBack()}
            >
              <Ionicons name='arrow-back' size={24} color='white' />
            </TouchableOpacity>
            <Text
              style={{
                color: '#ffffff',
                fontSize: 18,
                fontWeight: '600',
              }}
            >
              Quét mã QR
            </Text>
            <View style={{ width: 40 }} />
          </View>
        </SafeAreaView>

        {/* Scanning Frame */}
        <View
          style={{
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <View style={{ position: 'relative' }}>
            <View
              style={{
                width: 256,
                height: 256,
                borderWidth: 2,
                borderColor: 'rgba(255, 255, 255, 0.3)',
                borderRadius: 8,
              }}
            />

            {/* Corner borders */}
            <View
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: 32,
                height: 32,
                borderLeftWidth: 4,
                borderTopWidth: 4,
                borderColor: '#ffffff',
                borderTopLeftRadius: 8,
              }}
            />
            <View
              style={{
                position: 'absolute',
                top: 0,
                right: 0,
                width: 32,
                height: 32,
                borderRightWidth: 4,
                borderTopWidth: 4,
                borderColor: '#ffffff',
                borderTopRightRadius: 8,
              }}
            />
            <View
              style={{
                position: 'absolute',
                bottom: 0,
                left: 0,
                width: 32,
                height: 32,
                borderLeftWidth: 4,
                borderBottomWidth: 4,
                borderColor: '#ffffff',
                borderBottomLeftRadius: 8,
              }}
            />
            <View
              style={{
                position: 'absolute',
                bottom: 0,
                right: 0,
                width: 32,
                height: 32,
                borderRightWidth: 4,
                borderBottomWidth: 4,
                borderColor: '#ffffff',
                borderBottomRightRadius: 8,
              }}
            />
          </View>

          <Text
            style={{
              color: '#ffffff',
              textAlign: 'center',
              marginTop: 32,
              paddingHorizontal: 32,
            }}
          >
            Đưa camera gần mã QR trên trạm sạc để quét
          </Text>
        </View>

        {/* Bottom Instructions */}
        <View style={{ paddingHorizontal: 24, paddingBottom: 32 }}>
          <View
            style={{
              backgroundColor: 'rgba(0, 0, 0, 0.7)',
              borderRadius: 8,
              padding: 16,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                marginBottom: 8,
              }}
            >
              <Ionicons name='information-circle' size={20} color='#60a5fa' />
              <Text
                style={{
                  color: '#93c5fd',
                  fontWeight: '500',
                  marginLeft: 8,
                }}
              >
                Hướng dẫn sử dụng
              </Text>
            </View>
            <Text style={{ color: '#ffffff', fontSize: 14 }}>
              • Tìm mã QR trên màn hình hoặc bảng của trạm sạc{'\n'}• Giữ camera
              ổn định và đưa gần mã QR{'\n'}• Đợi ứng dụng tự động nhận diện
            </Text>
          </View>
        </View>
      </View>

      {/* Rescan Button */}
      {scanned && (
        <View
          style={{
            position: 'absolute',
            bottom: 80,
            left: 0,
            right: 0,
            alignItems: 'center',
          }}
        >
          <TouchableOpacity
            style={{
              backgroundColor: '#3b82f6',
              paddingHorizontal: 24,
              paddingVertical: 12,
              borderRadius: 8,
            }}
            onPress={() => setScanned(false)}
          >
            <Text style={{ color: '#ffffff', fontWeight: '600' }}>
              Quét lại
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  )
}
