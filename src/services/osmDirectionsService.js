import { ROUTING_CONFIG, GOOGLE_MAPS_CONFIG, DIRECTIONS_CONFIG } from '../config/maps.js'

export class OSMDirectionsService {
  
  /**
   * Get directions using OSRM (OpenStreetMap Routing Machine)
   */
  static async getOSRMDirections(origin, destination, options = {}) {
    try {
      const config = { ...DIRECTIONS_CONFIG, ...options }
      
      // OSRM uses lng,lat format (reverse of lat,lng)
      const startCoord = `${origin.longitude},${origin.latitude}`
      const endCoord = `${destination.longitude},${destination.latitude}`
      
      const profile = config.mode === 'walking' ? 'foot' : 'driving'
      const url = `${ROUTING_CONFIG.OSRM_BASE_URL}/route/v1/${profile}/${startCoord};${endCoord}?overview=full&geometries=geojson&steps=true`
      
      console.log('🗺️ Calling OSRM API:', url)

      const response = await fetch(url)
      const data = await response.json()

      if (data.code === 'Ok' && data.routes && data.routes.length > 0) {
        const route = data.routes[0]
        const coordinates = route.geometry.coordinates.map(coord => ({
          latitude: coord[1],  // OSRM returns [lng, lat]
          longitude: coord[0],
        }))
        
        return {
          success: true,
          coordinates,
          distance: {
            value: route.distance, // meters
            text: this.formatDistance(route.distance)
          },
          duration: {
            value: route.duration, // seconds
            text: this.formatDuration(route.duration)
          },
          provider: 'OSRM',
        }
      } else {
        console.error('❌ OSRM API Error:', data.message || data.code)
        return {
          success: false,
          error: data.message || `OSRM returned code: ${data.code}`,
        }
      }
    } catch (error) {
      console.error('❌ OSRM API Error:', error)
      return {
        success: false,
        error: error.message,
      }
    }
  }

  /**
   * Get directions using GraphHopper
   */
  static async getGraphHopperDirections(origin, destination, options = {}) {
    try {
      const config = { ...DIRECTIONS_CONFIG, ...options }
      
      const params = new URLSearchParams({
        point: `${origin.latitude},${origin.longitude}`,
        point: `${destination.latitude},${destination.longitude}`,
        vehicle: config.mode === 'walking' ? 'foot' : 'car',
        locale: 'vi',
        calc_points: 'true',
        debug: 'true',
        elevation: 'false',
        points_encoded: 'false'
      })

      if (ROUTING_CONFIG.GRAPHHOPPER_API_KEY) {
        params.append('key', ROUTING_CONFIG.GRAPHHOPPER_API_KEY)
      }

      const url = `${ROUTING_CONFIG.GRAPHHOPPER_BASE_URL}?${params}`
      console.log('🗺️ Calling GraphHopper API')

      const response = await fetch(url)
      const data = await response.json()

      if (data.paths && data.paths.length > 0) {
        const route = data.paths[0]
        const coordinates = route.points.coordinates.map(coord => ({
          latitude: coord[1],
          longitude: coord[0],
        }))
        
        return {
          success: true,
          coordinates,
          distance: {
            value: route.distance,
            text: this.formatDistance(route.distance)
          },
          duration: {
            value: route.time / 1000, // convert ms to seconds
            text: this.formatDuration(route.time / 1000)
          },
          provider: 'GraphHopper',
        }
      } else {
        return {
          success: false,
          error: data.message || 'GraphHopper routing failed',
        }
      }
    } catch (error) {
      console.error('❌ GraphHopper API Error:', error)
      return {
        success: false,
        error: error.message,
      }
    }
  }

  /**
   * Get directions with fallback chain: OSRM -> GraphHopper -> Google -> Curved Route
   */
  static async getDirections(origin, destination, options = {}) {
    console.log('🗺️ Getting directions with OSM services...')

    // Try OSRM first (completely free)
    const osrmResult = await this.getOSRMDirections(origin, destination, options)
    if (osrmResult.success) {
      console.log('✅ Got directions from OSRM')
      return osrmResult
    }

    // Try GraphHopper as fallback
    console.log('⚠️ OSRM failed, trying GraphHopper...')
    const ghResult = await this.getGraphHopperDirections(origin, destination, options)
    if (ghResult.success) {
      console.log('✅ Got directions from GraphHopper')
      return ghResult
    }

    // Try Google as final fallback (requires API key)
    console.log('⚠️ GraphHopper failed, trying Google...')
    try {
      const { DirectionsService } = await import('./directionsService.js')
      const googleResult = await DirectionsService.getDirections(origin, destination, options)
      if (googleResult.success) {
        console.log('✅ Got directions from Google')
        return { ...googleResult, provider: 'Google' }
      }
    } catch (error) {
      console.log('❌ Google Directions not available')
    }

    // Final fallback: simple curved route
    console.log('⚠️ All routing services failed, using curved fallback')
    return this.getCurvedFallback(origin, destination)
  }

  /**
   * Simple curved route fallback
   */
  static getCurvedFallback(origin, destination) {
    const waypoints = this.createCurvedRoute(origin, destination)
    const distance = this.calculateDistance(origin, destination)
    const duration = distance / 50 * 3600 // Estimate: 50 km/h average speed

    return {
      success: true,
      coordinates: waypoints,
      distance: {
        value: distance * 1000, // convert to meters
        text: this.formatDistance(distance * 1000)
      },
      duration: {
        value: duration,
        text: this.formatDuration(duration)
      },
      provider: 'Fallback',
    }
  }

  /**
   * Create curved route between two points
   */
  static createCurvedRoute(start, end) {
    const points = [start]
    
    const midLat = (start.latitude + end.latitude) / 2
    const midLng = (start.longitude + end.longitude) / 2
    
    // Add waypoints for more realistic route
    const waypoints = [
      {
        latitude: start.latitude + (midLat - start.latitude) * 0.3,
        longitude: start.longitude + (midLng - start.longitude) * 0.2,
      },
      {
        latitude: start.latitude + (midLat - start.latitude) * 0.7,
        longitude: start.longitude + (midLng - start.longitude) * 0.8,
      },
      {
        latitude: end.latitude - (end.latitude - midLat) * 0.3,
        longitude: end.longitude - (end.longitude - midLng) * 0.2,
      }
    ]
    
    return [...points, ...waypoints, end]
  }

  /**
   * Calculate straight-line distance between two points (km)
   */
  static calculateDistance(point1, point2) {
    const R = 6371 // Earth's radius in km
    const dLat = (point2.latitude - point1.latitude) * Math.PI / 180
    const dLng = (point2.longitude - point1.longitude) * Math.PI / 180
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(point1.latitude * Math.PI / 180) * Math.cos(point2.latitude * Math.PI / 180) *
              Math.sin(dLng/2) * Math.sin(dLng/2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))
    return R * c
  }

  /**
   * Format duration for display
   */
  static formatDuration(seconds) {
    const minutes = Math.round(seconds / 60)
    if (minutes < 60) {
      return `${minutes} phút`
    } else {
      const hours = Math.floor(minutes / 60)
      const remainingMinutes = minutes % 60
      return `${hours}h ${remainingMinutes}m`
    }
  }

  /**
   * Format distance for display
   */
  static formatDistance(meters) {
    if (meters < 1000) {
      return `${Math.round(meters)} m`
    } else {
      const km = (meters / 1000).toFixed(1)
      return `${km} km`
    }
  }
}