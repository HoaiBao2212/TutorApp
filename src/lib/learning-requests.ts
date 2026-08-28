import { supabase } from '@/lib/supabase';
import type {
  LearningRequest,
  LearningRequestStatus,
  Subject,
  TeachingPost,
} from '@/types/auth';

const requestSelection = `
  id,
  student_id,
  tutor_id,
  teaching_post_id,
  subject_id,
  learning_goal,
  message,
  preferred_starts_at,
  preferred_ends_at,
  teaching_mode,
  location,
  status,
  responded_at,
  created_at,
  updated_at
`;

async function attachRequestRelations(values: unknown[]) {
  const requests = values as Omit<
    LearningRequest,
    'student' | 'tutor' | 'subject' | 'teaching_post'
  >[];
  const profileIds = [...new Set(requests.flatMap((request) => [request.student_id, request.tutor_id]))];
  const subjectIds = [...new Set(requests.map((request) => request.subject_id))];
  const postIds = [...new Set(requests.map((request) => request.teaching_post_id))];

  const [{ data: profiles }, { data: subjects }, { data: posts }] = await Promise.all([
    supabase.from('profiles').select('id, full_name, avatar_url').in('id', profileIds),
    supabase.from('subjects').select('id, name, slug').in('id', subjectIds),
    supabase.from('teaching_posts').select('id, title, is_active').in('id', postIds),
  ]);

  const profilesById = new Map(
    (profiles ?? []).map((profile) => [
      profile.id,
      { full_name: profile.full_name, avatar_url: profile.avatar_url },
    ]),
  );
  const subjectsById = new Map((subjects ?? []).map((subject) => [subject.id, subject as Subject]));
  const postsById = new Map(
    (posts ?? []).map((post) => [
      post.id,
      post as Pick<TeachingPost, 'id' | 'title' | 'is_active'>,
    ]),
  );

  return requests.map((request) => ({
    ...request,
    student: profilesById.get(request.student_id) ?? null,
    tutor: profilesById.get(request.tutor_id) ?? null,
    subject: subjectsById.get(request.subject_id) ?? null,
    teaching_post: postsById.get(request.teaching_post_id) ?? null,
  })) as LearningRequest[];
}

async function listLearningRequests(
  column: 'student_id' | 'tutor_id',
  userId: string,
  status?: LearningRequestStatus,
) {
  let query = supabase
    .from('learning_requests')
    .select(requestSelection)
    .eq(column, userId);

  if (status) query = query.eq('status', status);

  const { data, error } = await query.order(
    status ? 'preferred_starts_at' : 'created_at',
    { ascending: Boolean(status) },
  );

  if (error || !data) return { data: [], error };
  return { data: await attachRequestRelations(data), error: null };
}

export function listTutorLearningRequests(tutorId: string) {
  return listLearningRequests('tutor_id', tutorId);
}

export function listStudentLearningRequests(studentId: string) {
  return listLearningRequests('student_id', studentId);
}

export function listAcceptedLearningRequests(
  userId: string,
  role: 'student' | 'tutor',
) {
  return listLearningRequests(role === 'tutor' ? 'tutor_id' : 'student_id', userId, 'accepted');
}

export async function respondToLearningRequest(
  requestId: string,
  tutorId: string,
  status: Extract<LearningRequestStatus, 'accepted' | 'rejected'>,
) {
  const { data, error } = await supabase
    .from('learning_requests')
    .update({ status, responded_at: new Date().toISOString() })
    .eq('id', requestId)
    .eq('tutor_id', tutorId)
    .eq('status', 'pending')
    .select('id, status, responded_at')
    .single();

  return { data, error };
}

export async function cancelLearningRequest(requestId: string, studentId: string) {
  const { data, error } = await supabase
    .from('learning_requests')
    .update({ status: 'cancelled' })
    .eq('id', requestId)
    .eq('student_id', studentId)
    .eq('status', 'pending')
    .select('id, status')
    .single();

  return { data, error };
}
