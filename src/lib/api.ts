const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

// Chave de build (VITE_SCHOOL_KEY) — usada só como autenticação de "quiosque" para
// a tela de monitor de câmera (`/`), que roda num dispositivo fixo sem um humano
// logado. Toda ação de professor/administrador usa sessão de login de verdade
// (cookie httpOnly, ver /api/auth/login abaixo) — não guardamos mais nenhuma
// chave pessoal em localStorage.
const BUILD_SCHOOL_KEY = import.meta.env.VITE_SCHOOL_KEY || "";

export const apiUrl = (path: string) => `${API_BASE}${path}`;

// O elemento <img> não envia headers/cookies de forma confiável entre origens
// diferentes em todo ambiente de produção, então o backend também aceita a chave
// de quiosque via query string apenas para este endpoint de imagem.
export const videoFeedUrl = () => apiUrl(`/video_feed?key=${encodeURIComponent(BUILD_SCHOOL_KEY)}`);

async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  if (BUILD_SCHOOL_KEY) headers.set("X-School-Key", BUILD_SCHOOL_KEY);
  // credentials:"include" garante que o cookie de sessão de login seja enviado;
  // se existir sessão válida, o backend prioriza ela sobre o header acima.
  const response = await fetch(apiUrl(path), { ...init, headers, credentials: "include" });
  if (response.status === 401) throw new Error("Sessão expirada ou chave inválida — faça login novamente");
  if (response.status === 403) throw new Error("Usuário sem permissão para esta operação");
  return response;
}

// --- Autenticação (login/sessão real via cookie httpOnly) ---

export interface Principal {
  member_id?: number;
  school_id: number;
  full_name?: string;
  role: "school_admin" | "professor" | "integration";
  timezone?: string;
}

export async function login(apiKey: string): Promise<Principal> {
  const res = await fetch(apiUrl("/api/auth/login"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ api_key: apiKey }),
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(payload.error || "Falha ao entrar");
  return payload as Principal;
}

export async function logout(): Promise<void> {
  await fetch(apiUrl("/api/auth/logout"), { method: "POST", credentials: "include" });
}

export async function fetchMe(): Promise<Principal | null> {
  const res = await fetch(apiUrl("/api/auth/me"), { credentials: "include" });
  if (res.status === 401) return null;
  if (!res.ok) throw new Error("Falha ao verificar sessão");
  return res.json();
}

export interface BackendStatus {
  status: "idle" | "recognized" | "unknown";
  person: { id: string; full_name: string; phone?: string } | null;
  message_sent: boolean;
  message_info: string | null;
  match_score: number | null;
  registered_faces: number;
  last_event_direction: "entrada" | "saida" | null;
  last_event_at: string | null;
  active_tracks: number;
  recent_people: Array<{
    full_name: string;
    phone: string;
    last_direction: string;
    message_sent: boolean;
    message_info: string;
    event_at: string;
  }>;
}

export interface PresenceEvent {
  id: number;
  face_id: string;
  full_name: string;
  phone: string;
  direction: "entrada" | "saida";
  event_at: string;
  match_score: number | null;
  message_ok: boolean | null;
  message_info: string | null;
}

export interface RegisteredFace {
  id: string;
  face_id: string | null;
  full_name: string;
  phone: string;
  email?: string | null;
  notes?: string | null;
  photo_url?: string | null;
  created_at?: string;
}

export interface AttendanceBookItem {
  face_id: string;
  full_name: string;
  classroom_id: number | null;
  classroom_name: string | null;
  first_entry_at: string | null;
  last_exit_at: string | null;
  status: "presente" | "ausente" | "inconsistente";
  total_transitions: number;
}

export interface AttendanceBook {
  date: string;
  timezone: string;
  total_students: number;
  present: number;
  absent: number;
  inconsistent: number;
  items: AttendanceBookItem[];
}

// --- Flask backend endpoints (camera/recognition) ---

export async function fetchStatus(): Promise<BackendStatus> {
  const res = await apiFetch("/api/status");
  if (!res.ok) throw new Error("Falha ao buscar status");
  return res.json();
}

export async function fetchPresenceEvents(): Promise<{ active_tracks: number; events: PresenceEvent[] }> {
  const res = await apiFetch("/api/presence_events");
  if (!res.ok) throw new Error("Falha ao buscar eventos");
  return res.json();
}

// --- Flask endpoints (student CRUD) ---

export async function fetchFaces(): Promise<RegisteredFace[]> {
  const res = await apiFetch("/api/faces");
  if (!res.ok) throw new Error("Falha ao buscar alunos");
  return res.json();
}

