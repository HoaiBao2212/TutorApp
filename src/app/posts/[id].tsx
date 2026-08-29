import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LearningApplicationModal } from '@/components/learning-application-modal';
import { UserAvatar } from '@/components/user-avatar';
import { useAuth } from '@/context/auth-context';
import {
  applyToTeachingPost,
  getStudentApplication,
  getTeachingPost,
} from '@/lib/teaching-posts';
import type {
  LearningRequestDraft,
  LearningRequestSummary,
  TeachingPost,
} from '@/types/auth';

const themes = {
  student: { accent: '#2563EB', softAccent: '#EFF6FF' },
  tutor: { accent: '#D97706', softAccent: '#FFFBEB' },
} as const;

const modeLabels = {
  online: 'Trực tuyến',
  offline: 'Trực tiếp',
  hybrid: 'Linh hoạt',
} as const;

const requestStatusLabels = {
  pending: 'Đang chờ gia sư duyệt',
  accepted: 'Đã được chấp nhận',
  rejected: 'Gia sư đã từ chối',
  cancelled: 'Đã hủy',
} as const;

function formatDate(value: string) {
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  }).format(new Date(value));
}

function scheduleSummary(value: Record<string, unknown>) {
  return typeof value.summary === 'string' && value.summary.trim()
    ? value.summary
    : 'Gia sư sẽ trao đổi lịch cụ thể sau khi duyệt đơn';
}

