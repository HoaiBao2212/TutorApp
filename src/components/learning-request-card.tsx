import { Pressable, StyleSheet, Text, View } from 'react-native';

import { UserAvatar } from '@/components/user-avatar';
import type { LearningRequest, UserRole } from '@/types/auth';

type LearningRequestCardProps = {
  request: LearningRequest;
  viewerRole: UserRole;
  accent: string;
  softAccent: string;
  isUpdating?: boolean;
  onViewClass: () => void;
  onAccept?: () => void;
  onReject?: () => void;
  onCancel?: () => void;
};

const statusTheme = {
  pending: { label: 'Đang chờ', color: '#B54708', background: '#FFFAEB' },
  accepted: { label: 'Đã chấp nhận', color: '#067647', background: '#ECFDF3' },
  rejected: { label: 'Đã từ chối', color: '#B42318', background: '#FEF3F2' },
  cancelled: { label: 'Đã hủy', color: '#475467', background: '#F2F4F7' },
} as const;

const modeLabels = {
  online: 'Trực tuyến',
  offline: 'Trực tiếp',
  hybrid: 'Linh hoạt',
} as const;

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  }).format(new Date(value));
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit', month: '2-digit', year: 'numeric',
  }).format(new Date(value));
}

function formatTime(value: string) {
  return new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit', minute: '2-digit', hour12: false,
  }).format(new Date(value));
}

