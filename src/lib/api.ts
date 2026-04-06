import { supabase } from "@/integrations/supabase/client";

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

// --- Supabase endpoints (student CRUD) ---

function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

export async function fetchFaces(): Promise<RegisteredFace[]> {
  const { data, error } = await supabase
    .from("students")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data || [];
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
    const faceId = student.id || slugify(student.name);
    let photoUrl: string | null = null;

    // Upload photo if provided
    if (student.photo) {
      const ext = student.photo.name.split(".").pop() || "jpg";
      const path = `${faceId}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from("student-photos")
        .upload(path, student.photo, { upsert: true });
      if (uploadError) throw uploadError;
      const { data: urlData } = supabase.storage
        .from("student-photos")
        .getPublicUrl(path);
      photoUrl = urlData.publicUrl;
    }

    const { data, error } = await supabase
      .from("students")
      .upsert(
        {
          face_id: faceId,
          full_name: student.name,
          phone: student.phone,
          email: student.email || null,
          notes: student.notes || null,
          photo_url: photoUrl,
        },
        { onConflict: "face_id" }
      )
      .select()
      .single();

    if (error) throw error;
    return { success: true, student: data };
  } catch (err: any) {
    return { success: false, error: err.message || "Erro desconhecido" };
  }
}
