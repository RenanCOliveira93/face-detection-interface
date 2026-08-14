import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, CalendarDays, CheckCircle2, AlertTriangle, Users, XCircle } from "lucide-react";
import { fetchAttendanceBook } from "@/lib/api";
import logo from "@/assets/logo-teyatech.png";

const localDate = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

const formatTime = (value: string | null) =>
  value ? new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" }).format(new Date(value)) : "—";

const Attendance = () => {
  const [date, setDate] = useState(localDate());
  const [search, setSearch] = useState("");
  const { data, isLoading, error } = useQuery({
    queryKey: ["attendance-book", date],
    queryFn: () => fetchAttendanceBook(date),
    retry: 1,
    refetchInterval: date === localDate() ? 5000 : false,
  });
  const items = useMemo(() => (data?.items || []).filter((item) =>
    `${item.full_name} ${item.classroom_name || ""}`.toLowerCase().includes(search.toLowerCase())
  ), [data, search]);

  return <div className="min-h-screen bg-slate-50 text-slate-800">
    <header className="flex items-center justify-between border-b bg-white px-6 py-4">
      <div className="flex items-center gap-4">
        <Link to="/" className="rounded-lg bg-teal-50 p-2 text-teal-700"><ArrowLeft className="h-5 w-5" /></Link>
        <img src={logo} alt="TeyaTech" className="h-8" />
      </div>
      <span className="text-sm font-medium text-slate-500">Livro de Ponto Digital</span>
    </header>
    <main className="mx-auto max-w-7xl px-6 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="text-2xl font-semibold text-indigo-950">Livro de Ponto</h1><p className="text-sm text-slate-500">Presença consolidada da escola, incluindo alunos sem registro.</p></div>
        <div className="flex gap-3">
          <input aria-label="Buscar aluno" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar aluno ou turma" className="rounded-lg border bg-white px-3 py-2 text-sm" />
          <label className="flex items-center gap-2 rounded-lg border bg-white px-3 py-2 text-sm"><CalendarDays className="h-4 w-4 text-teal-600" /><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
        </div>
      </div>
      {error && <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error instanceof Error ? error.message : "Falha ao carregar dados"}</div>}
      <div className="mb-6 grid gap-4 sm:grid-cols-4">
        {[
          ["Matriculados", data?.total_students || 0, Users, "text-slate-600"],
          ["Presentes", data?.present || 0, CheckCircle2, "text-emerald-600"],
          ["Ausentes", data?.absent || 0, XCircle, "text-rose-600"],
          ["Inconsistentes", data?.inconsistent || 0, AlertTriangle, "text-amber-600"],
        ].map(([label, value, Icon, color]) => <div key={String(label)} className="rounded-xl border bg-white p-4 shadow-sm"><div className="flex items-center justify-between"><span className="text-sm text-slate-500">{String(label)}</span><Icon className={`h-5 w-5 ${color}`} /></div><strong className="mt-2 block text-2xl">{String(value)}</strong></div>)}
      </div>
      <div className="overflow-hidden rounded-xl border bg-white shadow-sm">
        <table className="w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Aluno</th><th className="px-4 py-3">Turma</th><th className="px-4 py-3">Entrada</th><th className="px-4 py-3">Saída</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Eventos</th></tr></thead>
          <tbody>{items.map((item) => <tr key={item.face_id} className="border-t"><td className="px-4 py-3 font-medium">{item.full_name}</td><td className="px-4 py-3 text-slate-500">{item.classroom_name || "Sem turma"}</td><td className="px-4 py-3">{formatTime(item.first_entry_at)}</td><td className="px-4 py-3">{formatTime(item.last_exit_at)}</td><td className="px-4 py-3"><span className={`rounded-full px-2 py-1 text-xs font-semibold ${item.status === "presente" ? "bg-emerald-50 text-emerald-700" : item.status === "inconsistente" ? "bg-amber-50 text-amber-700" : "bg-rose-50 text-rose-700"}`}>{item.status}</span></td><td className="px-4 py-3">{item.total_transitions}</td></tr>)}</tbody>
        </table>
        {!isLoading && items.length === 0 && <div className="p-10 text-center text-sm text-slate-500">Nenhum aluno encontrado.</div>}
        {isLoading && <div className="p-10 text-center text-sm text-slate-500">Carregando livro de ponto…</div>}
      </div>
    </main>
  </div>;
};

export default Attendance;