export function LearningRequestCard({
  request,
  viewerRole,
  accent,
  softAccent,
  isUpdating = false,
  onViewClass,
  onAccept,
  onReject,
  onCancel,
}: LearningRequestCardProps) {
  const status = statusTheme[request.status];
  const person = viewerRole === 'tutor' ? request.student : request.tutor;
  const personFallback = viewerRole === 'tutor' ? 'Học sinh' : 'Gia sư';

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.identity}>
          <UserAvatar
            backgroundColor={softAccent}
            borderRadius={14}
            fontSize={16}
            name={person?.full_name || personFallback}
            size={42}
            textColor={accent}
            uri={person?.avatar_url}
          />
          <View style={styles.identityCopy}>
            <Text numberOfLines={1} style={styles.personName}>{person?.full_name || personFallback}</Text>
            <Text style={styles.createdAt}>Gửi ngày {formatDateTime(request.created_at)}</Text>
          </View>
        </View>
        <View style={[styles.statusPill, { backgroundColor: status.background }]}>
          <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={onViewClass}
        style={({ pressed }) => [styles.classBox, pressed && styles.pressed]}>
        <View style={styles.classCopy}>
          <Text style={styles.classEyebrow}>{request.subject?.name || 'MÔN HỌC'}</Text>
          <Text numberOfLines={2} style={styles.classTitle}>
            {request.teaching_post?.title || 'Lớp học'}
          </Text>
        </View>
        <Text style={[styles.classArrow, { color: accent }]}>›</Text>
      </Pressable>

      <View style={styles.goalBlock}>
        <Text style={styles.blockLabel}>MỤC TIÊU HỌC TẬP</Text>
        <Text style={styles.goalText}>{request.learning_goal}</Text>
        {request.message ? <Text style={styles.messageText}>“{request.message}”</Text> : null}
      </View>

      <View style={styles.metaGrid}>
        <View style={styles.metaItem}>
          <Text style={styles.metaLabel}>Khoảng ngày có thể học</Text>
          <Text style={styles.metaValue}>{formatDate(request.preferred_starts_at)}</Text>
          <Text style={styles.metaSubvalue}>đến {formatDate(request.preferred_ends_at)}</Text>
        </View>
        <View style={styles.metaItem}>
          <Text style={styles.metaLabel}>Khung giờ có thể học</Text>
          <Text style={styles.metaValue}>{formatTime(request.preferred_starts_at)}</Text>
          <Text style={styles.metaSubvalue}>đến {formatTime(request.preferred_ends_at)}</Text>
        </View>
        <View style={styles.metaItem}>
          <Text style={styles.metaLabel}>Hình thức</Text>
          <Text style={styles.metaValue}>{modeLabels[request.teaching_mode]}</Text>
          <Text numberOfLines={1} style={styles.metaSubvalue}>
            {request.location || 'Không giới hạn địa điểm'}
          </Text>
        </View>
      </View>

      {request.status === 'accepted' && request.schedules.length > 0 ? (
        <View style={[styles.scheduleBox, { backgroundColor: softAccent }]}>
          <Text style={[styles.scheduleLabel, { color: accent }]}>LỊCH ĐÃ ĐƯỢC GIA SƯ XÁC NHẬN</Text>
          <Text style={styles.scheduleDates}>
            {request.schedules
              .filter((schedule) => schedule.status !== 'cancelled')
              .map((schedule) => formatDate(schedule.starts_at))
              .join('  •  ')}
          </Text>
          <Text style={styles.scheduleTime}>
            Mỗi buổi {formatTime(request.preferred_starts_at)} – {formatTime(request.preferred_ends_at)}
          </Text>
        </View>
      ) : null}

      {request.status === 'pending' ? (
        <View style={styles.actions}>
          {viewerRole === 'tutor' ? (
            <>
              <Pressable
                accessibilityRole="button"
                disabled={isUpdating}
                onPress={onReject}
                style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}>
                <Text style={styles.rejectText}>Từ chối</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={isUpdating}
                onPress={onAccept}
                style={({ pressed }) => [
                  styles.primaryButton,
                  { backgroundColor: accent },
                  pressed && styles.pressed,
                  isUpdating && styles.disabled,
                ]}>
                <Text style={styles.primaryButtonText}>
                  {isUpdating ? 'Đang xử lý...' : 'Chấp nhận học sinh'}
                </Text>
              </Pressable>
            </>
          ) : (
            <Pressable
              accessibilityRole="button"
              disabled={isUpdating}
              onPress={onCancel}
              style={({ pressed }) => [styles.cancelButton, pressed && styles.pressed]}>
              <Text style={styles.cancelText}>{isUpdating ? 'Đang hủy...' : 'Hủy đơn ứng tuyển'}</Text>
            </Pressable>
          )}
        </View>
      ) : request.responded_at ? (
        <Text style={styles.respondedAt}>Xử lý lúc {formatDateTime(request.responded_at)}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 22, borderWidth: 1, borderColor: '#EAECF0', backgroundColor: '#FFFFFF', padding: 19, gap: 14 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 },
  identity: { flex: 1, minWidth: 190, flexDirection: 'row', alignItems: 'center', gap: 10 },
  identityCopy: { flex: 1, gap: 2 },
  personName: { color: '#101828', fontSize: 14, fontWeight: '900' },
  createdAt: { color: '#98A2B3', fontSize: 9 },
  statusPill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  statusText: { fontSize: 9, fontWeight: '900' },
  classBox: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 15, backgroundColor: '#F9FAFB', padding: 14 },
  classCopy: { flex: 1, gap: 3 },
  classEyebrow: { color: '#98A2B3', fontSize: 8, fontWeight: '900', letterSpacing: 0.7 },
  classTitle: { color: '#344054', fontSize: 13, lineHeight: 19, fontWeight: '900' },
  classArrow: { fontSize: 25, lineHeight: 27, fontWeight: '700' },
  goalBlock: { gap: 5 },
  blockLabel: { color: '#98A2B3', fontSize: 8, fontWeight: '900', letterSpacing: 0.7 },
  goalText: { color: '#344054', fontSize: 12, lineHeight: 18, fontWeight: '700' },
  messageText: { color: '#667085', fontSize: 11, lineHeight: 17, fontStyle: 'italic' },
  metaGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  metaItem: { flex: 1, minWidth: 190, borderRadius: 13, borderWidth: 1, borderColor: '#EAECF0', padding: 12, gap: 3 },
  metaLabel: { color: '#98A2B3', fontSize: 8, fontWeight: '800', textTransform: 'uppercase' },
  metaValue: { color: '#344054', fontSize: 11, fontWeight: '900' },
  metaSubvalue: { color: '#667085', fontSize: 9 },
  scheduleBox: { borderRadius: 13, padding: 13, gap: 4 },
  scheduleLabel: { fontSize: 8, fontWeight: '900', letterSpacing: 0.6 },
  scheduleDates: { color: '#344054', fontSize: 11, lineHeight: 18, fontWeight: '900' },
  scheduleTime: { color: '#667085', fontSize: 9, fontWeight: '700' },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 9, paddingTop: 2 },
  secondaryButton: { minHeight: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 1, borderColor: '#FDA29B', paddingHorizontal: 16 },
  rejectText: { color: '#B42318', fontSize: 11, fontWeight: '900' },
  primaryButton: { minHeight: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 12, paddingHorizontal: 16 },
  primaryButtonText: { color: '#FFFFFF', fontSize: 11, fontWeight: '900' },
  cancelButton: { minHeight: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 1, borderColor: '#FDA29B', backgroundColor: '#FEF3F2', paddingHorizontal: 16 },
  cancelText: { color: '#B42318', fontSize: 11, fontWeight: '900' },
  respondedAt: { alignSelf: 'flex-end', color: '#98A2B3', fontSize: 9 },
  disabled: { opacity: 0.62 },
  pressed: { opacity: 0.74, transform: [{ scale: 0.99 }] },
});
