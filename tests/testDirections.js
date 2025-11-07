// Test Google Directions API
import { DirectionsService } from '../src/services/directionsService.js'

export const testDirectionsAPI = async () => {
  console.log('🧪 Testing Google Directions API...')

  const origin = {
    latitude: 10.8231, // Trung tâm HCM
    longitude: 106.6297,
  }

  const destination = {
    latitude: 10.8808, // Thủ Đức
    longitude: 106.806,
  }

  try {
    const result = await DirectionsService.getDirections(origin, destination)

    if (result.success) {
      console.log('✅ Directions API works!')
      console.log('📍 Route points:', result.coordinates.length)
      console.log(
        '📏 Distance:',
        DirectionsService.formatDistance(result.distance)
      )
      console.log(
        '⏱️ Duration:',
        DirectionsService.formatDuration(result.duration)
      )
      return true
    } else {
      console.error('❌ Directions API failed:', result.error)
      return false
    }
  } catch (error) {
    console.error('❌ Test failed:', error)
    return false
  }
}

// Uncomment to test
// testDirectionsAPI()
