import React, { useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useAuth } from '../context/AuthContext.jsx'
import { Ionicons } from '@expo/vector-icons'

export default function RegisterScreen({ navigation }) {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  })
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const { register } = useAuth()

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const validateForm = () => {
    const { fullName, email, phone, password, confirmPassword } = formData

    if (!fullName.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập họ tên')
      return false
    }

    if (!email.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập email')
      return false
    }

    if (!email.includes('@') || !email.includes('.')) {
      Alert.alert('Lỗi', 'Email không hợp lệ')
      return false
    }

    if (!phone.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập số điện thoại')
      return false
    }

    if (phone.length < 10) {
      Alert.alert('Lỗi', 'Số điện thoại phải có ít nhất 10 chữ số')
      return false
    }

    if (!password) {
      Alert.alert('Lỗi', 'Vui lòng nhập mật khẩu')
      return false
    }

    if (password.length < 8) {
      Alert.alert('Lỗi', 'Mật khẩu phải có ít nhất 8 ký tự')
      return false
    }

    if (password !== confirmPassword) {
      Alert.alert('Lỗi', 'Mật khẩu xác nhận không khớp')
      return false
    }

    return true
  }

  const handleRegister = async () => {
    if (!validateForm()) return

    setLoading(true)

    try {
      console.log('📝 Starting registration...', formData)
      const result = await register(formData)

      if (result.success) {
        Alert.alert(
          'Đăng ký thành công! 🎉',
          'Tài khoản của bạn đã được tạo thành công.\n\nBạn đã được cấp gói dịch vụ Basic miễn phí và có thể đăng nhập ngay bây giờ.',
          [
            {
              text: 'Đăng nhập ngay',
              onPress: () => navigation.navigate('Login'),
            },
          ]
        )
      } else {
        // Handle specific error messages from backend
        let errorMessage = result.error || 'Có lỗi xảy ra khi đăng ký'

        if (errorMessage.includes('Phone number already in use')) {
          errorMessage =
            'Số điện thoại này đã được đăng ký. Vui lòng sử dụng số khác.'
        } else if (errorMessage.includes('Email is already taken')) {
          errorMessage =
            'Email này đã được đăng ký. Vui lòng sử dụng email khác.'
        } else if (errorMessage.includes('Password')) {
          errorMessage = 'Mật khẩu không đạt yêu cầu. Vui lòng thử lại.'
        }

        Alert.alert('Đăng ký thất bại', errorMessage)
      }
    } catch (error) {
      console.error('💥 Register error:', error)
      Alert.alert(
        'Lỗi kết nối',
        'Không thể kết nối đến server. Vui lòng kiểm tra kết nối mạng và thử lại.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc' }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, padding: 24 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View
            style={{ alignItems: 'center', marginBottom: 32, marginTop: 20 }}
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
              <Ionicons name='person-add' size={32} color='#ffffff' />
            </View>
            <Text
              style={{
                fontSize: 28,
                fontWeight: 'bold',
                color: '#1e293b',
                marginBottom: 8,
              }}
            >
              Tạo tài khoản
            </Text>
            <Text
              style={{
                fontSize: 16,
                color: '#64748b',
                textAlign: 'center',
              }}
            >
              Đăng ký để sử dụng dịch vụ sạc xe điện
            </Text>
          </View>

          {/* Form */}
          <View style={{ gap: 20 }}>
            {/* Full Name */}
            <View>
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: '600',
                  color: '#374151',
                  marginBottom: 8,
                }}
              >
                Họ và tên *
              </Text>
              <TextInput
                style={{
                  borderWidth: 1,
                  borderColor: '#d1d5db',
                  borderRadius: 12,
                  padding: 16,
                  fontSize: 16,
                  backgroundColor: '#ffffff',
                }}
                placeholder='Nguyễn Văn A'
                value={formData.fullName}
                onChangeText={(text) => handleInputChange('fullName', text)}
                autoCapitalize='words'
              />
            </View>

            {/* Email */}
            <View>
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: '600',
                  color: '#374151',
                  marginBottom: 8,
                }}
              >
                Email *
              </Text>
              <TextInput
                style={{
                  borderWidth: 1,
                  borderColor: '#d1d5db',
                  borderRadius: 12,
                  padding: 16,
                  fontSize: 16,
                  backgroundColor: '#ffffff',
                }}
                placeholder='email@example.com'
                value={formData.email}
                onChangeText={(text) => handleInputChange('email', text.trim())}
                keyboardType='email-address'
                autoCapitalize='none'
              />
            </View>

            {/* Phone Number */}
            <View>
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: '600',
                  color: '#374151',
                  marginBottom: 8,
                }}
              >
                Số điện thoại *
              </Text>
              <TextInput
                style={{
                  borderWidth: 1,
                  borderColor: '#d1d5db',
                  borderRadius: 12,
                  padding: 16,
                  fontSize: 16,
                  backgroundColor: '#ffffff',
                }}
                placeholder='0123456789'
                value={formData.phone}
                onChangeText={(text) => handleInputChange('phone', text)}
                keyboardType='phone-pad'
              />
            </View>

            {/* Password */}
            <View>
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: '600',
                  color: '#374151',
                  marginBottom: 8,
                }}
              >
                Mật khẩu *
              </Text>
              <View style={{ position: 'relative' }}>
                <TextInput
                  style={{
                    borderWidth: 1,
                    borderColor: '#d1d5db',
                    borderRadius: 12,
                    padding: 16,
                    paddingRight: 50,
                    fontSize: 16,
                    backgroundColor: '#ffffff',
                  }}
                  placeholder='Tối thiểu 8 ký tự'
                  value={formData.password}
                  onChangeText={(text) => handleInputChange('password', text)}
                  secureTextEntry={!showPassword}
                  autoCapitalize='none'
                />
                <TouchableOpacity
                  style={{
                    position: 'absolute',
                    right: 16,
                    top: 16,
                    padding: 4,
                  }}
                  onPress={() => setShowPassword(!showPassword)}
                >
                  <Ionicons
                    name={showPassword ? 'eye-off' : 'eye'}
                    size={20}
                    color='#64748b'
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Confirm Password */}
            <View>
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: '600',
                  color: '#374151',
                  marginBottom: 8,
                }}
              >
                Xác nhận mật khẩu *
              </Text>
              <View style={{ position: 'relative' }}>
                <TextInput
                  style={{
                    borderWidth: 1,
                    borderColor: '#d1d5db',
                    borderRadius: 12,
                    padding: 16,
                    paddingRight: 50,
                    fontSize: 16,
                    backgroundColor: '#ffffff',
                  }}
                  placeholder='Nhập lại mật khẩu'
                  value={formData.confirmPassword}
                  onChangeText={(text) =>
                    handleInputChange('confirmPassword', text)
                  }
                  secureTextEntry={!showConfirmPassword}
                  autoCapitalize='none'
                />
                <TouchableOpacity
                  style={{
                    position: 'absolute',
                    right: 16,
                    top: 16,
                    padding: 4,
                  }}
                  onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  <Ionicons
                    name={showConfirmPassword ? 'eye-off' : 'eye'}
                    size={20}
                    color='#64748b'
                  />
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* Register Button */}
          <TouchableOpacity
            style={{
              backgroundColor: loading ? '#9ca3af' : '#3b82f6',
              paddingVertical: 16,
              borderRadius: 12,
              alignItems: 'center',
              marginTop: 32,
              flexDirection: 'row',
              justifyContent: 'center',
            }}
            onPress={handleRegister}
            disabled={loading}
          >
            {loading && (
              <ActivityIndicator
                size='small'
                color='#ffffff'
                style={{ marginRight: 8 }}
              />
            )}
            <Text
              style={{
                color: '#ffffff',
                fontSize: 16,
                fontWeight: 'bold',
              }}
            >
              {loading ? 'Đang đăng ký...' : 'Tạo tài khoản'}
            </Text>
          </TouchableOpacity>

          {/* Login Link */}
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'center',
              alignItems: 'center',
              marginTop: 24,
            }}
          >
            <Text style={{ color: '#64748b', fontSize: 14 }}>
              Đã có tài khoản?
            </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Login')}>
              <Text
                style={{
                  color: '#3b82f6',
                  fontSize: 14,
                  fontWeight: '600',
                  marginLeft: 4,
                }}
              >
                Đăng nhập ngay
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
