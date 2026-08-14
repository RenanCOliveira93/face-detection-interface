const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";
const SCHOOL_KEY = import.meta.env.VITE_SCHOOL_KEY || "";

export const apiUrl = (path: string) => `${API_BASE}${path}`;

export const videoFeedUrl = () => apiUrl("/video_feed");

const authHeaders = (): HeadersInit => {
  if (!SCHOOL_KEY) {
    throw new Error("VITE_SCHOOL_KEY não configurada");
  }
  return { "X-School-Key": SCHOOL_KEY };
};

async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  Object.entries(authHeaders()).forEach(([key, value]) => headers.set(key, String(value)));
  const response = await fetch(apiUrl(path), { ...init, headers });
  if (response.status === 401) throw new Error("Chave da escola inválida ou ausente");
  if (response.status === 403) throw new Error("Usuário sem permissão para esta operação");
  return response;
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
