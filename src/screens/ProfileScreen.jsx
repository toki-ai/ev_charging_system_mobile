import React from 'react'
import { View, Text, TouchableOpacity, Alert } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { useAuth } from '../context/AuthContext.jsx'

export default function ProfileScreen({ navigation }) {
  const { user, logout } = useAuth()

  const handleLogout = () => {
    Alert.alert('Đăng xuất', 'Bạn có chắc chắn muốn đăng xuất khỏi ứng dụng?', [
      {
        text: 'Hủy',
        style: 'cancel',
      },
      {
        text: 'Đăng xuất',
        style: 'destructive',
        onPress: logout,
      },
    ])
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc' }}>
      <View style={{ flex: 1, padding: 24 }}>
        {/* Header */}
        <View
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 12,
            padding: 24,
            marginBottom: 24,
            alignItems: 'center',
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.1,
            shadowRadius: 4,
            elevation: 2,
          }}
        >
          <View
            style={{
              width: 80,
              height: 80,
              backgroundColor: '#3b82f6',
              borderRadius: 40,
              justifyContent: 'center',
              alignItems: 'center',
              marginBottom: 16,
            }}
          >
            <Text
              style={{
                color: '#ffffff',
                fontWeight: 'bold',
                fontSize: 32,
              }}
            >
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </Text>
          </View>
          <Text
            style={{
              fontSize: 24,
              fontWeight: 'bold',
              color: '#1e293b',
              marginBottom: 8,
            }}
          >
            {user?.name || 'Người dùng'}
          </Text>
          <Text style={{ fontSize: 16, color: '#64748b' }}>
            {user?.email || 'user@example.com'}
          </Text>
        </View>

        {/* Profile Info Placeholder */}
        <View
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 12,
            padding: 24,
            marginBottom: 24,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.1,
            shadowRadius: 4,
            elevation: 2,
          }}
        >
          <Text
            style={{
              fontSize: 18,
              fontWeight: '600',
              color: '#1e293b',
              marginBottom: 16,
            }}
          >
            Thông tin cá nhân
          </Text>
          <Text style={{ fontSize: 16, color: '#64748b', textAlign: 'center' }}>
            Tính năng đang phát triển...
          </Text>
        </View>

        {/* Logout Button */}
        <TouchableOpacity
          style={{
            backgroundColor: '#dc2626',
            borderRadius: 12,
            padding: 16,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            marginTop: 'auto',
          }}
          onPress={handleLogout}
        >
          <Ionicons name='log-out-outline' size={20} color='#ffffff' />
          <Text
            style={{
              color: '#ffffff',
              fontWeight: '600',
              fontSize: 16,
              marginLeft: 8,
            }}
          >
            Đăng xuất
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  )
}
