import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/context/auth-context';
import {
  createTeachingPost,
  getTeachingPost,
  listSubjects,
  updateTeachingPost,
} from '@/lib/teaching-posts';
import { getTutorProfile } from '@/lib/tutor-profiles';
import type { Subject, TeachingPostMode, TutorProfile } from '@/types/auth';

const ACCENT = '#D97706';
const SOFT_ACCENT = '#FFFBEB';

const modeOptions: { value: TeachingPostMode; label: string; hint: string }[] = [
  { value: 'online', label: 'Trực tuyến', hint: 'Học qua cuộc gọi video' },
  { value: 'offline', label: 'Trực tiếp', hint: 'Học tại địa điểm đã thống nhất' },
  { value: 'hybrid', label: 'Linh hoạt', hint: 'Kết hợp cả hai hình thức' },
];

function canonicalSubjectName(value: string) {
  const normalized = value.trim().toLocaleLowerCase('vi-VN');

  return normalized === 'toán' ? 'toán học' : normalized;
}

function getAllowedTeachingModes(tutorProfile: TutorProfile | null): TeachingPostMode[] {
  if (!tutorProfile) return [];

  if (tutorProfile.teaching_mode === 'hybrid') {
    return ['online', 'offline', 'hybrid'];
  }

  return [tutorProfile.teaching_mode];
}

