import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '@/context/auth-context';
import type { UserRole } from '@/types/auth';

type NavigationItem = 'posts' | 'requests' | 'tutors' | 'schedule';

const TUTOR_DIRECTORY_ROUTE = '/tutors' as Href;
const SCHEDULE_ROUTE = '/schedule' as Href;

type AppNavigationMenuProps = {
  accent: string;
  activeItem: NavigationItem;
  role: UserRole;
  softAccent: string;
};

export function AppNavigationMenu({
  accent,
  activeItem,
  role,
  softAccent,
}: AppNavigationMenuProps) {
  const { signOut } = useAuth();
  const [isOpen, setIsOpen] = useState(false);

  const closeAndRun = (action: () => void) => {
    setIsOpen(false);
    action();
  };

  return (
    <View style={styles.wrapper}>
      <Pressable
        accessibilityLabel="Mở menu điều hướng"
        accessibilityRole="button"
        accessibilityState={{ expanded: isOpen }}
        onPress={() => setIsOpen((current) => !current)}
        style={({ pressed }) => [
          styles.trigger,
          { backgroundColor: accent },
          pressed && styles.pressed,
        ]}>
        <Text style={styles.triggerIcon}>☰</Text>
      </Pressable>

      {isOpen ? (
        <View accessibilityLabel="Menu điều hướng" style={styles.dropdown}>
          <Text style={styles.dropdownLabel}>ĐIỀU HƯỚNG</Text>

          <Pressable
            accessibilityRole="menuitem"
            onPress={() => closeAndRun(() => router.replace(role === 'tutor' ? '/tutor' : '/student'))}
            style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}>
            <Text style={[styles.icon, { color: accent }]}>⌂</Text>
            <Text style={styles.itemText}>Trang chủ</Text>
          </Pressable>

          <Pressable
            accessibilityRole="menuitem"
            onPress={() => closeAndRun(() => router.replace('/posts'))}
            style={({ pressed }) => [
              styles.item,
              activeItem === 'posts' && { backgroundColor: softAccent },
              pressed && styles.itemPressed,
            ]}>
            <Text style={[styles.icon, { color: accent }]}>▤</Text>
            <Text style={styles.itemText}>Tin dạy học</Text>
            {activeItem === 'posts' ? <Text style={[styles.mark, { color: accent }]}>✓</Text> : null}
          </Pressable>

          {role === 'student' ? (
            <Pressable
              accessibilityRole="menuitem"
              onPress={() => closeAndRun(() => router.replace(TUTOR_DIRECTORY_ROUTE))}
              style={({ pressed }) => [
                styles.item,
                activeItem === 'tutors' && { backgroundColor: softAccent },
                pressed && styles.itemPressed,
              ]}>
              <Text style={[styles.icon, { color: accent }]}>⌕</Text>
              <Text style={styles.itemText}>Tìm gia sư</Text>
              {activeItem === 'tutors' ? <Text style={[styles.mark, { color: accent }]}>✓</Text> : null}
            </Pressable>
          ) : null}

          <Pressable
            accessibilityRole="menuitem"
            onPress={() => closeAndRun(() => router.replace(
              role === 'tutor' ? '/tutor/requests' : '/student/requests',
            ))}
            style={({ pressed }) => [
              styles.item,
              activeItem === 'requests' && { backgroundColor: softAccent },
              pressed && styles.itemPressed,
            ]}>
            <Text style={[styles.icon, { color: accent }]}>◎</Text>
            <Text style={styles.itemText}>{role === 'tutor' ? 'Đơn ứng tuyển' : 'Đơn của tôi'}</Text>
            {activeItem === 'requests' ? <Text style={[styles.mark, { color: accent }]}>✓</Text> : null}
          </Pressable>

          <Pressable
            accessibilityRole="menuitem"
            onPress={() => closeAndRun(() => router.replace(SCHEDULE_ROUTE))}
            style={({ pressed }) => [
              styles.item,
              activeItem === 'schedule' && { backgroundColor: softAccent },
              pressed && styles.itemPressed,
            ]}>
            <Text style={[styles.icon, { color: accent }]}>▦</Text>
            <Text style={styles.itemText}>Lịch trình</Text>
            {activeItem === 'schedule' ? <Text style={[styles.mark, { color: accent }]}>✓</Text> : null}
          </Pressable>

          <Pressable
            accessibilityRole="menuitem"
            onPress={() => closeAndRun(() => router.push('/profile'))}
            style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}>
            <Text style={[styles.icon, { color: accent }]}>●</Text>
            <Text style={styles.itemText}>Hồ sơ cá nhân</Text>
          </Pressable>

          {role === 'tutor' ? (
            <Pressable
              accessibilityRole="menuitem"
              onPress={() => closeAndRun(() => router.push('/tutor/profile'))}
              style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}>
              <Text style={[styles.icon, { color: accent }]}>◆</Text>
              <Text style={styles.itemText}>Lý lịch gia sư</Text>
            </Pressable>
          ) : null}

          <View style={styles.divider} />

          <Pressable
            accessibilityRole="menuitem"
            onPress={() => closeAndRun(() => void signOut())}
            style={({ pressed }) => [styles.item, pressed && styles.signOutPressed]}>
            <Text style={[styles.icon, styles.signOutIcon]}>↪</Text>
            <Text style={styles.signOutText}>Đăng xuất</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { position: 'relative', zIndex: 30 },
  trigger: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 15,
  },
  triggerIcon: { color: '#FFFFFF', fontSize: 22, lineHeight: 24, fontWeight: '800' },
  dropdown: {
    position: 'absolute',
    top: 56,
    left: 0,
    width: 250,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: '#EAECF0',
    backgroundColor: '#FFFFFF',
    padding: 8,
    shadowColor: '#101828',
    shadowOpacity: 0.16,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
    zIndex: 30,
  },
  dropdownLabel: {
    color: '#98A2B3',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.8,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  item: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 11,
    paddingHorizontal: 11,
  },
  itemPressed: { backgroundColor: '#F2F4F7' },
  icon: { width: 20, fontSize: 18, lineHeight: 20, textAlign: 'center', fontWeight: '800' },
  itemText: { flex: 1, color: '#344054', fontSize: 14, fontWeight: '700' },
  mark: { fontSize: 13, fontWeight: '900' },
  divider: { height: 1, backgroundColor: '#EAECF0', marginVertical: 6 },
  signOutIcon: { color: '#D92D20' },
  signOutText: { flex: 1, color: '#D92D20', fontSize: 14, fontWeight: '800' },
  signOutPressed: { backgroundColor: '#FEF3F2' },
  pressed: { opacity: 0.75, transform: [{ scale: 0.98 }] },
});
