import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppNavigationMenu } from '@/components/app-navigation-menu';
import { UserAvatar } from '@/components/user-avatar';
import { listTutorDirectory, type TutorDirectoryItem } from '@/lib/tutor-directory';

const ACCENT = '#2563EB';
const SOFT_ACCENT = '#EFF6FF';

const modeLabels = {
  online: 'Trực tuyến',
  offline: 'Trực tiếp',
  hybrid: 'Linh hoạt',
} as const;

export default function TutorDirectoryScreen() {
  const [tutors, setTutors] = useState<TutorDirectoryItem[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadTutors = useCallback(async (refresh = false) => {
    if (refresh) setIsRefreshing(true);
    else setIsLoading(true);

    const { data, error } = await listTutorDirectory();
    if (error) {
      setErrorMessage('Không thể tải danh sách gia sư. Hãy kiểm tra kết nối và quyền RLS.');
    } else {
      setTutors(data);
      setErrorMessage(null);
    }

    setIsLoading(false);
    setIsRefreshing(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      listTutorDirectory().then(({ data, error }) => {
        if (!isActive) return;
        if (error) {
          setErrorMessage('Không thể tải danh sách gia sư. Hãy kiểm tra kết nối và quyền RLS.');
        } else {
          setTutors(data);
          setErrorMessage(null);
        }
        setIsLoading(false);
      });

      return () => {
        isActive = false;
      };
    }, []),
  );

  const filteredTutors = useMemo(() => {
    const keyword = search.trim().toLocaleLowerCase('vi-VN');
    if (!keyword) return tutors;

    return tutors.filter((tutor) => [
      tutor.fullName,
      tutor.headline,
      tutor.location ?? '',
      ...tutor.subjects,
      ...tutor.teachingLevels,
    ].some((value) => value.toLocaleLowerCase('vi-VN').includes(keyword)));
  }, [search, tutors]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            colors={[ACCENT]}
            onRefresh={() => void loadTutors(true)}
            refreshing={isRefreshing}
            tintColor={ACCENT}
          />
        }
        showsVerticalScrollIndicator={false}>
        <View style={styles.container}>
          <View style={styles.topBar}>
            <AppNavigationMenu
              accent={ACCENT}
              activeItem="tutors"
              role="student"
              softAccent={SOFT_ACCENT}
            />
            <View style={styles.headingCopy}>
              <Text style={styles.pageTitle}>Tìm gia sư</Text>
              <Text style={styles.pageSubtitle}>Khám phá gia sư và các lớp họ đang mở</Text>
            </View>
          </View>

          <View style={styles.hero}>
            <View style={styles.heroCopy}>
              <Text style={styles.heroEyebrow}>ĐỘI NGŨ GIA SƯ</Text>
              <Text style={styles.heroTitle}>Tìm người đồng hành phù hợp</Text>
              <Text style={styles.heroText}>
                Tìm theo tên, môn học, cấp học hoặc khu vực rồi xem các lớp đang nhận học viên.
              </Text>
            </View>
            <View style={styles.countCard}>
              <Text style={styles.countValue}>{tutors.length}</Text>
              <Text style={styles.countLabel}>gia sư</Text>
            </View>
          </View>

          <View style={styles.searchWrap}>
            <Text style={styles.searchIcon}>⌕</Text>
            <TextInput
              accessibilityLabel="Tìm gia sư"
              onChangeText={setSearch}
              placeholder="Tên gia sư, môn học, cấp học, khu vực..."
              placeholderTextColor="#98A2B3"
              returnKeyType="search"
              style={styles.searchInput}
              value={search}
            />
            {search ? (
              <Pressable
                accessibilityLabel="Xóa từ khóa tìm kiếm"
                accessibilityRole="button"
                onPress={() => setSearch('')}
                style={styles.clearButton}>
                <Text style={styles.clearText}>×</Text>
              </Pressable>
            ) : null}
          </View>

          {isLoading ? (
            <View style={styles.stateCard}>
              <ActivityIndicator color={ACCENT} size="large" />
              <Text style={styles.stateText}>Đang tải danh sách gia sư...</Text>
            </View>
          ) : errorMessage ? (
            <View style={styles.errorCard}>
              <Text style={styles.errorTitle}>Chưa tải được dữ liệu</Text>
              <Text style={styles.errorText}>{errorMessage}</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => void loadTutors()}
                style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}>
                <Text style={styles.retryText}>Thử lại</Text>
              </Pressable>
            </View>
          ) : filteredTutors.length === 0 ? (
            <View style={styles.stateCard}>
              <Text style={styles.emptyIcon}>◎</Text>
              <Text style={styles.emptyTitle}>Chưa tìm thấy gia sư phù hợp</Text>
              <Text style={styles.stateText}>Hãy thử từ khóa khác hoặc kéo xuống để cập nhật.</Text>
            </View>
          ) : (
            <>
              <View style={styles.resultHeading}>
                <Text style={styles.resultTitle}>Gia sư phù hợp</Text>
                <Text style={styles.resultCount}>{filteredTutors.length} kết quả</Text>
              </View>
              <View style={styles.grid}>
                {filteredTutors.map((tutor) => (
                  <Pressable
                    accessibilityLabel={`Xem gia sư ${tutor.fullName}`}
                    accessibilityRole="button"
                    key={tutor.userId}
                    onPress={() => router.push({
                      pathname: '/tutors/[id]',
                      params: { id: tutor.userId },
                    })}
                    style={({ pressed }) => [styles.tutorCard, pressed && styles.pressed]}>
                    <View style={styles.identityRow}>
                      <UserAvatar
                        backgroundColor={SOFT_ACCENT}
                        borderRadius={20}
                        fontSize={24}
                        name={tutor.fullName}
                        size={64}
                        textColor={ACCENT}
                        uri={tutor.avatarUrl}
                      />
                      <View style={styles.identityCopy}>
                        <Text numberOfLines={1} style={styles.tutorName}>{tutor.fullName}</Text>
                        <Text numberOfLines={2} style={styles.headline}>
                          {tutor.headline || 'Gia sư đồng hành cùng học sinh'}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.metaRow}>
                      <Text style={styles.metaText}>{tutor.experienceYears} năm kinh nghiệm</Text>
                      <Text style={styles.metaDot}>•</Text>
                      <Text style={styles.metaText}>{modeLabels[tutor.teachingMode]}</Text>
                    </View>

                    <View style={styles.tags}>
                      {tutor.subjects.slice(0, 3).map((subject) => (
                        <View key={subject} style={styles.tag}>
                          <Text style={styles.tagText}>{subject}</Text>
                        </View>
                      ))}
                    </View>

                    <View style={styles.cardFooter}>
                      <View>
                        <Text style={styles.rateLabel}>Học phí tham khảo</Text>
                        <Text style={styles.rateValue}>
                          {tutor.hourlyRate.toLocaleString('vi-VN')}đ/giờ
                        </Text>
                      </View>
                      <View style={styles.classPill}>
                        <Text style={styles.classCount}>{tutor.openClassCount}</Text>
                        <Text style={styles.classLabel}>lớp đang mở</Text>
                      </View>
                    </View>
                  </Pressable>
                ))}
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
  container: { width: '100%', maxWidth: 1080, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 18, paddingBottom: 40, gap: 20 },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 13, zIndex: 20 },
  headingCopy: { flex: 1, gap: 2 },
  pageTitle: { color: '#101828', fontSize: 21, fontWeight: '900' },
  pageSubtitle: { color: '#667085', fontSize: 12 },
  hero: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 20, borderRadius: 25, backgroundColor: '#172554', padding: 24 },
  heroCopy: { flex: 1, minWidth: 250, gap: 7 },
  heroEyebrow: { color: '#93C5FD', fontSize: 9, fontWeight: '900', letterSpacing: 0.9 },
  heroTitle: { color: '#FFFFFF', fontSize: 27, lineHeight: 34, fontWeight: '900' },
  heroText: { maxWidth: 650, color: '#BFDBFE', fontSize: 12, lineHeight: 19 },
  countCard: { width: 112, minHeight: 92, alignItems: 'center', justifyContent: 'center', borderRadius: 18, backgroundColor: '#FFFFFF' },
  countValue: { color: ACCENT, fontSize: 30, lineHeight: 34, fontWeight: '900' },
  countLabel: { color: '#667085', fontSize: 10, fontWeight: '800' },
  searchWrap: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 9, borderRadius: 15, borderWidth: 1, borderColor: '#D0D5DD', backgroundColor: '#FFFFFF', paddingHorizontal: 15 },
  searchIcon: { color: ACCENT, fontSize: 22, fontWeight: '900' },
  searchInput: { flex: 1, height: 50, color: '#101828', fontSize: 14 },
  clearButton: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center' },
  clearText: { color: '#667085', fontSize: 22 },
  resultHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  resultTitle: { color: '#101828', fontSize: 18, fontWeight: '900' },
  resultCount: { color: '#667085', fontSize: 11, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'stretch', gap: 14 },
  tutorCard: { flex: 1, minWidth: 300, maxWidth: 525, borderRadius: 22, borderWidth: 1, borderColor: '#EAECF0', backgroundColor: '#FFFFFF', padding: 19, gap: 14, shadowColor: '#101828', shadowOpacity: 0.05, shadowRadius: 14, shadowOffset: { width: 0, height: 7 }, elevation: 2 },
  identityRow: { flexDirection: 'row', alignItems: 'center', gap: 13 },
  identityCopy: { flex: 1, gap: 4 },
  tutorName: { color: '#101828', fontSize: 17, fontWeight: '900' },
  headline: { color: '#475467', fontSize: 11, lineHeight: 17, fontWeight: '700' },
  metaRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  metaText: { color: '#667085', fontSize: 10, fontWeight: '700' },
  metaDot: { color: '#98A2B3', fontSize: 10 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: { borderRadius: 999, backgroundColor: SOFT_ACCENT, paddingHorizontal: 9, paddingVertical: 5 },
  tagText: { color: ACCENT, fontSize: 9, fontWeight: '900' },
  cardFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, borderTopWidth: 1, borderTopColor: '#EAECF0', paddingTop: 13 },
  rateLabel: { color: '#98A2B3', fontSize: 8, fontWeight: '800' },
  rateValue: { color: '#101828', fontSize: 13, fontWeight: '900' },
  classPill: { alignItems: 'center', borderRadius: 12, backgroundColor: SOFT_ACCENT, paddingHorizontal: 11, paddingVertical: 7 },
  classCount: { color: ACCENT, fontSize: 16, fontWeight: '900' },
  classLabel: { color: '#667085', fontSize: 8, fontWeight: '700' },
  stateCard: { minHeight: 240, alignItems: 'center', justifyContent: 'center', gap: 9, borderRadius: 22, borderWidth: 1, borderColor: '#EAECF0', backgroundColor: '#FFFFFF', padding: 25 },
  stateText: { maxWidth: 440, color: '#667085', fontSize: 11, lineHeight: 17, textAlign: 'center' },
  emptyIcon: { color: '#98A2B3', fontSize: 35, fontWeight: '900' },
  emptyTitle: { color: '#344054', fontSize: 15, fontWeight: '900' },
  errorCard: { alignItems: 'center', gap: 8, borderRadius: 22, borderWidth: 1, borderColor: '#FECDCA', backgroundColor: '#FEF3F2', padding: 24 },
  errorTitle: { color: '#B42318', fontSize: 15, fontWeight: '900' },
  errorText: { color: '#B42318', fontSize: 11, textAlign: 'center' },
  retryButton: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 14 },
  retryText: { color: ACCENT, fontSize: 12, fontWeight: '900' },
  pressed: { opacity: 0.76, transform: [{ scale: 0.99 }] },
});
