const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

export const apiUrl = (path: string) => `${API_BASE}${path}`;

export const videoFeedUrl = () => apiUrl("/video_feed");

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

// --- Flask backend endpoints (camera/recognition) ---

export async function fetchStatus(): Promise<BackendStatus> {
  const res = await fetch(apiUrl("/api/status"));
  if (!res.ok) throw new Error("Falha ao buscar status");
  return res.json();
}

export async function fetchPresenceEvents(): Promise<{ active_tracks: number; events: PresenceEvent[] }> {
  const res = await fetch(apiUrl("/api/presence_events"));
  if (!res.ok) throw new Error("Falha ao buscar eventos");
  return res.json();
}

// --- Flask endpoints (student CRUD) ---

export async function fetchFaces(): Promise<RegisteredFace[]> {
  const res = await fetch(apiUrl("/api/faces"));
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

    const res = await fetch(apiUrl("/api/register"), { method: "POST", body: fd });
    return res.json();
  } catch (err: any) {
    return { success: false, error: err.message || "Erro desconhecido" };
  }
}
