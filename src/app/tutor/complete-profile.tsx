import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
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
import { supabase } from '@/lib/supabase';
import type { TeachingMode, TutorProfile } from '@/types/auth';

const ACCENT = '#D97706';
const SOFT_ACCENT = '#FFFBEB';

const subjectOptions = [
  'Toán',
  'Ngữ văn',
  'Tiếng Anh',
  'Vật lý',
  'Hóa học',
  'Sinh học',
  'Tin học',
] as const;

const levelOptions = ['Tiểu học', 'THCS', 'THPT', 'Đại học', 'Luyện thi'] as const;

const modeOptions: { value: TeachingMode; label: string; description: string }[] = [
  { value: 'online', label: 'Trực tuyến', description: 'Dạy qua nền tảng gọi video' },
  { value: 'in_person', label: 'Trực tiếp', description: 'Dạy tại nhà hoặc địa điểm hẹn' },
];

function toggleItem<T extends string>(value: T, current: T[], onChange: (next: T[]) => void) {
  onChange(current.includes(value) ? current.filter((item) => item !== value) : [...current, value]);
}

export default function CompleteTutorProfileScreen() {
  const { profile } = useAuth();
  const [headline, setHeadline] = useState('');
  const [bio, setBio] = useState('');
  const [subjects, setSubjects] = useState<string[]>([]);
  const [levels, setLevels] = useState<string[]>([]);
  const [modes, setModes] = useState<TeachingMode[]>([]);
  const [experience, setExperience] = useState('');
  const [hourlyRate, setHourlyRate] = useState('');
  const [city, setCity] = useState('');
  const [education, setEducation] = useState('');
  const [isLoading, setIsLoading] = useState(Boolean(profile));
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    const profileId = profile?.id;

    if (!profileId) {
      return;
    }

    let isMounted = true;

    const loadTutorProfile = async () => {
      const { data, error } = await supabase
        .from('tutor_profiles')
        .select(
          'user_id, headline, bio, subjects, teaching_levels, teaching_modes, years_experience, hourly_rate, city, education, created_at, updated_at',
        )
        .eq('user_id', profileId)
        .maybeSingle();

      if (!isMounted) {
        return;
      }

      if (error) {
        setErrorMessage(
          'Không thể đọc hồ sơ gia sư. Hãy chạy migration tutor_profiles trong Supabase.',
        );
      } else if (data) {
        const tutorProfile = data as TutorProfile;
        setHeadline(tutorProfile.headline);
        setBio(tutorProfile.bio);
        setSubjects(tutorProfile.subjects);
        setLevels(tutorProfile.teaching_levels);
        setModes(tutorProfile.teaching_modes);
        setExperience(String(tutorProfile.years_experience));
        setHourlyRate(String(tutorProfile.hourly_rate));
        setCity(tutorProfile.city);
        setEducation(tutorProfile.education);
      }

      setIsLoading(false);
    };

    void loadTutorProfile();

    return () => {
      isMounted = false;
    };
  }, [profile?.id]);

  const completion = useMemo(() => {
    const completedFields = [
      headline.trim().length >= 5,
      bio.trim().length >= 30,
      subjects.length > 0,
      levels.length > 0,
      modes.length > 0,
      Number(experience) >= 0 && experience !== '',
      Number(hourlyRate) > 0,
      education.trim().length >= 3,
    ].filter(Boolean).length;

    return Math.round((completedFields / 8) * 100);
  }, [bio, education, experience, headline, hourlyRate, levels.length, modes.length, subjects.length]);

  const saveTutorProfile = async () => {
    const yearsExperience = Number(experience);
    const rate = Number(hourlyRate);

    setErrorMessage(null);
    setSuccessMessage(null);

    if (!profile) {
      setErrorMessage('Không tìm thấy tài khoản gia sư.');
      return;
    }
    if (headline.trim().length < 5) {
      setErrorMessage('Tiêu đề chuyên môn cần ít nhất 5 ký tự.');
      return;
    }
    if (bio.trim().length < 30) {
      setErrorMessage('Phần giới thiệu cần ít nhất 30 ký tự.');
      return;
    }
    if (subjects.length === 0 || levels.length === 0) {
      setErrorMessage('Hãy chọn ít nhất một môn dạy và một cấp học.');
      return;
    }
    if (modes.length === 0) {
      setErrorMessage('Hãy chọn ít nhất một hình thức dạy.');
      return;
    }
    if (!Number.isInteger(yearsExperience) || yearsExperience < 0 || yearsExperience > 60) {
      setErrorMessage('Số năm kinh nghiệm phải từ 0 đến 60.');
      return;
    }
    if (!Number.isInteger(rate) || rate <= 0 || rate > 100000000) {
      setErrorMessage('Học phí mỗi giờ chưa hợp lệ.');
      return;
    }
    if (education.trim().length < 3) {
      setErrorMessage('Hãy nhập trường học hoặc bằng cấp chuyên môn.');
      return;
    }
    if (modes.includes('in_person') && city.trim().length < 2) {
      setErrorMessage('Hãy nhập khu vực có thể dạy trực tiếp.');
      return;
    }

    setIsSaving(true);

    const { error } = await supabase.from('tutor_profiles').upsert(
      {
        user_id: profile.id,
        headline: headline.trim(),
        bio: bio.trim(),
        subjects,
        teaching_levels: levels,
        teaching_modes: modes,
        years_experience: yearsExperience,
        hourly_rate: rate,
        city: city.trim(),
        education: education.trim(),
      },
      { onConflict: 'user_id' },
    );

    setIsSaving(false);

    if (error) {
      setErrorMessage(
        'Không thể lưu hồ sơ. Hãy kiểm tra bảng tutor_profiles và chính sách RLS trong Supabase.',
      );
      return;
    }

    setSuccessMessage('Hồ sơ gia sư đã được lưu thành công.');
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.loadingScreen}>
        <ActivityIndicator color={ACCENT} size="large" />
        <Text style={styles.loadingText}>Đang tải hồ sơ gia sư...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <View style={styles.container}>
          <View style={styles.topBar}>
            <Pressable
              accessibilityLabel="Quay lại trang chính gia sư"
              accessibilityRole="button"
              onPress={() => router.replace('/tutor')}
              style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
              <Text style={styles.backIcon}>‹</Text>
            </Pressable>
            <View style={styles.topBarCopy}>
              <Text style={styles.pageTitle}>Hoàn thiện hồ sơ gia sư</Text>
              <Text style={styles.pageSubtitle}>Giúp học sinh hiểu rõ chuyên môn của bạn</Text>
            </View>
            <View style={styles.progressPill}>
              <Text style={styles.progressPillValue}>{completion}%</Text>
              <Text style={styles.progressPillLabel}>hoàn thiện</Text>
            </View>
          </View>

          <View style={styles.hero}>
            <View style={styles.heroBadge}>
              <Text style={styles.heroBadgeText}>HỒ SƠ GIA SƯ</Text>
            </View>
            <Text style={styles.heroTitle}>Biến kinh nghiệm của bạn thành một hồ sơ nổi bật</Text>
            <Text style={styles.heroDescription}>
              Thông tin đầy đủ giúp học sinh tìm thấy bạn dễ hơn và đưa ra quyết định nhanh hơn.
            </Text>
            <View style={styles.progressTrack}>
              <View style={[styles.progressBar, { width: `${completion}%` }]} />
            </View>
          </View>

          <View style={styles.contentGrid}>
            <View style={styles.formColumn}>
              <View style={styles.formCard}>
                <View style={styles.sectionHeader}>
                  <View style={styles.sectionNumber}><Text style={styles.sectionNumberText}>1</Text></View>
                  <View style={styles.sectionCopy}>
                    <Text style={styles.sectionTitle}>Giới thiệu chuyên môn</Text>
                    <Text style={styles.sectionDescription}>Ấn tượng đầu tiên học sinh nhìn thấy</Text>
                  </View>
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>Tiêu đề hồ sơ</Text>
                  <TextInput
                    accessibilityLabel="Tiêu đề hồ sơ"
                    editable={!isSaving}
                    maxLength={80}
                    onChangeText={setHeadline}
                    placeholder="Ví dụ: Gia sư Toán THPT với 5 năm kinh nghiệm"
                    placeholderTextColor="#98A2B3"
                    style={styles.input}
                    value={headline}
                  />
                  <Text style={styles.fieldHint}>{headline.length}/80 ký tự</Text>
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>Giới thiệu bản thân</Text>
                  <TextInput
                    accessibilityLabel="Giới thiệu bản thân"
                    editable={!isSaving}
                    maxLength={600}
                    multiline
                    onChangeText={setBio}
                    placeholder="Chia sẻ phương pháp giảng dạy, thành tích và điều khiến bạn khác biệt..."
                    placeholderTextColor="#98A2B3"
                    style={[styles.input, styles.multilineInput]}
                    textAlignVertical="top"
                    value={bio}
                  />
                  <Text style={styles.fieldHint}>{bio.length}/600 ký tự · tối thiểu 30</Text>
                </View>
              </View>

              <View style={styles.formCard}>
                <View style={styles.sectionHeader}>
                  <View style={styles.sectionNumber}><Text style={styles.sectionNumberText}>2</Text></View>
                  <View style={styles.sectionCopy}>
                    <Text style={styles.sectionTitle}>Chuyên môn giảng dạy</Text>
                    <Text style={styles.sectionDescription}>Chọn môn và cấp học phù hợp nhất</Text>
                  </View>
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>Môn dạy</Text>
                  <View style={styles.chipGrid}>
                    {subjectOptions.map((subject) => {
                      const selected = subjects.includes(subject);
                      return (
                        <Pressable
                          accessibilityRole="checkbox"
                          accessibilityState={{ checked: selected }}
                          key={subject}
                          onPress={() => toggleItem(subject, subjects, setSubjects)}
                          style={({ pressed }) => [
                            styles.chip,
                            selected && styles.chipSelected,
                            pressed && styles.pressed,
                          ]}>
                          <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                            {selected ? '✓ ' : ''}{subject}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>Cấp học</Text>
                  <View style={styles.chipGrid}>
                    {levelOptions.map((level) => {
                      const selected = levels.includes(level);
                      return (
                        <Pressable
                          accessibilityRole="checkbox"
                          accessibilityState={{ checked: selected }}
                          key={level}
                          onPress={() => toggleItem(level, levels, setLevels)}
                          style={({ pressed }) => [
                            styles.chip,
                            selected && styles.chipSelected,
                            pressed && styles.pressed,
                          ]}>
                          <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                            {selected ? '✓ ' : ''}{level}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.twoColumnFields}>
                  <View style={[styles.field, styles.flexField]}>
                    <Text style={styles.label}>Kinh nghiệm</Text>
                    <View style={styles.suffixInputWrap}>
                      <TextInput
                        accessibilityLabel="Số năm kinh nghiệm"
                        editable={!isSaving}
                        keyboardType="number-pad"
                        onChangeText={(value) => setExperience(value.replace(/\D/g, ''))}
                        placeholder="0"
                        placeholderTextColor="#98A2B3"
                        style={styles.suffixInput}
                        value={experience}
                      />
                      <Text style={styles.suffix}>năm</Text>
                    </View>
                  </View>
                  <View style={[styles.field, styles.flexField]}>
                    <Text style={styles.label}>Học vấn / bằng cấp</Text>
                    <TextInput
                      accessibilityLabel="Học vấn hoặc bằng cấp"
                      editable={!isSaving}
                      onChangeText={setEducation}
                      placeholder="Ví dụ: ĐH Sư phạm Hà Nội"
                      placeholderTextColor="#98A2B3"
                      style={styles.input}
                      value={education}
                    />
                  </View>
                </View>
              </View>

              <View style={styles.formCard}>
                <View style={styles.sectionHeader}>
                  <View style={styles.sectionNumber}><Text style={styles.sectionNumberText}>3</Text></View>
                  <View style={styles.sectionCopy}>
                    <Text style={styles.sectionTitle}>Hình thức và học phí</Text>
                    <Text style={styles.sectionDescription}>Thiết lập cách bạn muốn nhận lớp</Text>
                  </View>
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>Hình thức dạy</Text>
                  <View style={styles.modeGrid}>
                    {modeOptions.map((mode) => {
                      const selected = modes.includes(mode.value);
                      return (
                        <Pressable
                          accessibilityRole="checkbox"
                          accessibilityState={{ checked: selected }}
                          key={mode.value}
                          onPress={() => toggleItem(mode.value, modes, setModes)}
                          style={({ pressed }) => [
                            styles.modeCard,
                            selected && styles.modeCardSelected,
                            pressed && styles.pressed,
                          ]}>
                          <View style={[styles.modeCheck, selected && styles.modeCheckSelected]}>
                            <Text style={styles.modeCheckText}>{selected ? '✓' : ''}</Text>
                          </View>
                          <View style={styles.modeCopy}>
                            <Text style={[styles.modeTitle, selected && styles.modeTitleSelected]}>
                              {mode.label}
                            </Text>
                            <Text style={styles.modeDescription}>{mode.description}</Text>
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.twoColumnFields}>
                  <View style={[styles.field, styles.flexField]}>
                    <Text style={styles.label}>Học phí mỗi giờ</Text>
                    <View style={styles.suffixInputWrap}>
                      <TextInput
                        accessibilityLabel="Học phí mỗi giờ"
                        editable={!isSaving}
                        keyboardType="number-pad"
                        onChangeText={(value) => setHourlyRate(value.replace(/\D/g, ''))}
                        placeholder="200000"
                        placeholderTextColor="#98A2B3"
                        style={styles.suffixInput}
                        value={hourlyRate}
                      />
                      <Text style={styles.suffix}>VNĐ</Text>
                    </View>
                  </View>
                  <View style={[styles.field, styles.flexField]}>
                    <Text style={styles.label}>Khu vực dạy trực tiếp</Text>
                    <TextInput
                      accessibilityLabel="Khu vực dạy trực tiếp"
                      editable={!isSaving}
                      onChangeText={setCity}
                      placeholder="Ví dụ: Quận 1, TP.HCM"
                      placeholderTextColor="#98A2B3"
                      style={styles.input}
                      value={city}
                    />
                  </View>
                </View>
              </View>

              {errorMessage ? (
                <View accessibilityLiveRegion="polite" style={styles.errorBox}>
                  <Text style={styles.errorText}>{errorMessage}</Text>
                </View>
              ) : null}

              {successMessage ? (
                <View accessibilityLiveRegion="polite" style={styles.successBox}>
                  <Text style={styles.successText}>{successMessage}</Text>
                </View>
              ) : null}

              <View style={styles.actions}>
                <Pressable
                  accessibilityRole="button"
                  disabled={isSaving}
                  onPress={() => router.replace('/tutor')}
                  style={({ pressed }) => [styles.cancelButton, pressed && styles.pressed]}>
                  <Text style={styles.cancelButtonText}>Để sau</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  disabled={isSaving}
                  onPress={() => void saveTutorProfile()}
                  style={({ pressed }) => [
                    styles.saveButton,
                    pressed && !isSaving && styles.pressed,
                    isSaving && styles.disabled,
                  ]}>
                  {isSaving ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.saveButtonText}>Lưu hồ sơ gia sư</Text>
                  )}
                </Pressable>
              </View>
            </View>

            <View style={styles.sideColumn}>
              <View style={styles.previewCard}>
                <Text style={styles.previewEyebrow}>XEM TRƯỚC NHANH</Text>
                <View style={styles.previewAvatar}>
                  <Text style={styles.previewAvatarText}>
                    {profile?.full_name.trim().charAt(0).toUpperCase() || 'G'}
                  </Text>
                </View>
                <Text style={styles.previewName}>{profile?.full_name || 'Tên gia sư'}</Text>
                <Text style={styles.previewHeadline}>
                  {headline.trim() || 'Tiêu đề chuyên môn sẽ xuất hiện tại đây'}
                </Text>
                <View style={styles.previewTags}>
                  {subjects.slice(0, 3).map((subject) => (
                    <View key={subject} style={styles.previewTag}>
                      <Text style={styles.previewTagText}>{subject}</Text>
                    </View>
                  ))}
                </View>
                <View style={styles.previewDivider} />
                <View style={styles.previewStatRow}>
                  <View style={styles.previewStat}>
                    <Text style={styles.previewStatValue}>{experience || '0'}</Text>
                    <Text style={styles.previewStatLabel}>năm kinh nghiệm</Text>
                  </View>
                  <View style={styles.previewStat}>
                    <Text style={styles.previewStatValue}>
                      {hourlyRate ? Number(hourlyRate).toLocaleString('vi-VN') : '0'}đ
                    </Text>
                    <Text style={styles.previewStatLabel}>mỗi giờ</Text>
                  </View>
                </View>
              </View>

              <View style={styles.tipCard}>
                <Text style={styles.tipIcon}>★</Text>
                <View style={styles.tipCopy}>
                  <Text style={styles.tipTitle}>Mẹo tạo hồ sơ tốt</Text>
                  <Text style={styles.tipText}>
                    Nêu rõ kết quả học sinh có thể đạt được và phương pháp bạn thường sử dụng.
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F7F9FC' },
  loadingScreen: {
    flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: '#F7F9FC',
  },
  loadingText: { color: '#667085', fontSize: 13, fontWeight: '600' },
  scrollContent: { flexGrow: 1 },
  container: {
    width: '100%', maxWidth: 1080, alignSelf: 'center',
    paddingHorizontal: 20, paddingTop: 18, paddingBottom: 40, gap: 22,
  },
  topBar: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 14 },
  backButton: {
    width: 48, height: 48, borderRadius: 15, alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4E7EC',
  },
  backIcon: { color: '#344054', fontSize: 30, lineHeight: 32, fontWeight: '500' },
  topBarCopy: { flex: 1, minWidth: 200, gap: 2 },
  pageTitle: { color: '#101828', fontSize: 21, fontWeight: '900' },
  pageSubtitle: { color: '#667085', fontSize: 12 },
  progressPill: {
    alignItems: 'flex-end', borderRadius: 14, backgroundColor: SOFT_ACCENT,
    paddingHorizontal: 13, paddingVertical: 8,
  },
  progressPillValue: { color: ACCENT, fontSize: 16, fontWeight: '900' },
  progressPillLabel: { color: '#667085', fontSize: 9, fontWeight: '700' },
  hero: {
    borderRadius: 26, backgroundColor: '#1F2937', padding: 25, gap: 10,
    shadowColor: '#101828', shadowOpacity: 0.12, shadowRadius: 20,
    shadowOffset: { width: 0, height: 9 }, elevation: 4,
  },
  heroBadge: {
    alignSelf: 'flex-start', borderRadius: 999, backgroundColor: '#FEF0C7',
    paddingHorizontal: 10, paddingVertical: 5,
  },
  heroBadgeText: { color: '#B54708', fontSize: 10, fontWeight: '900', letterSpacing: 0.8 },
  heroTitle: { maxWidth: 670, color: '#FFFFFF', fontSize: 27, lineHeight: 34, fontWeight: '900' },
  heroDescription: { maxWidth: 720, color: '#D0D5DD', fontSize: 13, lineHeight: 20 },
  progressTrack: {
    height: 7, marginTop: 8, borderRadius: 999, backgroundColor: '#475467', overflow: 'hidden',
  },
  progressBar: { height: '100%', borderRadius: 999, backgroundColor: '#F59E0B' },
  contentGrid: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap: 18 },
  formColumn: { flex: 2.3, minWidth: 300, gap: 18 },
  formCard: {
    borderRadius: 24, borderWidth: 1, borderColor: '#EAECF0',
    backgroundColor: '#FFFFFF', padding: 22, gap: 20,
  },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  sectionNumber: {
    width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
    backgroundColor: SOFT_ACCENT,
  },
  sectionNumberText: { color: ACCENT, fontSize: 15, fontWeight: '900' },
  sectionCopy: { flex: 1, gap: 2 },
  sectionTitle: { color: '#101828', fontSize: 17, fontWeight: '900' },
  sectionDescription: { color: '#667085', fontSize: 11 },
  field: { gap: 8 },
  label: { color: '#344054', fontSize: 13, fontWeight: '800' },
  input: {
    minHeight: 50, borderRadius: 13, borderWidth: 1, borderColor: '#D0D5DD',
    backgroundColor: '#FFFFFF', color: '#101828', fontSize: 14, paddingHorizontal: 14,
  },
  multilineInput: { minHeight: 124, paddingTop: 13, paddingBottom: 13 },
  fieldHint: { alignSelf: 'flex-end', color: '#98A2B3', fontSize: 10 },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 38, justifyContent: 'center', borderRadius: 999, borderWidth: 1,
    borderColor: '#D0D5DD', paddingHorizontal: 13, backgroundColor: '#FFFFFF',
  },
  chipSelected: { borderColor: ACCENT, backgroundColor: SOFT_ACCENT },
  chipText: { color: '#475467', fontSize: 12, fontWeight: '700' },
  chipTextSelected: { color: '#B54708', fontWeight: '900' },
  twoColumnFields: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  flexField: { flex: 1, minWidth: 210 },
  suffixInputWrap: {
    minHeight: 50, flexDirection: 'row', alignItems: 'center', borderRadius: 13,
    borderWidth: 1, borderColor: '#D0D5DD', backgroundColor: '#FFFFFF', overflow: 'hidden',
  },
  suffixInput: { flex: 1, height: 48, color: '#101828', fontSize: 14, paddingHorizontal: 14 },
  suffix: { color: '#667085', fontSize: 12, fontWeight: '800', paddingRight: 14 },
  modeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  modeCard: {
    flex: 1, minWidth: 220, minHeight: 76, flexDirection: 'row', alignItems: 'center',
    gap: 11, borderRadius: 16, borderWidth: 1, borderColor: '#D0D5DD', padding: 13,
  },
  modeCardSelected: { borderColor: ACCENT, borderWidth: 2, backgroundColor: SOFT_ACCENT },
  modeCheck: {
    width: 22, height: 22, borderRadius: 7, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderColor: '#98A2B3', backgroundColor: '#FFFFFF',
  },
  modeCheckSelected: { borderColor: ACCENT, backgroundColor: ACCENT },
  modeCheckText: { color: '#FFFFFF', fontSize: 12, fontWeight: '900' },
  modeCopy: { flex: 1, gap: 3 },
  modeTitle: { color: '#344054', fontSize: 13, fontWeight: '800' },
  modeTitleSelected: { color: '#B54708' },
  modeDescription: { color: '#667085', fontSize: 10, lineHeight: 15 },
  errorBox: {
    borderRadius: 13, borderWidth: 1, borderColor: '#FECDCA',
    backgroundColor: '#FEF3F2', padding: 13,
  },
  errorText: { color: '#B42318', fontSize: 12, lineHeight: 18 },
  successBox: {
    borderRadius: 13, borderWidth: 1, borderColor: '#ABEFC6',
    backgroundColor: '#ECFDF3', padding: 13,
  },
  successText: { color: '#067647', fontSize: 12, lineHeight: 18 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 10 },
  cancelButton: {
    minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 14,
    borderWidth: 1, borderColor: '#D0D5DD', backgroundColor: '#FFFFFF', paddingHorizontal: 20,
  },
  cancelButtonText: { color: '#344054', fontSize: 13, fontWeight: '800' },
  saveButton: {
    minWidth: 182, minHeight: 48, alignItems: 'center', justifyContent: 'center',
    borderRadius: 14, backgroundColor: ACCENT, paddingHorizontal: 20,
  },
  saveButtonText: { color: '#FFFFFF', fontSize: 13, fontWeight: '900' },
  disabled: { opacity: 0.62 },
  sideColumn: { flex: 1, minWidth: 260, gap: 14 },
  previewCard: {
    alignItems: 'center', borderRadius: 24, borderWidth: 1, borderColor: '#EAECF0',
    backgroundColor: '#FFFFFF', padding: 21, gap: 9,
  },
  previewEyebrow: { alignSelf: 'flex-start', color: '#98A2B3', fontSize: 9, fontWeight: '900', letterSpacing: 0.9 },
  previewAvatar: {
    width: 72, height: 72, marginTop: 6, borderRadius: 24,
    alignItems: 'center', justifyContent: 'center', backgroundColor: SOFT_ACCENT,
  },
  previewAvatarText: { color: ACCENT, fontSize: 27, fontWeight: '900' },
  previewName: { color: '#101828', fontSize: 17, fontWeight: '900', textAlign: 'center' },
  previewHeadline: { color: '#667085', fontSize: 11, lineHeight: 17, textAlign: 'center' },
  previewTags: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 },
  previewTag: { borderRadius: 999, backgroundColor: SOFT_ACCENT, paddingHorizontal: 9, paddingVertical: 5 },
  previewTagText: { color: '#B54708', fontSize: 9, fontWeight: '800' },
  previewDivider: { width: '100%', height: 1, backgroundColor: '#EAECF0', marginVertical: 5 },
  previewStatRow: { width: '100%', flexDirection: 'row', gap: 10 },
  previewStat: { flex: 1, gap: 3 },
  previewStatValue: { color: '#101828', fontSize: 14, fontWeight: '900', textAlign: 'center' },
  previewStatLabel: { color: '#98A2B3', fontSize: 9, textAlign: 'center' },
  tipCard: { flexDirection: 'row', gap: 11, borderRadius: 20, backgroundColor: SOFT_ACCENT, padding: 17 },
  tipIcon: { color: ACCENT, fontSize: 18, lineHeight: 21 },
  tipCopy: { flex: 1, gap: 4 },
  tipTitle: { color: '#7A2E0E', fontSize: 12, fontWeight: '900' },
  tipText: { color: '#854A0E', fontSize: 10, lineHeight: 16 },
  pressed: { opacity: 0.76, transform: [{ scale: 0.99 }] },
});
