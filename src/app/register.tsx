import { Link, router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/context/auth-context';
import type { UserRole } from '@/types/auth';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STRONG_PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

const roles: {
  value: UserRole;
  label: string;
  description: string;
  symbol: string;
}[] = [
  {
    value: 'student',
    label: 'Học sinh',
    description: 'Tìm gia sư và quản lý lịch học',
    symbol: 'HS',
  },
  {
    value: 'tutor',
    label: 'Gia sư',
    description: 'Đăng lớp và nhận yêu cầu học',
    symbol: 'GS',
  },
];

export default function RegisterScreen() {
  const { signUp } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<UserRole>('student');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(null);

  async function handleRegister() {
    const normalizedName = fullName.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (normalizedName.length < 2) {
      setErrorMessage('Họ và tên phải có ít nhất 2 ký tự.');
      return;
    }
    if (!EMAIL_PATTERN.test(normalizedEmail)) {
      setErrorMessage('Vui lòng nhập đúng định dạng email.');
      return;
    }
    if (!STRONG_PASSWORD_PATTERN.test(password)) {
      setErrorMessage('Mật khẩu cần ít nhất 8 ký tự, gồm chữ và số.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('Mật khẩu xác nhận không khớp.');
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const result = await signUp(normalizedName, normalizedEmail, password, role);

      if (result.error) {
        setErrorMessage(result.error);
        return;
      }
      if (result.requiresEmailConfirmation) {
        setConfirmationEmail(normalizedEmail);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  if (confirmationEmail) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.successContainer}>
          <View style={styles.successIcon}>
            <Text style={styles.successIconText}>✓</Text>
          </View>
          <Text style={styles.successTitle}>Kiểm tra email của bạn</Text>
          <Text style={styles.successMessage}>
            Chúng tôi đã gửi liên kết xác nhận đến{' '}
            <Text style={styles.successEmail}>{confirmationEmail}</Text>. Hãy xác nhận email trước
            khi đăng nhập.
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.replace('/')}
            style={({ pressed }) => [styles.primaryButton, pressed && styles.buttonPressed]}>
            <Text style={styles.primaryButtonText}>Về màn hình đăng nhập</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardView}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled">
          <View pointerEvents="none" style={styles.decorativeCircle} />

          <View style={styles.content}>
            <View style={styles.heading}>
              <View style={styles.logo}><Text style={styles.logoText}>GS</Text></View>
              <Text style={styles.title}>Tạo tài khoản</Text>
              <Text style={styles.subtitle}>Chọn vai trò và bắt đầu cùng Gia Sư Kết Nối</Text>
            </View>

            <View style={styles.card}>
              <View style={styles.field}>
                <Text style={styles.label}>Bạn đăng ký với vai trò</Text>
                <View style={styles.roleGrid}>
                  {roles.map((item) => {
                    const selected = role === item.value;
                    return (
                      <Pressable
                        accessibilityRole="radio"
                        accessibilityState={{ selected }}
                        disabled={isSubmitting}
                        key={item.value}
                        onPress={() => setRole(item.value)}
                        style={({ pressed }) => [
                          styles.roleCard,
                          selected && styles.roleCardSelected,
                          pressed && styles.roleCardPressed,
                        ]}>
                        <View style={[styles.roleSymbol, selected && styles.roleSymbolSelected]}>
                          <Text style={[styles.roleSymbolText, selected && styles.roleSymbolTextSelected]}>
                            {item.symbol}
                          </Text>
                        </View>
                        <Text style={[styles.roleLabel, selected && styles.roleLabelSelected]}>
                          {item.label}
                        </Text>
                        <Text style={styles.roleDescription}>{item.description}</Text>
                        <View style={[styles.radio, selected && styles.radioSelected]}>
                          {selected ? <View style={styles.radioDot} /> : null}
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Họ và tên</Text>
                <TextInput
                  accessibilityLabel="Họ và tên"
                  autoCapitalize="words"
                  autoComplete="name"
                  editable={!isSubmitting}
                  onChangeText={setFullName}
                  placeholder="Nguyễn Văn A"
                  placeholderTextColor="#98A2B3"
                  style={styles.input}
                  value={fullName}
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Email</Text>
                <TextInput
                  accessibilityLabel="Email"
                  autoCapitalize="none"
                  autoComplete="email"
                  autoCorrect={false}
                  editable={!isSubmitting}
                  keyboardType="email-address"
                  onChangeText={setEmail}
                  placeholder="ban@example.com"
                  placeholderTextColor="#98A2B3"
                  style={styles.input}
                  value={email}
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Mật khẩu</Text>
                <View style={styles.passwordField}>
                  <TextInput
                    accessibilityLabel="Mật khẩu"
                    autoCapitalize="none"
                    autoComplete="new-password"
                    editable={!isSubmitting}
                    onChangeText={setPassword}
                    placeholder="Ít nhất 8 ký tự, gồm chữ và số"
                    placeholderTextColor="#98A2B3"
                    secureTextEntry={!showPassword}
                    style={styles.passwordInput}
                    value={password}
                  />
                  <Pressable
                    accessibilityRole="button"
                    disabled={isSubmitting}
                    hitSlop={8}
                    onPress={() => setShowPassword((current) => !current)}>
                    <Text style={styles.passwordToggle}>{showPassword ? 'Ẩn' : 'Hiện'}</Text>
                  </Pressable>
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Xác nhận mật khẩu</Text>
                <TextInput
                  accessibilityLabel="Xác nhận mật khẩu"
                  autoCapitalize="none"
                  autoComplete="new-password"
                  editable={!isSubmitting}
                  onChangeText={setConfirmPassword}
                  onSubmitEditing={() => void handleRegister()}
                  placeholder="Nhập lại mật khẩu"
                  placeholderTextColor="#98A2B3"
                  returnKeyType="done"
                  secureTextEntry={!showPassword}
                  style={styles.input}
                  value={confirmPassword}
                />
              </View>

              {errorMessage ? (
                <View accessibilityLiveRegion="polite" style={styles.errorBox}>
                  <Text style={styles.errorText}>{errorMessage}</Text>
                </View>
              ) : null}

              <Pressable
                accessibilityRole="button"
                disabled={isSubmitting}
                onPress={() => void handleRegister()}
                style={({ pressed }) => [
                  styles.primaryButton,
                  pressed && !isSubmitting && styles.buttonPressed,
                  isSubmitting && styles.buttonDisabled,
                ]}>
                {isSubmitting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryButtonText}>Tạo tài khoản</Text>
                )}
              </Pressable>

              <Text style={styles.terms}>
                Bằng việc đăng ký, bạn đồng ý cung cấp thông tin chính xác và tuân thủ quy định
                của ứng dụng.
              </Text>

              <View style={styles.loginRow}>
                <Text style={styles.loginPrompt}>Đã có tài khoản?</Text>
                <Link href="/" asChild>
                  <Pressable accessibilityRole="link" hitSlop={8}>
                    <Text style={styles.loginLink}>Đăng nhập</Text>
                  </Pressable>
                </Link>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F4F7FC' },
  keyboardView: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingHorizontal: 20, paddingVertical: 32, overflow: 'hidden' },
  decorativeCircle: {
    position: 'absolute', width: 300, height: 300, borderRadius: 150,
    backgroundColor: '#DCEBFF', top: -170, right: -120,
  },
  content: { width: '100%', maxWidth: 520, alignSelf: 'center', gap: 26 },
  heading: { alignItems: 'center', gap: 8 },
  logo: {
    width: 58, height: 58, borderRadius: 18, backgroundColor: '#2563EB',
    alignItems: 'center', justifyContent: 'center', marginBottom: 2,
  },
  logoText: { color: '#FFFFFF', fontSize: 20, fontWeight: '800' },
  title: { color: '#101828', fontSize: 26, fontWeight: '800' },
  subtitle: { color: '#667085', fontSize: 14, textAlign: 'center' },
  card: {
    backgroundColor: '#FFFFFF', borderRadius: 24, borderWidth: 1,
    borderColor: '#EAECF0', padding: 24, gap: 18, shadowColor: '#101828',
    shadowOpacity: 0.07, shadowRadius: 22, shadowOffset: { width: 0, height: 10 },
    elevation: 4,
  },
  field: { gap: 8 },
  label: { color: '#344054', fontSize: 14, fontWeight: '600' },
  roleGrid: { flexDirection: 'row', gap: 12 },
  roleCard: {
    flex: 1, minHeight: 154, borderRadius: 16, borderWidth: 1,
    borderColor: '#D0D5DD', padding: 14, gap: 6, position: 'relative',
  },
  roleCardSelected: { borderColor: '#2563EB', backgroundColor: '#F5F8FF', borderWidth: 2 },
  roleCardPressed: { opacity: 0.82 },
  roleSymbol: {
    width: 38, height: 38, borderRadius: 12, backgroundColor: '#F2F4F7',
    alignItems: 'center', justifyContent: 'center', marginBottom: 2,
  },
  roleSymbolSelected: { backgroundColor: '#DBEAFE' },
  roleSymbolText: { color: '#667085', fontSize: 12, fontWeight: '800' },
  roleSymbolTextSelected: { color: '#2563EB' },
  roleLabel: { color: '#344054', fontSize: 15, fontWeight: '700' },
  roleLabelSelected: { color: '#1D4ED8' },
  roleDescription: { color: '#667085', fontSize: 12, lineHeight: 17, paddingRight: 12 },
  radio: {
    position: 'absolute', top: 14, right: 14, width: 18, height: 18,
    borderRadius: 9, borderWidth: 1.5, borderColor: '#98A2B3',
    alignItems: 'center', justifyContent: 'center',
  },
  radioSelected: { borderColor: '#2563EB' },
  radioDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#2563EB' },
  input: {
    height: 52, borderWidth: 1, borderColor: '#D0D5DD', borderRadius: 14,
    paddingHorizontal: 16, color: '#101828', fontSize: 16, backgroundColor: '#FFFFFF',
  },
  passwordField: {
    height: 52, flexDirection: 'row', alignItems: 'center', borderWidth: 1,
    borderColor: '#D0D5DD', borderRadius: 14, paddingLeft: 16,
    paddingRight: 14, backgroundColor: '#FFFFFF',
  },
  passwordInput: { flex: 1, height: '100%', color: '#101828', fontSize: 16, paddingRight: 12 },
  passwordToggle: { color: '#2563EB', fontSize: 14, fontWeight: '700' },
  errorBox: {
    borderRadius: 12, backgroundColor: '#FEF3F2', borderWidth: 1,
    borderColor: '#FECDCA', paddingHorizontal: 14, paddingVertical: 11,
  },
  errorText: { color: '#B42318', fontSize: 13, lineHeight: 18 },
  primaryButton: {
    width: '100%', minHeight: 52, borderRadius: 14, backgroundColor: '#2563EB',
    alignItems: 'center', justifyContent: 'center',
  },
  primaryButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  buttonPressed: { backgroundColor: '#1D4ED8', transform: [{ scale: 0.99 }] },
  buttonDisabled: { opacity: 0.65 },
  terms: { color: '#667085', fontSize: 12, lineHeight: 18, textAlign: 'center' },
  loginRow: { flexDirection: 'row', justifyContent: 'center', gap: 5 },
  loginPrompt: { color: '#667085', fontSize: 14 },
  loginLink: { color: '#2563EB', fontSize: 14, fontWeight: '700' },
  successContainer: {
    flex: 1, width: '100%', maxWidth: 430, alignSelf: 'center',
    alignItems: 'center', justifyContent: 'center', padding: 24, gap: 18,
  },
  successIcon: {
    width: 72, height: 72, borderRadius: 24, backgroundColor: '#ECFDF3',
    alignItems: 'center', justifyContent: 'center',
  },
  successIconText: { color: '#039855', fontSize: 34, fontWeight: '800' },
  successTitle: { color: '#101828', fontSize: 24, fontWeight: '800', textAlign: 'center' },
  successMessage: { color: '#667085', fontSize: 15, lineHeight: 23, textAlign: 'center' },
  successEmail: { color: '#344054', fontWeight: '700' },
});
