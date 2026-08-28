import { router, type Href, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppNavigationMenu } from '@/components/app-navigation-menu';
import { TeachingPostCard } from '@/components/teaching-post-card';
import { UserAvatar } from '@/components/user-avatar';
import {
  getTutorDirectoryDetail,
  type TutorDirectoryItem,
} from '@/lib/tutor-directory';
import type { TeachingPost } from '@/types/auth';

const ACCENT = '#2563EB';
const SOFT_ACCENT = '#EFF6FF';
const TUTOR_DIRECTORY_ROUTE = '/tutors' as Href;

const modeLabels = {
  online: 'Trực tuyến',
  offline: 'Trực tiếp',
  hybrid: 'Trực tuyến và trực tiếp',
} as const;

export default function TutorDirectoryDetailScreen() {
  const params = useLocalSearchParams<{ id: string | string[] }>();
  const tutorId = Array.isArray(params.id) ? params.id[0] : params.id;
  const [tutor, setTutor] = useState<TutorDirectoryItem | null>(null);
  const [posts, setPosts] = useState<TeachingPost[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!tutorId) {
      return undefined;
    }

    let isActive = true;

    getTutorDirectoryDetail(tutorId).then(({ data, error }) => {
      if (!isActive) return;
      if (error || !data) {
        setErrorMessage('Không tìm thấy gia sư hoặc chưa thể tải dữ liệu.');
      } else {
        setTutor(data.tutor);
        setPosts(data.posts);
        setErrorMessage(null);
      }
      setIsLoading(false);
    });

    return () => {
      isActive = false;
    };
  }, [tutorId]);

  const visibleErrorMessage = tutorId
    ? errorMessage
    : 'Đường dẫn gia sư không hợp lệ.';

  if (visibleErrorMessage) {
    return (
      <SafeAreaView style={styles.centered}>
        <Text style={styles.errorIcon}>!</Text>
        <Text style={styles.errorTitle}>Không thể mở hồ sơ gia sư</Text>
        <Text style={styles.stateText}>
          {visibleErrorMessage || 'Không tìm thấy thông tin gia sư.'}
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.replace(TUTOR_DIRECTORY_ROUTE)}
          style={styles.backLink}>
          <Text style={styles.backLinkText}>Về danh sách gia sư</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  if (isLoading) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator color={ACCENT} size="large" />
        <Text style={styles.stateText}>Đang tải thông tin gia sư...</Text>
      </SafeAreaView>
    );
  }

  if (!tutor) {
    return (
      <SafeAreaView style={styles.centered}>
        <Text style={styles.errorIcon}>!</Text>
        <Text style={styles.errorTitle}>Không thể mở hồ sơ gia sư</Text>
        <Text style={styles.stateText}>Không tìm thấy thông tin gia sư.</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.replace(TUTOR_DIRECTORY_ROUTE)}
          style={styles.backLink}>
          <Text style={styles.backLinkText}>Về danh sách gia sư</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.container}>
          <View style={styles.topBar}>
            <AppNavigationMenu
              accent={ACCENT}
              activeItem="tutors"
              role="student"
              softAccent={SOFT_ACCENT}
            />
            <View style={styles.headingCopy}>
              <Text style={styles.pageTitle}>Thông tin gia sư</Text>
              <Text style={styles.pageSubtitle}>Xem chuyên môn và các lớp đang mở</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.replace(TUTOR_DIRECTORY_ROUTE)}
              style={({ pressed }) => [styles.directoryButton, pressed && styles.pressed]}>
              <Text style={styles.directoryButtonText}>Danh sách gia sư</Text>
            </Pressable>
          </View>

          <View style={styles.heroCard}>
            <View style={styles.heroIdentity}>
              <UserAvatar
                backgroundColor="#DBEAFE"
                borderRadius={27}
                fontSize={32}
                name={tutor.fullName}
                size={88}
                textColor={ACCENT}
                uri={tutor.avatarUrl}
              />
              <View style={styles.heroCopy}>
                <Text style={styles.verifiedLabel}>GIA SƯ ĐÃ XÁC THỰC</Text>
                <Text style={styles.tutorName}>{tutor.fullName}</Text>
                <Text style={styles.headline}>{tutor.headline || 'Gia sư đồng hành cùng học sinh'}</Text>
                <Text style={styles.location}>{tutor.location || 'Dạy trực tuyến, không giới hạn khu vực'}</Text>
              </View>
            </View>

            <View style={styles.statsRow}>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>{tutor.experienceYears}</Text>
                <Text style={styles.statLabel}>năm kinh nghiệm</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statValueSmall}>{tutor.hourlyRate.toLocaleString('vi-VN')}đ</Text>
                <Text style={styles.statLabel}>học phí mỗi giờ</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statValueSmall}>{modeLabels[tutor.teachingMode]}</Text>
                <Text style={styles.statLabel}>hình thức dạy</Text>
              </View>
            </View>
          </View>

          <View style={styles.profileGrid}>
            <View style={styles.profileCard}>
              <Text style={styles.sectionEyebrow}>GIỚI THIỆU</Text>
              <Text style={styles.sectionTitle}>Về gia sư</Text>
              <Text style={styles.bodyText}>{tutor.bio || 'Gia sư chưa bổ sung phần giới thiệu.'}</Text>
            </View>
            <View style={styles.profileCard}>
              <Text style={styles.sectionEyebrow}>CHUYÊN MÔN</Text>
              <Text style={styles.sectionTitle}>Môn học và cấp học</Text>
              <View style={styles.tags}>
                {tutor.subjects.map((subject) => (
                  <View key={subject} style={styles.subjectTag}>
                    <Text style={styles.subjectTagText}>{subject}</Text>
                  </View>
                ))}
                {tutor.teachingLevels.map((level) => (
                  <View key={level} style={styles.levelTag}>
                    <Text style={styles.levelTagText}>{level}</Text>
                  </View>
                ))}
              </View>
            </View>
          </View>

          <View style={styles.classHeading}>
            <View>
              <Text style={styles.sectionEyebrow}>LỚP ĐANG MỞ</Text>
              <Text style={styles.classTitle}>Lớp của {tutor.fullName}</Text>
            </View>
            <View style={styles.classCountPill}>
              <Text style={styles.classCountText}>{posts.length} lớp</Text>
            </View>
          </View>

          {posts.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyIcon}>▤</Text>
              <Text style={styles.emptyTitle}>Gia sư chưa có lớp đang mở</Text>
              <Text style={styles.stateText}>Bạn có thể quay lại sau để xem lớp mới.</Text>
            </View>
          ) : (
            <View style={styles.grid}>
              {posts.map((post) => (
                <TeachingPostCard
                  accent={ACCENT}
                  key={post.id}
                  onPress={() => router.push({ pathname: '/posts/[id]', params: { id: post.id } })}
                  post={post}
                  softAccent={SOFT_ACCENT}
                />
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F7F9FC' },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 9, backgroundColor: '#F7F9FC', padding: 24 },
  scrollContent: { flexGrow: 1 },
  container: { width: '100%', maxWidth: 1080, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 18, paddingBottom: 40, gap: 20 },
  topBar: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 13, zIndex: 20 },
  headingCopy: { flex: 1, minWidth: 180, gap: 2 },
  pageTitle: { color: '#101828', fontSize: 21, fontWeight: '900' },
  pageSubtitle: { color: '#667085', fontSize: 11 },
  directoryButton: { minHeight: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 13, borderWidth: 1, borderColor: '#BFDBFE', backgroundColor: '#FFFFFF', paddingHorizontal: 14 },
  directoryButtonText: { color: ACCENT, fontSize: 11, fontWeight: '900' },
  heroCard: { borderRadius: 27, backgroundColor: '#172554', padding: 25, gap: 22, shadowColor: '#101828', shadowOpacity: 0.13, shadowRadius: 22, shadowOffset: { width: 0, height: 10 }, elevation: 4 },
  heroIdentity: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 17 },
  heroCopy: { flex: 1, minWidth: 230, gap: 5 },
  verifiedLabel: { color: '#93C5FD', fontSize: 8, fontWeight: '900', letterSpacing: 0.8 },
  tutorName: { color: '#FFFFFF', fontSize: 27, lineHeight: 33, fontWeight: '900' },
  headline: { color: '#BFDBFE', fontSize: 13, lineHeight: 19, fontWeight: '800' },
  location: { color: '#D0D5DD', fontSize: 10 },
  statsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  statCard: { flex: 1, minWidth: 160, minHeight: 80, justifyContent: 'center', borderRadius: 16, backgroundColor: '#1E3A8A', padding: 14, gap: 3 },
  statValue: { color: '#FFFFFF', fontSize: 21, fontWeight: '900' },
  statValueSmall: { color: '#FFFFFF', fontSize: 13, lineHeight: 18, fontWeight: '900' },
  statLabel: { color: '#BFDBFE', fontSize: 9, fontWeight: '700' },
  profileGrid: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'stretch', gap: 14 },
  profileCard: { flex: 1, minWidth: 290, borderRadius: 22, borderWidth: 1, borderColor: '#EAECF0', backgroundColor: '#FFFFFF', padding: 20, gap: 11 },
  sectionEyebrow: { color: ACCENT, fontSize: 8, fontWeight: '900', letterSpacing: 0.8 },
  sectionTitle: { color: '#101828', fontSize: 17, fontWeight: '900' },
  bodyText: { color: '#475467', fontSize: 12, lineHeight: 20 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  subjectTag: { borderRadius: 999, backgroundColor: SOFT_ACCENT, paddingHorizontal: 10, paddingVertical: 6 },
  subjectTagText: { color: ACCENT, fontSize: 10, fontWeight: '900' },
  levelTag: { borderRadius: 999, borderWidth: 1, borderColor: '#D0D5DD', paddingHorizontal: 10, paddingVertical: 6 },
  levelTagText: { color: '#475467', fontSize: 10, fontWeight: '800' },
  classHeading: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 },
  classTitle: { color: '#101828', fontSize: 20, fontWeight: '900', marginTop: 4 },
  classCountPill: { borderRadius: 999, backgroundColor: SOFT_ACCENT, paddingHorizontal: 11, paddingVertical: 7 },
  classCountText: { color: ACCENT, fontSize: 10, fontWeight: '900' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'stretch', gap: 14 },
  emptyCard: { minHeight: 210, alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 22, borderWidth: 1, borderColor: '#EAECF0', backgroundColor: '#FFFFFF', padding: 24 },
  emptyIcon: { color: '#98A2B3', fontSize: 31, fontWeight: '900' },
  emptyTitle: { color: '#344054', fontSize: 15, fontWeight: '900' },
  stateText: { maxWidth: 440, color: '#667085', fontSize: 11, lineHeight: 17, textAlign: 'center' },
  errorIcon: { width: 48, height: 48, borderRadius: 15, color: '#B42318', backgroundColor: '#FEF3F2', fontSize: 25, lineHeight: 48, fontWeight: '900', textAlign: 'center' },
  errorTitle: { color: '#101828', fontSize: 18, fontWeight: '900' },
  backLink: { minHeight: 42, justifyContent: 'center', paddingHorizontal: 14 },
  backLinkText: { color: ACCENT, fontSize: 12, fontWeight: '900' },
  pressed: { opacity: 0.76, transform: [{ scale: 0.99 }] },
});
