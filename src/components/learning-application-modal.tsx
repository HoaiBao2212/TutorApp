import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { DateTimeField } from '@/components/date-time-field';
import type { LearningRequestDraft, TeachingPostMode } from '@/types/auth';

type LearningApplicationModalProps = {
  visible: boolean;
  postTitle: string;
  accent: string;
  softAccent: string;
  initialTeachingMode: TeachingPostMode;
  initialLocation: string;
  expectedSchedule: Record<string, unknown>;
  onClose: () => void;
  onSubmit: (draft: LearningRequestDraft) => Promise<string | null>;
};

const modeLabels = {
  online: 'Trực tuyến',
  offline: 'Trực tiếp',
  hybrid: 'Linh hoạt',
} as const;

function createDefaultDate(daysFromToday: number, hour = 0, minute = 0) {
  const value = new Date();
  value.setDate(value.getDate() + daysFromToday);
  value.setHours(hour, minute, 0, 0);
  return value;
}

function combineDateAndTime(date: Date, time: Date) {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    time.getHours(),
    time.getMinutes(),
    0,
    0,
  );
}

function minutesOfDay(value: Date) {
  return (value.getHours() * 60) + value.getMinutes();
}

function endTimeAfter(value: Date) {
  const next = new Date(value);
  const nextMinutes = Math.min(minutesOfDay(value) + 120, (23 * 60) + 55);
  next.setHours(Math.floor(nextMinutes / 60), nextMinutes % 60, 0, 0);
  return next;
}

type FixedTimeRange = {
  startHour: number;
  startMinute: number;
  endHour: number;
  endMinute: number;
};

function parseFixedTimeRange(expectedSchedule: Record<string, unknown>): FixedTimeRange | null {
  const summary = expectedSchedule.summary;
  if (typeof summary !== 'string') return null;

  const matches = Array.from(summary.matchAll(
    /(?:^|[^\d])([01]?\d|2[0-3])\s*(?::\s*([0-5]\d)|h\s*([0-5]\d)?|giờ(?:\s*([0-5]\d)\s*phút)?)/gi,
  ));
  if (matches.length < 2) return null;

  const startHour = Number(matches[0][1]);
  const startMinute = Number(matches[0][2] ?? matches[0][3] ?? matches[0][4] ?? 0);
  const endHour = Number(matches[1][1]);
  const endMinute = Number(matches[1][2] ?? matches[1][3] ?? matches[1][4] ?? 0);
  if ((endHour * 60) + endMinute <= (startHour * 60) + startMinute) return null;

  return { startHour, startMinute, endHour, endMinute };
}

function withTime(value: Date, hour: number, minute: number) {
  const next = new Date(value);
  next.setHours(hour, minute, 0, 0);
  return next;
}

