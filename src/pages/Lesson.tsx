import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, CheckCircle2, Lock } from "lucide-react";
import {
  confirmLesson,
  fetchTeacherAssignments,
  openLesson,
  updateLessonAttendance,
  updateLessonContent,
  type Lesson as LessonType,
} from "@/lib/api";
import logo from "@/assets/logo-teyatech.png";

const localDate = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

const STATUS_LABEL: Record<string, string> = {
  presente: "Presente",
  ausente: "Ausente",
  justificado: "Justificado",
};

const Lesson = () => {
  const [selection, setSelection] = useState<string>("");
  const [date, setDate] = useState(localDate());
  const [lesson, setLesson] = useState<LessonType | null>(null);
  const [loadingLesson, setLoadingLesson] = useState(false);
  const [content, setContent] = useState("");

  const { data: assignments = [] } = useQuery({
    queryKey: ["teacher-assignments"],
    queryFn: fetchTeacherAssignments,
    retry: 0,
  });

  useEffect(() => {
    if (!selection && assignments.length > 0) {
      setSelection(String(assignments[0].id));
    }
  }, [assignments, selection]);

  const activeAssignment = useMemo(
    () => assignments.find((a) => String(a.id) === selection),
    [assignments, selection],
  );

  const handleOpenLesson = async () => {
    if (!activeAssignment) {
      toast.error("Selecione uma turma e disciplina");
      return;
    }
    setLoadingLesson(true);
    try {
      const opened = await openLesson(activeAssignment.classroom_id, activeAssignment.subject_id, date);
      setLesson(opened);
      setContent(opened.content || "");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao abrir aula");
    } finally {
      setLoadingLesson(false);
    }
  };

  const handleStatusChange = async (faceId: string, status: "presente" | "ausente" | "justificado") => {
    if (!lesson) return;
    const previous = lesson;
    setLesson({
      ...lesson,
      attendance: lesson.attendance.map((item) =>
        item.face_id === faceId ? { ...item, status, source: "manual" } : item,
      ),
    });
    try {
      await updateLessonAttendance(lesson.id, faceId, status);
    } catch (err) {
      setLesson(previous);
      toast.error(err instanceof Error ? err.message : "Falha ao corrigir presença");
    }
  };

  const handleSaveContent = async () => {
    if (!lesson) return;
    try {
      await updateLessonContent(lesson.id, content);
      toast.success("Conteúdo salvo");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao salvar conteúdo");
    }
  };

  const handleConfirm = async () => {
    if (!lesson) return;
    try {
      await confirmLesson(lesson.id);
      setLesson({ ...lesson, confirmed: true, confirmed_at: new Date().toISOString() });
      toast.success("Chamada confirmada — vira frequência oficial do dia");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao confirmar chamada");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="flex items-center justify-between border-b bg-white px-6 py-4">
        <div className="flex items-center gap-4">
          <Link to="/" className="rounded-lg bg-teal-50 p-2 text-teal-700"><ArrowLeft className="h-5 w-5" /></Link>
          <img src={logo} alt="TeyaTech" className="h-8" />
        </div>
        <span className="text-sm font-medium text-slate-500">Aula do Professor</span>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-8">
        <div className="mb-6 flex flex-wrap items-end gap-4 rounded-xl border bg-white p-4 shadow-sm">
              <label className="flex flex-col gap-1 text-sm">
                <span className="text-xs font-medium text-slate-500">Turma / disciplina</span>
                <select
                  value={selection}
                  onChange={(e) => { setSelection(e.target.value); setLesson(null); }}
                  className="rounded-lg border bg-white px-3 py-2"
                >
                  {assignments.length === 0 && <option value="">Nenhuma turma alocada para você</option>}
                  {assignments.map((a) => (
                    <option key={a.id} value={a.id}>{a.classroom_name} — {a.subject_name}</option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-sm">
                <span className="text-xs font-medium text-slate-500">Data</span>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => { setDate(e.target.value); setLesson(null); }}
                  className="rounded-lg border bg-white px-3 py-2"
                />
              </label>
              <button
                onClick={handleOpenLesson}
                disabled={!activeAssignment || loadingLesson}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {loadingLesson ? "Abrindo…" : "Abrir aula"}
              </button>
            </div>

            {lesson && (
              <div className="space-y-6">
                <div className="flex items-center justify-between rounded-xl border bg-white p-4 shadow-sm">
                  <div>
                    <h2 className="text-lg font-semibold text-indigo-950">
                      {lesson.classroom_name} — {lesson.subject_name}
                    </h2>
                    <p className="text-sm text-slate-500">{lesson.lesson_date} · Professor(a) {lesson.teacher_name}</p>
                  </div>
                  {lesson.confirmed ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                      <Lock className="h-3.5 w-3.5" /> Chamada confirmada
                    </span>
                  ) : (
                    <button
                      onClick={handleConfirm}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-4 w-4" /> Confirmar chamada
                    </button>
                  )}
                </div>

                <div className="overflow-hidden rounded-xl border bg-white shadow-sm">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                      <tr><th className="px-4 py-3">Aluno</th><th className="px-4 py-3">Presença (pré-preenchida pela portaria)</th><th className="px-4 py-3">Origem</th></tr>
                    </thead>
                    <tbody>
                      {lesson.attendance.map((item) => (
                        <tr key={item.face_id} className="border-t">
                          <td className="px-4 py-3 font-medium">{item.full_name}</td>
                          <td className="px-4 py-3">
                            <select
                              value={item.status}
                              disabled={lesson.confirmed}
                              onChange={(e) => handleStatusChange(item.face_id, e.target.value as "presente" | "ausente" | "justificado")}
                              className="rounded-lg border bg-white px-2 py-1 text-sm disabled:bg-slate-50 disabled:text-slate-400"
                            >
                              {Object.entries(STATUS_LABEL).map(([value, label]) => (
                                <option key={value} value={value}>{label}</option>
                              ))}
                            </select>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-500">
                            {item.source === "manual" ? "Corrigida pelo professor" : "Automática (portaria)"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {lesson.attendance.length === 0 && (
                    <div className="p-10 text-center text-sm text-slate-500">Nenhum aluno matriculado nesta turma.</div>
                  )}
                </div>

                <div className="rounded-xl border bg-white p-4 shadow-sm">
                  <label className="mb-2 block text-sm font-medium text-slate-700">Conteúdo ministrado</label>
                  <textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    rows={4}
                    placeholder="O que foi ensinado nesta aula…"
                    className="w-full rounded-lg border bg-white px-3 py-2 text-sm"
                  />
                  <div className="mt-2 flex justify-end">
                    <button
                      onClick={handleSaveContent}
                      className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Salvar conteúdo
                    </button>
                  </div>
                </div>
              </div>
            )}
      </main>
    </div>
  );
};

export default Lesson;
