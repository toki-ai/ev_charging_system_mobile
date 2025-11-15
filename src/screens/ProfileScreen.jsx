import React, { useState, useEffect } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  Alert,
  ScrollView,
  Image,
  Modal,
  TextInput,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { Ionicons } from '@expo/vector-icons'
import { useAuth } from '../context/AuthContext.jsx'
import {
  getVehiclesByUserId,
  createVehicle,
  deleteVehicle,
} from '../api/vehicleAPI.js'

export default function ProfileScreen({ navigation }) {
  const { user, logout } = useAuth()
  const [vehicles, setVehicles] = useState([])
  const [loading, setLoading] = useState(false)
  const [showAddModal, setShowAddModal] = useState(false)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [selectedVehicle, setSelectedVehicle] = useState(null)
  const [newVehicle, setNewVehicle] = useState({
    model: '',
    batteryCapacity: '',
    connectorType: 'CCS',
  })
  const [saving, setSaving] = useState(false)

  const mockVehicleImages = [
    'https://p.turbosquid.com/ts-thumb/pz/n0Jwg1/8s/ext_a01/jpg/1741139135/300x300/sharp_fit_q85/34dcb4088299cec9bd0817ef284ac2dfae1b46c6/ext_a01.jpg',
    'https://cdn.houseofmodelcars.com/fit-in/1000x1000/filters:quality(100)/images/porsche5622185.jpg',
    'https://carsales.pxcrush.net/general/car/spec/S000F0C9.jpg?width=618&height=412&watermark=881609488',
    'https://imgd.aeplcdn.com/642x336/n/cw/ec/56265/f-pace-exterior-right-front-three-quarter-5.png?isig=0&q=80',
    'https://www.hobbytoys.co/cdn/shop/files/mercedesbenzmodel_2048x.png?v=1753595445',
  ]

  const getVehicleImage = (vehicleId) => {
    // Use vehicle ID to consistently get same image for same vehicle
    const index = vehicleId % mockVehicleImages.length
    return mockVehicleImages[index]
  }

  useEffect(() => {
    loadVehicles()
  }, [])

  const loadVehicles = async () => {
    setLoading(true)
    try {
      const data = await getVehiclesByUserId()
      if (data && Array.isArray(data)) {
        setVehicles(data)
      } else {
        console.log('No vehicles found')
        setVehicles([])
      }
    } catch (error) {
      console.error('Error loading vehicles:', error)
      if (error.message === 'UNAUTHORIZED') {
        logout()
        return
      }
      Alert.alert('Thông báo', 'Không thể tải danh sách xe.')
      setVehicles([])
    }
    setLoading(false)
  }

  const handleAddVehicle = async () => {
    if (!newVehicle.model) {
      Alert.alert('Lỗi', 'Vui lòng nhập model xe.')
      return
    }

    setSaving(true)
    try {
      // Get user ID from auth context
      const userData = await AsyncStorage.getItem('userData')
      if (!userData) {
        throw new Error('User data not found')
      }
      const user = JSON.parse(userData)
      const userId = user.sub || user.id || user.userId

      if (!userId) {
        throw new Error('User ID not found')
      }

      // Backend API expects: UserId, Model, BatteryCapacity, ConnectorType
      const vehicleData = {
        UserId: userId,
        Model: newVehicle.model,
        BatteryCapacity: parseFloat(newVehicle.batteryCapacity) || 75,
        ConnectorType: newVehicle.connectorType || 'CCS',
      }

      console.log('🚗 Sending vehicle data to backend:', vehicleData)
      const result = await createVehicle(vehicleData)

      console.log('✅ Vehicle successfully saved to backend database')
      Alert.alert('Thành công! 🎉', 'Xe đã được lưu vào hệ thống thành công!', [
        {
          text: 'OK',
          onPress: () => {
            setShowAddModal(false)
            setNewVehicle({
              model: '',
              batteryCapacity: '',
              connectorType: 'CCS',
            })
          },
        },
      ])

      // Reload vehicles list from backend to get the latest data including the new vehicle
      console.log('🔄 Refreshing vehicle list from backend...')
      await loadVehicles()
    } catch (error) {
      console.error('❌ Error saving vehicle to backend:', error)

      if (error.message === 'UNAUTHORIZED') {
        logout()
        return
      }

      Alert.alert('Lỗi', `Không thể lưu xe: ${error.message}`)
    }
    setSaving(false)
  }

  const handleVehiclePress = (vehicle) => {
    setSelectedVehicle(vehicle)
    setShowDetailModal(true)
  }

  const handleDeleteVehicle = async (vehicleId) => {
    Alert.alert('Xóa xe', 'Bạn có chắc chắn muốn xóa xe này?', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteVehicle(vehicleId)
            Alert.alert('Thành công', 'Đã xóa xe thành công!')
            setShowDetailModal(false)
            await loadVehicles()
          } catch (error) {
            console.error('Error deleting vehicle:', error)
            if (error.message === 'UNAUTHORIZED') {
              logout()
              return
            }
            Alert.alert('Lỗi', `Không thể xóa xe: ${error.message}`)
          }
        },
      },
    ])
  }

  const handleLogout = () => {
    Alert.alert('Đăng xuất', 'Bạn có chắc chắn muốn đăng xuất khỏi ứng dụng?', [
      {
        text: 'Hủy',
        style: 'cancel',
      },
      {
        text: 'Đăng xuất',
        style: 'destructive',
        onPress: logout,
      },
    ])
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc' }}>
      <View style={{ flex: 1, padding: 24, paddingTop: 8, paddingBottom: 100 }}>
        {/* Header */}
        <View
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 12,
            padding: 24,
            marginBottom: 24,
            alignItems: 'center',
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.1,
            shadowRadius: 4,
            elevation: 2,
          }}
        >
          <View
            style={{
              width: 80,
              height: 80,
              backgroundColor: '#3b82f6',
              borderRadius: 40,
              justifyContent: 'center',
              alignItems: 'center',
              marginBottom: 16,
            }}
          >
            <Text
              style={{
                color: '#ffffff',
                fontWeight: 'bold',
                fontSize: 32,
              }}
            >
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </Text>
          </View>
          <Text
            style={{
              fontSize: 24,
              fontWeight: 'bold',
              color: '#1e293b',
              marginBottom: 8,
            }}
          >
            {user?.name || 'Người dùng'}
          </Text>
          <Text style={{ fontSize: 16, color: '#64748b' }}>
            {user?.email || 'user@example.com'}
          </Text>
        </View>

        {/* Vehicle Slider Section */}
        <View
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 12,
            padding: 20,
            marginBottom: 24,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.1,
            shadowRadius: 4,
            elevation: 2,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 16,
            }}
          >
            <Text
              style={{
                fontSize: 18,
                fontWeight: '600',
                color: '#1e293b',
              }}
            >
              Xe của tôi ({vehicles.length})
            </Text>
            <TouchableOpacity
              style={{
                backgroundColor: '#10b981',
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 20,
                flexDirection: 'row',
                alignItems: 'center',
              }}
              onPress={() => setShowAddModal(true)}
            >
              <Ionicons name='add' size={16} color='#ffffff' />
              <Text
                style={{
                  color: '#ffffff',
                  fontWeight: '600',
                  marginLeft: 4,
                  fontSize: 12,
                }}
              >
                Thêm xe
              </Text>
            </TouchableOpacity>
          </View>

          {loading ? (
            <View style={{ padding: 32, alignItems: 'center' }}>
              <ActivityIndicator size='large' color='#3b82f6' />
              <Text style={{ marginTop: 8, color: '#64748b' }}>
                Đang tải...
              </Text>
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginHorizontal: -8 }}
            >
              {vehicles.map((vehicle, index) => (
                <TouchableOpacity
                  key={vehicle.id || index}
                  onPress={() => handleVehiclePress(vehicle)}
                  style={{
                    backgroundColor: '#ffffff',
                    borderRadius: 16,
                    padding: 16,
                    marginHorizontal: 8,
                    width: 200,
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.1,
                    shadowRadius: 4,
                    elevation: 3,
                    borderWidth: 1,
                    borderColor: '#f1f5f9',
                  }}
                >
                  <Image
                    source={{ uri: getVehicleImage(vehicle.id || index) }}
                    style={{
                      width: '100%',
                      height: 100,
                      borderRadius: 12,
                      marginBottom: 12,
                      backgroundColor: '#f8fafc',
                    }}
                    resizeMode='contain'
                  />

                  {/* Vehicle Model (Main title) */}
                  <Text
                    style={{
                      fontSize: 16,
                      fontWeight: 'bold',
                      color: '#1e293b',
                      marginBottom: 8,
                    }}
                    numberOfLines={2}
                  >
                    {vehicle.model || 'Xe điện'}
                  </Text>

                  {/* Battery Info */}
                  {vehicle.batteryCapacity && (
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        backgroundColor: '#f0f9ff',
                        paddingHorizontal: 8,
                        paddingVertical: 4,
                        borderRadius: 8,
                      }}
                    >
                      <Ionicons name='battery-half' size={16} color='#0ea5e9' />
                      <Text
                        style={{
                          fontSize: 12,
                          color: '#0ea5e9',
                          marginLeft: 4,
                          fontWeight: '600',
                        }}
                      >
                        {vehicle.batteryCapacity} kWh
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              ))}
              {/* Add Vehicle Button */}
              <TouchableOpacity
                onPress={() => setShowAddModal(true)}
                style={{
                  backgroundColor: '#f8fafc',
                  borderRadius: 16,
                  padding: 16,
                  marginHorizontal: 8,
                  width: 200,
                  justifyContent: 'center',
                  alignItems: 'center',
                  borderWidth: 2,
                  borderColor: '#e2e8f0',
                  borderStyle: 'dashed',
                }}
              >
                <View
                  style={{
                    width: 48,
                    height: 48,
                    backgroundColor: '#3b82f6',
                    borderRadius: 24,
                    justifyContent: 'center',
                    alignItems: 'center',
                    marginBottom: 12,
                  }}
                >
                  <Ionicons name='add' size={24} color='#ffffff' />
                </View>
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: '600',
                    color: '#3b82f6',
                    textAlign: 'center',
                  }}
                >
                  Thêm xe mới
                </Text>
              </TouchableOpacity>

              {vehicles.length === 0 && (
                <View
                  style={{
                    alignItems: 'center',
                    padding: 32,
                    width: 300,
                  }}
                >
                  <Ionicons name='car-outline' size={48} color='#d1d5db' />
                  <Text
                    style={{ fontSize: 16, color: '#64748b', marginTop: 8 }}
                  >
                    Chưa có xe nào
                  </Text>
                  <Text
                    style={{
                      fontSize: 12,
                      color: '#94a3b8',
                      textAlign: 'center',
                      marginTop: 4,
                    }}
                  >
                    Thêm xe đầu tiên để bắt đầu
                  </Text>
                </View>
              )}
            </ScrollView>
          )}
        </View>

        {/* Logout Button */}
        <TouchableOpacity
          style={{
            backgroundColor: '#dc2626',
            borderRadius: 12,
            padding: 16,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            marginTop: 'auto',
          }}
          onPress={handleLogout}
        >
          <Ionicons name='log-out-outline' size={20} color='#ffffff' />
          <Text
            style={{
              color: '#ffffff',
              fontWeight: '600',
              fontSize: 16,
              marginLeft: 8,
            }}
          >
            Đăng xuất
          </Text>
        </TouchableOpacity>

        {/* Add Vehicle Modal */}
        <Modal
          visible={showAddModal}
          transparent={true}
          animationType='slide'
          onRequestClose={() => setShowAddModal(false)}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: 'rgba(0, 0, 0, 0.5)',
              justifyContent: 'center',
              alignItems: 'center',
              padding: 20,
            }}
          >
            <View
              style={{
                backgroundColor: '#ffffff',
                borderRadius: 16,
                padding: 24,
                width: '100%',
                maxWidth: 400,
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 20,
                }}
              >
                <Text
                  style={{
                    fontSize: 20,
                    fontWeight: 'bold',
                    color: '#1e293b',
                  }}
                >
                  Thêm xe mới
                </Text>
                <TouchableOpacity
                  onPress={() => setShowAddModal(false)}
                  style={{
                    padding: 4,
                  }}
                >
                  <Ionicons name='close' size={24} color='#64748b' />
                </TouchableOpacity>
              </View>

              {/* Vehicle Name */}
              <View style={{ marginBottom: 16 }}>
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: '600',
                    color: '#374151',
                    marginBottom: 8,
                  }}
                >
                  Tên xe
                </Text>

                {/* Model - Required */}
                <View style={{ marginBottom: 16 }}>
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: '600',
                      color: '#374151',
                      marginBottom: 8,
                    }}
                  >
                    Model xe *
                  </Text>
                  <TextInput
                    style={{
                      borderWidth: 1,
                      borderColor: '#d1d5db',
                      borderRadius: 8,
                      padding: 12,
                      fontSize: 16,
                      backgroundColor: '#ffffff',
                    }}
                    placeholder='Tesla Model 3 Performance'
                    value={newVehicle.model}
                    onChangeText={(text) =>
                      setNewVehicle({ ...newVehicle, model: text })
                    }
                  />
                </View>

                {/* Battery Capacity & Connector Type */}
                <View
                  style={{ flexDirection: 'row', gap: 12, marginBottom: 16 }}
                >
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: '600',
                        color: '#374151',
                        marginBottom: 8,
                      }}
                    >
                      Dung lượng pin (kWh) *
                    </Text>
                    <TextInput
                      style={{
                        borderWidth: 1,
                        borderColor: '#d1d5db',
                        borderRadius: 8,
                        padding: 12,
                        fontSize: 16,
                        backgroundColor: '#ffffff',
                      }}
                      placeholder='75'
                      keyboardType='numeric'
                      value={newVehicle.batteryCapacity}
                      onChangeText={(text) =>
                        setNewVehicle({ ...newVehicle, batteryCapacity: text })
                      }
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: '600',
                        color: '#374151',
                        marginBottom: 8,
                      }}
                    >
                      Loại cổng sạc *
                    </Text>
                    <TextInput
                      style={{
                        borderWidth: 1,
                        borderColor: '#d1d5db',
                        borderRadius: 8,
                        padding: 12,
                        fontSize: 16,
                        backgroundColor: '#ffffff',
                      }}
                      placeholder='CCS'
                      value={newVehicle.connectorType}
                      onChangeText={(text) =>
                        setNewVehicle({ ...newVehicle, connectorType: text })
                      }
                    />
                  </View>
                </View>

                {/* Action Buttons */}
                <View
                  style={{
                    flexDirection: 'row',
                    gap: 12,
                  }}
                >
                  <TouchableOpacity
                    style={{
                      flex: 1,
                      backgroundColor: '#f1f5f9',
                      paddingVertical: 12,
                      paddingHorizontal: 16,
                      borderRadius: 8,
                      alignItems: 'center',
                    }}
                    onPress={() => setShowAddModal(false)}
                  >
                    <Text
                      style={{
                        color: '#64748b',
                        fontWeight: '600',
                        fontSize: 16,
                      }}
                    >
                      Hủy
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={{
                      flex: 1,
                      backgroundColor: saving ? '#9ca3af' : '#10b981',
                      paddingVertical: 12,
                      paddingHorizontal: 16,
                      borderRadius: 8,
                      alignItems: 'center',
                      flexDirection: 'row',
                      justifyContent: 'center',
                    }}
                    onPress={handleAddVehicle}
                    disabled={saving}
                  >
                    {saving ? (
                      <>
                        <ActivityIndicator size='small' color='#ffffff' />
                        <Text
                          style={{
                            color: '#ffffff',
                            fontWeight: '600',
                            fontSize: 16,
                            marginLeft: 8,
                          }}
                        >
                          Đang lưu...
                        </Text>
                      </>
                    ) : (
                      <>
                        <Ionicons
                          name='cloud-upload'
                          size={16}
                          color='#ffffff'
                        />
                        <Text
                          style={{
                            color: '#ffffff',
                            fontWeight: '600',
                            fontSize: 16,
                            marginLeft: 6,
                          }}
                        >
                          Lưu vào hệ thống
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </View>
        </Modal>

        {/* Vehicle Detail Modal */}
        <Modal
          visible={showDetailModal}
          transparent={true}
          animationType='slide'
          onRequestClose={() => setShowDetailModal(false)}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: 'rgba(0, 0, 0, 0.5)',
              justifyContent: 'center',
              alignItems: 'center',
              padding: 20,
            }}
          >
            <View
              style={{
                backgroundColor: '#ffffff',
                borderRadius: 20,
                padding: 24,
                width: '100%',
                maxWidth: 400,
                maxHeight: '80%',
              }}
            >
              {selectedVehicle && (
                <ScrollView showsVerticalScrollIndicator={false}>
                  {/* Header */}
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: 20,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 20,
                        fontWeight: 'bold',
                        color: '#1e293b',
                      }}
                    >
                      Chi tiết xe
                    </Text>
                    <TouchableOpacity
                      onPress={() => setShowDetailModal(false)}
                      style={{
                        padding: 4,
                      }}
                    >
                      <Ionicons name='close' size={24} color='#64748b' />
                    </TouchableOpacity>
                  </View>

                  {/* Vehicle Image */}
                  <View
                    style={{
                      alignItems: 'center',
                      marginBottom: 20,
                    }}
                  >
                    <Image
                      source={{ uri: getVehicleImage(selectedVehicle.id) }}
                      style={{
                        width: 200,
                        height: 120,
                        borderRadius: 12,
                        backgroundColor: '#f8fafc',
                      }}
                      resizeMode='contain'
                    />
                  </View>

                  {/* Vehicle Details */}
                  <View style={{ gap: 16 }}>
                    <View>
                      <Text
                        style={{
                          fontSize: 14,
                          fontWeight: '600',
                          color: '#64748b',
                          marginBottom: 4,
                        }}
                      >
                        Model xe
                      </Text>
                      <Text
                        style={{
                          fontSize: 18,
                          fontWeight: 'bold',
                          color: '#1e293b',
                        }}
                      >
                        {selectedVehicle.model || 'Model không xác định'}
                      </Text>
                    </View>

                    {selectedVehicle.licensePlate && (
                      <View>
                        <Text
                          style={{
                            fontSize: 14,
                            fontWeight: '600',
                            color: '#64748b',
                            marginBottom: 4,
                          }}
                        >
                          Biển số
                        </Text>
                        <Text
                          style={{
                            fontSize: 16,
                            color: '#1e293b',
                          }}
                        >
                          {selectedVehicle.licensePlate}
                        </Text>
                      </View>
                    )}

                    {selectedVehicle.batteryCapacity && (
                      <View>
                        <Text
                          style={{
                            fontSize: 14,
                            fontWeight: '600',
                            color: '#64748b',
                            marginBottom: 4,
                          }}
                        >
                          Dung lượng pin
                        </Text>
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                          }}
                        >
                          <Ionicons
                            name='battery-half'
                            size={20}
                            color='#0ea5e9'
                          />
                          <Text
                            style={{
                              fontSize: 16,
                              color: '#1e293b',
                              marginLeft: 8,
                            }}
                          >
                            {selectedVehicle.batteryCapacity} kWh
                          </Text>
                        </View>
                      </View>
                    )}

                    {selectedVehicle.connectorType && (
                      <View>
                        <Text
                          style={{
                            fontSize: 14,
                            fontWeight: '600',
                            color: '#64748b',
                            marginBottom: 4,
                          }}
                        >
                          Loại cổng sạc
                        </Text>
                        <Text
                          style={{
                            fontSize: 16,
                            color: '#1e293b',
                          }}
                        >
                          {selectedVehicle.connectorType}
                        </Text>
                      </View>
                    )}

                    {selectedVehicle.year && (
                      <View>
                        <Text
                          style={{
                            fontSize: 14,
                            fontWeight: '600',
                            color: '#64748b',
                            marginBottom: 4,
                          }}
                        >
                          Năm sản xuất
                        </Text>
                        <Text
                          style={{
                            fontSize: 16,
                            color: '#1e293b',
                          }}
                        >
                          {selectedVehicle.year}
                        </Text>
                      </View>
                    )}
                  </View>

                  {/* Action Buttons */}
                  <View
                    style={{
                      marginTop: 24,
                    }}
                  >
                    <TouchableOpacity
                      style={{
                        backgroundColor: '#dc2626',
                        paddingVertical: 16,
                        paddingHorizontal: 16,
                        borderRadius: 12,
                        alignItems: 'center',
                        flexDirection: 'row',
                        justifyContent: 'center',
                      }}
                      onPress={() => handleDeleteVehicle(selectedVehicle.id)}
                    >
                      <Ionicons name='trash' size={20} color='#ffffff' />
                      <Text
                        style={{
                          color: '#ffffff',
                          fontWeight: '600',
                          fontSize: 16,
                          marginLeft: 8,
                        }}
                      >
                        Xóa xe này
                      </Text>
                    </TouchableOpacity>
                  </View>
                </ScrollView>
              )}
            </View>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  )
}