export async function registerStudent(student: {
  name: string;
  phone: string;
  email?: string;
  notes?: string;
  id?: string;
  photo?: File | null;
}): Promise<{ success: boolean; student?: RegisteredFace; error?: string }> {
  try {
    const fd = new FormData();
    fd.append("name", student.name);
    fd.append("phone", student.phone);
    if (student.email) fd.append("email", student.email);
    if (student.notes) fd.append("notes", student.notes);
    if (student.id) fd.append("id", student.id);
    if (student.photo) fd.append("image", student.photo);

    const res = await apiFetch("/api/register", { method: "POST", body: fd });
    const payload = await res.json();
    return res.ok ? payload : { success: false, error: payload.error || "Falha no cadastro" };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Erro desconhecido" };
  }
}

export async function fetchAttendanceBook(date: string): Promise<AttendanceBook> {
  const res = await apiFetch(`/api/attendance-book?date=${encodeURIComponent(date)}`);
  if (!res.ok) throw new Error("Falha ao buscar livro de ponto");
  return res.json();
}

// --- Módulo pedagógico (disciplinas, aulas, chamada, notas) ---

export interface TeacherAssignment {
  id: number;
  member_id: number;
  teacher_name: string;
  classroom_id: number;
  classroom_name: string;
  subject_id: number;
  subject_name: string;
}

export interface LessonAttendanceItem {
  face_id: string;
  full_name: string;
  status: "presente" | "ausente" | "justificado";
  source: "auto" | "manual";
  updated_at: string;
}

export interface Lesson {
  id: number;
  school_id: number;
  classroom_id: number;
  classroom_name: string;
  subject_id: number;
  subject_name: string;
  teacher_member_id: number;
  teacher_name: string;
  lesson_date: string;
  content: string;
  confirmed_at: string | null;
  confirmed_by_member_id: number | null;
  confirmed: boolean;
  attendance: LessonAttendanceItem[];
}

async function readJsonOrThrow<T>(res: Response, fallback: string): Promise<T> {
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(payload.error || fallback);
  return payload as T;
}

export async function fetchTeacherAssignments(): Promise<TeacherAssignment[]> {
  const res = await apiFetch("/api/school/teacher-assignments");
  const payload = await readJsonOrThrow<{ items: TeacherAssignment[] }>(res, "Falha ao buscar turmas do professor");
  return payload.items;
}

export async function openLesson(classroomId: number, subjectId: number, lessonDate: string): Promise<Lesson> {
  const res = await apiFetch("/api/lessons", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ classroom_id: classroomId, subject_id: subjectId, lesson_date: lessonDate }),
  });
  return readJsonOrThrow<Lesson>(res, "Falha ao abrir aula");
}

