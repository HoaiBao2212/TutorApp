import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/context/auth-context';

export default function RoleErrorScreen() {
  const { profileError, isLoading, refreshProfile, signOut } = useAuth();

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.icon}><Text style={styles.iconText}>!</Text></View>
        <Text style={styles.title}>Không xác định được vai trò</Text>
        <Text style={styles.message}>
          {profileError ?? 'Tài khoản chưa có hồ sơ học sinh hoặc gia sư hợp lệ.'}
        </Text>
        <Pressable
          accessibilityRole="button"
          disabled={isLoading}
          onPress={() => void refreshProfile()}
          style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}>
          {isLoading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.retryText}>Thử tải lại</Text>}
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => void signOut()}
          style={({ pressed }) => [styles.signOutButton, pressed && styles.pressed]}>
          <Text style={styles.signOutText}>Đăng xuất</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F7F9FC' },
  container: {
    flex: 1, width: '100%', maxWidth: 430, alignSelf: 'center',
    justifyContent: 'center', alignItems: 'center', padding: 24, gap: 16,
  },
  icon: {
    width: 64, height: 64, borderRadius: 20, backgroundColor: '#FEF3F2',
    alignItems: 'center', justifyContent: 'center',
  },
  iconText: { color: '#D92D20', fontSize: 30, fontWeight: '800' },
  title: { color: '#101828', fontSize: 22, fontWeight: '800', textAlign: 'center' },
  message: {
    color: '#667085', fontSize: 14, lineHeight: 21,
    textAlign: 'center', marginBottom: 8,
  },
  retryButton: {
    width: '100%', minHeight: 50, borderRadius: 14, backgroundColor: '#2563EB',
    alignItems: 'center', justifyContent: 'center',
  },
  retryText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  signOutButton: {
    width: '100%', minHeight: 48, borderRadius: 14, borderWidth: 1,
    borderColor: '#D0D5DD', alignItems: 'center', justifyContent: 'center',
  },
  signOutText: { color: '#344054', fontSize: 14, fontWeight: '700' },
  pressed: { opacity: 0.82 },
});
