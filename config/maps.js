// Google Maps API Configuration
export const GOOGLE_MAPS_CONFIG = {
  API_KEY: 'AIzaSyC6RY7QEJxqD4Fdgefq984P1yScSej6By4', // Your actual API key
  DIRECTIONS_URL: 'https://maps.googleapis.com/maps/api/directions/json',
  GEOCODING_URL: 'https://maps.googleapis.com/maps/api/geocode/json',
}

// Default config for directions
export const DIRECTIONS_CONFIG = {
  mode: 'driving', // driving, walking, bicycling, transit
  alternatives: false,
  avoid: [], // tolls, highways, ferries, indoor
  language: 'vi', // Vietnamese
  region: 'vn', // Vietnam
}
