import type { Session } from '@supabase/supabase-js';
import {
  createContext,
  type PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { supabase } from '@/lib/supabase';
import type { UserProfile, UserRole } from '@/types/auth';

type SignInResult = {
  error: string | null;
};

type SignUpResult = {
  error: string | null;
  requiresEmailConfirmation: boolean;
};

type AuthContextValue = {
  session: Session | null;
  profile: UserProfile | null;
  role: UserRole | null;
  isLoading: boolean;
  profileError: string | null;
  signIn: (email: string, password: string) => Promise<SignInResult>;
  signUp: (
    fullName: string,
    email: string,
    password: string,
    role: UserRole,
  ) => Promise<SignUpResult>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function isUserRole(value: unknown): value is UserRole {
  return value === 'student' || value === 'tutor';
}

function translateAuthError(message: string) {
  const normalized = message.toLowerCase();

  if (normalized.includes('invalid login credentials')) {
    return 'Email hoặc mật khẩu không đúng.';
  }
  if (normalized.includes('email not confirmed')) {
    return 'Email chưa được xác nhận. Hãy kiểm tra hộp thư của bạn.';
  }
  if (normalized.includes('rate limit')) {
    return 'Bạn thao tác quá nhanh. Vui lòng thử lại sau.';
  }

  return 'Không thể đăng nhập. Vui lòng thử lại.';
}

function translateSignUpError(message: string) {
  const normalized = message.toLowerCase();

  if (normalized.includes('already registered') || normalized.includes('already exists')) {
    return 'Email này đã được đăng ký.';
  }
  if (normalized.includes('password')) {
    return 'Mật khẩu chưa đáp ứng yêu cầu bảo mật.';
  }
  if (normalized.includes('signup is disabled')) {
    return 'Chức năng đăng ký đang tạm khóa.';
  }
  if (normalized.includes('rate limit')) {
    return 'Bạn thao tác quá nhanh. Vui lòng thử lại sau.';
  }

  return 'Không thể tạo tài khoản. Vui lòng thử lại.';
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [profileError, setProfileError] = useState<string | null>(null);

  const loadProfile = useCallback(async (userId: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, role, phone, avatar_url')
      .eq('id', userId)
      .single();

    if (error) {
      throw error;
    }
    if (!isUserRole(data.role)) {
      throw new Error('Tài khoản chưa có vai trò hợp lệ.');
    }

    return data as UserProfile;
  }, []);

  const applySession = useCallback(
    async (nextSession: Session | null) => {
      setIsLoading(true);
      setSession(nextSession);
      setProfileError(null);

      if (!nextSession) {
        setProfile(null);
        setIsLoading(false);
        return;
      }

      try {
        setProfile(await loadProfile(nextSession.user.id));
      } catch {
        setProfile(null);
        setProfileError(
          'Đã đăng nhập nhưng không đọc được vai trò. Hãy kiểm tra bảng profiles và RLS.',
        );
      } finally {
        setIsLoading(false);
      }
    },
    [loadProfile],
  );

  useEffect(() => {
    let isMounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (isMounted) {
        void applySession(data.session);
      }
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (isMounted) {
        void applySession(nextSession);
      }
    });

    return () => {
      isMounted = false;
      authListener.subscription.unsubscribe();
    };
  }, [applySession]);

  const signIn = useCallback(
    async (email: string, password: string): Promise<SignInResult> => {
      setProfileError(null);
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });

      if (error) {
        return { error: translateAuthError(error.message) };
      }

      await applySession(data.session);
      return { error: null };
    },
    [applySession],
  );

  const signUp = useCallback(
    async (
      fullName: string,
      email: string,
      password: string,
      role: UserRole,
    ): Promise<SignUpResult> => {
      setProfileError(null);
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            role,
          },
        },
      });

      if (error) {
        return {
          error: translateSignUpError(error.message),
          requiresEmailConfirmation: false,
        };
      }

      if (data.session) {
        await applySession(data.session);
      }

      return {
        error: null,
        requiresEmailConfirmation: !data.session,
      };
    },
    [applySession],
  );

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
    setProfileError(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (session) {
      await applySession(session);
    }
  }, [applySession, session]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      profile,
      role: profile?.role ?? null,
      isLoading,
      profileError,
      signIn,
      signUp,
      signOut,
      refreshProfile,
    }),
    [isLoading, profile, profileError, refreshProfile, session, signIn, signOut, signUp],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);

  if (!value) {
    throw new Error('useAuth phải được sử dụng bên trong AuthProvider.');
  }

  return value;
}
