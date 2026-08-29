import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import { AuthProvider, useAuth } from '@/context/auth-context';

void SplashScreen.preventAutoHideAsync();

function AuthNavigator() {
  const { session, role, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading) {
      void SplashScreen.hideAsync();
    }
  }, [isLoading]);

  if (isLoading) {
    return null;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!session}>
        <Stack.Screen name="index" />
        <Stack.Screen name="register" />
      </Stack.Protected>
      <Stack.Protected guard={!!session && role === 'student'}>
        <Stack.Screen name="student" />
        <Stack.Screen name="student/requests" />
        <Stack.Screen name="tutors" />
      </Stack.Protected>
      <Stack.Protected guard={!!session && role === 'tutor'}>
        <Stack.Screen name="tutor" />
        <Stack.Screen name="tutor/profile" />
        <Stack.Screen name="tutor/complete-profile" />
        <Stack.Screen name="tutor/posts/create" />
        <Stack.Screen name="tutor/requests" />
      </Stack.Protected>
      <Stack.Protected guard={!!session && !!role}>
        <Stack.Screen name="profile" />
        <Stack.Screen name="posts" />
        <Stack.Screen name="schedule" />
      </Stack.Protected>
      <Stack.Protected guard={!!session && !role}>
        <Stack.Screen name="role-error" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AuthProvider>
        <AuthNavigator />
        <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
      </AuthProvider>
    </ThemeProvider>
  );
}
