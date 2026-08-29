import { Picker } from '@expo/ui/community/picker';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

type DateTimeFieldProps = {
  label: string;
  value: Date;
  disabled?: boolean;
  minimumDate?: Date;
  maximumDate?: Date;
  mode?: 'date' | 'time' | 'datetime';
  accent: string;
  softAccent: string;
  expanded: boolean;
  onToggle: () => void;
  onChange: (value: Date) => void;
};

const weekDays = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const hours = Array.from({ length: 24 }, (_, index) => index);
const minutes = Array.from({ length: 12 }, (_, index) => index * 5);

function startOfDay(value: Date) {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate());
}

function isSameDay(left: Date, right: Date) {
  return left.getFullYear() === right.getFullYear()
    && left.getMonth() === right.getMonth()
    && left.getDate() === right.getDate();
}

function roundUpToFiveMinutes(value: Date) {
  const rounded = new Date(value);
  rounded.setSeconds(0, 0);
  const remainder = rounded.getMinutes() % 5;
  if (remainder) rounded.setMinutes(rounded.getMinutes() + (5 - remainder));
  return rounded;
}

function formatDateTime(value: Date) {
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(value);
}

function formatDate(value: Date) {
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(value);
}

function formatTime(value: Date) {
  return `${String(value.getHours()).padStart(2, '0')}:${String(value.getMinutes()).padStart(2, '0')}`;
}

