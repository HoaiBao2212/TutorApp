import { Pressable, StyleSheet, Text, View } from 'react-native';

import { UserAvatar } from '@/components/user-avatar';
import type { TeachingPost } from '@/types/auth';

type TeachingPostCardProps = {
  post: TeachingPost;
  accent: string;
  softAccent: string;
  onPress: () => void;
};

const modeLabels = {
  online: 'Trực tuyến',
  offline: 'Trực tiếp',
  hybrid: 'Linh hoạt',
} as const;

function formatRelativeDate(value: string) {
  const date = new Date(value);
  const today = new Date();
  const days = Math.floor((today.getTime() - date.getTime()) / 86_400_000);

  if (days <= 0) return 'Hôm nay';
  if (days === 1) return 'Hôm qua';
  if (days < 7) return `${days} ngày trước`;

  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

export function TeachingPostCard({ post, accent, softAccent, onPress }: TeachingPostCardProps) {
  return (
    <Pressable
      accessibilityLabel={`Xem tin ${post.title}`}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.topRow}>
        <View style={[styles.subjectBadge, { backgroundColor: softAccent }]}>
          <Text style={[styles.subjectText, { color: accent }]}>
            {post.subject?.name || 'Môn học'}
          </Text>
        </View>
        <Text style={styles.date}>{formatRelativeDate(post.created_at)}</Text>
      </View>

      <Text numberOfLines={2} style={styles.title}>{post.title}</Text>
      <Text numberOfLines={2} style={styles.description}>{post.description}</Text>

      <View style={styles.tags}>
        <View style={styles.tag}><Text style={styles.tagText}>{post.grade_level}</Text></View>
        <View style={styles.tag}><Text style={styles.tagText}>{modeLabels[post.teaching_mode]}</Text></View>
        <View style={styles.tag}>
          <Text numberOfLines={1} style={styles.tagText}>{post.location || 'Không giới hạn khu vực'}</Text>
        </View>
      </View>

      <View style={styles.divider} />

      <View style={styles.footer}>
        <View style={styles.studentRow}>
          <UserAvatar
            backgroundColor={softAccent}
            borderRadius={10}
            fontSize={12}
            name={post.tutor?.full_name || 'Gia sư'}
            size={31}
            textColor={accent}
            uri={post.tutor?.avatar_url}
          />
          <Text numberOfLines={1} style={styles.studentName}>
            {post.tutor?.full_name || 'Gia sư'}
          </Text>
        </View>
        <View style={styles.budgetCopy}>
          <Text style={[styles.budget, { color: accent }]}>
            {post.hourly_rate.toLocaleString('vi-VN')}đ
          </Text>
          <Text style={styles.budgetUnit}>/ giờ</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1, minWidth: 280, maxWidth: 520, borderRadius: 22, borderWidth: 1,
    borderColor: '#EAECF0', backgroundColor: '#FFFFFF', padding: 19, gap: 12,
    shadowColor: '#101828', shadowOpacity: 0.05, shadowRadius: 14,
    shadowOffset: { width: 0, height: 7 }, elevation: 2,
  },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  subjectBadge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  subjectText: { fontSize: 10, fontWeight: '900', letterSpacing: 0.5 },
  date: { color: '#98A2B3', fontSize: 10, fontWeight: '700' },
  title: { color: '#101828', fontSize: 18, lineHeight: 24, fontWeight: '900' },
  description: { color: '#667085', fontSize: 12, lineHeight: 18 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  tag: {
    maxWidth: 180, borderRadius: 9, borderWidth: 1, borderColor: '#EAECF0',
    backgroundColor: '#F9FAFB', paddingHorizontal: 8, paddingVertical: 5,
  },
  tagText: { color: '#475467', fontSize: 10, fontWeight: '700' },
  divider: { height: 1, backgroundColor: '#EAECF0' },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  studentRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  studentName: { flex: 1, color: '#475467', fontSize: 11, fontWeight: '800' },
  budgetCopy: { flexDirection: 'row', alignItems: 'baseline' },
  budget: { fontSize: 15, fontWeight: '900' },
  budgetUnit: { color: '#98A2B3', fontSize: 9, fontWeight: '700' },
  pressed: { opacity: 0.76, transform: [{ scale: 0.99 }] },
});
