import type { PostgrestError } from '@supabase/supabase-js';

import { supabase } from '@/lib/supabase';
import { listTutorTeachingPosts } from '@/lib/teaching-posts';
import type { TeachingPost, TutorProfileTeachingMode } from '@/types/auth';

const DIRECTORY_TUTOR_COLUMNS = [
  'user_id',
  'headline',
  'bio',
  'education',
  'subjects',
  'teaching_levels',
  'experience_years',
  'hourly_rate',
  'teaching_mode',
  'location',
].join(', ');

type TutorProfileRow = {
  user_id: string;
  headline: string;
  bio: string | null;
  education: string | null;
  subjects: string[];
  teaching_levels: string[];
  experience_years: number | string;
  hourly_rate: number | string;
  teaching_mode: TutorProfileTeachingMode;
  location: string | null;
};

type DirectoryUserRow = {
  id: string;
  full_name: string;
  avatar_url: string | null;
};

export type TutorDirectoryItem = {
  userId: string;
  fullName: string;
  avatarUrl: string | null;
  headline: string;
  bio: string | null;
  education: string | null;
  subjects: string[];
  teachingLevels: string[];
  experienceYears: number;
  hourlyRate: number;
  teachingMode: TutorProfileTeachingMode;
  location: string | null;
  openClassCount: number;
};

type TutorDirectoryResult<T> = {
  data: T;
  error: PostgrestError | null;
};

function normalizeTutor(
  profile: TutorProfileRow,
  user: DirectoryUserRow,
  openClassCount: number,
): TutorDirectoryItem {
  return {
    userId: profile.user_id,
    fullName: user.full_name,
    avatarUrl: user.avatar_url,
    headline: profile.headline,
    bio: profile.bio,
    education: profile.education,
    subjects: Array.isArray(profile.subjects) ? profile.subjects : [],
    teachingLevels: Array.isArray(profile.teaching_levels) ? profile.teaching_levels : [],
    experienceYears: Number(profile.experience_years ?? 0),
    hourlyRate: Number(profile.hourly_rate ?? 0),
    teachingMode: profile.teaching_mode,
    location: profile.location,
    openClassCount,
  };
}

export async function listTutorDirectory(): Promise<TutorDirectoryResult<TutorDirectoryItem[]>> {
  const { data: tutorProfiles, error: tutorProfilesError } = await supabase
    .from('tutor_profiles')
    .select(DIRECTORY_TUTOR_COLUMNS)
    .order('updated_at', { ascending: false });

  if (tutorProfilesError || !tutorProfiles) {
    return { data: [], error: tutorProfilesError };
  }

  const profiles = tutorProfiles as unknown as TutorProfileRow[];
  const userIds = profiles.map((profile) => profile.user_id);
  if (userIds.length === 0) return { data: [], error: null };

  const [{ data: users, error: usersError }, { data: posts, error: postsError }] = await Promise.all([
    supabase
      .from('profiles')
      .select('id, full_name, avatar_url')
      .eq('role', 'tutor')
      .in('id', userIds),
    supabase
      .from('teaching_posts')
      .select('tutor_id')
      .eq('is_active', true)
      .in('tutor_id', userIds),
  ]);

  if (usersError || postsError) {
    return { data: [], error: usersError ?? postsError };
  }

  const usersById = new Map(
    ((users ?? []) as DirectoryUserRow[]).map((user) => [user.id, user]),
  );
  const classCounts = new Map<string, number>();
  (posts ?? []).forEach((post) => {
    classCounts.set(post.tutor_id, (classCounts.get(post.tutor_id) ?? 0) + 1);
  });

  return {
    data: profiles.flatMap((profile) => {
      const user = usersById.get(profile.user_id);
      return user ? [normalizeTutor(profile, user, classCounts.get(profile.user_id) ?? 0)] : [];
    }),
    error: null,
  };
}

export async function getTutorDirectoryDetail(
  userId: string,
): Promise<TutorDirectoryResult<{ tutor: TutorDirectoryItem; posts: TeachingPost[] } | null>> {
  const [tutorProfileResult, userResult, postsResult] = await Promise.all([
    supabase
      .from('tutor_profiles')
      .select(DIRECTORY_TUTOR_COLUMNS)
      .eq('user_id', userId)
      .maybeSingle(),
    supabase
      .from('profiles')
      .select('id, full_name, avatar_url')
      .eq('id', userId)
      .eq('role', 'tutor')
      .maybeSingle(),
    listTutorTeachingPosts(userId),
  ]);

  const error = tutorProfileResult.error ?? userResult.error ?? postsResult.error;
  if (error || !tutorProfileResult.data || !userResult.data) {
    return { data: null, error };
  }

  const tutor = normalizeTutor(
    tutorProfileResult.data as unknown as TutorProfileRow,
    userResult.data as DirectoryUserRow,
    postsResult.data.length,
  );

  return { data: { tutor, posts: postsResult.data }, error: null };
}
