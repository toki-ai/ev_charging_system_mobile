import React, { useState, useContext } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Switch,
  Alert,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { AuthContext } from '../context/AuthContext.jsx'

export default function SettingsScreen({ navigation }) {
  const { user, logout } = useContext(AuthContext)
  const [notifications, setNotifications] = useState(true)
  const [darkMode, setDarkMode] = useState(false)
  const [locationTracking, setLocationTracking] = useState(true)
  const [autoPayment, setAutoPayment] = useState(false)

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

  const handleDeleteAccount = () => {
    Alert.alert(
      'Xóa tài khoản',
      'Việc này sẽ xóa vĩnh viễn tài khoản và tất cả dữ liệu của bạn. Bạn có chắc chắn?',
      [
        {
          text: 'Hủy',
          style: 'cancel',
        },
        {
          text: 'Xóa tài khoản',
          style: 'destructive',
          onPress: () => {
            // Handle account deletion
            console.log('Delete account')
          },
        },
      ]
    )
  }

  const SettingItem = ({
    icon,
    title,
    subtitle,
    onPress,
    showArrow = true,
    rightComponent,
  }) => (
    <TouchableOpacity
      className='flex-row items-center py-4 px-6 bg-white'
      onPress={onPress}
      disabled={!onPress}
    >
      <View className='w-10 h-10 bg-slate-100 rounded-full justify-center items-center mr-4'>
        <Ionicons name={icon} size={20} color='#64748b' />
      </View>
      <View className='flex-1'>
        <Text className='text-slate-900 font-medium text-base'>{title}</Text>
        {subtitle && (
          <Text className='text-slate-600 text-sm mt-1'>{subtitle}</Text>
        )}
      </View>
      {rightComponent ||
        (showArrow && (
          <Ionicons name='chevron-forward' size={20} color='#cbd5e1' />
        ))}
    </TouchableOpacity>
  )

  const SectionHeader = ({ title }) => (
    <View className='px-6 py-3 bg-slate-50'>
      <Text className='text-slate-600 font-medium text-sm uppercase tracking-wide'>
        {title}
      </Text>
    </View>
  )

  return (
    <SafeAreaView className='flex-1 bg-slate-50'>
      <ScrollView className='flex-1'>
        {/* Header */}
        <View className='px-6 py-6 bg-white border-b border-slate-200'>
          <Text className='text-2xl font-bold text-slate-900 mb-2'>
            Cài đặt
          </Text>
          {user && (
            <View className='flex-row items-center'>
              <View className='w-12 h-12 bg-primary-500 rounded-full justify-center items-center mr-3'>
                <Text className='text-white font-bold text-lg'>
                  {user.name?.charAt(0)?.toUpperCase() || 'U'}
                </Text>
              </View>
              <View>
                <Text className='text-slate-900 font-semibold text-base'>
                  {user.name || 'Người dùng'}
                </Text>
                <Text className='text-slate-600 text-sm'>
                  {user.email || 'user@example.com'}
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* Account Section */}
        <SectionHeader title='Tài khoản' />
        <View className='bg-white border-b border-slate-200'>
          <SettingItem
            icon='person-outline'
            title='Thông tin cá nhân'
            subtitle='Chỉnh sửa hồ sơ và thông tin liên hệ'
            onPress={() => navigation.navigate('Profile')}
          />
          <SettingItem
            icon='card-outline'
            title='Phương thức thanh toán'
            subtitle='Quản lý thẻ và ví điện tử'
            onPress={() => navigation.navigate('PaymentMethods')}
          />
          <SettingItem
            icon='car-outline'
            title='Xe của tôi'
            subtitle='Quản lý thông tin xe điện'
            onPress={() => navigation.navigate('MyVehicles')}
          />
        </View>

        {/* Preferences Section */}
        <SectionHeader title='Tùy chọn' />
        <View className='bg-white border-b border-slate-200'>
          <SettingItem
            icon='notifications-outline'
            title='Thông báo'
            subtitle='Nhận thông báo về tình trạng sạc'
            showArrow={false}
            rightComponent={
              <Switch
                value={notifications}
                onValueChange={setNotifications}
                trackColor={{ false: '#e2e8f0', true: '#3b82f6' }}
                thumbColor='#ffffff'
              />
            }
          />
          <SettingItem
            icon='moon-outline'
            title='Chế độ tối'
            subtitle='Giao diện tối cho mắt'
            showArrow={false}
            rightComponent={
              <Switch
                value={darkMode}
                onValueChange={setDarkMode}
                trackColor={{ false: '#e2e8f0', true: '#3b82f6' }}
                thumbColor='#ffffff'
              />
            }
          />
          <SettingItem
            icon='location-outline'
            title='Theo dõi vị trí'
            subtitle='Cho phép ứng dụng truy cập vị trí'
            showArrow={false}
            rightComponent={
              <Switch
                value={locationTracking}
                onValueChange={setLocationTracking}
                trackColor={{ false: '#e2e8f0', true: '#3b82f6' }}
                thumbColor='#ffffff'
              />
            }
          />
          <SettingItem
            icon='flash-outline'
            title='Thanh toán tự động'
            subtitle='Tự động thanh toán sau khi sạc'
            showArrow={false}
            rightComponent={
              <Switch
                value={autoPayment}
                onValueChange={setAutoPayment}
                trackColor={{ false: '#e2e8f0', true: '#3b82f6' }}
                thumbColor='#ffffff'
              />
            }
          />
        </View>

        {/* Support Section */}
        <SectionHeader title='Hỗ trợ' />
        <View className='bg-white border-b border-slate-200'>
          <SettingItem
            icon='help-circle-outline'
            title='Trung tâm trợ giúp'
            subtitle='Câu hỏi thường gặp và hướng dẫn'
            onPress={() => navigation.navigate('Help')}
          />
          <SettingItem
            icon='chatbubble-outline'
            title='Liên hệ hỗ trợ'
            subtitle='Gửi phản hồi hoặc báo cáo lỗi'
            onPress={() => navigation.navigate('Support')}
          />
          <SettingItem
            icon='document-text-outline'
            title='Điều khoản sử dụng'
            subtitle='Chính sách và điều khoản'
            onPress={() => navigation.navigate('Terms')}
          />
          <SettingItem
            icon='shield-checkmark-outline'
            title='Chính sách bảo mật'
            subtitle='Cách chúng tôi bảo vệ dữ liệu của bạn'
            onPress={() => navigation.navigate('Privacy')}
          />
        </View>

        {/* App Info Section */}
        <SectionHeader title='Ứng dụng' />
        <View className='bg-white border-b border-slate-200'>
          <SettingItem
            icon='information-circle-outline'
            title='Về ứng dụng'
            subtitle='Phiên bản 1.0.0'
            onPress={() => navigation.navigate('About')}
          />
          <SettingItem
            icon='refresh-outline'
            title='Kiểm tra cập nhật'
            subtitle='Tìm phiên bản mới nhất'
            onPress={() => {
              Alert.alert('Thông báo', 'Bạn đang sử dụng phiên bản mới nhất')
            }}
          />
        </View>

        {/* Danger Zone */}
        <SectionHeader title='Nguy hiểm' />
        <View className='bg-white mb-8'>
          <TouchableOpacity
            className='flex-row items-center py-4 px-6'
            onPress={handleLogout}
          >
            <View className='w-10 h-10 bg-red-100 rounded-full justify-center items-center mr-4'>
              <Ionicons name='log-out-outline' size={20} color='#dc2626' />
            </View>
            <View className='flex-1'>
              <Text className='text-red-600 font-medium text-base'>
                Đăng xuất
              </Text>
              <Text className='text-red-400 text-sm mt-1'>
                Đăng xuất khỏi tài khoản hiện tại
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            className='flex-row items-center py-4 px-6 border-t border-red-100'
            onPress={handleDeleteAccount}
          >
            <View className='w-10 h-10 bg-red-100 rounded-full justify-center items-center mr-4'>
              <Ionicons name='trash-outline' size={20} color='#dc2626' />
            </View>
            <View className='flex-1'>
              <Text className='text-red-600 font-medium text-base'>
                Xóa tài khoản
              </Text>
              <Text className='text-red-400 text-sm mt-1'>
                Xóa vĩnh viễn tài khoản và dữ liệu
              </Text>
            </View>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}
