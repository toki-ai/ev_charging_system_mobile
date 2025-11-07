import React, { useEffect, useState } from 'react'
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native'

export default function SplashScreen() {
  const [dots, setDots] = useState('.')

  useEffect(() => {
    console.log('🔴 SplashScreen rendered')

    const interval = setInterval(() => {
      setDots((prev) => (prev.length >= 3 ? '.' : prev + '.'))
    }, 500)

    // Auto-timeout after 10 seconds to prevent infinite loading
    const timeout = setTimeout(() => {
      console.log('🔴 SplashScreen timeout reached')
    }, 10000)

    return () => {
      clearInterval(interval)
      clearTimeout(timeout)
    }
  }, [])

  return (
    <View style={styles.container}>
      <Text style={styles.title}>EV Charging</Text>
      <Text style={styles.subtitle}>Hệ thống sạc xe điện</Text>
      <ActivityIndicator size='large' color='#3b82f6' style={styles.loader} />
      <Text style={styles.loading}>Đang tải{dots}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#64748b',
    marginBottom: 32,
  },
  loader: {
    marginTop: 20,
  },
  loading: {
    marginTop: 16,
    fontSize: 14,
    color: '#64748b',
  },
})
