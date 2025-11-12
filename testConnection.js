// Test script to check API connectivity
const testAddresses = [
  'http://10.0.2.2:5010',
  'http://192.168.1.3:5010',
  'http://localhost:5010',
  'http://127.0.0.1:5010',
]

const testEndpoints = ['/health', '/api/stations', '/api/sessions/user']

async function testConnection() {
  console.log('🔧 Starting connectivity test...')

  for (const address of testAddresses) {
    console.log(`\n🧪 Testing ${address}...`)

    for (const endpoint of testEndpoints) {
      try {
        console.log(`   Trying ${address}${endpoint}...`)

        const controller = new AbortController()
        const timeoutId = setTimeout(() => controller.abort(), 5000)

        const response = await fetch(`${address}${endpoint}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
          signal: controller.signal,
        })

        clearTimeout(timeoutId)

        if (response.ok) {
          console.log(`   ✅ ${endpoint}: Status ${response.status}`)
          if (endpoint === '/api/stations') {
            const data = await response.json()
            console.log(`      📊 Stations found: ${data.length || 'unknown'}`)
          }
        } else {
          console.log(`   ❌ ${endpoint}: Status ${response.status}`)
        }
      } catch (error) {
        if (error.name === 'AbortError') {
          console.log(`   ⏰ ${endpoint}: Timeout`)
        } else {
          console.log(`   💥 ${endpoint}: ${error.message}`)
        }
      }
    }
  }

  console.log('\n🏁 Connectivity test completed!')
}

// Export for use in React Native
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { testConnection }
} else {
  // Run immediately if in browser/node
  testConnection()
}
