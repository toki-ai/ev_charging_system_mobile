import React from 'react'
import { View, Text } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

export default function SettingScreen() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc' }}>
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          padding: 24,
        }}
      >
        <Text
          style={{
            fontSize: 24,
            fontWeight: 'bold',
            color: '#1e293b',
            marginBottom: 8,
          }}
        >
          Lịch sử
        </Text>
        <Text
          style={{
            fontSize: 16,
            color: '#64748b',
            textAlign: 'center',
          }}
        >
          Tính năng đang được phát triển
        </Text>
      </View>
    </SafeAreaView>
  )
}
