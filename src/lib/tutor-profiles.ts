import type { PostgrestError } from '@supabase/supabase-js';

import { supabase } from '@/lib/supabase';
import type {
  TeachingMode,
  TutorProfile,
  TutorProfileDraft,
  TutorProfileTeachingMode,
} from '@/types/auth';

const TUTOR_PROFILE_COLUMNS = [
  'id',
  'user_id',
  'headline',
  'bio',
  'education',
  'qualifications',
  'subjects',
  'teaching_levels',
  'experience_years',
  'hourly_rate',
  'teaching_mode',
  'location',
  'availability',
  'created_at',
  'updated_at',
].join(', ');

type TutorProfileResult<T> = {
  data: T;
  error: PostgrestError | null;
};

function toDatabaseTeachingMode(modes: TeachingMode[]): TutorProfileTeachingMode {
  const hasOnline = modes.includes('online');
  const hasInPerson = modes.includes('in_person');

  if (hasOnline && hasInPerson) {
    return 'hybrid';
  }

  return hasInPerson ? 'offline' : 'online';
}

export function fromDatabaseTeachingMode(mode: TutorProfileTeachingMode): TeachingMode[] {
  if (mode === 'hybrid') {
    return ['online', 'in_person'];
  }

  return mode === 'offline' ? ['in_person'] : ['online'];
}

function normalizeTutorProfile(value: Record<string, unknown>): TutorProfile {
  return {
    ...(value as unknown as TutorProfile),
    headline: typeof value.headline === 'string' ? value.headline : '',
    bio: typeof value.bio === 'string' ? value.bio : null,
    education: typeof value.education === 'string' ? value.education : null,
    location: typeof value.location === 'string' ? value.location : null,
    subjects: Array.isArray(value.subjects) ? (value.subjects as string[]) : [],
    teaching_levels: Array.isArray(value.teaching_levels)
      ? (value.teaching_levels as string[])
      : [],
    experience_years: Number(value.experience_years ?? 0),
    hourly_rate: Number(value.hourly_rate ?? 0),
  };
}

export async function getTutorProfile(userId: string): Promise<TutorProfileResult<TutorProfile | null>> {
  const { data, error } = await supabase
    .from('tutor_profiles')
    .select(TUTOR_PROFILE_COLUMNS)
    .eq('user_id', userId)
    .maybeSingle();

  return {
    data: data ? normalizeTutorProfile(data as unknown as Record<string, unknown>) : null,
    error,
  };
}

export async function upsertTutorProfile(
  userId: string,
  draft: TutorProfileDraft,
): Promise<TutorProfileResult<TutorProfile | null>> {
  const { data, error } = await supabase
    .from('tutor_profiles')
    .upsert(
      {
        user_id: userId,
        headline: draft.headline,
        bio: draft.bio,
        subjects: draft.subjects,
        teaching_levels: draft.teachingLevels,
        experience_years: draft.experienceYears,
        hourly_rate: draft.hourlyRate,
        teaching_mode: toDatabaseTeachingMode(draft.teachingModes),
        location: draft.location || null,
        education: draft.education,
      },
      { onConflict: 'user_id' },
    )
    .select(TUTOR_PROFILE_COLUMNS)
    .single();

  return {
    data: data ? normalizeTutorProfile(data as unknown as Record<string, unknown>) : null,
    error,
  };
}
