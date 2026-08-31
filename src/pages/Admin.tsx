import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, BookMarked, Link2, Pencil, Trash2, X } from "lucide-react";
import {
  createSubject,
  createTeacherAssignment,
  deactivateClassroom,
  deactivateSubject,
  fetchClassrooms,
  fetchSchoolMembers,
  fetchSubjects,
  updateClassroom,
  updateSubject,
} from "@/lib/api";
import logo from "@/assets/logo-teyatech.png";

const Admin = () => {
  const queryClient = useQueryClient();

  const [newSubject, setNewSubject] = useState("");
  const [assignMember, setAssignMember] = useState("");
  const [assignClassroom, setAssignClassroom] = useState("");
  const [assignSubject, setAssignSubject] = useState("");
  const [editingSubjectId, setEditingSubjectId] = useState<number | null>(null);
  const [editingSubjectName, setEditingSubjectName] = useState("");
  const [editingClassroomId, setEditingClassroomId] = useState<number | null>(null);
  const [editingClassroomName, setEditingClassroomName] = useState("");
  const [editingClassroomYear, setEditingClassroomYear] = useState("");

  const { data: subjects = [] } = useQuery({ queryKey: ["subjects"], queryFn: fetchSubjects });
  const { data: classrooms = [] } = useQuery({ queryKey: ["classrooms"], queryFn: fetchClassrooms });
  const { data: members = [] } = useQuery({ queryKey: ["school-members"], queryFn: fetchSchoolMembers });
  const professors = members.filter((m) => m.role === "professor" && m.active);

  const refreshSubjects = () => queryClient.invalidateQueries({ queryKey: ["subjects"] });
  const refreshClassrooms = () => queryClient.invalidateQueries({ queryKey: ["classrooms"] });

  const handleCreateSubject = async () => {
    if (!newSubject.trim()) return;
    try {
      await createSubject(newSubject.trim());
      setNewSubject("");
      refreshSubjects();
      toast.success("Disciplina criada");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao criar disciplina");
    }
  };

  const handleRenameSubject = async (id: number) => {
    if (!editingSubjectName.trim()) return;
    try {
      await updateSubject(id, editingSubjectName.trim());
      setEditingSubjectId(null);
      refreshSubjects();
      toast.success("Disciplina renomeada");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao renomear disciplina");
    }
  };

  const handleDeactivateSubject = async (id: number, name: string) => {
    if (!window.confirm(`Desativar a disciplina "${name}"? Vínculos de professor a ela serão encerrados.`)) return;
    try {
      await deactivateSubject(id);
      refreshSubjects();
      toast.success("Disciplina desativada");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao desativar disciplina");
    }
  };

  const handleRenameClassroom = async (id: number) => {
    if (!editingClassroomName.trim()) return;
    try {
      await updateClassroom(id, editingClassroomName.trim(), editingClassroomYear.trim());
      setEditingClassroomId(null);
      refreshClassrooms();
      toast.success("Turma atualizada");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao atualizar turma");
    }
  };

  const handleDeactivateClassroom = async (id: number, name: string) => {
    if (!window.confirm(`Desativar a turma "${name}"? Vínculos de professor a ela serão encerrados.`)) return;
    try {
      await deactivateClassroom(id);
      refreshClassrooms();
      toast.success("Turma desativada");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao desativar turma");
    }
  };

  const handleCreateAssignment = async () => {
    if (!assignMember || !assignClassroom || !assignSubject) {
      toast.error("Selecione professor, turma e disciplina");
      return;
    }
    try {
      await createTeacherAssignment(Number(assignMember), Number(assignClassroom), Number(assignSubject));
      toast.success("Professor vinculado à turma/disciplina (substitui vínculo anterior, se houver)");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao vincular professor");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="flex items-center justify-between border-b bg-white px-6 py-4">
        <div className="flex items-center gap-4">
          <Link to="/" className="rounded-lg bg-teal-50 p-2 text-teal-700"><ArrowLeft className="h-5 w-5" /></Link>
          <img src={logo} alt="TeyaTech" className="h-8" />
        </div>
        <span className="text-sm font-medium text-slate-500">Administração Pedagógica</span>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-8">
        <div className="space-y-6">
          <section className="rounded-xl border bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-indigo-950">
              <BookMarked className="h-4 w-4 text-teal-600" /> Disciplinas
            </div>
            <div className="mb-4 flex gap-2">
              <input
                aria-label="Nome da disciplina"
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
                placeholder="Ex: Matemática"
                className="flex-1 rounded-lg border bg-white px-3 py-2 text-sm"
              />
              <button
                onClick={handleCreateSubject}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
              >
                Adicionar
              </button>
            </div>
            <ul className="space-y-2">
              {subjects.map((s) => (
                <li key={s.id} className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm">
                  {editingSubjectId === s.id ? (
                    <>
                      <input
                        aria-label="Renomear disciplina"
                        value={editingSubjectName}
                        onChange={(e) => setEditingSubjectName(e.target.value)}
                        className="flex-1 rounded-lg border bg-white px-2 py-1 text-sm"
                        autoFocus
                      />
                      <button onClick={() => handleRenameSubject(s.id)} className="text-xs font-medium text-indigo-600">Salvar</button>
                      <button onClick={() => setEditingSubjectId(null)} className="text-slate-400 hover:text-slate-600"><X className="h-4 w-4" /></button>
                    </>
                  ) : (
                    <>
                      <span className="flex-1 text-slate-700">{s.name}</span>
                      <button
                        onClick={() => { setEditingSubjectId(s.id); setEditingSubjectName(s.name); }}
                        className="text-slate-400 hover:text-indigo-600"
                        aria-label={`Editar ${s.name}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeactivateSubject(s.id, s.name)}
                        className="text-slate-400 hover:text-rose-600"
                        aria-label={`Desativar ${s.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                </li>
              ))}
              {subjects.length === 0 && <li className="text-xs text-slate-400">Nenhuma disciplina cadastrada.</li>}
            </ul>
          </section>

          <section className="rounded-xl border bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-indigo-950">
              <BookMarked className="h-4 w-4 text-teal-600" /> Turmas
            </div>
            <ul className="space-y-2">
              {classrooms.map((c) => (
                <li key={c.id} className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm">
                  {editingClassroomId === c.id ? (
                    <>
                      <input
                        aria-label="Renomear turma"
                        value={editingClassroomName}
                        onChange={(e) => setEditingClassroomName(e.target.value)}
                        className="flex-1 rounded-lg border bg-white px-2 py-1 text-sm"
                        autoFocus
                      />
                      <input
                        aria-label="Ano letivo"
                        value={editingClassroomYear}
                        onChange={(e) => setEditingClassroomYear(e.target.value)}
                        placeholder="Ano"
                        className="w-20 rounded-lg border bg-white px-2 py-1 text-sm"
                      />
                      <button onClick={() => handleRenameClassroom(c.id)} className="text-xs font-medium text-indigo-600">Salvar</button>
                      <button onClick={() => setEditingClassroomId(null)} className="text-slate-400 hover:text-slate-600"><X className="h-4 w-4" /></button>
                    </>
                  ) : (
                    <>
                      <span className="flex-1 text-slate-700">{c.name} {c.school_year && `(${c.school_year})`}</span>
                      <button
                        onClick={() => { setEditingClassroomId(c.id); setEditingClassroomName(c.name); setEditingClassroomYear(c.school_year || ""); }}
                        className="text-slate-400 hover:text-indigo-600"
                        aria-label={`Editar ${c.name}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeactivateClassroom(c.id, c.name)}
                        className="text-slate-400 hover:text-rose-600"
                        aria-label={`Desativar ${c.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                </li>
              ))}
              {classrooms.length === 0 && <li className="text-xs text-slate-400">Nenhuma turma cadastrada.</li>}
            </ul>
          </section>

          <section className="rounded-xl border bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-indigo-950">
              <Link2 className="h-4 w-4 text-teal-600" /> Vincular professor a turma/disciplina
            </div>
            <p className="mb-3 text-xs text-slate-500">
              Vincular um novo professor substitui automaticamente quem estava alocado antes
              (troca de professor) — a aula/nota já lançada continua com o professor original.
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              <select
                aria-label="Professor"
                value={assignMember}
                onChange={(e) => setAssignMember(e.target.value)}
                className="rounded-lg border bg-white px-3 py-2 text-sm"
              >
                <option value="">Professor…</option>
                {professors.map((m) => <option key={m.id} value={m.id}>{m.full_name}</option>)}
              </select>
              <select
                aria-label="Turma"
                value={assignClassroom}
                onChange={(e) => setAssignClassroom(e.target.value)}
                className="rounded-lg border bg-white px-3 py-2 text-sm"
              >
                <option value="">Turma…</option>
                {classrooms.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <select
                aria-label="Disciplina"
                value={assignSubject}
                onChange={(e) => setAssignSubject(e.target.value)}
                className="rounded-lg border bg-white px-3 py-2 text-sm"
              >
                <option value="">Disciplina…</option>
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="mt-3 flex justify-end">
              <button
                onClick={handleCreateAssignment}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
              >
                Vincular
              </button>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};

export default Admin;
