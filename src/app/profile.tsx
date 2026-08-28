import { decode } from 'base64-arraybuffer';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Image,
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

const roleTheme = {
  student: {
    label: 'Học sinh',
    accent: '#2563EB',
    softAccent: '#EFF6FF',
  },
  tutor: {
    label: 'Gia sư',
    accent: '#D97706',
    softAccent: '#FFFBEB',
  },
} as const;

function formatAccountDate(value?: string) {
  if (!value) {
    return 'Chưa có thông tin';
  }

  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(value));
}

export default function ProfileScreen() {
  const { profile, refreshProfile, role, session } = useAuth();
  const theme = role ? roleTheme[role] : roleTheme.student;
  const [isEditing, setIsEditing] = useState(false);
  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [selectedAvatar, setSelectedAvatar] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [isPickingImage, setIsPickingImage] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const cancelEditing = () => {
    setFullName(profile?.full_name ?? '');
    setPhone(profile?.phone ?? '');
    setSelectedAvatar(null);
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsEditing(false);
  };

  const beginEditing = () => {
    setFullName(profile?.full_name ?? '');
    setPhone(profile?.phone ?? '');
    setSelectedAvatar(null);
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsEditing(true);
  };

  const pickAvatar = async () => {
    setIsPickingImage(true);
    setErrorMessage(null);

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setErrorMessage('TutorApp cần quyền truy cập thư viện ảnh để chọn ảnh đại diện.');
      setIsPickingImage(false);
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
      base64: true,
    });

    setIsPickingImage(false);
    if (result.canceled) return;

    const asset = result.assets[0];
    if (asset.fileSize && asset.fileSize > 5 * 1024 * 1024) {
      setErrorMessage('Ảnh đại diện không được lớn hơn 5 MB.');
      return;
    }
    if (!asset.base64) {
      setErrorMessage('Không thể đọc ảnh đã chọn. Vui lòng thử một ảnh khác.');
      return;
    }

    setSelectedAvatar(asset);
  };

  const saveProfile = async () => {
    const normalizedName = fullName.trim();
    const normalizedPhone = phone.trim().replace(/[\s.-]/g, '');

    if (!profile) {
      setErrorMessage('Không tìm thấy hồ sơ để cập nhật.');
      return;
    }
    if (normalizedName.length < 2) {
      setErrorMessage('Họ và tên phải có ít nhất 2 ký tự.');
      return;
    }
    if (normalizedPhone && !/^\+?\d{9,15}$/.test(normalizedPhone)) {
      setErrorMessage('Số điện thoại cần có từ 9 đến 15 chữ số và chỉ có thể bắt đầu bằng dấu +.');
      return;
    }

    setIsSaving(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    let nextAvatarUrl = profile.avatar_url;

    if (selectedAvatar?.base64) {
      const avatarPath = `${profile.id}/avatar`;
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(avatarPath, decode(selectedAvatar.base64), {
          cacheControl: '3600',
          contentType: selectedAvatar.mimeType ?? 'image/jpeg',
          upsert: true,
        });

      if (uploadError) {
        setErrorMessage('Không thể tải ảnh đại diện lên. Hãy kiểm tra bucket avatars và quyền RLS.');
        setIsSaving(false);
        return;
      }

      const { data: publicUrlData } = supabase.storage.from('avatars').getPublicUrl(avatarPath);
      nextAvatarUrl = `${publicUrlData.publicUrl}?v=${Date.now()}`;
    }

    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: normalizedName,
        phone: normalizedPhone || null,
        avatar_url: nextAvatarUrl,
      })
      .eq('id', profile.id);

    if (error) {
      setErrorMessage('Không thể cập nhật hồ sơ. Vui lòng kiểm tra quyền RLS và thử lại.');
      setIsSaving(false);
      return;
    }

    await refreshProfile();
    setSelectedAvatar(null);
    setIsSaving(false);
    setIsEditing(false);
    setSuccessMessage('Đã cập nhật hồ sơ thành công.');
  };

  const avatarLetter = profile?.full_name.trim().charAt(0).toUpperCase() || 'U';

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.container}>
          <View style={styles.topBar}>
            <Pressable
              accessibilityLabel="Quay lại màn hình chính"
              accessibilityRole="button"
              onPress={() => router.replace(role === 'tutor' ? '/tutor' : '/student')}
              style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
              <Text style={styles.backIcon}>‹</Text>
            </Pressable>
            <View style={styles.topBarCopy}>
              <Text style={styles.pageTitle}>Hồ sơ cá nhân</Text>
              <Text style={styles.pageSubtitle}>Quản lý thông tin tài khoản của bạn</Text>
            </View>
          </View>

          <View style={[styles.profileHero, { backgroundColor: theme.softAccent }]}>
            <View style={styles.avatarColumn}>
              <View style={[styles.avatarFrame, { borderColor: theme.accent }]}>
                {selectedAvatar?.uri || profile?.avatar_url ? (
                  <Image
                    accessibilityLabel="Ảnh đại diện"
                    source={{ uri: selectedAvatar?.uri ?? profile?.avatar_url ?? '' }}
                    style={styles.avatarImage}
                  />
                ) : (
                  <Text style={[styles.avatarLetter, { color: theme.accent }]}>{avatarLetter}</Text>
                )}
              </View>
              {isEditing ? (
                <Pressable
                  accessibilityRole="button"
                  disabled={isSaving || isPickingImage}
                  onPress={() => void pickAvatar()}
                  style={({ pressed }) => [
                    styles.avatarButton,
                    { backgroundColor: theme.accent },
                    pressed && styles.pressed,
                    (isSaving || isPickingImage) && styles.disabled,
                  ]}>
                  {isPickingImage ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <Text style={styles.avatarButtonText}>Chọn ảnh</Text>
                  )}
                </Pressable>
              ) : null}
            </View>
            <View style={styles.heroIdentity}>
              <View style={[styles.roleBadge, { backgroundColor: theme.accent }]}>
                <Text style={styles.roleBadgeText}>{theme.label.toUpperCase()}</Text>
              </View>
              <Text style={styles.profileName}>{profile?.full_name || 'Người dùng'}</Text>
              <Text style={styles.profileEmail}>{session?.user.email || 'Chưa có email'}</Text>
            </View>
            <View style={styles.statusPill}>
              <View style={styles.statusDot} />
              <Text style={styles.statusText}>Đang hoạt động</Text>
            </View>
          </View>

          <View style={styles.contentGrid}>
            <View style={styles.mainCard}>
              <View style={styles.cardHeader}>
                <View style={styles.cardHeadingCopy}>
                  <Text style={styles.cardTitle}>Thông tin cá nhân</Text>
                  <Text style={styles.cardDescription}>Thông tin dùng để hiển thị trong ứng dụng</Text>
                </View>
                {!isEditing ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={beginEditing}
                    style={({ pressed }) => [
                      styles.editButton,
                      { borderColor: theme.accent },
                      pressed && styles.pressed,
                    ]}>
                    <Text style={[styles.editButtonText, { color: theme.accent }]}>Chỉnh sửa</Text>
                  </Pressable>
                ) : null}
              </View>

              <View style={styles.fields}>
                <View style={styles.field}>
                  <Text style={styles.fieldLabel}>Họ và tên</Text>
                  {isEditing ? (
                    <TextInput
                      accessibilityLabel="Họ và tên"
                      autoCapitalize="words"
                      editable={!isSaving}
                      onChangeText={setFullName}
                      placeholder="Nhập họ và tên"
                      placeholderTextColor="#98A2B3"
                      style={[styles.input, { borderColor: theme.accent }]}
                      value={fullName}
                    />
                  ) : (
                    <View style={styles.readOnlyField}>
                      <Text style={styles.fieldValue}>{profile?.full_name || 'Chưa cập nhật'}</Text>
                    </View>
                  )}
                </View>

                <View style={styles.field}>
                  <Text style={styles.fieldLabel}>Số điện thoại</Text>
                  {isEditing ? (
                    <TextInput
                      accessibilityLabel="Số điện thoại"
                      editable={!isSaving}
                      keyboardType="phone-pad"
                      maxLength={18}
                      onChangeText={setPhone}
                      placeholder="Ví dụ: 0912345678"
                      placeholderTextColor="#98A2B3"
                      style={[styles.input, { borderColor: theme.accent }]}
                      value={phone}
                    />
                  ) : (
                    <View style={styles.readOnlyField}>
                      <Text style={styles.fieldValue}>{profile?.phone || 'Chưa cập nhật'}</Text>
                    </View>
                  )}
                </View>

                <View style={styles.field}>
                  <Text style={styles.fieldLabel}>Email</Text>
                  <View style={styles.readOnlyField}>
                    <Text style={styles.fieldValue}>{session?.user.email || 'Chưa có email'}</Text>
                    <Text style={styles.lockedLabel}>Chỉ đọc</Text>
                  </View>
                </View>

                <View style={styles.field}>
                  <Text style={styles.fieldLabel}>Vai trò</Text>
                  <View style={styles.readOnlyField}>
                    <Text style={[styles.fieldValue, { color: theme.accent }]}>{theme.label}</Text>
                    <Text style={styles.lockedLabel}>Chỉ đọc</Text>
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

              {isEditing ? (
                <View style={styles.actions}>
                  <Pressable
                    accessibilityRole="button"
                    disabled={isSaving}
                    onPress={cancelEditing}
                    style={({ pressed }) => [styles.cancelButton, pressed && styles.pressed]}>
                    <Text style={styles.cancelButtonText}>Hủy</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    disabled={isSaving}
                    onPress={() => void saveProfile()}
                    style={({ pressed }) => [
                      styles.saveButton,
                      { backgroundColor: theme.accent },
                      pressed && !isSaving && styles.pressed,
                      isSaving && styles.disabled,
                    ]}>
                    {isSaving ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <Text style={styles.saveButtonText}>Lưu thay đổi</Text>
                    )}
                  </Pressable>
                </View>
              ) : null}
            </View>

            <View style={styles.sideColumn}>
              <View style={styles.sideCard}>
                <Text style={styles.cardTitle}>Tài khoản</Text>
                <View style={styles.accountRow}>
                  <Text style={styles.accountLabel}>Ngày tham gia</Text>
                  <Text style={styles.accountValue}>{formatAccountDate(session?.user.created_at)}</Text>
                </View>
                <View style={styles.accountDivider} />
                <View style={styles.accountRow}>
                  <Text style={styles.accountLabel}>Đăng nhập gần nhất</Text>
                  <Text style={styles.accountValue}>
                    {formatAccountDate(session?.user.last_sign_in_at)}
                  </Text>
                </View>
              </View>

              <View style={[styles.noteCard, { backgroundColor: theme.softAccent }]}>
                <Text style={[styles.noteIcon, { color: theme.accent }]}>✓</Text>
                <View style={styles.noteCopy}>
                  <Text style={styles.noteTitle}>Hồ sơ đã xác thực</Text>
                  <Text style={styles.noteText}>Thông tin đã được bảo đảm.</Text>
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
  scrollContent: { flexGrow: 1 },
  container: {
    width: '100%', maxWidth: 980, alignSelf: 'center',
    paddingHorizontal: 20, paddingTop: 18, paddingBottom: 32, gap: 22,
  },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  backButton: {
    width: 48, height: 48, borderRadius: 15, alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4E7EC',
  },
  backIcon: { color: '#344054', fontSize: 30, lineHeight: 32, fontWeight: '500' },
  topBarCopy: { flex: 1, gap: 2 },
  pageTitle: { color: '#101828', fontSize: 21, fontWeight: '900' },
  pageSubtitle: { color: '#667085', fontSize: 12 },
  profileHero: {
    flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 18,
    borderRadius: 26, padding: 24, borderWidth: 1, borderColor: 'rgba(16, 24, 40, 0.06)',
  },
  avatarColumn: { alignItems: 'center', gap: 9 },
  avatarFrame: {
    width: 94, height: 94, borderRadius: 30, borderWidth: 3,
    alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', overflow: 'hidden',
  },
  avatarImage: { width: '100%', height: '100%' },
  avatarLetter: { fontSize: 36, fontWeight: '900' },
  avatarButton: { minWidth: 94, minHeight: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 11, paddingHorizontal: 11 },
  avatarButtonText: { color: '#FFFFFF', fontSize: 11, fontWeight: '900' },
  heroIdentity: { flex: 1, minWidth: 190, alignItems: 'flex-start', gap: 6 },
  roleBadge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  roleBadgeText: { color: '#FFFFFF', fontSize: 10, fontWeight: '900', letterSpacing: 0.8 },
  profileName: { color: '#101828', fontSize: 27, lineHeight: 33, fontWeight: '900' },
  profileEmail: { color: '#667085', fontSize: 14 },
  statusPill: {
    flexDirection: 'row', alignItems: 'center', gap: 7, borderRadius: 999,
    backgroundColor: '#FFFFFF', paddingHorizontal: 12, paddingVertical: 8,
  },
  statusDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#12B76A' },
  statusText: { color: '#344054', fontSize: 12, fontWeight: '700' },
  contentGrid: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap: 18 },
  mainCard: {
    flex: 2, minWidth: 290, borderRadius: 24, borderWidth: 1,
    borderColor: '#EAECF0', backgroundColor: '#FFFFFF', padding: 22, gap: 20,
  },
  cardHeader: {
    flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center',
    justifyContent: 'space-between', gap: 12,
  },
  cardHeadingCopy: { flex: 1, minWidth: 190, gap: 4 },
  cardTitle: { color: '#101828', fontSize: 17, fontWeight: '900' },
  cardDescription: { color: '#667085', fontSize: 12, lineHeight: 18 },
  editButton: {
    minHeight: 38, justifyContent: 'center', borderWidth: 1,
    borderRadius: 12, paddingHorizontal: 14,
  },
  editButtonText: { fontSize: 13, fontWeight: '800' },
  fields: { gap: 16 },
  field: { gap: 7 },
  fieldLabel: { color: '#344054', fontSize: 13, fontWeight: '700' },
  readOnlyField: {
    minHeight: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    gap: 12, borderRadius: 13, borderWidth: 1, borderColor: '#EAECF0',
    backgroundColor: '#F9FAFB', paddingHorizontal: 15,
  },
  fieldValue: { flexShrink: 1, color: '#101828', fontSize: 14, fontWeight: '700' },
  lockedLabel: { color: '#98A2B3', fontSize: 10, fontWeight: '800', textTransform: 'uppercase' },
  input: {
    height: 50, borderWidth: 1.5, borderRadius: 13, paddingHorizontal: 15,
    color: '#101828', fontSize: 15, backgroundColor: '#FFFFFF',
  },
  errorBox: {
    borderRadius: 12, borderWidth: 1, borderColor: '#FECDCA',
    backgroundColor: '#FEF3F2', padding: 12,
  },
  errorText: { color: '#B42318', fontSize: 12, lineHeight: 18 },
  successBox: {
    borderRadius: 12, borderWidth: 1, borderColor: '#ABEFC6',
    backgroundColor: '#ECFDF3', padding: 12,
  },
  successText: { color: '#067647', fontSize: 12, lineHeight: 18 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  cancelButton: {
    minHeight: 44, alignItems: 'center', justifyContent: 'center',
    borderRadius: 13, borderWidth: 1, borderColor: '#D0D5DD', paddingHorizontal: 18,
  },
  cancelButtonText: { color: '#344054', fontSize: 13, fontWeight: '800' },
  saveButton: {
    minWidth: 138, minHeight: 44, alignItems: 'center', justifyContent: 'center',
    borderRadius: 13, paddingHorizontal: 18,
  },
  saveButtonText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  disabled: { opacity: 0.62 },
  sideColumn: { flex: 1, minWidth: 250, gap: 14 },
  sideCard: {
    borderRadius: 22, borderWidth: 1, borderColor: '#EAECF0',
    backgroundColor: '#FFFFFF', padding: 20, gap: 16,
  },
  accountRow: { gap: 4 },
  accountLabel: { color: '#667085', fontSize: 11, fontWeight: '700' },
  accountValue: { color: '#101828', fontSize: 14, fontWeight: '800' },
  accountDivider: { height: 1, backgroundColor: '#EAECF0' },
  noteCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, borderRadius: 20, padding: 17 },
  noteIcon: { fontSize: 19, lineHeight: 22, fontWeight: '900' },
  noteCopy: { flex: 1, gap: 4 },
  noteTitle: { color: '#344054', fontSize: 13, fontWeight: '800' },
  noteText: { color: '#667085', fontSize: 11, lineHeight: 17 },
  pressed: { opacity: 0.76, transform: [{ scale: 0.98 }] },
});
