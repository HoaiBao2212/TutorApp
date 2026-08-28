import { router, type Href, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MonthCalendar } from '@/components/month-calendar';
import { UserAvatar } from '@/components/user-avatar';
import { useAuth } from '@/context/auth-context';
import { listAcceptedLearningRequests } from '@/lib/learning-requests';
import type { LearningRequest, UserRole } from '@/types/auth';

type RoleHomeProps = { role: UserRole };

const TUTOR_DIRECTORY_ROUTE = '/tutors' as Href;

const roleContent = {
  student: {
    badge: 'HỌC SINH',
    title: 'Sẵn sàng tìm gia sư?',
    description: 'Khám phá các lớp đang mở và gửi đơn ứng tuyển tới gia sư phù hợp.',
    action: 'Xem lớp đang mở',
    calendarTitle: 'Lịch học của bạn',
    metricLabel: 'Buổi học hôm nay',
    accent: '#2563EB',
    softAccent: '#EFF6FF',
  },
  tutor: {
    badge: 'GIA SƯ',
    title: 'Sẵn sàng chia sẻ kiến thức?',
    description: 'Theo dõi các lớp dạy học và kết nối với học sinh phù hợp với bạn.',
    action: 'Đến lớp của bạn',
    calendarTitle: 'Lịch dạy của bạn',
    metricLabel: 'Buổi dạy hôm nay',
    accent: '#D97706',
    softAccent: '#FFFBEB',
  },
} as const;

function isSameDay(left: Date, right: Date) {
  return left.getFullYear() === right.getFullYear()
    && left.getMonth() === right.getMonth()
    && left.getDate() === right.getDate();
}

