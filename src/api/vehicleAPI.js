import AsyncStorage from '@react-native-async-storage/async-storage'

const API_BASE_URL = 'http://10.0.2.2:5010' // API Gateway

// Get vehicles by user ID (current user)
export const getVehiclesByUserId = async () => {
  try {
    const token = await AsyncStorage.getItem('authToken')
    if (!token) {
      throw new Error('Không tìm thấy token đăng nhập')
    }

    const response = await fetch(`${API_BASE_URL}/api/vehicles/user`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    })

    if (response.status === 401) {
      throw new Error('UNAUTHORIZED')
    }

    if (!response.ok) {
      throw new Error(`API Error: ${response.status}`)
    }

    const data = await response.json()
    return data
  } catch (error) {
    console.error('Error fetching vehicles:', error)
    throw error
  }
}

// Create new vehicle
export const createVehicle = async (vehicleData) => {
  try {
    const token = await AsyncStorage.getItem('authToken')
    if (!token) {
      throw new Error('Không tìm thấy token đăng nhập')
    }

    console.log('Creating vehicle with data:', vehicleData)

    const response = await fetch(`${API_BASE_URL}/api/vehicles`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(vehicleData),
    })

    if (response.status === 401) {
      throw new Error('UNAUTHORIZED')
    }

    if (!response.ok) {
      const errorText = await response.text()
      console.error('Create vehicle error response:', errorText)
      throw new Error(`Không thể tạo xe: ${response.status}`)
    }

    const data = await response.json()
    console.log('Vehicle created successfully:', data)
    return data
  } catch (error) {
    console.error('Error creating vehicle:', error)
    throw error
  }
}

// Delete vehicle
export const deleteVehicle = async (vehicleId) => {
  try {
    const token = await AsyncStorage.getItem('authToken')
    if (!token) {
      throw new Error('Không tìm thấy token đăng nhập')
    }

    console.log('Deleting vehicle with ID:', vehicleId)

    const response = await fetch(`${API_BASE_URL}/api/vehicles/${vehicleId}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    })

    if (response.status === 401) {
      throw new Error('UNAUTHORIZED')
    }

    if (response.status === 404) {
      throw new Error('Không tìm thấy xe để xóa')
    }

    if (!response.ok) {
      const errorText = await response.text()
      console.error('Delete vehicle error response:', errorText)
      throw new Error(`Không thể xóa xe: ${response.status}`)
    }

    console.log('Vehicle deleted successfully')
    return true
  } catch (error) {
    console.error('Error deleting vehicle:', error)
    throw error
  }
}
