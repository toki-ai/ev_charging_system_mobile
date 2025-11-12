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
  Linking,
  Platform,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import MapView, { Marker, PROVIDER_GOOGLE, Polyline } from 'react-native-maps'
import { Ionicons } from '@expo/vector-icons'
import * as Location from 'expo-location'
import { stationAPI, handleApiError } from '../services/api.js'

const { width, height } = Dimensions.get('window')

// Tọa độ Trung tâm TP.HCM (Quận 1)
const DEFAULT_REGION = {
  latitude: 10.8231, // Trung tâm TP.HCM
  longitude: 106.6297,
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
  const [showDirections, setShowDirections] = useState(false)
  const [routeCoordinates, setRouteCoordinates] = useState([])
  const [routeInfo, setRouteInfo] = useState(null) // distance, duration
  const mapRef = useRef(null)

  useEffect(() => {
    // Always ensure map starts in Ho Chi Minh City
    setRegion(DEFAULT_REGION)
    initializeMap()
  }, [])

  const initializeMap = async () => {
    // Set fake user location in HCM without requesting real location
    setUserLocation({
      latitude: 10.8231, // Trung tâm TP.HCM
      longitude: 106.6297,
    })

    // Always ensure map starts in Ho Chi Minh City
    setRegion(DEFAULT_REGION)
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
          'Ứng dụng cần quyền truy cập vị trí để hiển thị các trạm sạc gần bạn.',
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
      // Get real location for logging (optional)
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      })

      console.log('📍 Real user location:', {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      })

      // Always use fake location in HCM for directions
      const hcmLocation = {
        latitude: 10.8231, // Trung tâm TP.HCM
        longitude: 106.6297,
      }

      setUserLocation(hcmLocation)
      console.log('✅ Using HCM location for directions:', hcmLocation)
    } catch (error) {
      console.error('Get location error:', error)
      // Set fake location in HCM if can't get real location
      setUserLocation({
        latitude: DEFAULT_REGION.latitude,
        longitude: DEFAULT_REGION.longitude,
      })
    }
  }

  const loadStations = async () => {
    try {
      setLoading(true)
      console.log('📍 Loading stations from API...')

      // Test URLs to try
      const testUrls = [
        'http://192.168.1.3:5010',
        'http://localhost:5010',
        'http://127.0.0.1:5010',
        'http://10.0.2.2:5010', // Android emulator host
      ]

      let successUrl = null

      // Test health endpoints first
      for (const baseUrl of testUrls) {
        try {
          console.log(`🧪 Testing ${baseUrl}/health...`)
          const response = await fetch(`${baseUrl}/health`, {
            method: 'GET',
            timeout: 5000,
          })

          if (response.ok) {
            console.log(`✅ ${baseUrl} is reachable!`)
            successUrl = baseUrl
            break
          }
        } catch (error) {
          console.log(`❌ ${baseUrl} failed:`, error.message)
        }
      }

      if (!successUrl) {
        throw new Error('No API Gateway endpoint is reachable')
      }

      // Try stations API with successful URL
      console.log(`🚉 Getting stations from ${successUrl}/api/stations...`)
      const stationsResponse = await fetch(`${successUrl}/api/stations`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        timeout: 15000,
      })

      console.log('🚉 Stations response status:', stationsResponse.status)

      if (stationsResponse.ok) {
        const stationsData = await stationsResponse.json()
        console.log('🚉 Stations data:', stationsData)
        setStations(stationsData)
        return
      } else {
        throw new Error(`API returned ${stationsResponse.status}`)
      }
    } catch (error) {
      console.error('💥 Network error loading stations:', error)
      Alert.alert(
        'Lỗi kết nối',
        `Không thể kết nối đến server: ${error.message}`,
        [
          { text: 'Thử lại', onPress: loadStations },
          { text: 'Đóng', style: 'cancel' },
        ]
      )
    } finally {
      setLoading(false)
    }
  }

  const loadNearbyStations = async () => {
    if (!userLocation) return

    try {
      setRefreshing(true)
      console.log('📍 Loading nearby stations for:', userLocation)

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
      }
    } catch (error) {
      console.error('Error loading nearby stations:', error)
    } finally {
      setRefreshing(false)
    }
  }

  const centerOnUserLocation = () => {
    if (userLocation && mapRef.current) {
      mapRef.current.animateToRegion(
        {
          latitude: userLocation.latitude,
          longitude: userLocation.longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        },
        1000
      )
    }
  }

  const openGPSNavigation = async (station) => {
    if (!userLocation) {
      Alert.alert(
        'Vị trí không xác định',
        'Không thể xác định vị trí của bạn. Vui lòng bật GPS và thử lại.',
        [{ text: 'OK' }]
      )
      return
    }

    const destination = `${station.latitude},${station.longitude}`
    const label = station.name

    const url = Platform.select({
      ios: `maps:${destination}?q=${label}`,
      android: `geo:${destination}?q=${destination}(${label})`,
    })

    const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${destination}&destination_place_id=${label}`

    try {
      const supported = await Linking.canOpenURL(url)
      if (supported) {
        await Linking.openURL(url)
      } else {
        // Fallback to Google Maps web
        await Linking.openURL(googleMapsUrl)
      }
    } catch (error) {
      console.error('Error opening GPS navigation:', error)
      Alert.alert(
        'Lỗi',
        'Không thể mở ứng dụng bản đồ. Vui lòng kiểm tra lại.',
        [{ text: 'OK' }]
      )
    }
  }

  const showDirectionsOnMap = (station) => {
    if (!userLocation) {
      Alert.alert(
        'Vị trí không xác định',
        'Không thể xác định vị trí của bạn để hiển thị đường đi.',
        [{ text: 'OK' }]
      )
      return
    }

    const origin = userLocation
    const destination = {
      latitude: parseFloat(station.latitude),
      longitude: parseFloat(station.longitude),
    }

    console.log('🗺️ Showing route from', origin, 'to', destination)

    // Create curved route with waypoints
    const route = createCurvedRoute(origin, destination)
    setRouteCoordinates(route)

    // Calculate approximate distance and time
    const distance = calculateDistance(origin, destination)
    setRouteInfo({
      distance: `${distance.toFixed(1)} km`,
      duration: `${Math.round(distance * 2.5)} phút`, // Rough estimate: 2.5 min per km in city
    })

    setShowDirections(true)

    // Fit map to show both points
    if (mapRef.current) {
      mapRef.current.fitToCoordinates([origin, destination], {
        edgePadding: { top: 50, right: 50, bottom: 50, left: 50 },
        animated: true,
      })
    }
  }

  // Create a more realistic route that follows roads in HCM
  const createCurvedRoute = (start, end) => {
    const points = []

    // Add starting point
    points.push(start)

    // Create waypoints that simulate following roads in HCM
    const midLat = (start.latitude + end.latitude) / 2
    const midLng = (start.longitude + end.longitude) / 2

    // Add some waypoints to simulate real road network
    const waypoints = [
      {
        latitude: start.latitude + (midLat - start.latitude) * 0.3,
        longitude: start.longitude + (midLng - start.longitude) * 0.2,
      },
      {
        latitude: start.latitude + (midLat - start.latitude) * 0.6,
        longitude: start.longitude + (midLng - start.longitude) * 0.8,
      },
      {
        latitude: midLat + 0.005,
        longitude: midLng - 0.008,
      },
      {
        latitude: end.latitude - (end.latitude - midLat) * 0.3,
        longitude: end.longitude - (end.longitude - midLng) * 0.2,
      },
    ]

    // Add waypoints
    waypoints.forEach((waypoint) => {
      points.push(waypoint)
    })

    // Add destination
    points.push(end)

    return points
  }

  // Calculate distance between two coordinates (Haversine formula)
  const calculateDistance = (start, end) => {
    const R = 6371 // Earth's radius in kilometers
    const dLat = ((end.latitude - start.latitude) * Math.PI) / 180
    const dLon = ((end.longitude - start.longitude) * Math.PI) / 180
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((start.latitude * Math.PI) / 180) *
        Math.cos((end.latitude * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    return R * c // Distance in kilometers
  }

  const hideDirections = () => {
    setShowDirections(false)
    setRouteCoordinates([])
    setRouteInfo(null)
    // Return to HCM center
    if (mapRef.current) {
      mapRef.current.animateToRegion(DEFAULT_REGION, 1000)
    }
  }

  const getMarkerColor = (station) => {
    if (station.status === 'Active' && station.availableChargers > 0) {
      return 'green'
    } else if (station.status === 'Active' && station.availableChargers === 0) {
      return 'orange'
    } else {
      return 'red'
    }
  }

  const renderStationMarkers = () => {
    return stations.map((station) => (
      <Marker
        key={station.id}
        coordinate={{
          latitude: parseFloat(station.latitude),
          longitude: parseFloat(station.longitude),
        }}
        title={station.name}
        description={`${station.availableChargers}/${station.totalChargers} có sẵn`}
        pinColor={getMarkerColor(station)}
        onPress={() => setSelectedStation(station)}
      />
    ))
  }

  const renderStationModal = () => {
    if (!selectedStation) return null

    return (
      <Modal
        animationType='slide'
        transparent={true}
        visible={selectedStation !== null}
        onRequestClose={() => setSelectedStation(null)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            {/* Header */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{selectedStation.name}</Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setSelectedStation(null)}
              >
                <Ionicons name='close' size={24} color='#64748b' />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              {/* Status */}
              <View style={styles.statusContainer}>
                <View
                  style={[
                    styles.statusBadge,
                    {
                      backgroundColor:
                        selectedStation.status === 'Active'
                          ? '#10b981'
                          : '#ef4444',
                    },
                  ]}
                >
                  <Text style={styles.statusText}>
                    {selectedStation.status === 'Active'
                      ? 'Hoạt động'
                      : selectedStation.status === 'Maintenance'
                      ? 'Bảo trì'
                      : 'Không hoạt động'}
                  </Text>
                </View>
                <Text style={styles.availabilityText}>
                  {selectedStation.availableChargers}/
                  {selectedStation.totalChargers} cổng có sẵn
                </Text>
              </View>

              {/* Address */}
              <View style={styles.infoSection}>
                <View style={styles.infoRow}>
                  <Ionicons name='location-outline' size={20} color='#64748b' />
                  <Text style={styles.infoText}>{selectedStation.address}</Text>
                </View>
              </View>

              {/* Price */}
              <View style={styles.infoSection}>
                <View style={styles.infoRow}>
                  <Ionicons name='flash-outline' size={20} color='#64748b' />
                  <Text style={styles.infoText}>
                    {selectedStation.pricePerKwh?.toLocaleString()} VNĐ/kWh
                  </Text>
                </View>
              </View>

              {/* Contact */}
              <View style={styles.infoSection}>
                <View style={styles.infoRow}>
                  <Ionicons name='call-outline' size={20} color='#64748b' />
                  <Text style={styles.infoText}>
                    {selectedStation.operatorPhone}
                  </Text>
                </View>
              </View>

              {/* Operator */}
              <View style={styles.infoSection}>
                <View style={styles.infoRow}>
                  <Ionicons name='business-outline' size={20} color='#64748b' />
                  <Text style={styles.infoText}>
                    {selectedStation.operatorName}
                  </Text>
                </View>
              </View>

              {/* Amenities */}
              <View style={styles.amenitiesContainer}>
                <Text style={styles.amenitiesTitle}>Tiện ích</Text>
                <View style={styles.amenitiesGrid}>
                  <View style={styles.amenityItem}>
                    <Ionicons
                      name='car-outline'
                      size={20}
                      color={selectedStation.hasParking ? '#10b981' : '#64748b'}
                    />
                    <Text
                      style={[
                        styles.amenityText,
                        !selectedStation.hasParking &&
                          styles.amenityTextDisabled,
                      ]}
                    >
                      Chỗ đỗ xe
                    </Text>
                  </View>
                  <View style={styles.amenityItem}>
                    <Ionicons
                      name='wifi-outline'
                      size={20}
                      color={selectedStation.hasWifi ? '#10b981' : '#64748b'}
                    />
                    <Text
                      style={[
                        styles.amenityText,
                        !selectedStation.hasWifi && styles.amenityTextDisabled,
                      ]}
                    >
                      WiFi
                    </Text>
                  </View>
                  <View style={styles.amenityItem}>
                    <Ionicons
                      name='storefront-outline'
                      size={20}
                      color={
                        selectedStation.hasRestroom ? '#10b981' : '#64748b'
                      }
                    />
                    <Text
                      style={[
                        styles.amenityText,
                        !selectedStation.hasRestroom &&
                          styles.amenityTextDisabled,
                      ]}
                    >
                      Nhà vệ sinh
                    </Text>
                  </View>
                </View>
              </View>

              {/* Description */}
              {selectedStation.description && (
                <View style={styles.infoSection}>
                  <Text style={styles.descriptionTitle}>Mô tả</Text>
                  <Text style={styles.descriptionText}>
                    {selectedStation.description}
                  </Text>
                </View>
              )}

              {/* Chargers */}
              {selectedStation.chargers &&
                selectedStation.chargers.length > 0 && (
                  <View style={styles.infoSection}>
                    <Text style={styles.chargersTitle}>
                      Trạng thái các cổng sạc
                    </Text>
                    {selectedStation.chargers.map((charger) => (
                      <View key={charger.id} style={styles.chargerItem}>
                        <View style={styles.chargerHeader}>
                          <Text style={styles.chargerNumber}>
                            Cổng {charger.chargerNumber}
                          </Text>
                          <View
                            style={[
                              styles.chargerStatusBadge,
                              {
                                backgroundColor:
                                  charger.status === 'Available'
                                    ? '#10b981'
                                    : charger.status === 'InUse'
                                    ? '#f59e0b'
                                    : '#ef4444',
                              },
                            ]}
                          >
                            <Text style={styles.chargerStatusText}>
                              {charger.status === 'Available'
                                ? 'Có sẵn'
                                : charger.status === 'InUse'
                                ? 'Đang dùng'
                                : 'Bảo trì'}
                            </Text>
                          </View>
                        </View>
                        <Text style={styles.chargerDetails}>
                          {charger.connectorType} • {charger.maxPowerKw}kW
                          {charger.currentPowerKw > 0 &&
                            ` • ${charger.currentPowerKw}kW hiện tại`}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
            </ScrollView>

            {/* Actions */}
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.actionButton, styles.secondaryButton]}
                onPress={() => {
                  showDirectionsOnMap(selectedStation)
                }}
              >
                <Ionicons
                  name='map'
                  size={20}
                  color='#3b82f6'
                  style={{ marginRight: 8 }}
                />
                <Text
                  style={[styles.actionButtonText, styles.secondaryButtonText]}
                >
                  Hiển thị đường đi
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.actionButton,
                  styles.primaryButton,
                  { marginTop: 12 },
                ]}
                onPress={() => {
                  openGPSNavigation(selectedStation)
                }}
              >
                <Ionicons
                  name='navigate'
                  size={20}
                  color='#ffffff'
                  style={{ marginRight: 8 }}
                />
                <Text
                  style={[styles.actionButtonText, styles.primaryButtonText]}
                >
                  Chỉ đường GPS
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.actionButton,
                  styles.tertiaryButton,
                  { marginTop: 12 },
                ]}
                onPress={() => {
                  Alert.alert('Bắt đầu sạc', 'Chức năng sắp ra mắt!')
                  setSelectedStation(null)
                }}
              >
                <Ionicons
                  name='flash'
                  size={20}
                  color='#10b981'
                  style={{ marginRight: 8 }}
                />
                <Text
                  style={[styles.actionButtonText, styles.tertiaryButtonText]}
                >
                  Bắt đầu sạc
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    )
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Ionicons name='arrow-back' size={24} color='#1f2937' />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Bản đồ trạm sạc</Text>
        <View style={styles.headerButtons}>
          <TouchableOpacity onPress={loadStations} style={styles.refreshButton}>
            <Ionicons name='refresh' size={24} color='#1f2937' />
          </TouchableOpacity>
          {showDirections && (
            <TouchableOpacity
              onPress={hideDirections}
              style={[styles.refreshButton, { marginLeft: 8 }]}
            >
              <Ionicons name='close' size={24} color='#ef4444' />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Map */}
      <View style={styles.mapContainer}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size='large' color='#3b82f6' />
            <Text style={styles.loadingText}>Đang tải bản đồ...</Text>
          </View>
        ) : (
          <MapView
            ref={mapRef}
            style={styles.map}
            provider={PROVIDER_GOOGLE}
            initialRegion={region}
            showsUserLocation={locationPermission}
            showsMyLocationButton={false}
            onRegionChangeComplete={setRegion}
          >
            {renderStationMarkers()}

            {/* Route polyline */}
            {showDirections && routeCoordinates.length > 0 && (
              <Polyline
                coordinates={routeCoordinates}
                strokeColor='#2563eb'
                strokeWidth={5}
                lineCap='round'
                lineJoin='round'
              />
            )}

            {/* User location marker */}
            {userLocation && (
              <Marker
                coordinate={userLocation}
                title='Vị trí của bạn'
                pinColor='blue'
              />
            )}
          </MapView>
        )}

        {/* Floating Action Buttons */}
        {!loading && (
          <View style={styles.fabContainer}>
            <TouchableOpacity
              style={styles.fab}
              onPress={centerOnUserLocation}
              disabled={!userLocation}
            >
              <Ionicons name='locate' size={24} color='#3b82f6' />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.fab, { marginTop: 12 }]}
              onPress={loadNearbyStations}
              disabled={!userLocation}
            >
              <Ionicons name='search' size={24} color='#3b82f6' />
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Station count */}
      {!loading && stations.length > 0 && (
        <View style={styles.stationCount}>
          <Ionicons name='flash' size={16} color='#3b82f6' />
          <Text style={styles.stationCountText}>
            {stations.length} trạm sạc
          </Text>
        </View>
      )}

      {/* Route Info */}
      {showDirections && routeInfo && (
        <View style={styles.routeInfo}>
          <Text style={styles.routeInfoText}>📍 {routeInfo.distance}</Text>
          <Text style={styles.routeInfoText}>⏱️ {routeInfo.duration}</Text>
        </View>
      )}

      {/* Station Modal */}
      {renderStationModal()}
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
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  backButton: {
    padding: 8,
    marginRight: 8,
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    color: '#1f2937',
  },
  refreshButton: {
    padding: 8,
    marginLeft: 8,
  },
  mapContainer: {
    flex: 1,
    position: 'relative',
  },
  map: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#64748b',
  },
  fabContainer: {
    position: 'absolute',
    right: 16,
    bottom: 100,
  },
  fab: {
    width: 48,
    height: 48,
    backgroundColor: '#ffffff',
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  stationCount: {
    position: 'absolute',
    top: 80,
    left: 16,
    backgroundColor: '#ffffff',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  stationCountText: {
    marginLeft: 6,
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: height * 0.8,
    paddingBottom: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1f2937',
    flex: 1,
  },
  closeButton: {
    padding: 4,
  },
  modalBody: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#ffffff',
  },
  availabilityText: {
    fontSize: 14,
    color: '#64748b',
  },
  infoSection: {
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoText: {
    fontSize: 16,
    color: '#374151',
    marginLeft: 12,
    flex: 1,
  },
  amenitiesContainer: {
    marginBottom: 16,
  },
  amenitiesTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 12,
  },
  amenitiesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  amenityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '50%',
    marginBottom: 8,
  },
  amenityText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#374151',
  },
  amenityTextDisabled: {
    color: '#9ca3af',
  },
  descriptionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 8,
  },
  descriptionText: {
    fontSize: 14,
    color: '#64748b',
    lineHeight: 20,
  },
  chargersTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 12,
  },
  chargerItem: {
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  chargerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  chargerNumber: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
  },
  chargerStatusBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  chargerStatusText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#ffffff',
  },
  chargerDetails: {
    fontSize: 12,
    color: '#64748b',
  },
  modalActions: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  actionButton: {
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#d1d5db',
    backgroundColor: '#ffffff',
  },
  primaryButton: {
    backgroundColor: '#3b82f6',
    borderColor: '#3b82f6',
  },
  secondaryButton: {
    backgroundColor: '#ffffff',
    borderColor: '#3b82f6',
  },
  tertiaryButton: {
    backgroundColor: '#ffffff',
    borderColor: '#10b981',
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  primaryButtonText: {
    color: '#ffffff',
  },
  secondaryButtonText: {
    color: '#3b82f6',
  },
  tertiaryButtonText: {
    color: '#10b981',
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  routeInfo: {
    position: 'absolute',
    top: 100,
    left: 20,
    right: 20,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-around',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  routeInfoText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
  },
})
