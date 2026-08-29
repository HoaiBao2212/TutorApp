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
import { LearningRequestCard } from '@/components/learning-request-card';
import { ScheduleAcceptanceModal } from '@/components/schedule-acceptance-modal';
import { useAuth } from '@/context/auth-context';
import {
  cancelLearningRequest,
  listStudentLearningRequests,
  listTutorLearningRequests,
  respondToLearningRequest,
} from '@/lib/learning-requests';
import type { LearningRequest, LearningRequestStatus, UserRole } from '@/types/auth';

type LearningRequestsScreenProps = {
  viewerRole: Extract<UserRole, 'student' | 'tutor'>;
};

const themes = {
  student: { accent: '#2563EB', softAccent: '#EFF6FF' },
  tutor: { accent: '#D97706', softAccent: '#FFFBEB' },
} as const;

const filters: { value: 'all' | LearningRequestStatus; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'pending', label: 'Đang chờ' },
  { value: 'accepted', label: 'Đã nhận' },
  { value: 'rejected', label: 'Từ chối' },
  { value: 'cancelled', label: 'Đã hủy' },
];

export function LearningRequestsScreen({ viewerRole }: LearningRequestsScreenProps) {
  const { profile } = useAuth();
  const theme = themes[viewerRole];
  const [requests, setRequests] = useState<LearningRequest[]>([]);
  const [activeFilter, setActiveFilter] = useState<'all' | LearningRequestStatus>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [acceptingRequest, setAcceptingRequest] = useState<LearningRequest | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchRequests = useCallback(async (refresh = false) => {
    if (!profile) return;
    if (refresh) setIsRefreshing(true);

    const result = viewerRole === 'tutor'
      ? await listTutorLearningRequests(profile.id)
      : await listStudentLearningRequests(profile.id);

    if (result.error) {
      setErrorMessage('Không thể tải đơn ứng tuyển. Hãy kiểm tra quyền RLS của learning_requests.');
    } else {
      setRequests(result.data);
      setErrorMessage(null);
    }
    setIsLoading(false);
    setIsRefreshing(false);
  }, [profile, viewerRole]);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      if (!profile) return undefined;

      const result = viewerRole === 'tutor'
        ? listTutorLearningRequests(profile.id)
        : listStudentLearningRequests(profile.id);

      result.then(({ data, error }) => {
        if (!isActive) return;
        if (error) {
          setErrorMessage('Không thể tải đơn ứng tuyển. Hãy kiểm tra quyền RLS của learning_requests.');
        } else {
          setRequests(data);
          setErrorMessage(null);
        }
        setIsLoading(false);
      });

      return () => {
        isActive = false;
      };
    }, [profile, viewerRole]),
  );

  const filteredRequests = useMemo(
    () => activeFilter === 'all'
      ? requests
      : requests.filter((request) => request.status === activeFilter),
    [activeFilter, requests],
  );
  const pendingCount = requests.filter((request) => request.status === 'pending').length;
  const acceptedCount = requests.filter((request) => request.status === 'accepted').length;

  const updateRequest = async (
    request: LearningRequest,
    status: Extract<LearningRequestStatus, 'rejected' | 'cancelled'>,
  ) => {
    if (!profile) return;

    setUpdatingId(request.id);
    setErrorMessage(null);
    const result = status === 'cancelled'
      ? await cancelLearningRequest(request.id, profile.id)
      : await respondToLearningRequest(request.id, profile.id, status);
    setUpdatingId(null);

    if (result.error) {
      setErrorMessage(
        status === 'cancelled'
          ? 'Không thể hủy đơn. Chỉ đơn đang chờ mới được hủy.'
          : 'Không thể xử lý đơn. Đơn có thể đã được thay đổi trước đó.',
      );
      return;
    }

    setRequests((current) => current.map((item) => (
      item.id === request.id
        ? {
            ...item,
            status,
            responded_at: status === 'cancelled' ? item.responded_at : new Date().toISOString(),
          }
        : item
    )));
  };

  const acceptRequest = async (scheduledDates: string[]) => {
    if (!profile || !acceptingRequest) return 'Không tìm thấy đơn ứng tuyển.';

    setUpdatingId(acceptingRequest.id);
    setErrorMessage(null);
    const result = await respondToLearningRequest(
      acceptingRequest.id,
      profile.id,
      'accepted',
      scheduledDates,
    );
    setUpdatingId(null);

    if (result.error) {
      return 'Không thể chấp nhận đơn. Hãy kiểm tra migration hoặc đơn có thể đã được xử lý.';
    }

    await fetchRequests();
    setAcceptingRequest(null);
    return null;
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            colors={[theme.accent]}
            onRefresh={() => void fetchRequests(true)}
            refreshing={isRefreshing}
            tintColor={theme.accent}
          />
        }
        showsVerticalScrollIndicator={false}>
        <View style={styles.container}>
          <View style={styles.topBar}>
            <AppNavigationMenu
              accent={theme.accent}
              activeItem="requests"
              role={viewerRole}
              softAccent={theme.softAccent}
            />
            <View style={styles.headingCopy}>
              <Text style={styles.pageTitle}>
                {viewerRole === 'tutor' ? 'Đơn ứng tuyển học sinh' : 'Đơn ứng tuyển của tôi'}
              </Text>
              <Text style={styles.pageSubtitle}>
                {viewerRole === 'tutor'
                  ? 'Xem và lựa chọn học sinh phù hợp cho lớp'
                  : 'Theo dõi trạng thái các lớp bạn đã ứng tuyển'}
              </Text>
            </View>
          </View>

          <View style={[styles.hero, { backgroundColor: theme.softAccent }]}>
            <View style={styles.heroCopy}>
              <Text style={[styles.heroEyebrow, { color: theme.accent }]}>QUẢN LÝ ỨNG TUYỂN</Text>
              <Text style={styles.heroTitle}>
                {viewerRole === 'tutor' ? 'Đừng bỏ lỡ học sinh phù hợp' : 'Mọi đơn đăng ký trong một nơi'}
              </Text>
              <Text style={styles.heroText}>
                {viewerRole === 'tutor'
                  ? 'Đọc mục tiêu, lịch mong muốn rồi chấp nhận hoặc từ chối từng đơn.'
                  : 'Bạn có thể hủy đơn khi gia sư chưa phản hồi.'}
              </Text>
            </View>
            <View style={styles.statsRow}>
              <View style={styles.statCard}>
                <Text style={[styles.statValue, { color: theme.accent }]}>{pendingCount}</Text>
                <Text style={styles.statLabel}>đang chờ</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.acceptedValue}>{acceptedCount}</Text>
                <Text style={styles.statLabel}>đã nhận</Text>
              </View>
            </View>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.filters}>
              {filters.map((filter) => {
                const selected = activeFilter === filter.value;
                return (
                  <Pressable
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    key={filter.value}
                    onPress={() => setActiveFilter(filter.value)}
                    style={[
                      styles.filterChip,
                      selected && { borderColor: theme.accent, backgroundColor: theme.softAccent },
                    ]}>
                    <Text style={[styles.filterText, selected && { color: theme.accent }]}>{filter.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>

          {errorMessage ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}

          {isLoading ? (
            <View style={styles.stateCard}>
              <ActivityIndicator color={theme.accent} size="large" />
              <Text style={styles.stateText}>Đang tải đơn ứng tuyển...</Text>
            </View>
          ) : filteredRequests.length === 0 ? (
            <View style={styles.stateCard}>
              <Text style={styles.emptyIcon}>◎</Text>
              <Text style={styles.emptyTitle}>Chưa có đơn trong mục này</Text>
              <Text style={styles.stateText}>Kéo xuống để cập nhật dữ liệu mới nhất.</Text>
            </View>
          ) : (
            <View style={styles.list}>
              {filteredRequests.map((request) => (
                <LearningRequestCard
                  accent={theme.accent}
                  isUpdating={updatingId === request.id}
                  key={request.id}
                  onAccept={() => setAcceptingRequest(request)}
                  onCancel={() => void updateRequest(request, 'cancelled')}
                  onReject={() => void updateRequest(request, 'rejected')}
                  onViewClass={() => router.push({ pathname: '/posts/[id]', params: { id: request.teaching_post_id } })}
                  request={request}
                  softAccent={theme.softAccent}
                  viewerRole={viewerRole}
                />
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      {viewerRole === 'tutor' && acceptingRequest ? (
        <ScheduleAcceptanceModal
          accent={theme.accent}
          isSubmitting={updatingId === acceptingRequest.id}
          key={acceptingRequest.id}
          onClose={() => {
            if (updatingId !== acceptingRequest.id) setAcceptingRequest(null);
          }}
          onSubmit={acceptRequest}
          request={acceptingRequest}
          softAccent={theme.softAccent}
        />
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F7F9FC' },
  scrollContent: { flexGrow: 1 },
  container: { width: '100%', maxWidth: 920, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 18, paddingBottom: 40, gap: 18 },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 13, zIndex: 20 },
  headingCopy: { flex: 1, gap: 2 },
  pageTitle: { color: '#101828', fontSize: 21, fontWeight: '900' },
  pageSubtitle: { color: '#667085', fontSize: 11 },
  hero: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 20, borderRadius: 24, padding: 22 },
  heroCopy: { flex: 1, minWidth: 250, gap: 6 },
  heroEyebrow: { fontSize: 9, fontWeight: '900', letterSpacing: 0.8 },
  heroTitle: { color: '#101828', fontSize: 24, lineHeight: 30, fontWeight: '900' },
  heroText: { color: '#667085', fontSize: 11, lineHeight: 17 },
  statsRow: { flexDirection: 'row', gap: 9 },
  statCard: { width: 92, minHeight: 80, alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: '#FFFFFF' },
  statValue: { fontSize: 25, lineHeight: 29, fontWeight: '900' },
  acceptedValue: { color: '#067647', fontSize: 25, lineHeight: 29, fontWeight: '900' },
  statLabel: { color: '#667085', fontSize: 9, fontWeight: '700' },
  filters: { flexDirection: 'row', gap: 8 },
  filterChip: { minHeight: 38, justifyContent: 'center', borderRadius: 999, borderWidth: 1, borderColor: '#D0D5DD', backgroundColor: '#FFFFFF', paddingHorizontal: 13 },
  filterText: { color: '#475467', fontSize: 11, fontWeight: '800' },
  errorBox: { borderRadius: 13, borderWidth: 1, borderColor: '#FECDCA', backgroundColor: '#FEF3F2', padding: 13 },
  errorText: { color: '#B42318', fontSize: 11, lineHeight: 17 },
  list: { gap: 13 },
  stateCard: { minHeight: 230, alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 22, borderWidth: 1, borderColor: '#EAECF0', backgroundColor: '#FFFFFF', padding: 24 },
  stateText: { color: '#667085', fontSize: 11, textAlign: 'center' },
  emptyIcon: { color: '#98A2B3', fontSize: 34, lineHeight: 38 },
  emptyTitle: { color: '#344054', fontSize: 15, fontWeight: '900' },
  pressed: { opacity: 0.74, transform: [{ scale: 0.99 }] },
});
