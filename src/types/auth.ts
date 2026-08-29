export type UserRole = 'student' | 'tutor';

export type UserProfile = {
  id: string;
  full_name: string;
  role: UserRole;
  phone: string | null;
  avatar_url: string | null;
};

export type TeachingMode = 'online' | 'in_person';

export type TutorProfileTeachingMode = 'online' | 'offline' | 'hybrid';

export type TutorProfile = {
  id: string;
  user_id: string;
  headline: string;
  bio: string | null;
  subjects: string[];
  teaching_levels: string[];
  teaching_mode: TutorProfileTeachingMode;
  experience_years: number;
  hourly_rate: number;
  location: string | null;
  education: string | null;
  qualifications: string | null;
  availability: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

export type TutorProfileDraft = {
  headline: string;
  bio: string;
  subjects: string[];
  teachingLevels: string[];
  teachingModes: TeachingMode[];
  experienceYears: number;
  hourlyRate: number;
  location: string;
  education: string;
};

export type TeachingPostMode = 'online' | 'offline' | 'hybrid';

export type Subject = {
  id: number;
  name: string;
  slug: string;
};

export type TeachingPost = {
  id: string;
  tutor_id: string;
  subject_id: number;
  title: string;
  grade_level: string;
  description: string;
  learning_objectives: string | null;
  teaching_mode: TeachingPostMode;
  location: string | null;
  hourly_rate: number;
  expected_schedule: Record<string, unknown>;
  additional_notes: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  subject: Subject | null;
  tutor: Pick<UserProfile, 'full_name' | 'avatar_url'> | null;
};

export type TeachingPostDraft = {
  title: string;
  subjectId: number;
  gradeLevel: string;
  description: string;
  learningObjectives: string;
  teachingMode: TeachingPostMode;
  location: string;
  hourlyRate: number;
  expectedSchedule: string;
  additionalNotes: string;
};

export type LearningRequestStatus = 'pending' | 'accepted' | 'rejected' | 'cancelled';
export type ScheduleStatus = 'scheduled' | 'ongoing' | 'completed' | 'cancelled';

export type LearningSchedule = {
  id: string;
  learning_request_id: string;
  starts_at: string;
  ends_at: string;
  status: ScheduleStatus;
  created_at: string;
  updated_at: string;
};

export type LearningRequestDraft = {
  learningGoal: string;
  message: string;
  preferredStartsAt: string;
  preferredEndsAt: string;
  teachingMode: TeachingPostMode;
  location: string;
};

export type LearningRequestSummary = {
  id: string;
  status: LearningRequestStatus;
  teaching_mode: TeachingPostMode;
  created_at: string;
};

export type LearningRequest = {
  id: string;
  student_id: string;
  tutor_id: string;
  teaching_post_id: string;
  subject_id: number;
  learning_goal: string;
  message: string | null;
  preferred_starts_at: string;
  preferred_ends_at: string;
  teaching_mode: TeachingPostMode;
  location: string | null;
  status: LearningRequestStatus;
  responded_at: string | null;
  created_at: string;
  updated_at: string;
  student: Pick<UserProfile, 'full_name' | 'avatar_url'> | null;
  tutor: Pick<UserProfile, 'full_name' | 'avatar_url'> | null;
  subject: Subject | null;
  teaching_post: Pick<TeachingPost, 'id' | 'title' | 'is_active'> | null;
  schedules: LearningSchedule[];
};

export type LearningScheduleEvent = {
  id: string;
  request_id: string;
  teaching_post_id: string;
  starts_at: string;
  ends_at: string;
  teaching_mode: TeachingPostMode;
  location: string | null;
  subject: Subject | null;
  teaching_post: Pick<TeachingPost, 'id' | 'title' | 'is_active'> | null;
  student: Pick<UserProfile, 'full_name' | 'avatar_url'> | null;
  tutor: Pick<UserProfile, 'full_name' | 'avatar_url'> | null;
};