export async function updateLessonAttendance(
  lessonId: number, faceId: string, status: LessonAttendanceItem["status"],
): Promise<void> {
  const res = await apiFetch(`/api/lessons/${lessonId}/attendance/${encodeURIComponent(faceId)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  await readJsonOrThrow(res, "Falha ao corrigir presença");
}

export async function updateLessonContent(lessonId: number, content: string): Promise<void> {
  const res = await apiFetch(`/api/lessons/${lessonId}/content`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content }),
  });
  await readJsonOrThrow(res, "Falha ao salvar conteúdo");
}

export async function confirmLesson(lessonId: number): Promise<void> {
  const res = await apiFetch(`/api/lessons/${lessonId}/confirm`, { method: "POST" });
  await readJsonOrThrow(res, "Falha ao confirmar chamada");
}

// --- Administração pedagógica (disciplinas, turmas, vínculos, avaliações) ---

export interface Subject {
  id: number;
  name: string;
  active: number;
}

export interface Classroom {
  id: number;
  name: string;
  school_year: string;
}

export interface ClassroomStudent {
  face_id: string;
  full_name: string;
}

export interface SchoolMember {
  id: number;
  full_name: string;
  email: string;
  role: "school_admin" | "professor";
  active: number;
}

export interface Assessment {
  id: number;
  title: string;
  assessment_date: string;
  max_score: number;
  classroom_id: number;
  classroom_name: string;
  subject_id: number;
  subject_name: string;
}

export interface GradeItem {
  face_id: string;
  full_name: string;
  score: number;
  updated_at: string;
}

export async function fetchSubjects(): Promise<Subject[]> {
  const res = await apiFetch("/api/subjects");
  const payload = await readJsonOrThrow<{ items: Subject[] }>(res, "Falha ao buscar disciplinas");
  return payload.items;
}

export async function createSubject(name: string): Promise<Subject> {
  const res = await apiFetch("/api/subjects", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
  return readJsonOrThrow<Subject>(res, "Falha ao criar disciplina");
}

export async function fetchClassrooms(): Promise<Classroom[]> {
  const res = await apiFetch("/api/school/classrooms");
  const payload = await readJsonOrThrow<{ items: Classroom[] }>(res, "Falha ao buscar turmas");
  return payload.items;
}

export async function fetchClassroomStudents(classroomId: number): Promise<ClassroomStudent[]> {
  const res = await apiFetch(`/api/school/classrooms/${classroomId}/students`);
  const payload = await readJsonOrThrow<{ items: ClassroomStudent[] }>(res, "Falha ao buscar alunos da turma");
  return payload.items;
}

export async function fetchSchoolMembers(): Promise<SchoolMember[]> {
  const res = await apiFetch("/api/school/members");
  const payload = await readJsonOrThrow<{ items: SchoolMember[] }>(res, "Falha ao buscar membros da escola");
  return payload.items;
}

export async function createTeacherAssignment(
  memberId: number, classroomId: number, subjectId: number,
): Promise<TeacherAssignment> {
  const res = await apiFetch("/api/school/teacher-assignments", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ member_id: memberId, classroom_id: classroomId, subject_id: subjectId }),
  });
  return readJsonOrThrow<TeacherAssignment>(res, "Falha ao vincular professor");
}

export async function fetchAssessments(classroomId?: number, subjectId?: number): Promise<Assessment[]> {
  const params = new URLSearchParams();
  if (classroomId) params.set("classroom_id", String(classroomId));
  if (subjectId) params.set("subject_id", String(subjectId));
  const query = params.toString();
  const res = await apiFetch(`/api/assessments${query ? `?${query}` : ""}`);
  const payload = await readJsonOrThrow<{ items: Assessment[] }>(res, "Falha ao buscar avaliações");
  return payload.items;
}

export async function createAssessment(
  classroomId: number, subjectId: number, title: string, assessmentDate: string, maxScore: number,
): Promise<Assessment> {
  const res = await apiFetch("/api/assessments", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      classroom_id: classroomId, subject_id: subjectId, title,
      assessment_date: assessmentDate, max_score: maxScore,
    }),
  });
  return readJsonOrThrow<Assessment>(res, "Falha ao criar avaliação");
}

export async function fetchGrades(assessmentId: number): Promise<GradeItem[]> {
  const res = await apiFetch(`/api/assessments/${assessmentId}/grades`);
  const payload = await readJsonOrThrow<{ items: GradeItem[] }>(res, "Falha ao buscar notas");
  return payload.items;
}

export async function upsertGrade(assessmentId: number, faceId: string, score: number): Promise<void> {
  const res = await apiFetch(`/api/assessments/${assessmentId}/grades`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ face_id: faceId, score }),
  });
  await readJsonOrThrow(res, "Falha ao salvar nota");
}

export async function updateSubject(subjectId: number, name: string): Promise<void> {
  const res = await apiFetch(`/api/subjects/${subjectId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
  await readJsonOrThrow(res, "Falha ao renomear disciplina");
}

export async function deactivateSubject(subjectId: number): Promise<void> {
  const res = await apiFetch(`/api/subjects/${subjectId}`, { method: "DELETE" });
  if (!res.ok && res.status !== 204) {
    const payload = await res.json().catch(() => ({}));
    throw new Error(payload.error || "Falha ao desativar disciplina");
  }
}

export async function updateClassroom(classroomId: number, name: string, schoolYear: string): Promise<void> {
  const res = await apiFetch(`/api/school/classrooms/${classroomId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, school_year: schoolYear }),
  });
  await readJsonOrThrow(res, "Falha ao atualizar turma");
}

export async function deactivateClassroom(classroomId: number): Promise<void> {
  const res = await apiFetch(`/api/school/classrooms/${classroomId}`, { method: "DELETE" });
  if (!res.ok && res.status !== 204) {
    const payload = await res.json().catch(() => ({}));
    throw new Error(payload.error || "Falha ao desativar turma");
  }
}

// --- Boletim consolidado ---

export interface ReportCardAssessment {
  assessment_id: number;
  title: string;
  assessment_date: string;
  max_score: number;
  score: number | null;
}

export interface ReportCardSubject {
  subject_id: number;
  subject_name: string;
  assessments: ReportCardAssessment[];
  average: number | null;
}

export interface ReportCardItem {
  face_id: string;
  full_name: string;
  subjects: ReportCardSubject[];
}

export async function fetchReportCard(classroomId: number): Promise<ReportCardItem[]> {
  const res = await apiFetch(`/api/report-card?classroom_id=${classroomId}`);
  const payload = await readJsonOrThrow<{ items: ReportCardItem[] }>(res, "Falha ao buscar boletim");
  return payload.items;
}
