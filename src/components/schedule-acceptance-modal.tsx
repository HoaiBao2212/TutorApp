import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import type { LearningRequest } from '@/types/auth';

type ScheduleAcceptanceModalProps = {
  request: LearningRequest;
  accent: string;
  softAccent: string;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (scheduledDates: string[]) => Promise<string | null>;
};

const weekDays = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

function startOfDay(value: Date) {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate());
}

function dateKey(value: Date) {
  return [
    value.getFullYear(),
    String(value.getMonth() + 1).padStart(2, '0'),
    String(value.getDate()).padStart(2, '0'),
  ].join('-');
}

function calendarDays(month: Date) {
  const firstDate = new Date(month.getFullYear(), month.getMonth(), 1);
  const leadingEmptyDays = (firstDate.getDay() + 6) % 7;
  const numberOfDays = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();

  return Array.from({ length: 42 }, (_, index) => {
    const day = index - leadingEmptyDays + 1;
    return day > 0 && day <= numberOfDays
      ? new Date(month.getFullYear(), month.getMonth(), day)
      : null;
  });
}

function monthLabel(value: Date) {
  const label = new Intl.DateTimeFormat('vi-VN', {
    month: 'long', year: 'numeric',
  }).format(value);
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function formatDate(value: Date) {
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit', month: '2-digit', year: 'numeric',
  }).format(value);
}

function formatTime(value: string) {
  return new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit', minute: '2-digit', hour12: false,
  }).format(new Date(value));
}

