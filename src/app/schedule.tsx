import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppNavigationMenu } from '@/components/app-navigation-menu';
import { MonthCalendar } from '@/components/month-calendar';
import { useAuth } from '@/context/auth-context';
import { listLearningSchedule } from '@/lib/learning-requests';
import type { LearningScheduleEvent } from '@/types/auth';

const themes = {
  student: { accent: '#2563EB', softAccent: '#EFF6FF' },
  tutor: { accent: '#D97706', softAccent: '#FFFBEB' },
} as const;

function formatDate(value: string) {
  return new Intl.DateTimeFormat('vi-VN', {
    weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric',
  }).format(new Date(value));
}

function formatTime(value: string) {
  return new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit', minute: '2-digit', hour12: false,
  }).format(new Date(value));
}

export default function ScheduleScreen() {
  const { profile, role } = useAuth();
  const viewerRole = role === 'tutor' ? 'tutor' : 'student';
  const theme = themes[viewerRole];
  const [events, setEvents] = useState<LearningScheduleEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadSchedule = useCallback(async (refresh = false) => {
    if (!profile) return;
    if (refresh) setIsRefreshing(true);

    const { data, error } = await listLearningSchedule(profile.id, viewerRole);
    if (error) {
      setErrorMessage('Không thể tải lịch trình. Hãy kiểm tra migration lịch học trên Supabase.');
    } else {
      setEvents(data);
      setErrorMessage(null);
    }
    setIsLoading(false);
    setIsRefreshing(false);
  }, [profile, viewerRole]);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      if (!profile) return undefined;

      listLearningSchedule(profile.id, viewerRole).then(({ data, error }) => {
        if (!isActive) return;
        if (error) {
          setErrorMessage('Không thể tải lịch trình. Hãy kiểm tra migration lịch học trên Supabase.');
        } else {
          setEvents(data);
          setErrorMessage(null);
        }
        setIsLoading(false);
      });

      return () => {
        isActive = false;
      };
    }, [profile, viewerRole]),
  );

  const upcomingEvents = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return events.filter((event) => new Date(event.ends_at) >= today).slice(0, 12);
  }, [events]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            colors={[theme.accent]}
            onRefresh={() => void loadSchedule(true)}
            refreshing={isRefreshing}
            tintColor={theme.accent}
          />
        }
        showsVerticalScrollIndicator={false}>
        <View style={styles.container}>
          <View style={styles.topBar}>
            <AppNavigationMenu
              accent={theme.accent}
              activeItem="schedule"
              role={viewerRole}
              softAccent={theme.softAccent}
            />
            <View style={styles.headingCopy}>
              <Text style={styles.pageTitle}>Lịch trình</Text>
              <Text style={styles.pageSubtitle}>
                {viewerRole === 'tutor' ? 'Theo dõi các buổi dạy đã xác nhận' : 'Theo dõi các buổi học đã được gia sư xác nhận'}
              </Text>
            </View>
          </View>

          {errorMessage ? (
            <View style={styles.errorBox}><Text style={styles.errorText}>{errorMessage}</Text></View>
          ) : null}

          {isLoading ? (
            <View style={styles.loadingCard}>
              <ActivityIndicator color={theme.accent} size="large" />
              <Text style={styles.mutedText}>Đang tải lịch trình...</Text>
            </View>
          ) : (
            <>
              <MonthCalendar
                accent={theme.accent}
                events={events}
                onEventPress={(event) => router.push({
                  pathname: '/posts/[id]',
                  params: { id: event.teaching_post_id },
                })}
                softAccent={theme.softAccent}
                title={viewerRole === 'tutor' ? 'Lịch dạy đã xác nhận' : 'Lịch học đã xác nhận'}
                viewerRole={viewerRole}
              />

              <View style={styles.agendaSection}>
                <View style={styles.agendaHeader}>
                  <View>
                    <Text style={styles.agendaTitle}>Các buổi sắp tới</Text>
                    <Text style={styles.agendaSubtitle}>{upcomingEvents.length} buổi đã lên lịch</Text>
                  </View>
                </View>

                {upcomingEvents.length === 0 ? (
                  <View style={styles.emptyCard}>
                    <Text style={styles.emptyIcon}>▦</Text>
                    <Text style={styles.emptyTitle}>Chưa có buổi học sắp tới</Text>
                    <Text style={styles.mutedText}>Lịch sẽ xuất hiện sau khi đơn được gia sư chấp nhận.</Text>
                  </View>
                ) : (
                  <View style={styles.agendaList}>
                    {upcomingEvents.map((event) => {
                      const person = viewerRole === 'tutor' ? event.student : event.tutor;
                      return (
                        <Pressable
                          accessibilityRole="button"
                          key={event.id}
                          onPress={() => router.push({
                            pathname: '/posts/[id]',
                            params: { id: event.teaching_post_id },
                          })}
                          style={({ pressed }) => [styles.agendaCard, pressed && styles.pressed]}>
                          <View style={[styles.dateBadge, { backgroundColor: theme.softAccent }]}>
                            <Text style={[styles.dateBadgeText, { color: theme.accent }]}>
                              {formatDate(event.starts_at)}
                            </Text>
                          </View>
                          <View style={styles.agendaCopy}>
                            <Text style={styles.classTitle}>{event.teaching_post?.title || 'Lớp học'}</Text>
                            <Text style={styles.agendaMeta}>
                              {formatTime(event.starts_at)} – {formatTime(event.ends_at)} · {person?.full_name || (viewerRole === 'tutor' ? 'Học sinh' : 'Gia sư')}
                            </Text>
                            <Text style={styles.locationText}>{event.location || 'Học trực tuyến'}</Text>
                          </View>
                          <Text style={[styles.arrow, { color: theme.accent }]}>›</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </View>
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F7F9FC' },
  scrollContent: { flexGrow: 1 },
  container: { width: '100%', maxWidth: 980, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 18, paddingBottom: 40, gap: 20 },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 13, zIndex: 20 },
  headingCopy: { flex: 1, gap: 2 },
  pageTitle: { color: '#101828', fontSize: 21, fontWeight: '900' },
  pageSubtitle: { color: '#667085', fontSize: 11 },
  errorBox: { borderRadius: 13, borderWidth: 1, borderColor: '#FECDCA', backgroundColor: '#FEF3F2', padding: 13 },
  errorText: { color: '#B42318', fontSize: 11, lineHeight: 17 },
  loadingCard: { minHeight: 260, alignItems: 'center', justifyContent: 'center', gap: 9, borderRadius: 22, backgroundColor: '#FFFFFF' },
  mutedText: { maxWidth: 420, color: '#667085', fontSize: 11, lineHeight: 17, textAlign: 'center' },
  agendaSection: { gap: 13 },
  agendaHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  agendaTitle: { color: '#101828', fontSize: 18, fontWeight: '900' },
  agendaSubtitle: { color: '#667085', fontSize: 10, marginTop: 3 },
  agendaList: { gap: 9 },
  agendaCard: { minHeight: 82, flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 17, borderWidth: 1, borderColor: '#EAECF0', backgroundColor: '#FFFFFF', padding: 13 },
  dateBadge: { width: 104, minHeight: 52, alignItems: 'center', justifyContent: 'center', borderRadius: 13, padding: 7 },
  dateBadgeText: { fontSize: 9, lineHeight: 14, fontWeight: '900', textAlign: 'center' },
  agendaCopy: { flex: 1, gap: 3 },
  classTitle: { color: '#101828', fontSize: 13, fontWeight: '900' },
  agendaMeta: { color: '#475467', fontSize: 10, fontWeight: '700' },
  locationText: { color: '#98A2B3', fontSize: 9 },
  arrow: { fontSize: 24, lineHeight: 26, fontWeight: '800' },
  emptyCard: { minHeight: 170, alignItems: 'center', justifyContent: 'center', gap: 7, borderRadius: 20, borderWidth: 1, borderColor: '#EAECF0', backgroundColor: '#FFFFFF', padding: 20 },
  emptyIcon: { color: '#98A2B3', fontSize: 30 },
  emptyTitle: { color: '#344054', fontSize: 14, fontWeight: '900' },
  pressed: { opacity: 0.74, transform: [{ scale: 0.99 }] },
});
