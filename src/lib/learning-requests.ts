import { supabase } from '@/lib/supabase';
import type {
  LearningRequest,
  LearningSchedule,
  LearningScheduleEvent,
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
    'student' | 'tutor' | 'subject' | 'teaching_post' | 'schedules'
  >[];
  if (requests.length === 0) return [];

  const requestIds = requests.map((request) => request.id);
  const profileIds = [...new Set(requests.flatMap((request) => [request.student_id, request.tutor_id]))];
  const subjectIds = [...new Set(requests.map((request) => request.subject_id))];
  const postIds = [...new Set(requests.map((request) => request.teaching_post_id))];

  const [{ data: profiles }, { data: subjects }, { data: posts }, { data: schedules }] = await Promise.all([
    supabase.from('profiles').select('id, full_name, avatar_url').in('id', profileIds),
    supabase.from('subjects').select('id, name, slug').in('id', subjectIds),
    supabase.from('teaching_posts').select('id, title, is_active').in('id', postIds),
    supabase
      .from('schedules')
      .select('id, learning_request_id, starts_at, ends_at, status, created_at, updated_at')
      .in('learning_request_id', requestIds)
      .order('starts_at', { ascending: true }),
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
  const schedulesByRequestId = new Map<string, LearningSchedule[]>();
  ((schedules ?? []) as LearningSchedule[]).forEach((schedule) => {
    const current = schedulesByRequestId.get(schedule.learning_request_id) ?? [];
    current.push(schedule);
    schedulesByRequestId.set(schedule.learning_request_id, current);
  });

  return requests.map((request) => ({
    ...request,
    student: profilesById.get(request.student_id) ?? null,
    tutor: profilesById.get(request.tutor_id) ?? null,
    subject: subjectsById.get(request.subject_id) ?? null,
    teaching_post: postsById.get(request.teaching_post_id) ?? null,
    schedules: schedulesByRequestId.get(request.id) ?? [],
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

export async function listLearningSchedule(
  userId: string,
  role: 'student' | 'tutor',
) {
  const result = await listAcceptedLearningRequests(userId, role);
  if (result.error) return { data: [] as LearningScheduleEvent[], error: result.error };

  const events = result.data.flatMap((request) => {
    return request.schedules
      .filter((schedule) => schedule.status !== 'cancelled')
      .map((schedule) => ({
      id: schedule.id,
      request_id: request.id,
      teaching_post_id: request.teaching_post_id,
      starts_at: schedule.starts_at,
      ends_at: schedule.ends_at,
      teaching_mode: request.teaching_mode,
      location: request.location,
      subject: request.subject,
      teaching_post: request.teaching_post,
      student: request.student,
      tutor: request.tutor,
    }));
  }).sort((left, right) => left.starts_at.localeCompare(right.starts_at));

  return { data: events, error: null };
}

export async function respondToLearningRequest(
  requestId: string,
  tutorId: string,
  status: Extract<LearningRequestStatus, 'accepted' | 'rejected'>,
  scheduledDates: string[] = [],
) {
  if (status === 'accepted') {
    const { data, error } = await supabase.rpc('accept_learning_request_with_schedule', {
      requested_learning_request_id: requestId,
      requested_dates: scheduledDates,
    });

    return { data, error };
  }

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
