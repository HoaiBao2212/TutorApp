import { Link } from 'expo-router';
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

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginScreen() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleLogin() {
    const normalizedEmail = email.trim().toLowerCase();

    if (!EMAIL_PATTERN.test(normalizedEmail)) {
      setErrorMessage('Vui lòng nhập đúng định dạng email.');
      return;
    }
    if (password.length < 6) {
      setErrorMessage('Mật khẩu phải có ít nhất 6 ký tự.');
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const result = await signIn(normalizedEmail, password);
      setErrorMessage(result.error);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardView}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled">
          <View pointerEvents="none" style={styles.decorativeCircleTop} />
          <View pointerEvents="none" style={styles.decorativeCircleBottom} />

          <View style={styles.content}>
            <View style={styles.brand}>
              <View style={styles.logo}>
                <Text style={styles.logoText}>GS</Text>
              </View>
              <Text style={styles.brandName}>Gia Sư Kết Nối</Text>
              <Text style={styles.brandSubtitle}>
                Học đúng người, tiến bộ đúng hướng
              </Text>
            </View>

            <View style={styles.card}>
              <View style={styles.cardHeading}>
                <Text style={styles.title}>Chào mừng trở lại</Text>
                <Text style={styles.subtitle}>Đăng nhập để tiếp tục hành trình học tập</Text>
              </View>

              <View style={styles.form}>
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
                    returnKeyType="next"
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
                      autoComplete="current-password"
                      editable={!isSubmitting}
                      onChangeText={setPassword}
                      onSubmitEditing={() => void handleLogin()}
                      placeholder="Nhập mật khẩu"
                      placeholderTextColor="#98A2B3"
                      returnKeyType="done"
                      secureTextEntry={!showPassword}
                      style={styles.passwordInput}
                      value={password}
                    />
                    <Pressable
                      accessibilityRole="button"
                      disabled={isSubmitting}
                      hitSlop={8}
                      onPress={() => setShowPassword((current) => !current)}>
                      <Text style={styles.passwordToggle}>
                        {showPassword ? 'Ẩn' : 'Hiện'}
                      </Text>
                    </Pressable>
                  </View>
                </View>

                {errorMessage ? (
                  <View accessibilityLiveRegion="polite" style={styles.errorBox}>
                    <Text style={styles.errorText}>{errorMessage}</Text>
                  </View>
                ) : null}

                <Pressable
                  accessibilityRole="button"
                  disabled={isSubmitting}
                  onPress={() => void handleLogin()}
                  style={({ pressed }) => [
                    styles.loginButton,
                    pressed && !isSubmitting && styles.loginButtonPressed,
                    isSubmitting && styles.loginButtonDisabled,
                  ]}>
                  {isSubmitting ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.loginButtonText}>Đăng nhập</Text>
                  )}
                </Pressable>
              </View>

              <View style={styles.roleNote}>
                <Text style={styles.roleNoteIcon}>✓</Text>
                <Text style={styles.roleNoteText}>
                  Hệ thống sẽ tự nhận diện tài khoản học sinh hoặc gia sư.
                </Text>
              </View>

              <View style={styles.registerRow}>
                <Text style={styles.registerPrompt}>Chưa có tài khoản?</Text>
                <Link href="/register" asChild>
                  <Pressable accessibilityRole="link" hitSlop={8}>
                    <Text style={styles.registerLink}>Đăng ký ngay</Text>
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
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 32,
    overflow: 'hidden',
  },
  decorativeCircleTop: {
    position: 'absolute', width: 280, height: 280, borderRadius: 140,
    backgroundColor: '#DCEBFF', top: -130, right: -120,
  },
  decorativeCircleBottom: {
    position: 'absolute', width: 220, height: 220, borderRadius: 110,
    backgroundColor: '#E8F7F1', bottom: -110, left: -110,
  },
  content: { width: '100%', maxWidth: 430, alignSelf: 'center', gap: 28 },
  brand: { alignItems: 'center', gap: 8 },
  logo: {
    width: 64, height: 64, borderRadius: 20, backgroundColor: '#2563EB',
    alignItems: 'center', justifyContent: 'center', marginBottom: 4,
    shadowColor: '#2563EB', shadowOpacity: 0.22, shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 }, elevation: 5,
  },
  logoText: { color: '#FFFFFF', fontSize: 22, fontWeight: '800', letterSpacing: 0.5 },
  brandName: { color: '#101828', fontSize: 24, fontWeight: '800' },
  brandSubtitle: { color: '#667085', fontSize: 14, textAlign: 'center' },
  card: {
    backgroundColor: '#FFFFFF', borderRadius: 24, padding: 24, gap: 24,
    borderWidth: 1, borderColor: '#EAECF0', shadowColor: '#101828',
    shadowOpacity: 0.08, shadowRadius: 24, shadowOffset: { width: 0, height: 12 },
    elevation: 4,
  },
  cardHeading: { gap: 7 },
  title: { color: '#101828', fontSize: 22, fontWeight: '700' },
  subtitle: { color: '#667085', fontSize: 14, lineHeight: 20 },
  form: { gap: 18 },
  field: { gap: 8 },
  label: { color: '#344054', fontSize: 14, fontWeight: '600' },
  input: {
    height: 52, borderWidth: 1, borderColor: '#D0D5DD', borderRadius: 14,
    paddingHorizontal: 16, color: '#101828', fontSize: 16, backgroundColor: '#FFFFFF',
  },
  passwordField: {
    height: 52, flexDirection: 'row', alignItems: 'center', borderWidth: 1,
    borderColor: '#D0D5DD', borderRadius: 14, paddingLeft: 16, paddingRight: 14,
    backgroundColor: '#FFFFFF',
  },
  passwordInput: { flex: 1, height: '100%', color: '#101828', fontSize: 16, paddingRight: 12 },
  passwordToggle: { color: '#2563EB', fontSize: 14, fontWeight: '700' },
  errorBox: {
    borderRadius: 12, backgroundColor: '#FEF3F2', borderWidth: 1,
    borderColor: '#FECDCA', paddingHorizontal: 14, paddingVertical: 11,
  },
  errorText: { color: '#B42318', fontSize: 13, lineHeight: 18 },
  loginButton: {
    height: 52, borderRadius: 14, backgroundColor: '#2563EB',
    alignItems: 'center', justifyContent: 'center', shadowColor: '#2563EB',
    shadowOpacity: 0.2, shadowRadius: 10, shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  loginButtonPressed: { backgroundColor: '#1D4ED8', transform: [{ scale: 0.99 }] },
  loginButtonDisabled: { opacity: 0.65 },
  loginButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  roleNote: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 9,
    backgroundColor: '#EFF6FF', borderRadius: 12, padding: 12,
  },
  roleNoteIcon: { color: '#2563EB', fontSize: 14, fontWeight: '800' },
  roleNoteText: { flex: 1, color: '#344054', fontSize: 13, lineHeight: 18 },
  registerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  registerPrompt: { color: '#667085', fontSize: 14 },
  registerLink: { color: '#2563EB', fontSize: 14, fontWeight: '700' },
});
