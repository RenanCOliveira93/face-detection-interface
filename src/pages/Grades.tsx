import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, ClipboardCheck } from "lucide-react";
import {
  createAssessment,
  fetchAssessments,
  fetchClassroomStudents,
  fetchGrades,
  fetchTeacherAssignments,
  upsertGrade,
  type GradeItem,
} from "@/lib/api";
import logo from "@/assets/logo-teyatech.png";

const todayIso = () => new Date().toISOString().slice(0, 10);

const Grades = () => {
  const queryClient = useQueryClient();

  const [selection, setSelection] = useState("");
  const [selectedAssessment, setSelectedAssessment] = useState("");
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(todayIso());
  const [maxScore, setMaxScore] = useState("10");
  const [scores, setScores] = useState<Record<string, string>>({});

  const { data: assignments = [] } = useQuery({
    queryKey: ["teacher-assignments"], queryFn: fetchTeacherAssignments, retry: 0,
  });

  useEffect(() => {
    if (!selection && assignments.length > 0) setSelection(String(assignments[0].id));
  }, [assignments, selection]);

  const activeAssignment = useMemo(
    () => assignments.find((a) => String(a.id) === selection),
    [assignments, selection],
  );

  const { data: assessments = [] } = useQuery({
    queryKey: ["assessments", activeAssignment?.classroom_id, activeAssignment?.subject_id],
    queryFn: () => fetchAssessments(activeAssignment!.classroom_id, activeAssignment!.subject_id),
    enabled: Boolean(activeAssignment),
  });

  const { data: roster = [] } = useQuery({
    queryKey: ["classroom-students", activeAssignment?.classroom_id],
    queryFn: () => fetchClassroomStudents(activeAssignment!.classroom_id),
    enabled: Boolean(activeAssignment),
  });

  const { data: grades = [] } = useQuery({
    queryKey: ["grades", selectedAssessment],
    queryFn: () => fetchGrades(Number(selectedAssessment)),
    enabled: Boolean(selectedAssessment),
  });

  useEffect(() => {
    const next: Record<string, string> = {};
    for (const grade of grades as GradeItem[]) next[grade.face_id] = String(grade.score);
    setScores(next);
  }, [grades]);

  const handleCreateAssessment = async () => {
    if (!activeAssignment || !title.trim()) {
      toast.error("Selecione turma/disciplina e informe o título da avaliação");
      return;
    }
    try {
      const created = await createAssessment(
        activeAssignment.classroom_id, activeAssignment.subject_id, title.trim(), date, Number(maxScore) || 10,
      );
      setTitle("");
      setSelectedAssessment(String(created.id));
      queryClient.invalidateQueries({ queryKey: ["assessments"] });
      toast.success("Avaliação criada");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao criar avaliação");
    }
  };

  const handleSaveScore = async (faceId: string) => {
    const raw = scores[faceId];
    const score = Number(raw);
    if (!selectedAssessment || raw === undefined || Number.isNaN(score)) {
      toast.error("Informe uma nota válida");
      return;
    }
    try {
      await upsertGrade(Number(selectedAssessment), faceId, score);
      toast.success("Nota salva");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao salvar nota");
    }
  };

  const currentAssessment = assessments.find((a) => String(a.id) === selectedAssessment);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="flex items-center justify-between border-b bg-white px-6 py-4">
        <div className="flex items-center gap-4">
          <Link to="/" className="rounded-lg bg-teal-50 p-2 text-teal-700"><ArrowLeft className="h-5 w-5" /></Link>
          <img src={logo} alt="TeyaTech" className="h-8" />
        </div>
        <span className="text-sm font-medium text-slate-500">Avaliações e Notas</span>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-8">
          <div className="space-y-6">
            <div className="flex flex-wrap items-end gap-4 rounded-xl border bg-white p-4 shadow-sm">
              <label className="flex flex-col gap-1 text-sm">
                <span className="text-xs font-medium text-slate-500">Turma / disciplina</span>
                <select
                  value={selection}
                  onChange={(e) => { setSelection(e.target.value); setSelectedAssessment(""); }}
                  className="rounded-lg border bg-white px-3 py-2"
                >
                  {assignments.length === 0 && <option value="">Nenhuma turma alocada para você</option>}
                  {assignments.map((a) => (
                    <option key={a.id} value={a.id}>{a.classroom_name} — {a.subject_name}</option>
                  ))}
                </select>
              </label>
            </div>

            <section className="rounded-xl border bg-white p-4 shadow-sm">
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-indigo-950">
                <ClipboardCheck className="h-4 w-4 text-teal-600" /> Nova avaliação
              </div>
              <div className="grid gap-3 sm:grid-cols-4">
                <input
                  aria-label="Título da avaliação"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex: Prova 1"
                  className="rounded-lg border bg-white px-3 py-2 text-sm sm:col-span-2"
                />
                <input
                  aria-label="Data da avaliação"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="rounded-lg border bg-white px-3 py-2 text-sm"
                />
                <input
                  aria-label="Nota máxima"
                  type="number"
                  value={maxScore}
                  onChange={(e) => setMaxScore(e.target.value)}
                  className="rounded-lg border bg-white px-3 py-2 text-sm"
                />
              </div>
              <div className="mt-3 flex justify-end">
                <button
                  onClick={handleCreateAssessment}
                  disabled={!activeAssignment}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  Criar avaliação
                </button>
              </div>
            </section>

            <section className="rounded-xl border bg-white p-4 shadow-sm">
              <label className="mb-3 flex flex-col gap-1 text-sm">
                <span className="text-xs font-medium text-slate-500">Avaliação</span>
                <select
                  value={selectedAssessment}
                  onChange={(e) => setSelectedAssessment(e.target.value)}
                  className="rounded-lg border bg-white px-3 py-2"
                >
                  <option value="">Selecione uma avaliação…</option>
                  {assessments.map((a) => (
                    <option key={a.id} value={a.id}>{a.title} — {a.assessment_date} (máx. {a.max_score})</option>
                  ))}
                </select>
              </label>

              {currentAssessment && (
                <div className="overflow-hidden rounded-xl border">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                      <tr><th className="px-4 py-3">Aluno</th><th className="px-4 py-3">Nota (0–{currentAssessment.max_score})</th><th /></tr>
                    </thead>
                    <tbody>
                      {roster.map((student) => (
                        <tr key={student.face_id} className="border-t">
                          <td className="px-4 py-3 font-medium">{student.full_name}</td>
                          <td className="px-4 py-3">
                            <input
                              aria-label={`Nota de ${student.full_name}`}
                              type="number"
                              step="0.1"
                              min={0}
                              max={currentAssessment.max_score}
                              value={scores[student.face_id] ?? ""}
                              onChange={(e) => setScores((prev) => ({ ...prev, [student.face_id]: e.target.value }))}
                              className="w-24 rounded-lg border bg-white px-2 py-1 text-sm"
                            />
                          </td>
                          <td className="px-4 py-3">
                            <button
                              onClick={() => handleSaveScore(student.face_id)}
                              className="rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              Salvar
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {roster.length === 0 && (
                    <div className="p-10 text-center text-sm text-slate-500">Nenhum aluno matriculado nesta turma.</div>
                  )}
                </div>
              )}
            </section>
          </div>
      </main>
    </div>
  );
};

export default Grades;
