import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, GraduationCap } from "lucide-react";
import { fetchClassrooms, fetchReportCard } from "@/lib/api";
import logo from "@/assets/logo-teyatech.png";

const ReportCard = () => {
  const [classroomId, setClassroomId] = useState("");

  const { data: classrooms = [] } = useQuery({ queryKey: ["classrooms"], queryFn: fetchClassrooms });
  const { data: report = [], isLoading } = useQuery({
    queryKey: ["report-card", classroomId],
    queryFn: () => fetchReportCard(Number(classroomId)),
    enabled: Boolean(classroomId),
  });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="flex items-center justify-between border-b bg-white px-6 py-4">
        <div className="flex items-center gap-4">
          <Link to="/" className="rounded-lg bg-teal-50 p-2 text-teal-700"><ArrowLeft className="h-5 w-5" /></Link>
          <img src={logo} alt="TeyaTech" className="h-8" />
        </div>
        <span className="text-sm font-medium text-slate-500">Boletim Consolidado</span>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-8">
        <div className="mb-6 flex flex-wrap items-end gap-4 rounded-xl border bg-white p-4 shadow-sm">
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-xs font-medium text-slate-500">Turma</span>
            <select
              value={classroomId}
              onChange={(e) => setClassroomId(e.target.value)}
              className="rounded-lg border bg-white px-3 py-2"
            >
              <option value="">Selecione uma turma…</option>
              {classrooms.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
        </div>

        {isLoading && <div className="p-10 text-center text-sm text-slate-500">Carregando boletim…</div>}

        {!isLoading && classroomId && report.length === 0 && (
          <div className="p-10 text-center text-sm text-slate-500">Nenhum aluno matriculado nesta turma.</div>
        )}

        <div className="space-y-4">
          {report.map((student) => (
            <div key={student.face_id} className="rounded-xl border bg-white p-4 shadow-sm">
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-indigo-950">
                <GraduationCap className="h-4 w-4 text-teal-600" /> {student.full_name}
              </div>
              {student.subjects.length === 0 ? (
                <p className="text-xs text-slate-400">Nenhuma avaliação lançada para esta turma ainda.</p>
              ) : (
                <div className="overflow-hidden rounded-lg border">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                      <tr><th className="px-4 py-2">Disciplina</th><th className="px-4 py-2">Avaliações</th><th className="px-4 py-2">Média</th></tr>
                    </thead>
                    <tbody>
                      {student.subjects.map((subject) => (
                        <tr key={subject.subject_id} className="border-t">
                          <td className="px-4 py-2 font-medium">{subject.subject_name}</td>
                          <td className="px-4 py-2 text-xs text-slate-500">
                            {subject.assessments.map((a) => (
                              <span key={a.assessment_id} className="mr-3 inline-block">
                                {a.title}: {a.score ?? "—"}/{a.max_score}
                              </span>
                            ))}
                          </td>
                          <td className="px-4 py-2">
                            {subject.average !== null ? (
                              <span className="rounded-full bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700">
                                {subject.average}
                              </span>
                            ) : (
                              <span className="text-xs text-slate-400">Sem nota</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))}
        </div>
      </main>
    </div>
  );
};

export default ReportCard;
