import React, { useState, useEffect, useRef } from 'react'
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Dimensions,
  Animated,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps'
import { Ionicons } from '@expo/vector-icons'
import { stationAPI } from '../services/api.js'

const { width, height } = Dimensions.get('window')

export default function MapScreen() {
  const [stations, setStations] = useState([])
  const [selectedStation, setSelectedStation] = useState(null)
  const [loading, setLoading] = useState(true)
  const [showDirections, setShowDirections] = useState(false)
  const [routeCoordinates, setRouteCoordinates] = useState([])
  const [distance, setDistance] = useState(null)

  const mapRef = useRef(null)
  const slideAnim = useRef(new Animated.Value(-200)).current

  // Default location: Chợ Bến Thành, Quận 1, TP.HCM
  const defaultLocation = {
    latitude: 10.7729,
    longitude: 106.698,
    latitudeDelta: 0.0922,
    longitudeDelta: 0.0421,
  }

  // Mock coordinates for stations (since API might not have lat/lng)
  const getStationCoordinates = (stationId, stationName) => {
    // Generate coordinates around Ho Chi Minh City based on station ID
    const baseLatitude = 10.7729 // Bến Thành Market
    const baseLongitude = 106.698

    // Create some variation based on station ID for demo purposes
    const latOffset = ((stationId * 31) % 100) / 1000 - 0.05 // -0.05 to 0.05
    const lngOffset = ((stationId * 17) % 100) / 1000 - 0.05 // -0.05 to 0.05

    return {
      latitude: baseLatitude + latOffset,
      longitude: baseLongitude + lngOffset,
    }
  }

  // Calculate distance between two coordinates (Haversine formula)
  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371 // Earth's radius in kilometers
    const dLat = ((lat2 - lat1) * Math.PI) / 180
    const dLon = ((lon2 - lon1) * Math.PI) / 180
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    return R * c
  }

  // Generate simple route (straight line for demo - in real app would use Google Directions API)
  const generateRoute = (start, end) => {
    // For demo, create a simple curved path
    const points = []
    const steps = 20

    for (let i = 0; i <= steps; i++) {
      const ratio = i / steps
      const lat = start.latitude + (end.latitude - start.latitude) * ratio
      const lng = start.longitude + (end.longitude - start.longitude) * ratio

      // Add slight curve for more realistic look
      const curve = Math.sin(ratio * Math.PI) * 0.01
      points.push({
        latitude: lat + curve,
        longitude: lng + curve,
      })
    }

    return points
  }

  useEffect(() => {
    loadStations()
  }, [])

  const loadStations = async () => {
    try {
      setLoading(true)
      console.log('🗺️ Loading stations for map...')

      const result = await stationAPI.getAllStations()

      if (result.success && result.data) {
        // Add coordinates to each station
        const stationsWithCoords = result.data.map((station) => {
          const coords = getStationCoordinates(station.id, station.name)
          return {
            ...station,
            ...coords,
          }
        })

        setStations(stationsWithCoords)
        console.log('✅ Stations loaded for map:', stationsWithCoords.length)
      } else {
        console.log('⚠️ No stations found')
        setStations([])
      }
    } catch (error) {
      console.error('❌ Error loading stations for map:', error)
      Alert.alert('Lỗi', 'Không thể tải danh sách trạm sạc')
      setStations([])
    } finally {
      setLoading(false)
    }
  }

  const handleStationPress = (station) => {
    const dist = calculateDistance(
      defaultLocation.latitude,
      defaultLocation.longitude,
      station.latitude,
      station.longitude
    )

    setDistance(dist.toFixed(1))
    setSelectedStation(station)
    setShowDirections(false)

    // Animate card slide up
    Animated.spring(slideAnim, {
      toValue: 0,
      useNativeDriver: true,
      tension: 100,
      friction: 8,
    }).start()

    // Focus map on station
    if (mapRef.current) {
      mapRef.current.animateToRegion(
        {
          latitude: station.latitude,
          longitude: station.longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        },
        1000
      )
    }
  }

  const handleCloseCard = () => {
    Animated.timing(slideAnim, {
      toValue: -200,
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      setSelectedStation(null)
      setShowDirections(false)
      setRouteCoordinates([])
    })
  }

  const handleStartNavigation = () => {
    if (!selectedStation) return

    const route = generateRoute(defaultLocation, selectedStation)
    setRouteCoordinates(route)
    setShowDirections(true)

    // Zoom out to show entire route
    if (mapRef.current) {
      mapRef.current.fitToCoordinates([defaultLocation, selectedStation], {
        edgePadding: {
          top: 100,
          right: 50,
          bottom: 300, // Space for the card
          left: 50,
        },
        animated: true,
      })
    }

    Alert.alert(
      '🗺️ Chỉ đường',
      `Đã tìm đường từ Chợ Bến Thành đến ${selectedStation.name}\nKhoảng cách: ${distance} km`,
      [{ text: 'OK' }]
    )
  }

  const handleMyLocation = () => {
    if (mapRef.current) {
      mapRef.current.animateToRegion(defaultLocation, 1000)
    }
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size='large' color='#3b82f6' />
          <Text style={styles.loadingText}>Đang tải bản đồ...</Text>
        </View>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={styles.container}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={styles.map}
        initialRegion={defaultLocation}
        showsUserLocation={false}
        showsMyLocationButton={false}
      >
        {/* Default location marker (Chợ Bến Thành) */}
        <Marker
          coordinate={defaultLocation}
          title='Vị trí của tôi'
          description='Chợ Bến Thành, Quận 1'
          pinColor='#ff0000'
        >
          <View style={styles.userMarker}>
            <Ionicons name='person' size={20} color='#ffffff' />
          </View>
        </Marker>

        {/* Station markers */}
        {stations.map((station) => (
          <Marker
            key={station.id}
            coordinate={{
              latitude: station.latitude,
              longitude: station.longitude,
            }}
            onPress={() => handleStationPress(station)}
          >
            <View
              style={[
                styles.stationMarker,
                selectedStation?.id === station.id &&
                  styles.selectedStationMarker,
              ]}
            >
              <Ionicons name='flash' size={16} color='#ffffff' />
            </View>
          </Marker>
        ))}

        {/* Route polyline */}
        {showDirections && routeCoordinates.length > 0 && (
          <Polyline
            coordinates={routeCoordinates}
            strokeColor='#3b82f6'
            strokeWidth={3}
            lineDashPattern={[1]}
          />
        )}
      </MapView>

      {/* My location button */}
      <TouchableOpacity
        style={styles.myLocationButton}
        onPress={handleMyLocation}
      >
        <Ionicons name='locate' size={24} color='#3b82f6' />
      </TouchableOpacity>

      {/* Reload stations button */}
      <TouchableOpacity style={styles.reloadButton} onPress={loadStations}>
        <Ionicons name='refresh' size={24} color='#3b82f6' />
      </TouchableOpacity>

      {/* Station info card */}
      {selectedStation && (
        <Animated.View
          style={[
            styles.stationCard,
            {
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <View style={styles.cardHeader}>
            <View style={styles.cardTitleContainer}>
              <Ionicons name='flash' size={20} color='#10b981' />
              <Text style={styles.cardTitle}>{selectedStation.name}</Text>
            </View>
            <TouchableOpacity
              onPress={handleCloseCard}
              style={styles.closeButton}
            >
              <Ionicons name='close' size={20} color='#64748b' />
            </TouchableOpacity>
          </View>

          <View style={styles.cardContent}>
            <View style={styles.infoRow}>
              <Ionicons name='location-outline' size={16} color='#64748b' />
              <Text style={styles.infoText}>{selectedStation.address}</Text>
            </View>

            <View style={styles.infoRow}>
              <Ionicons name='map-outline' size={16} color='#64748b' />
              <Text style={styles.infoText}>Khoảng cách: {distance} km</Text>
            </View>

            {selectedStation.connectors &&
              selectedStation.connectors.length > 0 && (
                <View style={styles.infoRow}>
                  <Ionicons name='plug-outline' size={16} color='#64748b' />
                  <Text style={styles.infoText}>
                    {selectedStation.connectors.map((c) => c.type).join(', ')}
                  </Text>
                </View>
              )}
          </View>

          <TouchableOpacity
            style={[
              styles.navigationButton,
              showDirections && styles.navigationButtonActive,
            ]}
            onPress={handleStartNavigation}
          >
            <Ionicons
              name={showDirections ? 'checkmark' : 'navigate'}
              size={20}
              color='#ffffff'
            />
            <Text style={styles.navigationButtonText}>
              {showDirections ? 'Đang chỉ đường' : 'Bắt đầu chỉ đường'}
            </Text>
          </TouchableOpacity>
        </Animated.View>
      )}

      {/* Status bar */}
      <View style={styles.statusBar}>
        <Text style={styles.statusText}>
          {stations.length > 0
            ? `${stations.length} trạm sạc khả dụng`
            : 'Không có trạm sạc nào'}
        </Text>
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  map: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#64748b',
  },

  // Markers
  userMarker: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#ef4444',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  stationMarker: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#10b981',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  selectedStationMarker: {
    backgroundColor: '#3b82f6',
    transform: [{ scale: 1.2 }],
  },

  // Buttons
  myLocationButton: {
    position: 'absolute',
    top: 60,
    right: 20,
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  reloadButton: {
    position: 'absolute',
    top: 120,
    right: 20,
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },

  // Station card
  stationCard: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 40,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  cardTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
    marginLeft: 8,
  },
  closeButton: {
    padding: 4,
  },
  cardContent: {
    marginBottom: 20,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  infoText: {
    fontSize: 14,
    color: '#64748b',
    marginLeft: 12,
    flex: 1,
  },
  navigationButton: {
    backgroundColor: '#3b82f6',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  navigationButtonActive: {
    backgroundColor: '#10b981',
  },
  navigationButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },

  // Status bar
  statusBar: {
    position: 'absolute',
    top: 60,
    left: 20,
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#64748b',
  },
})