export default function CreateTeachingPostScreen() {
  const params = useLocalSearchParams<{ editId?: string | string[] }>();
  const editId = Array.isArray(params.editId) ? params.editId[0] : params.editId;
  const isEditing = Boolean(editId);
  const { profile } = useAuth();
  const [subjectOptions, setSubjectOptions] = useState<Subject[]>([]);
  const [tutorProfile, setTutorProfile] = useState<TutorProfile | null>(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [gradeLevel, setGradeLevel] = useState('');
  const [description, setDescription] = useState('');
  const [teachingMode, setTeachingMode] = useState<TeachingPostMode>('offline');
  const [location, setLocation] = useState('');
  const [budget, setBudget] = useState('');
  const [learningObjectives, setLearningObjectives] = useState('');
  const [schedule, setSchedule] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const userId = profile?.id;

  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      if (!userId) {
        setIsLoadingProfile(false);
        return () => {
          isActive = false;
        };
      }

      setIsLoadingProfile(true);
      Promise.all([
        listSubjects(),
        getTutorProfile(userId),
        editId
          ? getTeachingPost(editId)
          : Promise.resolve({ data: null, error: null }),
      ]).then(
        ([subjectsResult, tutorProfileResult, teachingPostResult]) => {
          if (!isActive) return;

          if (subjectsResult.error || tutorProfileResult.error || teachingPostResult.error) {
            setSubjectOptions([]);
            setTutorProfile(null);
            setErrorMessage(
              isEditing
                ? 'Không thể tải thông tin lớp hoặc lý lịch gia sư từ Supabase.'
                : 'Không thể tải lý lịch gia sư và danh sách môn học từ Supabase.',
            );
            setIsLoadingProfile(false);
            return;
          }

          const teachingPost = teachingPostResult.data;
          if (editId && (!teachingPost || teachingPost.tutor_id !== userId)) {
            setSubjectOptions([]);
            setTutorProfile(null);
            setErrorMessage('Bạn không có quyền chỉnh sửa lớp học này.');
            setIsLoadingProfile(false);
            return;
          }

          const nextTutorProfile = tutorProfileResult.data;
          const registeredSubjects = new Set(
            (nextTutorProfile?.subjects ?? []).map(canonicalSubjectName),
          );
          const nextSubjectOptions = subjectsResult.data.filter((subject) =>
            registeredSubjects.has(canonicalSubjectName(subject.name)),
          );
          const nextLevels = nextTutorProfile?.teaching_levels ?? [];
          const nextModes = getAllowedTeachingModes(nextTutorProfile);

          setTutorProfile(nextTutorProfile);
          setSubjectOptions(nextSubjectOptions);
          if (teachingPost) {
            setTitle(teachingPost.title);
            setSubjectId(
              nextSubjectOptions.some((subject) => subject.id === teachingPost.subject_id)
                ? teachingPost.subject_id
                : (nextSubjectOptions[0]?.id ?? null),
            );
            setGradeLevel(
              nextLevels.includes(teachingPost.grade_level)
                ? teachingPost.grade_level
                : (nextLevels[0] ?? ''),
            );
            setDescription(teachingPost.description);
            setTeachingMode(
              nextModes.includes(teachingPost.teaching_mode)
                ? teachingPost.teaching_mode
                : (nextModes[0] ?? 'online'),
            );
            setLocation(teachingPost.location ?? '');
            setBudget(String(teachingPost.hourly_rate));
            setLearningObjectives(teachingPost.learning_objectives ?? '');
            setSchedule(
              typeof teachingPost.expected_schedule.summary === 'string'
                ? teachingPost.expected_schedule.summary
                : '',
            );
          } else {
            setSubjectId((current) =>
              current !== null && nextSubjectOptions.some((subject) => subject.id === current)
                ? current
                : (nextSubjectOptions[0]?.id ?? null),
            );
            setGradeLevel((current) =>
              nextLevels.includes(current) ? current : (nextLevels[0] ?? ''),
            );
            setTeachingMode((current) =>
              nextModes.includes(current) ? current : (nextModes[0] ?? 'online'),
            );
          }
          setErrorMessage(null);
          setIsLoadingProfile(false);
        },
      );

      return () => {
        isActive = false;
      };
    }, [editId, isEditing, userId]),
  );

  const levelOptions = useMemo(() => tutorProfile?.teaching_levels ?? [], [tutorProfile]);
  const allowedTeachingModes = useMemo(() => getAllowedTeachingModes(tutorProfile), [tutorProfile]);
  const filteredModeOptions = useMemo(
    () => modeOptions.filter((mode) => allowedTeachingModes.includes(mode.value)),
    [allowedTeachingModes],
  );
  const isTutorProfileIncomplete =
    !isLoadingProfile &&
    (!tutorProfile ||
      subjectOptions.length === 0 ||
      levelOptions.length === 0 ||
      allowedTeachingModes.length === 0);

  const completion = useMemo(() => {
    const completed = [
      title.trim().length >= 8,
      subjectId !== null,
      Boolean(gradeLevel),
      description.trim().length >= 30,
      Number(budget) > 0,
      learningObjectives.trim().length >= 5,
      schedule.trim().length >= 3,
      teachingMode === 'online' || location.trim().length >= 3,
    ].filter(Boolean).length;

    return Math.round((completed / 8) * 100);
  }, [budget, description, gradeLevel, learningObjectives, location, schedule, subjectId, teachingMode, title]);

  const submitPost = async () => {
    const numericBudget = Number(budget);

    setErrorMessage(null);

    if (!profile) {
      setErrorMessage('Không tìm thấy tài khoản gia sư.');
      return;
    }
    if (isLoadingProfile) {
      setErrorMessage('Lý lịch gia sư đang được tải. Vui lòng thử lại sau ít giây.');
      return;
    }
    if (isTutorProfileIncomplete) {
      setErrorMessage('Hãy hoàn thiện môn học, cấp học và hình thức dạy trong lý lịch gia sư trước.');
      return;
    }
    if (title.trim().length < 8) {
      setErrorMessage('Tiêu đề cần có ít nhất 8 ký tự.');
      return;
    }
    if (subjectId === null || !subjectOptions.some((subject) => subject.id === subjectId)) {
      setErrorMessage('Môn học đã chọn không có trong lý lịch gia sư.');
      return;
    }
    if (!levelOptions.includes(gradeLevel)) {
      setErrorMessage('Cấp học đã chọn không có trong lý lịch gia sư.');
      return;
    }
    if (!allowedTeachingModes.includes(teachingMode)) {
      setErrorMessage('Hình thức học đã chọn không có trong lý lịch gia sư.');
      return;
    }
    if (description.trim().length < 30) {
      setErrorMessage('Mô tả lớp học cần có ít nhất 30 ký tự.');
      return;
    }
    if (!Number.isFinite(numericBudget) || numericBudget <= 0) {
      setErrorMessage('Học phí mỗi giờ chưa hợp lệ.');
      return;
    }
    if (learningObjectives.trim().length < 5) {
      setErrorMessage('Hãy mô tả mục tiêu đầu ra của lớp.');
      return;
    }
    if (schedule.trim().length < 3) {
      setErrorMessage('Hãy mô tả lịch dạy dự kiến.');
      return;
    }
    if (teachingMode !== 'online' && location.trim().length < 3) {
      setErrorMessage('Hãy nhập khu vực học trực tiếp.');
      return;
    }

    setIsSubmitting(true);
    const draft = {
      title,
      subjectId,
      gradeLevel,
      description,
      learningObjectives,
      teachingMode,
      location,
      hourlyRate: numericBudget,
      expectedSchedule: schedule,
      additionalNotes: '',
    };
    const { data, error } = editId
      ? await updateTeachingPost(editId, profile.id, draft)
      : await createTeachingPost(profile.id, draft);
    setIsSubmitting(false);

    if (error || !data) {
      setErrorMessage(
        isEditing
          ? 'Không thể lưu thay đổi. Hãy kiểm tra quyền sở hữu lớp và quyền RLS.'
          : 'Không thể đăng lớp. Hãy hoàn thiện hồ sơ gia sư và kiểm tra quyền RLS.',
      );
      return;
    }

    router.replace({ pathname: '/posts/[id]', params: { id: data.id } });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.container}>
          <View style={styles.topBar}>
            <Pressable
              accessibilityLabel="Quay lại danh sách tin"
              accessibilityRole="button"
              disabled={isSubmitting}
              onPress={() => router.back()}
              style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
              <Text style={styles.backIcon}>‹</Text>
            </Pressable>
            <View style={styles.topBarCopy}>
              <Text style={styles.pageTitle}>
                {isEditing ? 'Chỉnh sửa lớp học' : 'Đăng lớp dạy học'}
              </Text>
              <Text style={styles.pageSubtitle}>
                {isEditing
                  ? 'Cập nhật thông tin học sinh sẽ nhìn thấy'
                  : 'Giới thiệu lớp để học sinh phù hợp có thể ứng tuyển'}
              </Text>
            </View>
            <View style={styles.progressPill}>
              <Text style={styles.progressValue}>{completion}%</Text>
              <Text style={styles.progressLabel}>HOÀN THÀNH</Text>
            </View>
          </View>

          <View style={styles.hero}>
            <View style={styles.heroBadge}>
              <Text style={styles.heroBadgeText}>
                {isEditing ? 'CẬP NHẬT LỚP' : 'LỚP DẠY MỚI'}
              </Text>
            </View>
            <Text style={styles.heroTitle}>
              {isEditing ? 'Điều chỉnh thông tin lớp học' : 'Bạn muốn mở lớp học như thế nào?'}
            </Text>
            <Text style={styles.heroText}>
              {isEditing
                ? 'Các thay đổi sẽ được cập nhật ngay trong tin dạy học và chi tiết lớp.'
                : 'Mô tả rõ nội dung, đầu ra và lịch dạy để học sinh chọn đúng lớp phù hợp.'}
            </Text>
            <View style={styles.progressTrack}>
              <View style={[styles.progressBar, { width: `${completion}%` }]} />
            </View>
          </View>

          {isLoadingProfile ? (
            <View style={styles.profileNotice}>
              <ActivityIndicator color={ACCENT} />
              <Text style={styles.profileNoticeText}>Đang tải các lựa chọn từ lý lịch gia sư...</Text>
            </View>
          ) : null}

          {isTutorProfileIncomplete ? (
            <View style={styles.profileWarning}>
              <View style={styles.profileWarningCopy}>
                <Text style={styles.profileWarningTitle}>Lý lịch gia sư chưa đủ thông tin</Text>
                <Text style={styles.profileWarningText}>
                  Hãy đăng ký ít nhất một môn học, cấp học và hình thức dạy trước khi đăng lớp.
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/tutor/complete-profile')}
                style={({ pressed }) => [styles.profileButton, pressed && styles.pressed]}>
                <Text style={styles.profileButtonText}>Cập nhật lý lịch</Text>
              </Pressable>
            </View>
          ) : null}

          <View style={styles.formCard}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionNumber}><Text style={styles.sectionNumberText}>1</Text></View>
              <View style={styles.sectionCopy}>
                <Text style={styles.sectionTitle}>Thông tin lớp học</Text>
                <Text style={styles.sectionHint}>Tiêu đề, môn dạy và cấp học</Text>
              </View>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Tiêu đề tin</Text>
              <TextInput
                accessibilityLabel="Tiêu đề tin"
                editable={!isSubmitting}
                maxLength={120}
                onChangeText={setTitle}
                placeholder="Ví dụ: Lớp Toán 10 củng cố nền tảng và luyện đề"
                placeholderTextColor="#98A2B3"
                style={styles.input}
                value={title}
              />
              <Text style={styles.counter}>{title.length}/120</Text>
            </View>

            <View style={styles.field}>
              <View style={styles.labelRow}>
                <Text style={styles.label}>Môn học</Text>
                <Text style={styles.profileBoundLabel}>Theo lý lịch gia sư</Text>
              </View>
              <View style={styles.chipGrid}>
                {subjectOptions.map((item) => (
                  <Pressable
                    accessibilityRole="radio"
                    accessibilityState={{ selected: subjectId === item.id }}
                    key={item.id}
                    onPress={() => setSubjectId(item.id)}
                    style={({ pressed }) => [
                      styles.chip,
                      subjectId === item.id && styles.chipSelected,
                      pressed && styles.pressed,
                    ]}>
                    <Text style={[styles.chipText, subjectId === item.id && styles.chipTextSelected]}>
                      {item.name}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.field}>
              <View style={styles.labelRow}>
                <Text style={styles.label}>Cấp học</Text>
                <Text style={styles.profileBoundLabel}>Theo lý lịch gia sư</Text>
              </View>
              <View style={styles.chipGrid}>
                {levelOptions.map((item) => (
                  <Pressable
                    accessibilityRole="radio"
                    accessibilityState={{ selected: gradeLevel === item }}
                    key={item}
                    onPress={() => setGradeLevel(item)}
                    style={({ pressed }) => [
                      styles.chip,
                      gradeLevel === item && styles.chipSelected,
                      pressed && styles.pressed,
                    ]}>
                    <Text style={[styles.chipText, gradeLevel === item && styles.chipTextSelected]}>{item}</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Mô tả nội dung và phương pháp dạy</Text>
              <TextInput
                accessibilityLabel="Mô tả lớp học"
                editable={!isSubmitting}
                maxLength={2000}
                multiline
                onChangeText={setDescription}
                placeholder="Nội dung sẽ dạy, phương pháp, đối tượng phù hợp và cách tổ chức lớp..."
                placeholderTextColor="#98A2B3"
                style={[styles.input, styles.multilineInput]}
                textAlignVertical="top"
                value={description}
              />
              <Text style={styles.counter}>{description.length}/2000</Text>
            </View>
          </View>

          <View style={styles.formCard}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionNumber}><Text style={styles.sectionNumberText}>2</Text></View>
              <View style={styles.sectionCopy}>
                <Text style={styles.sectionTitle}>Hình thức và học phí</Text>
                <Text style={styles.sectionHint}>Thiết lập cách tổ chức và lịch dạy dự kiến</Text>
              </View>
            </View>

            <View style={styles.field}>
              <View style={styles.labelRow}>
                <Text style={styles.label}>Hình thức học</Text>
                <Text style={styles.profileBoundLabel}>Theo lý lịch gia sư</Text>
              </View>
              <View style={styles.modeGrid}>
                {filteredModeOptions.map((mode) => {
                  const selected = teachingMode === mode.value;
                  return (
                    <Pressable
                      accessibilityRole="radio"
                      accessibilityState={{ selected }}
                      key={mode.value}
                      onPress={() => setTeachingMode(mode.value)}
                      style={({ pressed }) => [
                        styles.modeCard,
                        selected && styles.modeCardSelected,
                        pressed && styles.pressed,
                      ]}>
                      <View style={[styles.radio, selected && styles.radioSelected]}>
                        {selected ? <View style={styles.radioDot} /> : null}
                      </View>
                      <View style={styles.modeCopy}>
                        <Text style={[styles.modeTitle, selected && styles.modeTitleSelected]}>{mode.label}</Text>
                        <Text style={styles.modeHint}>{mode.hint}</Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {teachingMode !== 'online' ? (
              <View style={styles.field}>
                <Text style={styles.label}>Khu vực học trực tiếp</Text>
                <TextInput
                  accessibilityLabel="Khu vực học trực tiếp"
                  editable={!isSubmitting}
                  onChangeText={setLocation}
                  placeholder="Ví dụ: Quận 3, TP.HCM"
                  placeholderTextColor="#98A2B3"
                  style={styles.input}
                  value={location}
                />
              </View>
            ) : null}

            <View style={styles.twoColumns}>
              <View style={[styles.field, styles.flexField]}>
                <Text style={styles.label}>Mục tiêu đầu ra</Text>
                <TextInput
                  accessibilityLabel="Mục tiêu đầu ra"
                  editable={!isSubmitting}
                  maxLength={500}
                  onChangeText={setLearningObjectives}
                  placeholder="Ví dụ: Nắm vững kiến thức và đạt 8+"
                  placeholderTextColor="#98A2B3"
                  style={styles.input}
                  value={learningObjectives}
                />
              </View>
              <View style={[styles.field, styles.flexField]}>
                <Text style={styles.label}>Học phí mỗi giờ</Text>
                <View style={styles.suffixWrap}>
                  <TextInput
                    accessibilityLabel="Học phí mỗi giờ"
                    editable={!isSubmitting}
                    keyboardType="number-pad"
                    onChangeText={(value) => setBudget(value.replace(/\D/g, ''))}
                    placeholder="200000"
                    placeholderTextColor="#98A2B3"
                    style={styles.suffixInput}
                    value={budget}
                  />
                  <Text style={styles.suffix}>VNĐ</Text>
                </View>
              </View>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Lịch dạy dự kiến</Text>
              <TextInput
                accessibilityLabel="Lịch dạy dự kiến"
                editable={!isSubmitting}
                maxLength={300}
                onChangeText={setSchedule}
                placeholder="Ví dụ: Thứ 3 và thứ 6, từ 19:00 đến 21:00"
                placeholderTextColor="#98A2B3"
                style={styles.input}
                value={schedule}
              />
            </View>
          </View>

          {errorMessage ? (
            <View accessibilityLiveRegion="polite" style={styles.errorBox}>
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}

          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              disabled={isSubmitting}
              onPress={() => router.back()}
              style={({ pressed }) => [styles.cancelButton, pressed && styles.pressed]}>
              <Text style={styles.cancelText}>Hủy</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={isSubmitting || isLoadingProfile || isTutorProfileIncomplete}
              onPress={() => void submitPost()}
              style={({ pressed }) => [
                styles.submitButton,
                pressed && !isSubmitting && styles.pressed,
                (isSubmitting || isLoadingProfile || isTutorProfileIncomplete) && styles.disabled,
              ]}>
              {isSubmitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.submitText}>
                  {isEditing ? 'Lưu thay đổi' : 'Đăng lớp ngay'}
                </Text>
              )}
            </Pressable>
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
    width: '100%', maxWidth: 900, alignSelf: 'center',
    paddingHorizontal: 20, paddingTop: 18, paddingBottom: 40, gap: 18,
  },
  topBar: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 13 },
  backButton: {
    width: 48, height: 48, borderRadius: 15, alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4E7EC',
  },
  backIcon: { color: '#344054', fontSize: 30, lineHeight: 32, fontWeight: '500' },
  topBarCopy: { flex: 1, minWidth: 190, gap: 2 },
  pageTitle: { color: '#101828', fontSize: 21, fontWeight: '900' },
  pageSubtitle: { color: '#667085', fontSize: 12 },
  progressPill: { alignItems: 'flex-end', borderRadius: 14, backgroundColor: SOFT_ACCENT, paddingHorizontal: 13, paddingVertical: 8 },
  progressValue: { color: ACCENT, fontSize: 16, fontWeight: '900' },
  progressLabel: { color: '#667085', fontSize: 8, fontWeight: '800' },
  hero: {
    borderRadius: 25, backgroundColor: '#3B2A1A', padding: 24, gap: 9,
    shadowColor: '#101828', shadowOpacity: 0.12, shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 }, elevation: 4,
  },
  heroBadge: { alignSelf: 'flex-start', borderRadius: 999, backgroundColor: '#FEF0C7', paddingHorizontal: 10, paddingVertical: 5 },
  heroBadgeText: { color: '#B54708', fontSize: 9, fontWeight: '900', letterSpacing: 0.8 },
  heroTitle: { maxWidth: 650, color: '#FFFFFF', fontSize: 26, lineHeight: 32, fontWeight: '900' },
  heroText: { maxWidth: 700, color: '#FEDF89', fontSize: 12, lineHeight: 19 },
  progressTrack: { height: 7, marginTop: 7, borderRadius: 99, backgroundColor: '#7A2E0E', overflow: 'hidden' },
  progressBar: { height: '100%', borderRadius: 99, backgroundColor: '#F59E0B' },
  profileNotice: { minHeight: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, borderRadius: 16, borderWidth: 1, borderColor: '#FEDF89', backgroundColor: SOFT_ACCENT, padding: 14 },
  profileNoticeText: { color: '#B54708', fontSize: 12, fontWeight: '700' },
  profileWarning: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 14, borderRadius: 18, borderWidth: 1, borderColor: '#FEC84B', backgroundColor: SOFT_ACCENT, padding: 17 },
  profileWarningCopy: { flex: 1, minWidth: 220, gap: 4 },
  profileWarningTitle: { color: '#7A2E0E', fontSize: 14, fontWeight: '900' },
  profileWarningText: { color: '#B54708', fontSize: 11, lineHeight: 17 },
  profileButton: { minHeight: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: ACCENT, paddingHorizontal: 15 },
  profileButtonText: { color: '#FFFFFF', fontSize: 12, fontWeight: '900' },
  formCard: { borderRadius: 23, borderWidth: 1, borderColor: '#EAECF0', backgroundColor: '#FFFFFF', padding: 22, gap: 20 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  sectionNumber: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: SOFT_ACCENT },
  sectionNumberText: { color: ACCENT, fontSize: 15, fontWeight: '900' },
  sectionCopy: { flex: 1, gap: 2 },
  sectionTitle: { color: '#101828', fontSize: 17, fontWeight: '900' },
  sectionHint: { color: '#667085', fontSize: 11 },
  field: { gap: 8 },
  labelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 },
  label: { color: '#344054', fontSize: 13, fontWeight: '800' },
  profileBoundLabel: { color: ACCENT, fontSize: 9, fontWeight: '800' },
  input: { minHeight: 50, borderRadius: 13, borderWidth: 1, borderColor: '#D0D5DD', backgroundColor: '#FFFFFF', color: '#101828', fontSize: 14, paddingHorizontal: 14 },
  multilineInput: { minHeight: 130, paddingTop: 13, paddingBottom: 13 },
  counter: { alignSelf: 'flex-end', color: '#98A2B3', fontSize: 9 },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 38, justifyContent: 'center', borderRadius: 999, borderWidth: 1, borderColor: '#D0D5DD', paddingHorizontal: 13, backgroundColor: '#FFFFFF' },
  chipSelected: { borderColor: ACCENT, backgroundColor: SOFT_ACCENT },
  chipText: { color: '#475467', fontSize: 12, fontWeight: '700' },
  chipTextSelected: { color: '#B54708', fontWeight: '900' },
  modeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  modeCard: { flex: 1, minWidth: 210, minHeight: 74, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 15, borderWidth: 1, borderColor: '#D0D5DD', padding: 13 },
  modeCardSelected: { borderColor: ACCENT, borderWidth: 2, backgroundColor: SOFT_ACCENT },
  radio: { width: 21, height: 21, borderRadius: 11, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#98A2B3', backgroundColor: '#FFFFFF' },
  radioSelected: { borderColor: ACCENT },
  radioDot: { width: 11, height: 11, borderRadius: 6, backgroundColor: ACCENT },
  modeCopy: { flex: 1, gap: 3 },
  modeTitle: { color: '#344054', fontSize: 12, fontWeight: '800' },
  modeTitleSelected: { color: '#B54708' },
  modeHint: { color: '#667085', fontSize: 9, lineHeight: 14 },
  twoColumns: { flexDirection: 'row', flexWrap: 'wrap', gap: 13 },
  flexField: { flex: 1, minWidth: 210 },
  suffixWrap: { minHeight: 50, flexDirection: 'row', alignItems: 'center', borderRadius: 13, borderWidth: 1, borderColor: '#D0D5DD', overflow: 'hidden' },
  suffixInput: { flex: 1, height: 48, color: '#101828', fontSize: 14, paddingHorizontal: 14 },
  suffix: { color: '#667085', fontSize: 11, fontWeight: '800', paddingRight: 14 },
  errorBox: { borderRadius: 13, borderWidth: 1, borderColor: '#FECDCA', backgroundColor: '#FEF3F2', padding: 13 },
  errorText: { color: '#B42318', fontSize: 12, lineHeight: 18 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 10 },
  cancelButton: { minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 14, borderWidth: 1, borderColor: '#D0D5DD', backgroundColor: '#FFFFFF', paddingHorizontal: 20 },
  cancelText: { color: '#344054', fontSize: 13, fontWeight: '800' },
  submitButton: { minWidth: 170, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: ACCENT, paddingHorizontal: 20 },
  submitText: { color: '#FFFFFF', fontSize: 13, fontWeight: '900' },
  disabled: { opacity: 0.62 },
  pressed: { opacity: 0.76, transform: [{ scale: 0.99 }] },
});