export function ScheduleAcceptanceModal({
  request,
  accent,
  softAccent,
  isSubmitting,
  onClose,
  onSubmit,
}: ScheduleAcceptanceModalProps) {
  const rangeStart = useMemo(() => startOfDay(new Date(request.preferred_starts_at)), [request]);
  const rangeEnd = useMemo(() => startOfDay(new Date(request.preferred_ends_at)), [request]);
  const [visibleMonth, setVisibleMonth] = useState(
    () => new Date(rangeStart.getFullYear(), rangeStart.getMonth(), 1),
  );
  const [selectedDates, setSelectedDates] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const days = useMemo(() => calendarDays(visibleMonth), [visibleMonth]);
  const firstRangeMonth = new Date(rangeStart.getFullYear(), rangeStart.getMonth(), 1);
  const lastRangeMonth = new Date(rangeEnd.getFullYear(), rangeEnd.getMonth(), 1);
  const canGoPrevious = visibleMonth > firstRangeMonth;
  const canGoNext = visibleMonth < lastRangeMonth;

  const toggleDate = (date: Date) => {
    const key = dateKey(date);
    setSelectedDates((current) => (
      current.includes(key)
        ? current.filter((value) => value !== key)
        : [...current, key].sort()
    ));
    setErrorMessage(null);
  };

  const submit = async () => {
    if (selectedDates.length === 0) {
      setErrorMessage('Hãy chọn ít nhất một ngày gia sư có thể dạy.');
      return;
    }
    const submitError = await onSubmit(selectedDates);
    if (submitError) setErrorMessage(submitError);
  };

  return (
    <Modal
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
      transparent
      visible>
      <View style={styles.modalRoot}>
        <Pressable
          accessibilityLabel="Đóng lịch chọn ngày học"
          accessibilityRole="button"
          onPress={onClose}
          style={[StyleSheet.absoluteFill, styles.backdrop]}
        />
        <View accessibilityViewIsModal style={styles.dialog}>
          <View style={styles.header}>
            <View style={styles.headerCopy}>
              <Text style={[styles.eyebrow, { color: accent }]}>XÁC NHẬN LỊCH HỌC</Text>
              <Text style={styles.title}>Chọn ngày bạn có thể dạy</Text>
              <Text style={styles.subtitle}>
                Chỉ chọn được ngày từ {formatDate(rangeStart)} đến {formatDate(rangeEnd)}.
              </Text>
            </View>
            <Pressable
              accessibilityLabel="Đóng"
              accessibilityRole="button"
              disabled={isSubmitting}
              onPress={onClose}
              style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}>
              <Text style={styles.closeText}>×</Text>
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <View style={[styles.timeBox, { backgroundColor: softAccent }]}>
              <Text style={[styles.timeLabel, { color: accent }]}>KHUNG GIỜ HỌC SINH CÓ THỂ HỌC</Text>
              <Text style={styles.timeValue}>
                {formatTime(request.preferred_starts_at)} – {formatTime(request.preferred_ends_at)} mỗi ngày
              </Text>
            </View>

            <View style={styles.calendar}>
              <View style={styles.monthHeader}>
                <Pressable
                  accessibilityLabel="Tháng trước"
                  accessibilityRole="button"
                  disabled={!canGoPrevious}
                  onPress={() => setVisibleMonth((current) => new Date(current.getFullYear(), current.getMonth() - 1, 1))}
                  style={[styles.monthButton, !canGoPrevious && styles.disabled]}>
                  <Text style={styles.monthArrow}>‹</Text>
                </Pressable>
                <Text style={styles.monthTitle}>{monthLabel(visibleMonth)}</Text>
                <Pressable
                  accessibilityLabel="Tháng sau"
                  accessibilityRole="button"
                  disabled={!canGoNext}
                  onPress={() => setVisibleMonth((current) => new Date(current.getFullYear(), current.getMonth() + 1, 1))}
                  style={[styles.monthButton, !canGoNext && styles.disabled]}>
                  <Text style={styles.monthArrow}>›</Text>
                </Pressable>
              </View>

              <View style={styles.weekRow}>
                {weekDays.map((day) => <Text key={day} style={styles.weekDay}>{day}</Text>)}
              </View>
              <View style={styles.daysGrid}>
                {days.map((date, index) => {
                  if (!date) return <View key={`empty-${index}`} style={styles.dayCell} />;
                  const disabled = date < rangeStart || date > rangeEnd;
                  const selected = selectedDates.includes(dateKey(date));
                  return (
                    <View key={dateKey(date)} style={styles.dayCell}>
                      <Pressable
                        accessibilityLabel={`Ngày ${date.getDate()}`}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: selected, disabled }}
                        disabled={disabled}
                        onPress={() => toggleDate(date)}
                        style={({ pressed }) => [
                          styles.dayButton,
                          selected && { backgroundColor: accent },
                          disabled && styles.dayDisabled,
                          pressed && !disabled && styles.pressed,
                        ]}>
                        <Text style={[styles.dayText, selected && styles.selectedDayText]}>
                          {date.getDate()}
                        </Text>
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            </View>

            <View style={styles.selectionSummary}>
              <Text style={styles.selectionLabel}>Đã chọn</Text>
              <Text style={[styles.selectionValue, { color: accent }]}>
                {selectedDates.length} ngày học
              </Text>
            </View>

            {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}

            <View style={styles.actions}>
              <Pressable
                accessibilityRole="button"
                disabled={isSubmitting}
                onPress={onClose}
                style={styles.cancelButton}>
                <Text style={styles.cancelText}>Quay lại</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={isSubmitting}
                onPress={() => void submit()}
                style={[styles.acceptButton, { backgroundColor: accent }, isSubmitting && styles.disabled]}>
                {isSubmitting
                  ? <ActivityIndicator color="#FFFFFF" />
                  : <Text style={styles.acceptText}>Xác nhận và chấp nhận</Text>}
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalRoot: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 18 },
  backdrop: { backgroundColor: 'rgba(16, 24, 40, 0.58)' },
  dialog: { width: '100%', maxWidth: 650, maxHeight: '92%', overflow: 'hidden', borderRadius: 25, backgroundColor: '#FFFFFF' },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, borderBottomWidth: 1, borderBottomColor: '#EAECF0', padding: 20 },
  headerCopy: { flex: 1, gap: 4 },
  eyebrow: { fontSize: 9, fontWeight: '900', letterSpacing: 0.8 },
  title: { color: '#101828', fontSize: 20, fontWeight: '900' },
  subtitle: { color: '#667085', fontSize: 10, lineHeight: 16 },
  closeButton: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: '#F2F4F7' },
  closeText: { color: '#475467', fontSize: 25, lineHeight: 27 },
  content: { padding: 20, gap: 14 },
  timeBox: { borderRadius: 14, padding: 13, gap: 4 },
  timeLabel: { fontSize: 8, fontWeight: '900', letterSpacing: 0.6 },
  timeValue: { color: '#344054', fontSize: 13, fontWeight: '900' },
  calendar: { borderRadius: 17, borderWidth: 1, borderColor: '#EAECF0', padding: 13, gap: 10 },
  monthHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  monthButton: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: '#F2F4F7' },
  monthArrow: { color: '#344054', fontSize: 24, lineHeight: 26, fontWeight: '800' },
  monthTitle: { color: '#101828', fontSize: 13, fontWeight: '900' },
  weekRow: { flexDirection: 'row' },
  weekDay: { width: '14.2857%', color: '#98A2B3', fontSize: 9, fontWeight: '900', textAlign: 'center' },
  daysGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: { width: '14.2857%', aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  dayButton: { width: 35, height: 35, alignItems: 'center', justifyContent: 'center', borderRadius: 11 },
  dayText: { color: '#344054', fontSize: 11, fontWeight: '800' },
  selectedDayText: { color: '#FFFFFF' },
  dayDisabled: { opacity: 0.25 },
  selectionSummary: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 13, backgroundColor: '#F9FAFB', padding: 13 },
  selectionLabel: { color: '#667085', fontSize: 10, fontWeight: '700' },
  selectionValue: { fontSize: 12, fontWeight: '900' },
  errorText: { color: '#B42318', fontSize: 10, fontWeight: '700' },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 9 },
  cancelButton: { minHeight: 45, alignItems: 'center', justifyContent: 'center', borderRadius: 13, borderWidth: 1, borderColor: '#D0D5DD', paddingHorizontal: 16 },
  cancelText: { color: '#475467', fontSize: 11, fontWeight: '900' },
  acceptButton: { minHeight: 45, minWidth: 190, alignItems: 'center', justifyContent: 'center', borderRadius: 13, paddingHorizontal: 16 },
  acceptText: { color: '#FFFFFF', fontSize: 11, fontWeight: '900' },
  disabled: { opacity: 0.5 },
  pressed: { opacity: 0.72, transform: [{ scale: 0.98 }] },
});
