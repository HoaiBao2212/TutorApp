import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { UserAvatar } from '@/components/user-avatar';
import { useAuth } from '@/context/auth-context';
import { getTutorProfile } from '@/lib/tutor-profiles';
import type { TutorProfile } from '@/types/auth';

const ACCENT = '#D97706';
const SOFT_ACCENT = '#FFFBEB';

const modeLabels = {
  online: 'Trực tuyến',
  offline: 'Trực tiếp',
  hybrid: 'Trực tuyến và trực tiếp',
} as const;

export default function TutorProfileScreen() {
  const { profile } = useAuth();
  const [tutorProfile, setTutorProfile] = useState<TutorProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      if (!profile) return undefined;

      getTutorProfile(profile.id).then(({ data, error }) => {
        if (!isActive) return;
        if (error) {
          setErrorMessage('Không thể tải lý lịch gia sư. Hãy kiểm tra kết nối và quyền RLS.');
        } else {
          setTutorProfile(data);
          setErrorMessage(null);
        }
        setIsLoading(false);
      });

      return () => {
        isActive = false;
      };
    }, [profile]),
  );

  if (isLoading) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator color={ACCENT} size="large" />
        <Text style={styles.stateText}>Đang tải lý lịch gia sư...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.container}>
          <View style={styles.topBar}>
            <Pressable
              accessibilityLabel="Quay lại trang chính gia sư"
              accessibilityRole="button"
              onPress={() => router.replace('/tutor')}
              style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
              <Text style={styles.backIcon}>‹</Text>
            </Pressable>
            <View style={styles.headingCopy}>
              <Text style={styles.pageTitle}>Lý lịch gia sư</Text>
              <Text style={styles.pageSubtitle}>Thông tin chuyên môn học sinh sẽ nhìn thấy</Text>
            </View>
          </View>

          {errorMessage ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}

          {!tutorProfile ? (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIcon}><Text style={styles.emptyIconText}>◎</Text></View>
              <Text style={styles.emptyTitle}>Bạn chưa có lý lịch gia sư</Text>
              <Text style={styles.stateText}>
                Bổ sung chuyên môn, kinh nghiệm và học phí để học sinh hiểu rõ hơn về bạn.
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/tutor/complete-profile')}
                style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
                <Text style={styles.primaryButtonText}>Hoàn thiện hồ sơ ngay</Text>
              </Pressable>
            </View>
          ) : (
            <>
              <View style={styles.heroCard}>
                <View style={styles.heroIdentity}>
                  <UserAvatar
                    backgroundColor="#FEF0C7"
                    borderRadius={27}
                    fontSize={31}
                    name={profile?.full_name || 'Gia sư'}
                    size={82}
                    textColor={ACCENT}
                    uri={profile?.avatar_url}
                  />
                  <View style={styles.heroCopy}>
                    <View style={styles.verifiedRow}>
                      <Text style={styles.name}>{profile?.full_name || 'Gia sư'}</Text>
                      <View style={styles.verifiedBadge}>
                        <Text style={styles.verifiedText}>ĐÃ XÁC THỰC</Text>
                      </View>
                    </View>
                    <Text style={styles.headline}>{tutorProfile.headline}</Text>
                    <Text style={styles.heroMeta}>
                      {tutorProfile.location || 'Dạy trực tuyến, không giới hạn khu vực'}
                    </Text>
                  </View>
                </View>

                <View style={styles.statsRow}>
                  <View style={styles.statCard}>
                    <Text style={styles.statLabel}>năm kinh nghiệm</Text>
                    <Text style={styles.statValue}>{tutorProfile.experience_years}</Text>
                  </View>
                  <View style={styles.statCard}>                    
                    <Text style={styles.statLabel}>mỗi giờ học</Text>
                    <Text style={styles.statValue}>
                      {tutorProfile.hourly_rate.toLocaleString('vi-VN')}đ
                    </Text>
                  </View>
                  <View style={styles.statCard}>
                    <Text style={styles.statLabel}>hình thức dạy</Text>
                    <Text style={styles.statValueSmall}>{modeLabels[tutorProfile.teaching_mode]}</Text>
                  </View>
                </View>
              </View>

              <View style={styles.contentGrid}>
                <View style={styles.mainColumn}>
                  <View style={styles.sectionCard}>
                    <Text style={styles.sectionEyebrow}>GIỚI THIỆU</Text>
                    <Text style={styles.sectionTitle}>Về gia sư</Text>
                    <Text style={styles.bodyText}>
                      {tutorProfile.bio || 'Gia sư chưa bổ sung phần giới thiệu bản thân.'}
                    </Text>
                  </View>

                  <View style={styles.sectionCard}>
                    <Text style={styles.sectionEyebrow}>CHUYÊN MÔN GIẢNG DẠY</Text>
                    <Text style={styles.sectionTitle}>Môn học và cấp học</Text>
                    <View style={styles.infoBlock}>
                      <Text style={styles.infoLabel}>Môn dạy</Text>
                      <View style={styles.tags}>
                        {tutorProfile.subjects.map((subject) => (
                          <View key={subject} style={styles.subjectTag}>
                            <Text style={styles.subjectTagText}>{subject}</Text>
                          </View>
                        ))}
                      </View>
                    </View>
                    <View style={styles.divider} />
                    <View style={styles.infoBlock}>
                      <Text style={styles.infoLabel}>Cấp học</Text>
                      <View style={styles.tags}>
                        {tutorProfile.teaching_levels.map((level) => (
                          <View key={level} style={styles.levelTag}>
                            <Text style={styles.levelTagText}>{level}</Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  </View>
                </View>

                <View style={styles.sideColumn}>
                  <View style={styles.sectionCard}>
                    <Text style={styles.sectionEyebrow}>HỌC VẤN</Text>
                    <Text style={styles.sideTitle}>{tutorProfile.education || 'Chưa cập nhật'}</Text>
                    {tutorProfile.qualifications ? (
                      <Text style={styles.sideText}>{tutorProfile.qualifications}</Text>
                    ) : null}
                  </View>

                  <View style={styles.sectionCard}>
                    <Text style={styles.sectionEyebrow}>THÔNG TIN DẠY HỌC</Text>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Hình thức</Text>
                      <Text style={styles.detailValue}>{modeLabels[tutorProfile.teaching_mode]}</Text>
                    </View>
                    <View style={styles.divider} />
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Khu vực</Text>
                      <Text style={styles.detailValue}>{tutorProfile.location || 'Trực tuyến'}</Text>
                    </View>
                    <View style={styles.divider} />
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Học phí</Text>
                      <Text style={[styles.detailValue, styles.rateText]}>
                        {tutorProfile.hourly_rate.toLocaleString('vi-VN')}đ/giờ
                      </Text>
                    </View>
                  </View>

                  <Pressable
                    accessibilityRole="button"
                    onPress={() => router.push('/tutor/complete-profile')}
                    style={({ pressed }) => [styles.fullEditButton, pressed && styles.pressed]}>
                    <Text style={styles.fullEditButtonText}>Chỉnh sửa lý lịch gia sư</Text>
                  </Pressable>
                </View>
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
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: '#F7F9FC', padding: 24 },
  scrollContent: { flexGrow: 1 },
  container: { width: '100%', maxWidth: 1060, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 18, paddingBottom: 40, gap: 20 },
  topBar: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 13 },
  backButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 15, borderWidth: 1, borderColor: '#E4E7EC', backgroundColor: '#FFFFFF' },
  backIcon: { color: '#344054', fontSize: 30, lineHeight: 32 },
  headingCopy: { flex: 1, minWidth: 190, gap: 2 },
  pageTitle: { color: '#101828', fontSize: 21, fontWeight: '900' },
  pageSubtitle: { color: '#667085', fontSize: 11 },
  editButton: { minHeight: 45, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, borderRadius: 13, backgroundColor: ACCENT, paddingHorizontal: 15 },
  editIcon: { color: '#FFFFFF', fontSize: 15, fontWeight: '900' },
  editButtonText: { color: '#FFFFFF', fontSize: 11, fontWeight: '900' },
  errorBox: { borderRadius: 13, borderWidth: 1, borderColor: '#FECDCA', backgroundColor: '#FEF3F2', padding: 13 },
  errorText: { color: '#B42318', fontSize: 11, lineHeight: 17 },
  emptyCard: { minHeight: 410, alignItems: 'center', justifyContent: 'center', gap: 11, borderRadius: 25, borderWidth: 1, borderColor: '#EAECF0', backgroundColor: '#FFFFFF', padding: 30 },
  emptyIcon: { width: 66, height: 66, alignItems: 'center', justifyContent: 'center', borderRadius: 22, backgroundColor: SOFT_ACCENT },
  emptyIconText: { color: ACCENT, fontSize: 30, fontWeight: '900' },
  emptyTitle: { color: '#101828', fontSize: 20, fontWeight: '900', textAlign: 'center' },
  stateText: { maxWidth: 460, color: '#667085', fontSize: 12, lineHeight: 18, textAlign: 'center' },
  primaryButton: { minHeight: 47, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: ACCENT, paddingHorizontal: 19, marginTop: 5 },
  primaryButtonText: { color: '#FFFFFF', fontSize: 12, fontWeight: '900' },
  heroCard: { borderRadius: 27, backgroundColor: '#1F2937', padding: 25, gap: 22, shadowColor: '#101828', shadowOpacity: 0.13, shadowRadius: 22, shadowOffset: { width: 0, height: 10 }, elevation: 4 },
  heroIdentity: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 16 },
  heroCopy: { flex: 1, minWidth: 230, gap: 5 },
  verifiedRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 9 },
  name: { color: '#FFFFFF', fontSize: 25, lineHeight: 31, fontWeight: '900' },
  verifiedBadge: { borderRadius: 999, backgroundColor: '#ECFDF3', paddingHorizontal: 8, paddingVertical: 4 },
  verifiedText: { color: '#067647', fontSize: 7, fontWeight: '900', letterSpacing: 0.6 },
  headline: { color: '#FEC84B', fontSize: 13, lineHeight: 19, fontWeight: '800' },
  heroMeta: { color: '#D0D5DD', fontSize: 10 },
  statsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  statCard: { flex: 1, minWidth: 160, minHeight: 82, justifyContent: 'center', borderRadius: 16, backgroundColor: '#344054', padding: 14, gap: 3 },
  statValue: { color: '#FFFFFF', fontSize: 18, fontWeight: '900' },
  statValueSmall: { color: '#FFFFFF', fontSize: 13, lineHeight: 18, fontWeight: '900' },
  statLabel: { color: '#D0D5DD', fontSize: 9, fontWeight: '700' },
  contentGrid: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap: 17 },
  mainColumn: { flex: 2, minWidth: 290, gap: 15 },
  sideColumn: { flex: 1, minWidth: 260, gap: 15 },
  sectionCard: { borderRadius: 22, borderWidth: 1, borderColor: '#EAECF0', backgroundColor: '#FFFFFF', padding: 20, gap: 12 },
  sectionEyebrow: { color: '#B54708', fontSize: 8, fontWeight: '900', letterSpacing: 0.8 },
  sectionTitle: { color: '#101828', fontSize: 18, fontWeight: '900' },
  bodyText: { color: '#475467', fontSize: 12, lineHeight: 21 },
  infoBlock: { gap: 9 },
  infoLabel: { color: '#667085', fontSize: 10, fontWeight: '800' },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  subjectTag: { borderRadius: 999, backgroundColor: SOFT_ACCENT, paddingHorizontal: 10, paddingVertical: 6 },
  subjectTagText: { color: '#B54708', fontSize: 10, fontWeight: '900' },
  levelTag: { borderRadius: 999, borderWidth: 1, borderColor: '#D0D5DD', backgroundColor: '#FFFFFF', paddingHorizontal: 10, paddingVertical: 6 },
  levelTagText: { color: '#475467', fontSize: 10, fontWeight: '800' },
  divider: { height: 1, backgroundColor: '#EAECF0' },
  sideTitle: { color: '#101828', fontSize: 14, lineHeight: 20, fontWeight: '900' },
  sideText: { color: '#667085', fontSize: 10, lineHeight: 16 },
  detailRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 },
  detailLabel: { color: '#667085', fontSize: 10, fontWeight: '700' },
  detailValue: { flex: 1, color: '#344054', fontSize: 10, lineHeight: 16, fontWeight: '900', textAlign: 'right' },
  rateText: { color: '#B54708' },
  fullEditButton: { minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 14, borderWidth: 1, borderColor: ACCENT, backgroundColor: SOFT_ACCENT, paddingHorizontal: 16 },
  fullEditButtonText: { color: '#B54708', fontSize: 12, fontWeight: '900' },
  pressed: { opacity: 0.76, transform: [{ scale: 0.99 }] },
});
