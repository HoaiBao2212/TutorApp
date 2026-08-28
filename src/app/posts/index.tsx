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
import { TeachingPostCard } from '@/components/teaching-post-card';
import { useAuth } from '@/context/auth-context';
import { listTeachingPosts, listTutorTeachingPosts } from '@/lib/teaching-posts';
import type { TeachingPost } from '@/types/auth';

const themes = {
  student: { accent: '#2563EB', softAccent: '#EFF6FF' },
  tutor: { accent: '#D97706', softAccent: '#FFFBEB' },
} as const;

export default function TeachingPostsScreen() {
  const { profile, role } = useAuth();
  const theme = role === 'tutor' ? themes.tutor : themes.student;
  const [posts, setPosts] = useState<TeachingPost[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadPosts = useCallback(async (refresh = false) => {
    if (refresh) setIsRefreshing(true);
    else setIsLoading(true);

    if (role === 'tutor' && !profile) {
      setErrorMessage('Không tìm thấy tài khoản gia sư để tải danh sách lớp.');
      setIsLoading(false);
      setIsRefreshing(false);
      return;
    }

    const { data, error } = role === 'tutor'
      ? await listTutorTeachingPosts(profile!.id)
      : await listTeachingPosts();

    if (error) {
      setErrorMessage('Không thể tải lớp đang mở. Hãy kiểm tra bảng teaching_posts và quyền RLS.');
    } else {
      setPosts(data);
      setErrorMessage(null);
    }

    setIsLoading(false);
    setIsRefreshing(false);
  }, [profile, role]);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      if (role === 'tutor' && !profile) return undefined;

      const postsResult = role === 'tutor'
        ? listTutorTeachingPosts(profile!.id)
        : listTeachingPosts();

      postsResult.then(({ data, error }) => {
        if (!isActive) return;

        if (error) {
          setErrorMessage(
            'Không thể tải lớp đang mở. Hãy kiểm tra bảng teaching_posts và quyền RLS.',
          );
        } else {
          setPosts(data);
          setErrorMessage(null);
        }
        setIsLoading(false);
      });

      return () => {
        isActive = false;
      };
    }, [profile, role]),
  );

  const filteredPosts = useMemo(() => {
    const keyword = search.trim().toLocaleLowerCase('vi');
    if (!keyword) return posts;

    return posts.filter((post) =>
      [post.title, post.subject?.name ?? '', post.grade_level, post.location ?? '']
        .some((value) => value.toLocaleLowerCase('vi').includes(keyword)),
    );
  }, [posts, search]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            colors={[theme.accent]}
            onRefresh={() => void loadPosts(true)}
            refreshing={isRefreshing}
            tintColor={theme.accent}
          />
        }
        showsVerticalScrollIndicator={false}>
        <View style={styles.container}>
          <View style={styles.topBar}>
            <AppNavigationMenu
              accent={theme.accent}
              activeItem="posts"
              role={role === 'tutor' ? 'tutor' : 'student'}
              softAccent={theme.softAccent}
            />
            <View style={styles.headingCopy}>
              <Text style={styles.pageTitle}>Tin dạy học</Text>
              <Text style={styles.pageSubtitle}>
                {role === 'tutor'
                  ? 'Các lớp do chính bạn đăng và đang nhận học viên'
                  : 'Các lớp học mới nhất từ đội ngũ gia sư'}
              </Text>
            </View>
            {role === 'tutor' ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/tutor/posts/create')}
                style={({ pressed }) => [
                  styles.createButton,
                  { backgroundColor: theme.accent },
                  pressed && styles.pressed,
                ]}>
                <Text style={styles.createButtonIcon}>＋</Text>
                <Text style={styles.createButtonText}>Đăng lớp</Text>
              </Pressable>
            ) : null}
          </View>

          <View style={[styles.hero, { backgroundColor: theme.softAccent }]}>
            <View style={styles.heroCopy}>
              <Text style={[styles.heroEyebrow, { color: theme.accent }]}>
                {role === 'tutor' ? 'LỚP HỌC CỦA BẠN' : 'LỚP HỌC ĐANG NHẬN HỌC VIÊN'}
              </Text>
              <Text style={styles.heroTitle}>
                {role === 'tutor' ? 'Quản lý các lớp bạn đã đăng' : 'Tìm lớp học phù hợp với bạn'}
              </Text>
              <Text style={styles.heroText}>
                {role === 'tutor'
                  ? 'Mở từng lớp để xem chi tiết, chỉnh sửa và theo dõi học sinh ứng tuyển.'
                  : 'Học sinh có thể xem chi tiết và gửi đơn ứng tuyển trực tiếp vào lớp phù hợp.'}
              </Text>
            </View>
            <View style={styles.countCard}>
              <Text style={[styles.countValue, { color: theme.accent }]}>{posts.length}</Text>
              <Text style={styles.countLabel}>
                {role === 'tutor' ? 'lớp của bạn' : 'lớp đang mở'}
              </Text>
            </View>
          </View>

          <View style={styles.searchWrap}>
            <Text style={[styles.searchIcon, { color: theme.accent }]}>⌕</Text>
            <TextInput
              accessibilityLabel="Tìm tin dạy học"
              onChangeText={setSearch}
              placeholder="Tìm theo môn, cấp học, khu vực..."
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
              <ActivityIndicator color={theme.accent} size="large" />
              <Text style={styles.stateText}>Đang tải các lớp học...</Text>
            </View>
          ) : errorMessage ? (
            <View style={styles.errorCard}>
              <Text style={styles.errorTitle}>Chưa tải được dữ liệu</Text>
              <Text style={styles.errorText}>{errorMessage}</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => void loadPosts()}
                style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}>
                <Text style={[styles.retryText, { color: theme.accent }]}>Thử lại</Text>
              </Pressable>
            </View>
          ) : filteredPosts.length === 0 ? (
            <View style={styles.stateCard}>
              <Text style={styles.emptyIcon}>⌕</Text>
              <Text style={styles.emptyTitle}>
                {role === 'tutor' ? 'Bạn chưa có lớp học phù hợp' : 'Chưa có lớp học phù hợp'}
              </Text>
              <Text style={styles.stateText}>
                {role === 'tutor'
                  ? 'Nhấn Đăng lớp để tạo lớp mới hoặc thử đổi từ khóa tìm kiếm.'
                  : 'Thử đổi từ khóa hoặc kéo xuống để cập nhật.'}
              </Text>
            </View>
          ) : (
            <>
              <View style={styles.resultHeading}>
                <Text style={styles.resultTitle}>
                  {role === 'tutor' ? 'Lớp của bạn' : 'Lớp mới nhất'}
                </Text>
                <Text style={styles.resultCount}>{filteredPosts.length} kết quả</Text>
              </View>
              <View style={styles.grid}>
                {filteredPosts.map((post) => (
                  <TeachingPostCard
                    accent={theme.accent}
                    key={post.id}
                    onPress={() => router.push({ pathname: '/posts/[id]', params: { id: post.id } })}
                    post={post}
                    softAccent={theme.softAccent}
                  />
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
  container: {
    width: '100%', maxWidth: 1080, alignSelf: 'center',
    paddingHorizontal: 20, paddingTop: 18, paddingBottom: 40, gap: 20,
  },
  topBar: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 13, zIndex: 20 },
  headingCopy: { flex: 1, minWidth: 180, gap: 2 },
  pageTitle: { color: '#101828', fontSize: 21, fontWeight: '900' },
  pageSubtitle: { color: '#667085', fontSize: 12 },
  createButton: {
    minHeight: 45, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5,
    borderRadius: 14, paddingHorizontal: 16,
  },
  createButtonIcon: { color: '#FFFFFF', fontSize: 18, fontWeight: '500' },
  createButtonText: { color: '#FFFFFF', fontSize: 13, fontWeight: '900' },
  hero: {
    flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 20,
    borderRadius: 25, borderWidth: 1, borderColor: 'rgba(16, 24, 40, 0.05)', padding: 24,
  },
  heroCopy: { flex: 1, minWidth: 245, gap: 7 },
  heroEyebrow: { fontSize: 10, fontWeight: '900', letterSpacing: 0.8 },
  heroTitle: { color: '#101828', fontSize: 26, lineHeight: 32, fontWeight: '900' },
  heroText: { maxWidth: 640, color: '#667085', fontSize: 12, lineHeight: 19 },
  countCard: {
    width: 120, minHeight: 100, alignItems: 'center', justifyContent: 'center',
    borderRadius: 19, backgroundColor: '#FFFFFF',
  },
  countValue: { fontSize: 31, lineHeight: 34, fontWeight: '900' },
  countLabel: { color: '#667085', fontSize: 10, fontWeight: '700' },
  searchWrap: {
    minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 9,
    borderRadius: 15, borderWidth: 1, borderColor: '#D0D5DD', backgroundColor: '#FFFFFF',
    paddingHorizontal: 15,
  },
  searchIcon: { fontSize: 22, fontWeight: '900' },
  searchInput: { flex: 1, height: 50, color: '#101828', fontSize: 14 },
  clearButton: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center' },
  clearText: { color: '#667085', fontSize: 22, lineHeight: 24 },
  resultHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  resultTitle: { color: '#101828', fontSize: 18, fontWeight: '900' },
  resultCount: { color: '#667085', fontSize: 11, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'stretch', gap: 14 },
  stateCard: {
    minHeight: 230, alignItems: 'center', justifyContent: 'center', gap: 9,
    borderRadius: 22, borderWidth: 1, borderColor: '#EAECF0', backgroundColor: '#FFFFFF', padding: 24,
  },
  stateText: { color: '#667085', fontSize: 12, lineHeight: 18, textAlign: 'center' },
  emptyIcon: { color: '#98A2B3', fontSize: 35, lineHeight: 39, fontWeight: '900' },
  emptyTitle: { color: '#344054', fontSize: 16, fontWeight: '900' },
  errorCard: {
    alignItems: 'center', gap: 8, borderRadius: 20, borderWidth: 1,
    borderColor: '#FECDCA', backgroundColor: '#FEF3F2', padding: 22,
  },
  errorTitle: { color: '#B42318', fontSize: 15, fontWeight: '900' },
  errorText: { color: '#B42318', fontSize: 11, lineHeight: 17, textAlign: 'center' },
  retryButton: { minHeight: 38, justifyContent: 'center', paddingHorizontal: 12 },
  retryText: { fontSize: 12, fontWeight: '900' },
  pressed: { opacity: 0.76, transform: [{ scale: 0.99 }] },
});