export function RoleHome({ role }: RoleHomeProps) {
  const { profile, session, signOut } = useAuth();
  const content = roleContent[role];
  const [activeTab, setActiveTab] = useState<'home' | 'calendar'>('home');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [calendarEvents, setCalendarEvents] = useState<LearningRequest[]>([]);
  const [isCalendarLoading, setIsCalendarLoading] = useState(true);
  const [calendarError, setCalendarError] = useState<string | null>(null);
  const today = useMemo(() => new Date(), []);
  const todayEventCount = useMemo(
    () => calendarEvents.filter((event) => (
      isSameDay(new Date(event.preferred_starts_at), today)
    )).length,
    [calendarEvents, today],
  );

  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      if (!profile) return undefined;

      listAcceptedLearningRequests(profile.id, role).then(({ data, error }) => {
        if (!isActive) return;
        if (error) {
          setCalendarError('Không thể tải các buổi học đã được chấp nhận.');
        } else {
          setCalendarEvents(data);
          setCalendarError(null);
        }
        setIsCalendarLoading(false);
      });

      return () => {
        isActive = false;
      };
    }, [profile, role]),
  );

  const selectTab = (tab: 'home' | 'calendar') => {
    setActiveTab(tab);
    setIsMenuOpen(false);
  };

  const handleSignOut = () => {
    setIsMenuOpen(false);
    void signOut();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.container}>
          <View style={styles.topBar}>
            <View style={styles.menuWrapper}>
              <Pressable
                accessibilityLabel="Mở menu điều hướng"
                accessibilityRole="button"
                accessibilityState={{ expanded: isMenuOpen }}
                onPress={() => setIsMenuOpen((current) => !current)}
                style={({ pressed }) => [
                  styles.menuTrigger,
                  { backgroundColor: content.accent },
                  pressed && styles.buttonPressed,
                ]}>
                <Text style={styles.menuTriggerIcon}>☰</Text>
              </Pressable>

              {isMenuOpen ? (
                <View accessibilityLabel="Menu điều hướng" style={styles.dropdown}>
                  <Text style={styles.dropdownLabel}>ĐIỀU HƯỚNG</Text>

                  <Pressable
                    accessibilityRole="menuitem"
                    onPress={() => selectTab('home')}
                    style={({ pressed }) => [
                      styles.dropdownItem,
                      activeTab === 'home' && { backgroundColor: content.softAccent },
                      pressed && styles.dropdownItemPressed,
                    ]}>
                    <Text style={[styles.dropdownIcon, { color: content.accent }]}>⌂</Text>
                    <Text style={styles.dropdownItemText}>Trang chủ</Text>
                    {activeTab === 'home' ? (
                      <Text style={[styles.selectedMark, { color: content.accent }]}>✓</Text>
                    ) : null}
                  </Pressable>

                  <Pressable
                    accessibilityRole="menuitem"
                    onPress={() => selectTab('calendar')}
                    style={({ pressed }) => [
                      styles.dropdownItem,
                      activeTab === 'calendar' && { backgroundColor: content.softAccent },
                      pressed && styles.dropdownItemPressed,
                    ]}>
                    <Text style={[styles.dropdownIcon, { color: content.accent }]}>▦</Text>
                    <Text style={styles.dropdownItemText}>Lịch</Text>
                    {activeTab === 'calendar' ? (
                      <Text style={[styles.selectedMark, { color: content.accent }]}>✓</Text>
                    ) : null}
                  </Pressable>

                  <Pressable
                    accessibilityRole="menuitem"
                    onPress={() => {
                      setIsMenuOpen(false);
                      router.push('/posts');
                    }}
                    style={({ pressed }) => [
                      styles.dropdownItem,
                      pressed && styles.dropdownItemPressed,
                    ]}>
                    <Text style={[styles.dropdownIcon, { color: content.accent }]}>▤</Text>
                    <Text style={styles.dropdownItemText}>Tin dạy học</Text>
                  </Pressable>

                  {role === 'student' ? (
                    <Pressable
                      accessibilityRole="menuitem"
                      onPress={() => {
                        setIsMenuOpen(false);
                        router.push(TUTOR_DIRECTORY_ROUTE);
                      }}
                      style={({ pressed }) => [
                        styles.dropdownItem,
                        pressed && styles.dropdownItemPressed,
                      ]}>
                      <Text style={[styles.dropdownIcon, { color: content.accent }]}>⌕</Text>
                      <Text style={styles.dropdownItemText}>Tìm gia sư</Text>
                    </Pressable>
                  ) : null}

                  <Pressable
                    accessibilityRole="menuitem"
                    onPress={() => {
                      setIsMenuOpen(false);
                      if (role === 'tutor') {
                        router.push('/tutor/requests');
                      } else {
                        router.push('/student/requests');
                      }
                    }}
                    style={({ pressed }) => [
                      styles.dropdownItem,
                      pressed && styles.dropdownItemPressed,
                    ]}>
                    <Text style={[styles.dropdownIcon, { color: content.accent }]}>◎</Text>
                    <Text style={styles.dropdownItemText}>
                      {role === 'tutor' ? 'Đơn ứng tuyển' : 'Đơn của tôi'}
                    </Text>
                  </Pressable>

                  <Pressable
                    accessibilityRole="menuitem"
                    onPress={() => {
                      setIsMenuOpen(false);
                      router.push('/profile');
                    }}
                    style={({ pressed }) => [
                      styles.dropdownItem,
                      pressed && styles.dropdownItemPressed,
                    ]}>
                    <Text style={[styles.dropdownIcon, { color: content.accent }]}>●</Text>
                    <Text style={styles.dropdownItemText}>Hồ sơ cá nhân</Text>
                  </Pressable>

                  {role === 'tutor' ? (
                    <Pressable
                      accessibilityRole="menuitem"
                      onPress={() => {
                        setIsMenuOpen(false);
                        router.push('/tutor/profile');
                      }}
                      style={({ pressed }) => [
                        styles.dropdownItem,
                        pressed && styles.dropdownItemPressed,
                      ]}>
                      <Text style={[styles.dropdownIcon, { color: content.accent }]}>◆</Text>
                      <Text style={styles.dropdownItemText}>Lý lịch gia sư</Text>
                    </Pressable>
                  ) : null}

                  <View style={styles.dropdownDivider} />

                  <Pressable
                    accessibilityRole="menuitem"
                    onPress={handleSignOut}
                    style={({ pressed }) => [
                      styles.dropdownItem,
                      pressed && styles.signOutItemPressed,
                    ]}>
                    <Text style={[styles.dropdownIcon, styles.signOutIcon]}>↪</Text>
                    <Text style={styles.signOutItemText}>Đăng xuất</Text>
                  </Pressable>
                </View>
              ) : null}
            </View>

            <View style={styles.header}>
              <View style={styles.identity}>
                <Text numberOfLines={1} style={styles.name}>
                  {profile?.full_name || 'Người dùng'}
                </Text>
                <Text numberOfLines={1} style={styles.email}>{session?.user.email}</Text>
              </View>
              <UserAvatar
                backgroundColor={content.softAccent}
                borderRadius={15}
                fontSize={20}
                name={profile?.full_name}
                size={46}
                textColor={content.accent}
                uri={profile?.avatar_url}
              />
            </View>
          </View>

          {activeTab === 'home' ? (
            <>
              <View style={styles.hero}>
                <View style={styles.heroCopy}>
                  <View style={[styles.badge, { backgroundColor: content.softAccent }]}>
                    <Text style={[styles.badgeText, { color: content.accent }]}>
                      {content.badge}
                    </Text>
                  </View>
                  <Text style={styles.title}>{content.title}</Text>
                  <Text style={styles.description}>{content.description}</Text>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => router.push('/posts')}
                    style={({ pressed }) => [
                      styles.primaryButton,
                      { backgroundColor: content.accent },
                      pressed && styles.buttonPressed,
                    ]}>
                    <Text style={styles.primaryButtonText}>{content.action}</Text>
                  </Pressable>
                </View>

                <View style={[styles.metricCard, { backgroundColor: content.softAccent }]}>
                  <Text style={[styles.metricValue, { color: content.accent }]}>
                    {isCalendarLoading ? '–' : todayEventCount}
                  </Text>
                  <Text style={styles.metricLabel}>{content.metricLabel}</Text>
                  <View style={[styles.metricDivider, { backgroundColor: content.accent }]} />
                  <Text style={styles.metricHint}>
                    {todayEventCount > 0 ? 'Chọn ngày hôm nay để xem chi tiết' : 'Chưa có lịch học hôm nay'}
                  </Text>
                </View>
              </View>

              <View style={styles.sectionHeading}>
                <View>
                  <Text style={styles.sectionTitle}>Tổng quan lịch</Text>
                  <Text style={styles.sectionSubtitle}>Chọn một ngày để xem chi tiết</Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setActiveTab('calendar')}
                  style={({ pressed }) => [styles.viewCalendarButton, pressed && styles.buttonPressed]}>
                  <Text style={[styles.viewCalendarText, { color: content.accent }]}>Mở lịch</Text>
                </Pressable>
              </View>
            </>
          ) : (
            <View style={styles.calendarIntro}>
              <Text style={styles.calendarIntroTitle}>Lịch của tôi</Text>
              <Text style={styles.calendarIntroText}>
                Theo dõi và sắp xếp các buổi học ngay trong một nơi.
              </Text>
            </View>
          )}

          <MonthCalendar
            accent={content.accent}
            events={calendarEvents}
            isLoading={isCalendarLoading}
            onEventPress={(event) => router.push({
              pathname: '/posts/[id]',
              params: { id: event.teaching_post_id },
            })}
            softAccent={content.softAccent}
            title={content.calendarTitle}
            viewerRole={role}
          />

          {calendarError ? (
            <View style={styles.calendarErrorBox}>
              <Text style={styles.calendarErrorText}>{calendarError}</Text>
            </View>
          ) : null}

          <View style={styles.footer}>
            <View style={styles.footerDivider} />
            <View style={styles.footerContent}>
              <Text style={styles.footerBrand}>TutorApp</Text>
              <Text style={styles.footerText}>
                Bạn đang sử dụng với vai trò{' '}
                <Text style={[styles.footerRole, { color: content.accent }]}>
                  {role === 'tutor' ? 'Gia sư' : 'Học sinh'}
                </Text>
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F7F9FC' },
  scrollContent: { flexGrow: 1 },
  container: {
    width: '100%', maxWidth: 980, alignSelf: 'center',
    paddingHorizontal: 20, paddingTop: 18, paddingBottom: 32, gap: 22,
  },
  topBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    flexWrap: 'wrap', gap: 14, zIndex: 20,
  },
  menuWrapper: {
    position: 'relative', alignSelf: 'flex-start', zIndex: 30,
  },
  menuTrigger: {
    width: 48, height: 48, alignItems: 'center', justifyContent: 'center',
    borderRadius: 15, shadowColor: '#101828',
    shadowOpacity: 0.12, shadowRadius: 10, shadowOffset: { width: 0, height: 5 }, elevation: 4,
  },
  menuTriggerIcon: { color: '#FFFFFF', fontSize: 22, lineHeight: 24, fontWeight: '800' },
  dropdown: {
    position: 'absolute', top: 56, left: 0, width: 220, borderRadius: 17,
    borderWidth: 1, borderColor: '#E4E7EC', backgroundColor: '#FFFFFF', padding: 8,
    shadowColor: '#101828', shadowOpacity: 0.14, shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 }, elevation: 10, zIndex: 40,
  },
  dropdownLabel: {
    color: '#98A2B3', fontSize: 10, fontWeight: '900', letterSpacing: 0.9,
    paddingHorizontal: 11, paddingTop: 7, paddingBottom: 6,
  },
  dropdownItem: {
    minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10,
    borderRadius: 11, paddingHorizontal: 11,
  },
  dropdownItemPressed: { backgroundColor: '#F2F4F7' },
  dropdownIcon: { width: 20, fontSize: 18, lineHeight: 20, textAlign: 'center', fontWeight: '800' },
  dropdownItemText: { flex: 1, color: '#344054', fontSize: 14, fontWeight: '700' },
  selectedMark: { fontSize: 14, fontWeight: '900' },
  dropdownDivider: { height: 1, backgroundColor: '#EAECF0', marginVertical: 6 },
  signOutIcon: { color: '#D92D20' },
  signOutItemText: { flex: 1, color: '#D92D20', fontSize: 14, fontWeight: '800' },
  signOutItemPressed: { backgroundColor: '#FEF3F2' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 11, maxWidth: 260 },
  identity: { flexShrink: 1, gap: 2, alignItems: 'flex-end' },
  name: { color: '#101828', fontSize: 15, fontWeight: '800' },
  email: { color: '#667085', fontSize: 13 },
  hero: {
    flexDirection: 'row', flexWrap: 'wrap', backgroundColor: '#FFFFFF',
    borderRadius: 26, borderWidth: 1, borderColor: '#EAECF0', padding: 24, gap: 22,
    shadowColor: '#101828',
    shadowOpacity: 0.06, shadowRadius: 18, shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  heroCopy: { flex: 1, minWidth: 250, gap: 13 },
  badge: {
    alignSelf: 'flex-start', borderRadius: 999,
    paddingHorizontal: 11, paddingVertical: 6,
  },
  badgeText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
  title: { color: '#101828', fontSize: 30, lineHeight: 36, fontWeight: '800' },
  description: { color: '#667085', fontSize: 15, lineHeight: 23 },
  primaryButton: {
    alignSelf: 'flex-start', minHeight: 46, minWidth: 168, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center', marginTop: 5, paddingHorizontal: 20,
  },
  primaryButtonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  buttonPressed: { opacity: 0.88, transform: [{ scale: 0.99 }] },
  metricCard: {
    width: 190, minHeight: 170, borderRadius: 20, padding: 20,
    justifyContent: 'center', alignItems: 'flex-start',
  },
  metricValue: { fontSize: 42, lineHeight: 46, fontWeight: '900' },
  metricLabel: { color: '#344054', fontSize: 13, lineHeight: 19, fontWeight: '800' },
  metricDivider: { width: 28, height: 3, borderRadius: 2, marginVertical: 12, opacity: 0.5 },
  metricHint: { color: '#667085', fontSize: 11, lineHeight: 16 },
  sectionHeading: {
    flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16,
  },
  sectionTitle: { color: '#101828', fontSize: 20, fontWeight: '800' },
  sectionSubtitle: { color: '#667085', fontSize: 13, marginTop: 4 },
  viewCalendarButton: { minHeight: 36, justifyContent: 'center', paddingHorizontal: 4 },
  viewCalendarText: { fontSize: 13, fontWeight: '800' },
  calendarIntro: { gap: 5, paddingTop: 4 },
  calendarIntroTitle: { color: '#101828', fontSize: 26, fontWeight: '900' },
  calendarIntroText: { color: '#667085', fontSize: 14, lineHeight: 21 },
  calendarErrorBox: { borderRadius: 13, borderWidth: 1, borderColor: '#FECDCA', backgroundColor: '#FEF3F2', padding: 12 },
  calendarErrorText: { color: '#B42318', fontSize: 11, lineHeight: 17 },
  footer: { width: '100%', paddingTop: 2 },
  footerDivider: { height: 1, backgroundColor: '#E4E7EC' },
  footerContent: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    flexWrap: 'wrap', gap: 8, paddingHorizontal: 4, paddingTop: 17, paddingBottom: 4,
  },
  footerBrand: { color: '#344054', fontSize: 13, fontWeight: '900' },
  footerText: { color: '#667085', fontSize: 11, lineHeight: 17 },
  footerRole: { fontWeight: '900' },
});