function formatFixedTime(hour: number, minute: number) {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export function LearningApplicationModal({
  visible,
  postTitle,
  accent,
  softAccent,
  initialTeachingMode,
  initialLocation,
  expectedSchedule,
  onClose,
  onSubmit,
}: LearningApplicationModalProps) {
  const [learningGoal, setLearningGoal] = useState('');
  const [message, setMessage] = useState('');
  const [preferredStartDate, setPreferredStartDate] = useState(() => createDefaultDate(1));
  const [preferredEndDate, setPreferredEndDate] = useState(() => createDefaultDate(14));
  const [preferredStartTime, setPreferredStartTime] = useState(() => createDefaultDate(1, 19));
  const [preferredEndTime, setPreferredEndTime] = useState(() => createDefaultDate(1, 21));
  const [activeDateField, setActiveDateField] = useState<
    'startDate' | 'endDate' | 'startTime' | 'endTime' | null
  >(null);
  const [teachingMode, setTeachingMode] = useState<TeachingPostMode>(initialTeachingMode);
  const [location, setLocation] = useState(initialLocation);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const fixedTimeRange = useMemo(
    () => parseFixedTimeRange(expectedSchedule),
    [expectedSchedule],
  );
  const effectiveStartTime = fixedTimeRange
    ? withTime(preferredStartTime, fixedTimeRange.startHour, fixedTimeRange.startMinute)
    : preferredStartTime;
  const effectiveEndTime = fixedTimeRange
    ? withTime(preferredEndTime, fixedTimeRange.endHour, fixedTimeRange.endMinute)
    : preferredEndTime;

  const closeModal = () => {
    if (!isSubmitting) {
      setErrorMessage(null);
      setActiveDateField(null);
      onClose();
    }
  };

  const submitApplication = async () => {
    setErrorMessage(null);

    if (learningGoal.trim().length < 5) {
      setErrorMessage('Mục tiêu học tập cần ít nhất 5 ký tự.');
      return;
    }

    if (preferredStartDate > preferredEndDate) {
      setErrorMessage('Ngày kết thúc không được trước ngày bắt đầu.');
      return;
    }
    if (minutesOfDay(effectiveEndTime) <= minutesOfDay(effectiveStartTime)) {
      setErrorMessage('Thời gian kết thúc phải sau thời gian bắt đầu.');
      return;
    }
    if (teachingMode !== 'online' && location.trim().length < 3) {
      setErrorMessage('Hãy nhập địa điểm học mong muốn.');
      return;
    }

    setIsSubmitting(true);
    const submitError = await onSubmit({
      learningGoal,
      message,
      preferredStartsAt: combineDateAndTime(preferredStartDate, effectiveStartTime).toISOString(),
      preferredEndsAt: combineDateAndTime(preferredEndDate, effectiveEndTime).toISOString(),
      teachingMode,
      location,
    });
    setIsSubmitting(false);

    if (submitError) {
      setErrorMessage(submitError);
      return;
    }

    setLearningGoal('');
    setMessage('');
    setPreferredStartDate(createDefaultDate(1));
    setPreferredEndDate(createDefaultDate(14));
    setPreferredStartTime(createDefaultDate(1, 19));
    setPreferredEndTime(createDefaultDate(1, 21));
    setActiveDateField(null);
    setErrorMessage(null);
    onClose();
  };

  return (
    <Modal
      animationType="fade"
      onRequestClose={closeModal}
      statusBarTranslucent
      transparent
      visible={visible}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.modalRoot}>
        <Pressable
          accessibilityLabel="Đóng đơn ứng tuyển"
          accessibilityRole="button"
          onPress={closeModal}
          style={[StyleSheet.absoluteFill, styles.backdrop]}
        />

        <View accessibilityViewIsModal style={styles.dialog}>
          <View style={styles.header}>
            <View style={styles.headerCopy}>
              <Text style={[styles.eyebrow, { color: accent }]}>ĐƠN ỨNG TUYỂN VÀO LỚP</Text>
              <Text style={styles.title}>Gửi nhu cầu học cho gia sư</Text>
              <Text numberOfLines={2} style={styles.postTitle}>{postTitle}</Text>
            </View>
            <Pressable
              accessibilityLabel="Đóng"
              accessibilityRole="button"
              disabled={isSubmitting}
              onPress={closeModal}
              style={({ pressed }) => [
                styles.closeButton,
                pressed && styles.pressed,
                isSubmitting && styles.disabled,
              ]}>
              <Text style={styles.closeIcon}>×</Text>
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={styles.form}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <View style={styles.noticeBox}>
              <Text style={[styles.noticeTitle, { color: accent }]}>Thông tin gửi đến gia sư</Text>
              <Text style={styles.noticeText}>
                Hãy mô tả rõ mục tiêu và thời gian mong muốn để gia sư dễ dàng xem xét đơn.
              </Text>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Mục tiêu học tập *</Text>
              <TextInput
                maxLength={2000}
                multiline
                onChangeText={setLearningGoal}
                placeholder="Bạn muốn đạt kết quả gì khi tham gia lớp?"
                placeholderTextColor="#98A2B3"
                style={[styles.input, styles.multilineInput]}
                textAlignVertical="top"
                value={learningGoal}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Lời nhắn cho gia sư</Text>
              <TextInput
                maxLength={2000}
                multiline
                onChangeText={setMessage}
                placeholder="Giới thiệu ngắn về bản thân hoặc trình độ hiện tại"
                placeholderTextColor="#98A2B3"
                style={[styles.input, styles.messageInput]}
                textAlignVertical="top"
                value={message}
              />
            </View>

            <View style={styles.rangeSection}>
              <Text style={styles.rangeTitle}>Khoảng ngày có thể học</Text>
              <View style={styles.rangeGrid}>
                <View style={styles.rangeField}>
                  <DateTimeField
                    accent={accent}
                    expanded={activeDateField === 'startDate'}
                    label="Ngày bắt đầu *"
                    minimumDate={createDefaultDate(1)}
                    mode="date"
                    onChange={(value) => {
                      setPreferredStartDate(value);
                      if (preferredEndDate < value) setPreferredEndDate(value);
                    }}
                    onToggle={() => setActiveDateField((current) => current === 'startDate' ? null : 'startDate')}
                    softAccent={softAccent}
                    value={preferredStartDate}
                  />
                </View>
                <View style={styles.rangeField}>
                  <DateTimeField
                    accent={accent}
                    expanded={activeDateField === 'endDate'}
                    label="Ngày kết thúc *"
                    minimumDate={preferredStartDate}
                    mode="date"
                    onChange={setPreferredEndDate}
                    onToggle={() => setActiveDateField((current) => current === 'endDate' ? null : 'endDate')}
                    softAccent={softAccent}
                    value={preferredEndDate}
                  />
                </View>
              </View>
            </View>

            <View style={styles.rangeSection}>
              <Text style={styles.rangeTitle}>Khung giờ có thể học mỗi ngày</Text>
              {fixedTimeRange ? (
                <View style={[styles.fixedTimeNotice, { backgroundColor: softAccent }]}>
                  <Text style={[styles.fixedTimeNoticeTitle, { color: accent }]}>KHUNG GIỜ CỦA GIA SƯ</Text>
                  <Text style={styles.fixedTimeNoticeText}>
                    Gia sư đã ấn định {formatFixedTime(fixedTimeRange.startHour, fixedTimeRange.startMinute)} – {formatFixedTime(fixedTimeRange.endHour, fixedTimeRange.endMinute)}. Bạn không thể thay đổi khung giờ này.
                  </Text>
                </View>
              ) : null}
              <View style={styles.rangeGrid}>
                <View style={styles.rangeField}>
                  <DateTimeField
                    accent={accent}
                    disabled={Boolean(fixedTimeRange)}
                    expanded={activeDateField === 'startTime'}
                    label="Thời gian bắt đầu *"
                    maximumDate={createDefaultDate(1, 23, 50)}
                    mode="time"
                    onChange={(value) => {
                      setPreferredStartTime(value);
                      if (minutesOfDay(preferredEndTime) <= minutesOfDay(value)) {
                        setPreferredEndTime(endTimeAfter(value));
                      }
                    }}
                    onToggle={() => setActiveDateField((current) => current === 'startTime' ? null : 'startTime')}
                    softAccent={softAccent}
                    value={effectiveStartTime}
                  />
                </View>
                <View style={styles.rangeField}>
                  <DateTimeField
                    accent={accent}
                    disabled={Boolean(fixedTimeRange)}
                    expanded={activeDateField === 'endTime'}
                    label="Thời gian kết thúc *"
                    minimumDate={new Date(effectiveStartTime.getTime() + (5 * 60 * 1000))}
                    mode="time"
                    onChange={setPreferredEndTime}
                    onToggle={() => setActiveDateField((current) => current === 'endTime' ? null : 'endTime')}
                    softAccent={softAccent}
                    value={effectiveEndTime}
                  />
                </View>
              </View>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Hình thức học mong muốn</Text>
              <View style={styles.modeRow}>
                {(['online', 'offline', 'hybrid'] as TeachingPostMode[]).map((mode) => (
                  <Pressable
                    accessibilityRole="radio"
                    accessibilityState={{ selected: teachingMode === mode }}
                    key={mode}
                    onPress={() => setTeachingMode(mode)}
                    style={[
                      styles.modeChip,
                      teachingMode === mode && { borderColor: accent, backgroundColor: softAccent },
                    ]}>
                    <Text style={[styles.modeChipText, teachingMode === mode && { color: accent }]}>
                      {modeLabels[mode]}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            {teachingMode !== 'online' ? (
              <View style={styles.field}>
                <Text style={styles.label}>Địa điểm học mong muốn *</Text>
                <TextInput
                  maxLength={255}
                  onChangeText={setLocation}
                  placeholder="Quận/huyện, thành phố"
                  placeholderTextColor="#98A2B3"
                  style={styles.input}
                  value={location}
                />
              </View>
            ) : null}

            {errorMessage ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
            ) : null}

            <View style={styles.actions}>
              <Pressable
                accessibilityRole="button"
                disabled={isSubmitting}
                onPress={closeModal}
                style={({ pressed }) => [styles.cancelButton, pressed && styles.pressed]}>
                <Text style={styles.cancelText}>Để sau</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={isSubmitting}
                onPress={() => void submitApplication()}
                style={({ pressed }) => [
                  styles.submitButton,
                  { backgroundColor: accent },
                  pressed && styles.pressed,
                  isSubmitting && styles.disabled,
                ]}>
                {isSubmitting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.submitText}>Gửi đơn ứng tuyển</Text>
                )}
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalRoot: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 18 },
  backdrop: { backgroundColor: 'rgba(16, 24, 40, 0.58)' },
  dialog: { width: '100%', maxWidth: 690, maxHeight: '90%', overflow: 'hidden', borderRadius: 25, backgroundColor: '#FFFFFF' },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 14, borderBottomWidth: 1, borderBottomColor: '#EAECF0', paddingHorizontal: 22, paddingVertical: 19 },
  headerCopy: { flex: 1, gap: 4 },
  eyebrow: { fontSize: 9, fontWeight: '900', letterSpacing: 0.8 },
  title: { color: '#101828', fontSize: 20, lineHeight: 27, fontWeight: '900' },
  postTitle: { color: '#667085', fontSize: 11, lineHeight: 17 },
  closeButton: { width: 39, height: 39, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: '#F2F4F7' },
  closeIcon: { color: '#475467', fontSize: 26, lineHeight: 28 },
  form: { padding: 22, gap: 15 },
  noticeBox: { borderRadius: 14, backgroundColor: '#F9FAFB', padding: 13, gap: 4 },
  noticeTitle: { fontSize: 11, fontWeight: '900' },
  noticeText: { color: '#667085', fontSize: 10, lineHeight: 16 },
  field: { gap: 7 },
  rangeSection: { gap: 8 },
  rangeTitle: { color: '#344054', fontSize: 12, fontWeight: '900' },
  fixedTimeNotice: { borderRadius: 13, padding: 12, gap: 4 },
  fixedTimeNoticeTitle: { fontSize: 8, fontWeight: '900', letterSpacing: 0.7 },
  fixedTimeNoticeText: { color: '#475467', fontSize: 10, lineHeight: 16, fontWeight: '700' },
  rangeGrid: { flexDirection: 'row', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 },
  rangeField: { flex: 1, minWidth: 250 },
  label: { color: '#344054', fontSize: 12, fontWeight: '800' },
  input: { minHeight: 49, borderRadius: 13, borderWidth: 1, borderColor: '#D0D5DD', color: '#101828', backgroundColor: '#FFFFFF', paddingHorizontal: 13, fontSize: 13 },
  multilineInput: { minHeight: 100, paddingTop: 12, paddingBottom: 12 },
  messageInput: { minHeight: 76, paddingTop: 12, paddingBottom: 12 },
  modeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  modeChip: { minHeight: 39, justifyContent: 'center', borderRadius: 999, borderWidth: 1, borderColor: '#D0D5DD', paddingHorizontal: 13 },
  modeChipText: { color: '#475467', fontSize: 11, fontWeight: '800' },
  errorBox: { borderRadius: 12, borderWidth: 1, borderColor: '#FECDCA', backgroundColor: '#FEF3F2', padding: 12 },
  errorText: { color: '#B42318', fontSize: 11, lineHeight: 17 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 9, paddingTop: 3 },
  cancelButton: { minHeight: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 13, borderWidth: 1, borderColor: '#D0D5DD', paddingHorizontal: 17 },
  cancelText: { color: '#475467', fontSize: 12, fontWeight: '900' },
  submitButton: { minHeight: 46, minWidth: 180, alignItems: 'center', justifyContent: 'center', borderRadius: 13, paddingHorizontal: 18 },
  submitText: { color: '#FFFFFF', fontSize: 12, fontWeight: '900' },
  disabled: { opacity: 0.62 },
  pressed: { opacity: 0.76, transform: [{ scale: 0.99 }] },
});
