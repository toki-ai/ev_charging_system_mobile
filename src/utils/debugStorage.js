// Utility script to clear storage for debugging
import AsyncStorage from '@react-native-async-storage/async-storage'

export const clearAllStorage = async () => {
  try {
    await AsyncStorage.clear()
    console.log('🗑️ All AsyncStorage cleared')
    return true
  } catch (error) {
    console.error('Error clearing storage:', error)
    return false
  }
}

export const getStorageInfo = async () => {
  try {
    const keys = await AsyncStorage.getAllKeys()
    console.log('📦 AsyncStorage keys:', keys)

    const values = await AsyncStorage.multiGet(keys)
    console.log('📦 AsyncStorage values:', values)

    return { keys, values }
  } catch (error) {
    console.error('Error getting storage info:', error)
    return null
  }
}

// Add to window for debugging in development
if (__DEV__) {
  global.clearStorage = clearAllStorage
  global.getStorageInfo = getStorageInfo
}