export default function TeachingPostDetailScreen() {
  const params = useLocalSearchParams<{ id: string | string[] }>();
  const postId = Array.isArray(params.id) ? params.id[0] : params.id;
  const { profile, role } = useAuth();
  const theme = role === 'tutor' ? themes.tutor : themes.student;
  const [post, setPost] = useState<TeachingPost | null>(null);
  const [application, setApplication] = useState<LearningRequestSummary | null>(null);
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const loadPost = async () => {
      if (!postId) {
        setErrorMessage('Đường dẫn lớp không hợp lệ.');
        setIsLoading(false);
        return;
      }

      const { data, error } = await getTeachingPost(postId);
      if (!isMounted) return;

      if (error || !data) {
        setErrorMessage('Không tìm thấy lớp hoặc lớp không còn khả dụng.');
        setIsLoading(false);
        return;
      }

      setPost(data);

      if (role === 'student' && profile) {
        const result = await getStudentApplication(data.id, profile.id);
        if (isMounted && !result.error) setApplication(result.data);
      }

      if (isMounted) setIsLoading(false);
    };

    void loadPost();
    return () => {
      isMounted = false;
    };
  }, [postId, profile, role]);

  const submitApplication = async (draft: LearningRequestDraft) => {
    if (!post || !profile) {
      return 'Không tìm thấy lớp hoặc tài khoản học sinh.';
    }

    const { data, error } = await applyToTeachingPost(profile.id, post, draft);

    if (error || !data) {
      return 'Không thể gửi đơn ứng tuyển. Hãy kiểm tra dữ liệu và quyền RLS.';
    }

    setApplication(data);
    return null;
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator color={theme.accent} size="large" />
        <Text style={styles.mutedText}>Đang tải chi tiết lớp...</Text>
      </SafeAreaView>
    );
  }

  if (errorMessage || !post) {
    return (
      <SafeAreaView style={styles.centered}>
        <Text style={styles.errorIcon}>!</Text>
        <Text style={styles.errorTitle}>Không thể mở lớp</Text>
        <Text style={styles.mutedText}>{errorMessage}</Text>
        <Pressable onPress={() => router.replace('/posts')} style={styles.linkButton}>
          <Text style={[styles.linkText, { color: theme.accent }]}>Về danh sách lớp</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const isOwner = profile?.id === post.tutor_id;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.container}>
          <View style={styles.topBar}>
            <Pressable
              accessibilityLabel="Quay lại danh sách lớp"
              accessibilityRole="button"
              onPress={() => router.replace('/posts')}
              style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
              <Text style={styles.backIcon}>‹</Text>
            </Pressable>
            <View style={styles.headingCopy}>
              <Text style={styles.pageTitle}>Chi tiết lớp học</Text>
              <Text style={styles.pageSubtitle}>Đăng lúc {formatDate(post.created_at)}</Text>
            </View>
            {isOwner ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push({
                  pathname: '/tutor/posts/create',
                  params: { editId: post.id },
                })}
                style={({ pressed }) => [styles.editPostButton, pressed && styles.pressed]}>
                <Text style={styles.editPostIcon}>✎</Text>
                <Text style={styles.editPostText}>Chỉnh sửa lớp</Text>
              </Pressable>
            ) : null}
            <View style={[styles.statusPill, { backgroundColor: theme.softAccent }]}> 
              <View style={[styles.statusDot, { backgroundColor: theme.accent }]} />
              <Text style={[styles.statusText, { color: theme.accent }]}>Đang nhận học viên</Text>
            </View>
          </View>

          <View style={styles.contentGrid}>
            <View style={styles.mainColumn}>
              <View style={styles.heroCard}>
                <View style={styles.badgeRow}>
                  <View style={[styles.subjectBadge, { backgroundColor: theme.softAccent }]}>
                    <Text style={[styles.subjectText, { color: theme.accent }]}>
                      {post.subject?.name || 'Môn học'}
                    </Text>
                  </View>
                  {isOwner ? (
                    <View style={styles.ownerBadge}><Text style={styles.ownerText}>LỚP CỦA BẠN</Text></View>
                  ) : null}
                </View>
                <Text style={styles.postTitle}>{post.title}</Text>
                <View style={styles.quickFacts}>
                  <View style={styles.quickFact}>
                    <Text style={styles.factLabel}>Cấp học</Text>
                    <Text style={styles.factValue}>{post.grade_level}</Text>
                  </View>
                  <View style={styles.quickFact}>
                    <Text style={styles.factLabel}>Hình thức</Text>
                    <Text style={styles.factValue}>{modeLabels[post.teaching_mode]}</Text>
                  </View>
                  <View style={styles.quickFact}>
                    <Text style={styles.factLabel}>Lịch dự kiến</Text>
                    <Text style={styles.factValue}>{scheduleSummary(post.expected_schedule)}</Text>
                  </View>
                </View>
              </View>

              <View style={styles.detailCard}>
                <Text style={styles.cardEyebrow}>NỘI DUNG LỚP</Text>
                <Text style={styles.cardTitle}>Phương pháp và nội dung giảng dạy</Text>
                <Text style={styles.bodyText}>{post.description}</Text>
                {post.learning_objectives ? (
                  <View style={[styles.objectiveBox, { backgroundColor: theme.softAccent }]}>
                    <Text style={[styles.objectiveLabel, { color: theme.accent }]}>MỤC TIÊU ĐẦU RA</Text>
                    <Text style={styles.objectiveText}>{post.learning_objectives}</Text>
                  </View>
                ) : null}
              </View>

              {role === 'student' ? (
                <View style={styles.applyCard}>
                  <Text style={styles.cardEyebrow}>ỨNG TUYỂN VÀO LỚP</Text>
                  {application ? (
                    <View style={styles.successBox}>
                      <Text style={styles.successTitle}>Đơn đã được gửi</Text>
                      <Text style={styles.successText}>{requestStatusLabels[application.status]}</Text>
                      {application.status === 'accepted' && application.teaching_mode === 'online' ? (
                        <Pressable
                          accessibilityLabel="Vào lớp học trực tuyến"
                          accessibilityRole="button"
                          onPress={() => Alert.alert(
                            'Phòng học trực tuyến',
                            'Thông tin phòng học sẽ hiển thị khi gia sư cập nhật.',
                          )}
                          style={({ pressed }) => [
                            styles.enterClassButton,
                            { backgroundColor: theme.accent },
                            pressed && styles.pressed,
                          ]}>
                          <Text style={styles.enterClassButtonText}>Vào lớp học</Text>
                        </Pressable>
                      ) : null}
                    </View>
                  ) : (
                    <View style={styles.applyPrompt}>
                      <View style={styles.applyPromptCopy}>
                        <Text style={styles.cardTitle}>Bạn muốn tham gia lớp này?</Text>
                        <Text style={styles.applyDescription}>
                          Gửi mục tiêu, thời gian và hình thức học mong muốn để gia sư xem xét.
                        </Text>
                      </View>
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => setIsApplyModalOpen(true)}
                        style={({ pressed }) => [
                          styles.applyButton,
                          { backgroundColor: theme.accent },
                          pressed && styles.pressed,
                        ]}>
                        <Text style={styles.applyButtonText}>Ứng tuyển lớp học</Text>
                      </Pressable>
                    </View>
                  )}
                </View>
              ) : null}
            </View>

            <View style={styles.sideColumn}>
              <View style={[styles.rateCard, { backgroundColor: theme.softAccent }]}>
                <Text style={styles.rateLabel}>Học phí</Text>
                <Text style={[styles.rateValue, { color: theme.accent }]}>
                  {post.hourly_rate.toLocaleString('vi-VN')}đ
                </Text>
                <Text style={styles.rateUnit}>mỗi giờ học</Text>
              </View>

              <View style={styles.tutorCard}>
                <Text style={styles.cardEyebrow}>GIA SƯ ĐỨNG LỚP</Text>
                <View style={styles.tutorIdentity}>
                  <UserAvatar
                    backgroundColor={theme.softAccent}
                    borderRadius={16}
                    fontSize={18}
                    name={post.tutor?.full_name || 'Gia sư'}
                    size={49}
                    textColor={theme.accent}
                    uri={post.tutor?.avatar_url}
                  />
                  <View style={styles.tutorCopy}>
                    <Text style={styles.tutorName}>{post.tutor?.full_name || 'Gia sư'}</Text>
                    <Text style={styles.tutorRole}>Gia sư đã xác thực</Text>
                  </View>
                </View>
                <View style={styles.divider} />
                <Text style={styles.locationText}>
                  {post.location || 'Dạy trực tuyến, không giới hạn khu vực'}
                </Text>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>

      {role === 'student' ? (
        <LearningApplicationModal
          accent={theme.accent}
          initialLocation={post.location ?? ''}
          initialTeachingMode={post.teaching_mode}
          expectedSchedule={post.expected_schedule}
          onClose={() => setIsApplyModalOpen(false)}
          onSubmit={submitApplication}
          postTitle={post.title}
          softAccent={theme.softAccent}
          visible={isApplyModalOpen}
        />
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F7F9FC' },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: '#F7F9FC', padding: 24 },
  mutedText: { maxWidth: 440, color: '#667085', fontSize: 12, lineHeight: 18, textAlign: 'center' },
  errorIcon: { width: 48, height: 48, borderRadius: 15, color: '#B42318', backgroundColor: '#FEF3F2', fontSize: 25, lineHeight: 48, fontWeight: '900', textAlign: 'center' },
  errorTitle: { color: '#101828', fontSize: 18, fontWeight: '900' },
  linkButton: { minHeight: 42, justifyContent: 'center', paddingHorizontal: 14 },
  linkText: { fontSize: 13, fontWeight: '900' },
  scrollContent: { flexGrow: 1 },
  container: { width: '100%', maxWidth: 1060, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 18, paddingBottom: 40, gap: 20 },
  topBar: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 13 },
  backButton: { width: 48, height: 48, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4E7EC' },
  backIcon: { color: '#344054', fontSize: 30, lineHeight: 32 },
  headingCopy: { flex: 1, minWidth: 180, gap: 2 },
  pageTitle: { color: '#101828', fontSize: 21, fontWeight: '900' },
  pageSubtitle: { color: '#667085', fontSize: 11 },
  statusPill: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, paddingHorizontal: 11, paddingVertical: 7 },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  statusText: { fontSize: 10, fontWeight: '900' },
  editPostButton: { minHeight: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 13, backgroundColor: '#D97706', paddingHorizontal: 14 },
  editPostIcon: { color: '#FFFFFF', fontSize: 14, fontWeight: '900' },
  editPostText: { color: '#FFFFFF', fontSize: 11, fontWeight: '900' },
  contentGrid: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap: 18 },
  mainColumn: { flex: 2.2, minWidth: 290, gap: 16 },
  sideColumn: { flex: 1, minWidth: 250, gap: 14 },
  heroCard: { borderRadius: 25, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EAECF0', padding: 23, gap: 16 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  subjectBadge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  subjectText: { fontSize: 10, fontWeight: '900', letterSpacing: 0.5 },
  ownerBadge: { borderRadius: 999, backgroundColor: '#ECFDF3', paddingHorizontal: 10, paddingVertical: 5 },
  ownerText: { color: '#067647', fontSize: 9, fontWeight: '900' },
  postTitle: { color: '#101828', fontSize: 28, lineHeight: 35, fontWeight: '900' },
  quickFacts: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, borderRadius: 15, backgroundColor: '#F9FAFB', padding: 15 },
  quickFact: { flex: 1, minWidth: 120, gap: 3 },
  factLabel: { color: '#98A2B3', fontSize: 9, fontWeight: '800', textTransform: 'uppercase' },
  factValue: { color: '#344054', fontSize: 12, lineHeight: 18, fontWeight: '900' },
  detailCard: { borderRadius: 23, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EAECF0', padding: 22, gap: 11 },
  cardEyebrow: { color: '#98A2B3', fontSize: 9, fontWeight: '900', letterSpacing: 0.8 },
  cardTitle: { color: '#101828', fontSize: 17, fontWeight: '900' },
  bodyText: { color: '#475467', fontSize: 13, lineHeight: 22 },
  objectiveBox: { borderRadius: 14, padding: 14, gap: 5 },
  objectiveLabel: { fontSize: 9, fontWeight: '900', letterSpacing: 0.6 },
  objectiveText: { color: '#344054', fontSize: 12, lineHeight: 18, fontWeight: '700' },
  applyCard: { borderRadius: 23, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EAECF0', padding: 22, gap: 15 },
  applyPrompt: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 15 },
  applyPromptCopy: { flex: 1, minWidth: 230, gap: 5 },
  applyDescription: { color: '#667085', fontSize: 11, lineHeight: 17 },
  applyButton: { minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 14, paddingHorizontal: 19 },
  applyButtonText: { color: '#FFFFFF', fontSize: 13, fontWeight: '900' },
  successBox: { borderRadius: 14, borderWidth: 1, borderColor: '#ABEFC6', backgroundColor: '#ECFDF3', padding: 15, gap: 4 },
  successTitle: { color: '#067647', fontSize: 14, fontWeight: '900' },
  successText: { color: '#067647', fontSize: 11 },
  enterClassButton: { minHeight: 46, alignSelf: 'flex-start', alignItems: 'center', justifyContent: 'center', borderRadius: 13, marginTop: 8, paddingHorizontal: 18 },
  enterClassButtonText: { color: '#FFFFFF', fontSize: 12, fontWeight: '900' },
  rateCard: { alignItems: 'center', borderRadius: 22, padding: 22, gap: 4 },
  rateLabel: { color: '#667085', fontSize: 10, fontWeight: '800' },
  rateValue: { fontSize: 30, lineHeight: 35, fontWeight: '900' },
  rateUnit: { color: '#667085', fontSize: 10 },
  tutorCard: { borderRadius: 22, borderWidth: 1, borderColor: '#EAECF0', backgroundColor: '#FFFFFF', padding: 19, gap: 14 },
  tutorIdentity: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  tutorCopy: { flex: 1, gap: 3 },
  tutorName: { color: '#101828', fontSize: 14, fontWeight: '900' },
  tutorRole: { color: '#667085', fontSize: 10 },
  divider: { height: 1, backgroundColor: '#EAECF0' },
  locationText: { color: '#667085', fontSize: 10, lineHeight: 16 },
  disabled: { opacity: 0.62 },
  pressed: { opacity: 0.76, transform: [{ scale: 0.99 }] },
});
