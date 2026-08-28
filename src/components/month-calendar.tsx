import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

type MonthCalendarProps = {
  accent: string;
  softAccent: string;
  title: string;
};

const weekDays = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const bindingRings = Array.from({ length: 7 }, (_, index) => index);

function createMonthDays(month: Date) {
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const firstDay = new Date(year, monthIndex, 1);
  const leadingEmptyDays = (firstDay.getDay() + 6) % 7;
  const numberOfDays = new Date(year, monthIndex + 1, 0).getDate();

  return Array.from({ length: 42 }, (_, index) => {
    const dayNumber = index - leadingEmptyDays + 1;

    if (dayNumber < 1 || dayNumber > numberOfDays) {
      return null;
    }

    return new Date(year, monthIndex, dayNumber);
  });
}

function isSameDay(left: Date, right: Date) {
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  );
}

function formatSelectedDate(date: Date) {
  const value = new Intl.DateTimeFormat('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);

  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function MonthCalendar({ accent, softAccent, title }: MonthCalendarProps) {
  const today = useMemo(() => new Date(), []);
  const [visibleMonth, setVisibleMonth] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1),
  );
  const [selectedDate, setSelectedDate] = useState(today);
  const days = useMemo(() => createMonthDays(visibleMonth), [visibleMonth]);

  const changeMonth = (offset: number) => {
    const nextMonth = new Date(
      visibleMonth.getFullYear(),
      visibleMonth.getMonth() + offset,
      1,
    );

    setVisibleMonth(nextMonth);
    setSelectedDate(nextMonth);
  };

  const goToToday = () => {
    setVisibleMonth(new Date(today.getFullYear(), today.getMonth(), 1));
    setSelectedDate(today);
  };

  return (
    <View style={styles.wrapper}>
      <View style={[styles.cover, { backgroundColor: softAccent }]}>
        <View style={styles.bindingLine} />
        <View style={styles.ringRow}>
          {bindingRings.map((ring) => (
            <View key={ring} style={styles.ring} />
          ))}
        </View>

        <View style={styles.calendarHeader}>
          <View style={styles.headingGroup}>
            <Text style={[styles.eyebrow, { color: accent }]}>LỊCH CÁ NHÂN</Text>
            <Text style={styles.title}>{title}</Text>
          </View>
          <Pressable
            accessibilityLabel="Quay về ngày hôm nay"
            accessibilityRole="button"
            onPress={goToToday}
            style={({ pressed }) => [
              styles.todayButton,
              { borderColor: accent },
              pressed && styles.pressed,
            ]}>
            <Text style={[styles.todayButtonText, { color: accent }]}>Hôm nay</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.paper}>
        <View style={styles.monthNavigator}>
          <Pressable
            accessibilityLabel="Xem tháng trước"
            accessibilityRole="button"
            onPress={() => changeMonth(-1)}
            style={({ pressed }) => [styles.arrowButton, pressed && styles.pressed]}>
            <Text style={styles.arrow}>‹</Text>
          </Pressable>
          <Text style={styles.monthLabel}>
            Tháng {visibleMonth.getMonth() + 1}, {visibleMonth.getFullYear()}
          </Text>
          <Pressable
            accessibilityLabel="Xem tháng sau"
            accessibilityRole="button"
            onPress={() => changeMonth(1)}
            style={({ pressed }) => [styles.arrowButton, pressed && styles.pressed]}>
            <Text style={styles.arrow}>›</Text>
          </Pressable>
        </View>

        <View style={styles.weekRow}>
          {weekDays.map((day) => (
            <View key={day} style={styles.weekCell}>
              <Text style={styles.weekText}>{day}</Text>
            </View>
          ))}
        </View>

        <View style={styles.dayGrid}>
          {days.map((date, index) => {
            const selected = date ? isSameDay(date, selectedDate) : false;
            const currentDay = date ? isSameDay(date, today) : false;

            return (
              <View key={date?.toDateString() ?? `empty-${index}`} style={styles.dayCell}>
                {date ? (
                  <Pressable
                    accessibilityLabel={`Chọn ngày ${date.getDate()} tháng ${date.getMonth() + 1}`}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => setSelectedDate(date)}
                    style={({ pressed }) => [
                      styles.dayButton,
                      currentDay && { borderColor: accent, borderWidth: 1.5 },
                      selected && { backgroundColor: accent, borderColor: accent },
                      pressed && styles.pressed,
                    ]}>
                    <Text
                      style={[
                        styles.dayText,
                        currentDay && { color: accent, fontWeight: '800' },
                        selected && styles.selectedDayText,
                      ]}>
                      {date.getDate()}
                    </Text>
                    {currentDay ? (
                      <View
                        style={[
                          styles.todayDot,
                          { backgroundColor: selected ? '#FFFFFF' : accent },
                        ]}
                      />
                    ) : null}
                  </Pressable>
                ) : null}
              </View>
            );
          })}
        </View>

        <View style={styles.selectedCard}>
          <View style={[styles.dateIcon, { backgroundColor: softAccent }]}>
            <Text style={[styles.dateIconDay, { color: accent }]}>{selectedDate.getDate()}</Text>
            <Text style={[styles.dateIconMonth, { color: accent }]}>TH{selectedDate.getMonth() + 1}</Text>
          </View>
          <View style={styles.selectedCopy}>
            <Text style={styles.selectedDate}>{formatSelectedDate(selectedDate)}</Text>
            <Text style={styles.emptySchedule}>Chưa có buổi học nào trong ngày này.</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E4E7EC',
    borderRadius: 26,
    backgroundColor: '#FFFFFF',
    shadowColor: '#101828',
    shadowOpacity: 0.08,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 4,
  },
  cover: { position: 'relative', paddingHorizontal: 22, paddingTop: 32, paddingBottom: 20 },
  bindingLine: {
    position: 'absolute',
    top: 13,
    right: 0,
    left: 0,
    height: 3,
    backgroundColor: 'rgba(16, 24, 40, 0.12)',
  },
  ringRow: {
    position: 'absolute',
    top: 3,
    right: 24,
    left: 24,
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  ring: {
    width: 7,
    height: 23,
    borderRadius: 999,
    backgroundColor: '#344054',
    borderWidth: 2,
    borderColor: '#667085',
  },
  calendarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  headingGroup: { flex: 1, gap: 4 },
  eyebrow: { fontSize: 10, fontWeight: '900', letterSpacing: 1.1 },
  title: { color: '#101828', fontSize: 21, fontWeight: '800' },
  todayButton: {
    minHeight: 36,
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 13,
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
  },
  todayButtonText: { fontSize: 12, fontWeight: '800' },
  paper: { padding: 18, paddingTop: 16 },
  monthNavigator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  arrowButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F2F4F7',
  },
  arrow: { color: '#344054', fontSize: 27, lineHeight: 29, fontWeight: '500' },
  monthLabel: { color: '#101828', fontSize: 16, fontWeight: '800' },
  weekRow: { flexDirection: 'row', marginBottom: 6 },
  weekCell: { width: '14.2857%', alignItems: 'center', paddingVertical: 5 },
  weekText: { color: '#98A2B3', fontSize: 11, fontWeight: '800' },
  dayGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: { width: '14.2857%', height: 48, padding: 3 },
  dayButton: {
    flex: 1,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  dayText: { color: '#344054', fontSize: 13, fontWeight: '600' },
  selectedDayText: { color: '#FFFFFF', fontWeight: '800' },
  todayDot: { width: 4, height: 4, borderRadius: 2, marginTop: 2 },
  selectedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#EAECF0',
  },
  dateIcon: {
    width: 52,
    height: 52,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateIconDay: { fontSize: 18, lineHeight: 20, fontWeight: '900' },
  dateIconMonth: { fontSize: 9, fontWeight: '900', letterSpacing: 0.5 },
  selectedCopy: { flex: 1, gap: 3 },
  selectedDate: { color: '#101828', fontSize: 13, fontWeight: '800' },
  emptySchedule: { color: '#667085', fontSize: 12, lineHeight: 18 },
  pressed: { opacity: 0.72, transform: [{ scale: 0.98 }] },
});
