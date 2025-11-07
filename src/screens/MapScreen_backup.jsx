import React, { useState, useEffect, useRef } from 'react'
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Modal,
  ScrollView,
  Dimensions,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps'
import { Ionicons } from '@expo/vector-icons'
import * as Location from 'expo-location'
import { stationAPI, handleApiError } from '../services/api.js'

const { width, height } = Dimensions.get('window')

// Tọa độ Nhà Văn Hóa Sinh Viên Làng Đại Học Thủ Đức
const DEFAULT_REGION = {
  latitude: 10.87,
  longitude: 106.8032,
  latitudeDelta: 0.0922,
  longitudeDelta: 0.0421,
}

export default function MapScreen({ navigation }) {
  const [region, setRegion] = useState(DEFAULT_REGION)
  const [userLocation, setUserLocation] = useState(null)
  const [stations, setStations] = useState([])
  const [selectedStation, setSelectedStation] = useState(null)
  const [loading, setLoading] = useState(true)
  const [locationPermission, setLocationPermission] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const mapRef = useRef(null)

  useEffect(() => {
    initializeMap()
  }, [])

  const initializeMap = async () => {
    await requestLocationPermission()
    await loadStations()
  }

  const requestLocationPermission = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync()

      if (status === 'granted') {
        setLocationPermission(true)
        await getCurrentLocation()
      } else {
        setLocationPermission(false)
        Alert.alert(
          'Quyền truy cập vị trí',
          'Ứng dụng cần quyền truy cập vị trí để hiển thị trạm sạc gần bạn.',
          [
            { text: 'Bỏ qua', style: 'cancel' },
            {
              text: 'Cài đặt',
              onPress: () => Location.requestForegroundPermissionsAsync(),
            },
          ]
        )
      }
    } catch (error) {
      console.error('Location permission error:', error)
      setLocationPermission(false)
    }
  }

  const getCurrentLocation = async () => {
    try {
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      })

      const userPos = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      }

      setUserLocation(userPos)

      // Update region to user's location
      setRegion({
        ...userPos,
        latitudeDelta: 0.0922,
        longitudeDelta: 0.0421,
      })
    } catch (error) {
      console.error('Get location error:', error)
      // Fallback to default location
      setUserLocation({
        latitude: DEFAULT_REGION.latitude,
        longitude: DEFAULT_REGION.longitude,
      })
    }
  }

  const testStationAPI = async () => {
    console.log('🧪 Testing Station API directly...')
    Alert.alert('Testing API', 'Check console logs for details')
    
    try {
      // Test API Gateway health first
      const healthResponse = await fetch('http://192.168.1.3:5010/health')
      console.log('🏥 Health check status:', healthResponse.status)
      
      if (healthResponse.ok) {
        const healthText = await healthResponse.text()
        console.log('🏥 Health response:', healthText)
        
        // Now test stations endpoint
        console.log('🚉 Testing stations endpoint...')
        const result = await stationAPI.getAllStations()
        console.log('🚉 Stations result:', result)
        
        if (result.success) {
          Alert.alert('Success!', `Found ${result.data?.length || 0} stations`)
        } else {
          Alert.alert('API Error', result.error)
        }
      } else {
        Alert.alert('Health Check Failed', `Status: ${healthResponse.status}`)
      }
    } catch (error) {
      console.error('🧪 Test error:', error)
      Alert.alert('Test Failed', error.message)
    }
  }

  const loadStations = async () => {
    try {
      setLoading(true)
      console.log('📍 Loading stations from API...')
      console.log('🌐 API URL being called:', 'http://192.168.1.3:5010/api/stations')

      // Only use real API - no mock data fallback
      const result = await stationAPI.getAllStations()
      
      console.log('📡 API Response:', result)

      if (result.success && result.data) {
        console.log('✅ Loaded stations from API:', result.data.length, 'stations')
        console.log('📊 First station example:', result.data[0])
        setStations(result.data)
      } else {
        console.error('❌ Failed to load stations:', result.error)
        Alert.alert(
          'Lỗi tải dữ liệu', 
          `Không thể tải danh sách trạm sạc: ${result.error}`,
          [
            { text: 'Thử lại', onPress: loadStations },
            { text: 'Đóng', style: 'cancel' }
          ]
        )
        setStations([]) // No fallback to mock data
      }
    } catch (error) {
      console.error('💥 Network error loading stations:', error)
      Alert.alert(
        'Lỗi kết nối', 
        `Không thể kết nối đến server: ${error.message}`,
        [
          { text: 'Thử lại', onPress: loadStations },
          { text: 'Đóng', style: 'cancel' }
        ]
      )
      setStations([])
    } finally {
      setLoading(false)
    }
  const loadNearbyStations = async () => {
    if (!userLocation) return

    try {
      setRefreshing(true)
      console.log('📍 Loading nearby stations for:', userLocation)

      // Use real API for nearby stations
      const result = await stationAPI.getNearbyStations(
        userLocation.latitude,
        userLocation.longitude,
        10 // 10km radius
      )

      if (result.success && result.data) {
        console.log('✅ Loaded nearby stations:', result.data.length)
        setStations(result.data)
      } else {
        console.log('❌ Failed to load nearby stations:', result.error)
        Alert.alert('Lỗi', 'Không thể tải trạm sạc gần bạn')
      }
    } catch (error) {
      console.error('Error loading nearby stations:', error)
      Alert.alert('Lỗi', 'Lỗi khi tải trạm sạc gần bạn')
    } finally {
      setRefreshing(false)
    }
  }
          hasWifi: true,
          description: 'Trạm sạc gần bạn nhất',
        },
        {
          id: 6,
          name: 'Nearby Station Beta',
          address: 'Khu vực lân cận - Thủ Đức',
          latitude: userLocation.latitude - 0.003,
          longitude: userLocation.longitude + 0.002,
          status: 'Active',
          availableChargers: 1,
          totalChargers: 2,
          pricePerKwh: 5.2,
          operatorPhone: '+84 444 555 666',
          hasParking: false,
          hasRestroom: false,
          hasWifi: true,
          description: 'Trạm sạc tiện lợi trong khu vực',
        },
      ]

      console.log('🎯 Loading nearby mock stations:', mockNearbyStations.length)
      setStations(mockNearbyStations)
    } catch (error) {
      console.error('Load nearby stations error:', error)
    } finally {
      setRefreshing(false)
    }
  }

  const onMarkerPress = (station) => {
    setSelectedStation(station)
  }

  const navigateToStation = () => {
    if (selectedStation && mapRef.current) {
      mapRef.current.animateToRegion({
        latitude: selectedStation.latitude,
        longitude: selectedStation.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      })
    }
  }

  const startCharging = () => {
    if (selectedStation) {
      setSelectedStation(null)
      navigation.navigate('Charging', {
        stationId: selectedStation.id,
        stationName: selectedStation.name,
      })
    }
  }

  const getMarkerColor = (station) => {
    if (station.status === 'Inactive') return '#dc2626'
    if (station.availableChargers === 0) return '#f59e0b'
    return '#10b981'
  }

  const formatDistance = (distance) => {
    if (distance < 1) {
      return `${Math.round(distance * 1000)}m`
    }
    return `${distance.toFixed(1)}km`
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Bản đồ trạm sạc</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.headerButton}
            onPress={testStationAPI}
          >
            <Ionicons
              name="flask"
              size={20}
              color='#f59e0b'
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.headerButton}
            onPress={loadNearbyStations}
            disabled={!userLocation || refreshing}
          >
            <Ionicons
              name={refreshing ? 'refresh' : 'location'}
              size={20}
              color='#3b82f6'
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.headerButton}
            onPress={loadStations}
            disabled={loading}
          >
            <Ionicons name='refresh' size={20} color='#3b82f6' />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.mapContainer}>
        <MapView
          ref={mapRef}
          style={styles.map}
          provider={PROVIDER_GOOGLE}
          region={region}
          onRegionChangeComplete={setRegion}
          showsUserLocation={locationPermission}
          showsMyLocationButton={false}
          showsCompass={true}
          showsScale={true}
        >
          {/* User Location Marker */}
          {userLocation && (
            <Marker
              coordinate={userLocation}
              title='Vị trí của bạn'
              pinColor='blue'
            >
              <View style={styles.userMarker}>
                <View style={styles.userMarkerDot} />
              </View>
            </Marker>
          )}

          {/* Station Markers */}
          {stations.map((station) => (
            <Marker
              key={station.id}
              coordinate={{
                latitude: station.latitude,
                longitude: station.longitude,
              }}
              onPress={() => onMarkerPress(station)}
            >
              <View
                style={[
                  styles.stationMarker,
                  { backgroundColor: getMarkerColor(station) },
                ]}
              >
                <Ionicons name='flash' size={16} color='white' />
              </View>
            </Marker>
          ))}
        </MapView>

        {loading && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size='large' color='#3b82f6' />
            <Text style={styles.loadingText}>Đang tải trạm sạc...</Text>
          </View>
        )}
      </View>

      {/* Legend */}
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#10b981' }]} />
          <Text style={styles.legendText}>Có sẵn</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#f59e0b' }]} />
          <Text style={styles.legendText}>Đầy</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#dc2626' }]} />
          <Text style={styles.legendText}>Ngừng hoạt động</Text>
        </View>
      </View>

      {/* Station Details Modal */}
      <Modal
        visible={selectedStation !== null}
        animationType='slide'
        presentationStyle='pageSheet'
        onRequestClose={() => setSelectedStation(null)}
      >
        <SafeAreaView style={styles.modalContainer}>
          {selectedStation && (
            <>
              <View style={styles.modalHeader}>
                <TouchableOpacity
                  style={styles.closeButton}
                  onPress={() => setSelectedStation(null)}
                >
                  <Ionicons name='close' size={24} color='#374151' />
                </TouchableOpacity>
                <Text style={styles.modalTitle}>{selectedStation.name}</Text>
                <TouchableOpacity
                  style={styles.directionsButton}
                  onPress={navigateToStation}
                >
                  <Ionicons name='navigate' size={20} color='#3b82f6' />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.modalContent}>
                {/* Station Status */}
                <View style={styles.statusCard}>
                  <View
                    style={[
                      styles.statusIndicator,
                      { backgroundColor: getMarkerColor(selectedStation) },
                    ]}
                  />
                  <Text style={styles.statusText}>
                    {selectedStation.availableChargers}/
                    {selectedStation.totalChargers} trạm có sẵn
                  </Text>
                </View>

                {/* Station Info */}
                <View style={styles.infoSection}>
                  <View style={styles.infoItem}>
                    <Ionicons name='location' size={20} color='#64748b' />
                    <Text style={styles.infoText}>
                      {selectedStation.address}
                    </Text>
                  </View>

                  <View style={styles.infoItem}>
                    <Ionicons name='call' size={20} color='#64748b' />
                    <Text style={styles.infoText}>
                      {selectedStation.operatorPhone || 'Không có thông tin'}
                    </Text>
                  </View>

                  <View style={styles.infoItem}>
                    <Ionicons name='cash' size={20} color='#64748b' />
                    <Text style={styles.infoText}>
                      {new Intl.NumberFormat('vi-VN', {
                        style: 'currency',
                        currency: 'VND',
                      }).format(selectedStation.pricePerKwh * 1000)}
                      /kWh
                    </Text>
                  </View>
                </View>

                {/* Amenities */}
                <View style={styles.amenitiesSection}>
                  <Text style={styles.sectionTitle}>Tiện ích</Text>
                  <View style={styles.amenitiesGrid}>
                    {selectedStation.hasParking && (
                      <View style={styles.amenityItem}>
                        <Ionicons name='car' size={16} color='#10b981' />
                        <Text style={styles.amenityText}>Chỗ đỗ xe</Text>
                      </View>
                    )}
                    {selectedStation.hasRestroom && (
                      <View style={styles.amenityItem}>
                        <Ionicons name='man' size={16} color='#10b981' />
                        <Text style={styles.amenityText}>Nhà vệ sinh</Text>
                      </View>
                    )}
                    {selectedStation.hasWifi && (
                      <View style={styles.amenityItem}>
                        <Ionicons name='wifi' size={16} color='#10b981' />
                        <Text style={styles.amenityText}>WiFi</Text>
                      </View>
                    )}
                  </View>
                </View>

                {/* Description */}
                {selectedStation.description && (
                  <View style={styles.descriptionSection}>
                    <Text style={styles.sectionTitle}>Mô tả</Text>
                    <Text style={styles.descriptionText}>
                      {selectedStation.description}
                    </Text>
                  </View>
                )}
              </ScrollView>

              {/* Actions */}
              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={[
                    styles.actionButton,
                    selectedStation.availableChargers === 0 &&
                      styles.disabledButton,
                  ]}
                  onPress={startCharging}
                  disabled={selectedStation.availableChargers === 0}
                >
                  <Ionicons name='flash' size={20} color='white' />
                  <Text style={styles.actionButtonText}>Bắt đầu sạc</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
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
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1f2937',
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  headerButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#f3f4f6',
  },
  mapContainer: {
    flex: 1,
    position: 'relative',
  },
  map: {
    flex: 1,
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(248, 250, 252, 0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#64748b',
  },
  userMarker: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(59, 130, 246, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  userMarkerDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#3b82f6',
  },
  stationMarker: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'white',
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  legendText: {
    fontSize: 12,
    color: '#64748b',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  closeButton: {
    padding: 8,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1f2937',
    flex: 1,
    textAlign: 'center',
  },
  directionsButton: {
    padding: 8,
  },
  modalContent: {
    flex: 1,
    padding: 16,
  },
  statusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    gap: 12,
  },
  statusIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
  },
  infoSection: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  infoText: {
    fontSize: 14,
    color: '#374151',
    flex: 1,
  },
  amenitiesSection: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 12,
  },
  amenitiesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  amenityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#f0fdf4',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  amenityText: {
    fontSize: 12,
    color: '#166534',
  },
  descriptionSection: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  descriptionText: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  modalActions: {
    padding: 16,
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#3b82f6',
    paddingVertical: 16,
    borderRadius: 12,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  disabledButton: {
    backgroundColor: '#9ca3af',
  },
})
