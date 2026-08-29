import { supabase } from '@/lib/supabase';
import type {
  LearningRequestDraft,
  LearningRequestSummary,
  Subject,
  TeachingPost,
  TeachingPostDraft,
} from '@/types/auth';

const teachingPostSelection = `
  id,
  tutor_id,
  subject_id,
  title,
  grade_level,
  description,
  learning_objectives,
  hourly_rate,
  teaching_mode,
  location,
  expected_schedule,
  additional_notes,
  is_active,
  created_at,
  updated_at
`;

type PostTutor = TeachingPost['tutor'];

function normalizePost(
  value: unknown,
  subject: Subject | null = null,
  tutor: PostTutor = null,
): TeachingPost {
  const post = value as Omit<TeachingPost, 'hourly_rate' | 'subject' | 'tutor'> & {
    hourly_rate: number | string;
  };

  return {
    ...post,
    hourly_rate: Number(post.hourly_rate),
    subject,
    tutor,
  };
}

export async function listSubjects() {
  const { data, error } = await supabase
    .from('subjects')
    .select('id, name, slug')
    .eq('is_active', true)
    .order('id');

  return { data: (data ?? []) as Subject[], error };
}

async function attachPostRelations(values: unknown[]) {
  const posts = values as { tutor_id: string; subject_id: number }[];
  const tutorIds = [...new Set(posts.map((post) => post.tutor_id))];
  const subjectIds = [...new Set(posts.map((post) => post.subject_id))];
  const [{ data: tutors }, { data: subjects }] = await Promise.all([
    supabase.from('profiles').select('id, full_name, avatar_url').in('id', tutorIds),
    supabase.from('subjects').select('id, name, slug').in('id', subjectIds),
  ]);
  const tutorsById = new Map(
    (tutors ?? []).map((tutor) => [
      tutor.id,
      { full_name: tutor.full_name, avatar_url: tutor.avatar_url },
    ]),
  );
  const subjectsById = new Map((subjects ?? []).map((subject) => [subject.id, subject as Subject]));

  return values.map((post, index) =>
    normalizePost(
      post,
      subjectsById.get(posts[index].subject_id) ?? null,
      tutorsById.get(posts[index].tutor_id) ?? null,
    ),
  );
}

export async function listTeachingPosts() {
  const { data, error } = await supabase
    .from('teaching_posts')
    .select(teachingPostSelection)
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  if (error || !data) return { data: [], error };

  return { data: await attachPostRelations(data), error: null };
}

export async function listTutorTeachingPosts(tutorId: string) {
  const { data, error } = await supabase
    .from('teaching_posts')
    .select(teachingPostSelection)
    .eq('tutor_id', tutorId)
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  if (error || !data) return { data: [], error };

  return { data: await attachPostRelations(data), error: null };
}

export async function getTeachingPost(postId: string) {
  const { data, error } = await supabase
    .from('teaching_posts')
    .select(teachingPostSelection)
    .eq('id', postId)
    .single();

  if (error || !data) return { data: null, error };

  const [post] = await attachPostRelations([data]);
  return { data: post ?? null, error: null };
}

export async function createTeachingPost(tutorId: string, draft: TeachingPostDraft) {
  const { data, error } = await supabase
    .from('teaching_posts')
    .insert({
      tutor_id: tutorId,
      subject_id: draft.subjectId,
      title: draft.title.trim(),
      grade_level: draft.gradeLevel,
      description: draft.description.trim(),
      learning_objectives: draft.learningObjectives.trim() || null,
      hourly_rate: draft.hourlyRate,
      teaching_mode: draft.teachingMode,
      location: draft.location.trim() || null,
      expected_schedule: { summary: draft.expectedSchedule.trim() },
      additional_notes: draft.additionalNotes.trim() || null,
    })
    .select(teachingPostSelection)
    .single();

  return { data: data ? normalizePost(data) : null, error };
}

export async function updateTeachingPost(
  postId: string,
  tutorId: string,
  draft: TeachingPostDraft,
) {
  const { data, error } = await supabase
    .from('teaching_posts')
    .update({
      subject_id: draft.subjectId,
      title: draft.title.trim(),
      grade_level: draft.gradeLevel,
      description: draft.description.trim(),
      learning_objectives: draft.learningObjectives.trim() || null,
      hourly_rate: draft.hourlyRate,
      teaching_mode: draft.teachingMode,
      location: draft.location.trim() || null,
      expected_schedule: { summary: draft.expectedSchedule.trim() },
      additional_notes: draft.additionalNotes.trim() || null,
    })
    .eq('id', postId)
    .eq('tutor_id', tutorId)
    .select(teachingPostSelection)
    .single();

  return { data: data ? normalizePost(data) : null, error };
}

export async function getStudentApplication(postId: string, studentId: string) {
  const { data, error } = await supabase
    .from('learning_requests')
    .select('id, status, teaching_mode, created_at')
    .eq('teaching_post_id', postId)
    .eq('student_id', studentId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  return { data: (data as LearningRequestSummary | null) ?? null, error };
}

export async function applyToTeachingPost(
  studentId: string,
  post: TeachingPost,
  draft: LearningRequestDraft,
) {
  const { data, error } = await supabase
    .from('learning_requests')
    .insert({
      student_id: studentId,
      tutor_id: post.tutor_id,
      teaching_post_id: post.id,
      subject_id: post.subject_id,
      learning_goal: draft.learningGoal.trim(),
      message: draft.message.trim() || null,
      preferred_starts_at: draft.preferredStartsAt,
      preferred_ends_at: draft.preferredEndsAt,
      teaching_mode: draft.teachingMode,
      location: draft.location.trim() || null,
      status: 'pending',
    })
    .select('id, status, teaching_mode, created_at')
    .single();

  return { data: (data as LearningRequestSummary | null) ?? null, error };
}