function monthLabel(value: Date) {
  const label = new Intl.DateTimeFormat('vi-VN', { month: 'long', year: 'numeric' }).format(value);
  return label.charAt(0).toUpperCase() + label.slice(1);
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

export function DateTimeField({
  label,
  value,
  disabled = false,
  minimumDate,
  maximumDate,
  mode = 'datetime',
  accent,
  softAccent,
  expanded,
  onToggle,
  onChange,
}: DateTimeFieldProps) {
  const [visibleMonth, setVisibleMonth] = useState(
    () => new Date(value.getFullYear(), value.getMonth(), 1),
  );
  const roundedMinimum = minimumDate ? roundUpToFiveMinutes(minimumDate) : null;
  const roundedMaximum = maximumDate ? roundUpToFiveMinutes(maximumDate) : null;
  const minimumDay = roundedMinimum ? startOfDay(roundedMinimum) : null;
  const maximumDay = maximumDate ? startOfDay(maximumDate) : null;
  const availableHours = hours.filter((hour) => {
    const afterMinimum = !roundedMinimum
      || !isSameDay(value, roundedMinimum)
      || hour >= roundedMinimum.getHours();
    const beforeMaximum = !roundedMaximum
      || !isSameDay(value, roundedMaximum)
      || hour <= roundedMaximum.getHours();
    return afterMinimum && beforeMaximum;
  });
  const availableMinutes = minutes.filter((minute) => {
    const afterMinimum = !roundedMinimum
      || !isSameDay(value, roundedMinimum)
      || value.getHours() !== roundedMinimum.getHours()
      || minute >= roundedMinimum.getMinutes();
    const beforeMaximum = !roundedMaximum
      || !isSameDay(value, roundedMaximum)
      || value.getHours() !== roundedMaximum.getHours()
      || minute <= roundedMaximum.getMinutes();
    return afterMinimum && beforeMaximum;
  });

  const selectDate = (date: Date) => {
    const nextValue = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      value.getHours(),
      value.getMinutes(),
    );
    if (roundedMinimum && nextValue < roundedMinimum) {
      onChange(roundedMinimum);
      return;
    }
    if (maximumDate && nextValue > maximumDate) {
      onChange(maximumDate);
      return;
    }
    onChange(nextValue);
  };

  const selectTime = (hour: number, minute: number) => {
    const nextValue = new Date(value);
    nextValue.setHours(hour, minute, 0, 0);
    if (roundedMinimum && nextValue < roundedMinimum) {
      onChange(roundedMinimum);
      return;
    }
    if (roundedMaximum && nextValue > roundedMaximum) {
      onChange(roundedMaximum);
      return;
    }
    onChange(nextValue);
  };

  const changeMonth = (offset: number) => {
    setVisibleMonth((current) => new Date(current.getFullYear(), current.getMonth() + offset, 1));
  };

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled, expanded: disabled ? false : expanded }}
        disabled={disabled}
        onPress={onToggle}
        style={({ pressed }) => [
          styles.trigger,
          expanded && !disabled && { borderColor: accent, backgroundColor: softAccent },
          disabled && styles.disabledTrigger,
          pressed && styles.pressed,
        ]}>
        <View style={[styles.calendarIcon, { backgroundColor: softAccent }]}>
          <Text style={[styles.calendarIconText, { color: accent }]}>▦</Text>
        </View>
        <View style={styles.triggerCopy}>
          <Text style={styles.triggerValue}>
            {mode === 'date' ? formatDate(value) : mode === 'time' ? formatTime(value) : formatDateTime(value)}
          </Text>
          <Text style={styles.triggerHint}>
            {disabled
              ? 'Khung giờ do gia sư ấn định'
              : mode === 'date'
                ? 'Nhấn để chọn ngày'
                : mode === 'time'
                  ? 'Nhấn để chọn giờ'
                  : 'Nhấn để chọn ngày và giờ'}
          </Text>
        </View>
        <Text style={[styles.chevron, { color: disabled ? '#98A2B3' : accent }]}>
          {disabled ? '●' : expanded ? '⌃' : '⌄'}
        </Text>
      </Pressable>

      {expanded && !disabled ? (
        <View style={styles.pickerPanel}>
          {mode !== 'time' ? <View style={styles.monthHeader}>
            <Pressable
              accessibilityLabel="Tháng trước"
              accessibilityRole="button"
              onPress={() => changeMonth(-1)}
              style={({ pressed }) => [styles.monthButton, pressed && styles.pressed]}>
              <Text style={styles.monthArrow}>‹</Text>
            </Pressable>
            <Text style={styles.monthTitle}>{monthLabel(visibleMonth)}</Text>
            <Pressable
              accessibilityLabel="Tháng sau"
              accessibilityRole="button"
              onPress={() => changeMonth(1)}
              style={({ pressed }) => [styles.monthButton, pressed && styles.pressed]}>
              <Text style={styles.monthArrow}>›</Text>
            </Pressable>
          </View> : null}

          {mode !== 'time' ? <View style={styles.weekRow}>
            {weekDays.map((day) => <Text key={day} style={styles.weekDay}>{day}</Text>)}
          </View> : null}
          {mode !== 'time' ? <View style={styles.daysGrid}>
            {calendarDays(visibleMonth).map((date, index) => {
              if (!date) return <View key={`empty-${index}`} style={styles.dayCell} />;
              const disabled = Boolean(
                (minimumDay && date < minimumDay)
                || (maximumDay && date > maximumDay),
              );
              const selected = isSameDay(date, value);
              return (
                <View key={date.toISOString()} style={styles.dayCell}>
                  <Pressable
                    accessibilityLabel={`Ngày ${date.getDate()}`}
                    accessibilityRole="button"
                    disabled={disabled}
                    onPress={() => selectDate(date)}
                    style={({ pressed }) => [
                      styles.dayButton,
                      selected && { backgroundColor: accent },
                      disabled && styles.dayDisabled,
                      pressed && !disabled && styles.pressed,
                    ]}>
                    <Text style={[
                      styles.dayText,
                      selected && styles.selectedDayText,
                      disabled && styles.disabledDayText,
                    ]}>
                      {date.getDate()}
                    </Text>
                  </Pressable>
                </View>
              );
            })}
          </View> : null}

          {mode !== 'date' ? <View style={[
            styles.timeSection,
            mode === 'time' && styles.timeOnlySection,
          ]}>
            <View style={styles.timeHeading}>
              <Text style={styles.timeLabel}>Chọn giờ</Text>
              <Text style={[styles.timeValue, { color: accent }]}>
                {String(value.getHours()).padStart(2, '0')}:{String(value.getMinutes()).padStart(2, '0')}
              </Text>
            </View>
            <View style={styles.timePickers}>
              <View style={styles.pickerBox}>
                <Text style={styles.pickerLabel}>Giờ</Text>
                <Picker
                  onValueChange={(itemValue) => {
                    if (typeof itemValue === 'number') selectTime(itemValue, value.getMinutes());
                  }}
                  selectedValue={value.getHours()}>
                  {availableHours.map((hour) => (
                    <Picker.Item key={hour} label={String(hour).padStart(2, '0')} value={hour} />
                  ))}
                </Picker>
              </View>
              <Text style={styles.timeSeparator}>:</Text>
              <View style={styles.pickerBox}>
                <Text style={styles.pickerLabel}>Phút</Text>
                <Picker
                  onValueChange={(itemValue) => {
                    if (typeof itemValue === 'number') selectTime(value.getHours(), itemValue);
                  }}
                  selectedValue={value.getMinutes()}>
                  {availableMinutes.map((minute) => (
                    <Picker.Item key={minute} label={String(minute).padStart(2, '0')} value={minute} />
                  ))}
                </Picker>
              </View>
            </View>
          </View> : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 7 },
  label: { color: '#344054', fontSize: 12, fontWeight: '800' },
  trigger: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 13, borderWidth: 1, borderColor: '#D0D5DD', backgroundColor: '#FFFFFF', paddingHorizontal: 11 },
  disabledTrigger: { borderColor: '#EAECF0', backgroundColor: '#F9FAFB' },
  calendarIcon: { width: 35, height: 35, alignItems: 'center', justifyContent: 'center', borderRadius: 10 },
  calendarIconText: { fontSize: 18, fontWeight: '900' },
  triggerCopy: { flex: 1, gap: 2 },
  triggerValue: { color: '#101828', fontSize: 12, fontWeight: '900' },
  triggerHint: { color: '#98A2B3', fontSize: 9 },
  chevron: { fontSize: 18, fontWeight: '900' },
  pickerPanel: { borderRadius: 16, borderWidth: 1, borderColor: '#EAECF0', backgroundColor: '#FFFFFF', padding: 13, gap: 10 },
  monthHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  monthButton: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: '#F2F4F7' },
  monthArrow: { color: '#344054', fontSize: 24, lineHeight: 26, fontWeight: '800' },
  monthTitle: { color: '#101828', fontSize: 13, fontWeight: '900' },
  weekRow: { flexDirection: 'row' },
  weekDay: { width: '14.2857%', color: '#98A2B3', fontSize: 9, fontWeight: '900', textAlign: 'center' },
  daysGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: { width: '14.2857%', aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  dayButton: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 11 },
  dayText: { color: '#344054', fontSize: 11, fontWeight: '800' },
  selectedDayText: { color: '#FFFFFF' },
  dayDisabled: { opacity: 0.36 },
  disabledDayText: { color: '#98A2B3' },
  timeSection: { gap: 9, borderTopWidth: 1, borderTopColor: '#EAECF0', paddingTop: 12 },
  timeOnlySection: { borderTopWidth: 0, paddingTop: 0 },
  timeHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  timeLabel: { color: '#344054', fontSize: 11, fontWeight: '900' },
  timeValue: { fontSize: 15, fontWeight: '900' },
  timePickers: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 10 },
  pickerBox: { flex: 1, maxWidth: 180, gap: 4, overflow: 'hidden', borderRadius: 11, borderWidth: 1, borderColor: '#D0D5DD', backgroundColor: '#F9FAFB', paddingHorizontal: 8, paddingTop: 6 },
  pickerLabel: { color: '#98A2B3', fontSize: 8, fontWeight: '900', textTransform: 'uppercase' },
  timeSeparator: { color: '#344054', fontSize: 22, lineHeight: 42, fontWeight: '900' },
  pressed: { opacity: 0.74, transform: [{ scale: 0.99 }] },
});
