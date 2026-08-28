export type UserRole = 'student' | 'tutor';

export type UserProfile = {
  id: string;
  full_name: string;
  role: UserRole;
  avatar_url: string | null;
};

export type TeachingMode = 'online' | 'in_person';

export type TutorProfile = {
  user_id: string;
  headline: string;
  bio: string;
  subjects: string[];
  teaching_levels: string[];
  teaching_modes: TeachingMode[];
  years_experience: number;
  hourly_rate: number;
  city: string;
  education: string;
  created_at: string;
  updated_at: string;
};
