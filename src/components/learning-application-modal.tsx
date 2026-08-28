import { useState } from 'react';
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
  onClose: () => void;
  onSubmit: (draft: LearningRequestDraft) => Promise<string | null>;
};

const modeLabels = {
  online: 'Trực tuyến',
  offline: 'Trực tiếp',
  hybrid: 'Linh hoạt',
} as const;

function createDefaultDate(hour: number) {
  const value = new Date();
  value.setDate(value.getDate() + 1);
  value.setHours(hour, 0, 0, 0);
  return value;
}

export function LearningApplicationModal({
  visible,
  postTitle,
  accent,
  softAccent,
  initialTeachingMode,
  initialLocation,
  onClose,
  onSubmit,
}: LearningApplicationModalProps) {
  const [learningGoal, setLearningGoal] = useState('');
  const [message, setMessage] = useState('');
  const [preferredStart, setPreferredStart] = useState(() => createDefaultDate(19));
  const [preferredEnd, setPreferredEnd] = useState(() => createDefaultDate(21));
  const [activeDateField, setActiveDateField] = useState<'start' | 'end' | null>(null);
  const [teachingMode, setTeachingMode] = useState<TeachingPostMode>(initialTeachingMode);
  const [location, setLocation] = useState(initialLocation);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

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

    if (preferredStart >= preferredEnd) {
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
      preferredStartsAt: preferredStart.toISOString(),
      preferredEndsAt: preferredEnd.toISOString(),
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
    setPreferredStart(createDefaultDate(19));
    setPreferredEnd(createDefaultDate(21));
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

            <DateTimeField
              accent={accent}
              expanded={activeDateField === 'start'}
              label="Bắt đầu mong muốn *"
              onChange={(value) => {
                setPreferredStart(value);
                setPreferredEnd((current) => (
                  current <= value ? new Date(value.getTime() + (2 * 60 * 60 * 1000)) : current
                ));
              }}
              onToggle={() => setActiveDateField((current) => current === 'start' ? null : 'start')}
              softAccent={softAccent}
              value={preferredStart}
            />

            <DateTimeField
              accent={accent}
              expanded={activeDateField === 'end'}
              label="Kết thúc buổi đầu *"
              minimumDate={new Date(preferredStart.getTime() + (5 * 60 * 1000))}
              onChange={setPreferredEnd}
              onToggle={() => setActiveDateField((current) => current === 'end' ? null : 'end')}
              softAccent={softAccent}
              value={preferredEnd}
            />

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
