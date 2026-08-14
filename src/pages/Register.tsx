import { useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Upload, UserPlus, FileSpreadsheet, Trash2, Send, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { registerStudent, fetchFaces } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";
import * as XLSX from "xlsx";
import Papa from "papaparse";
import logo from "@/assets/logo-teyatech.png";

interface StudentRow {
  name: string;
  phone: string;
  email: string;
  notes: string;
  id?: string;
  photo?: File | null;
}

const emptyRow = (): StudentRow => ({ name: "", phone: "", email: "", notes: "", photo: null });

const Register = () => {
  const [rows, setRows] = useState<StudentRow[]>([emptyRow()]);
  const [submitting, setSubmitting] = useState(false);

  const { data: registeredFaces = [], refetch } = useQuery({
    queryKey: ["faces"],
    queryFn: fetchFaces,
    retry: 1,
  });

  const updateRow = <K extends keyof StudentRow>(index: number, field: K, value: StudentRow[K]) => {
    setRows((prev) => prev.map((r, i) => (i === index ? { ...r, [field]: value } : r)));
  };

  const addRow = () => setRows((prev) => [...prev, emptyRow()]);

  const removeRow = (index: number) => {
    if (rows.length <= 1) return;
    setRows((prev) => prev.filter((_, i) => i !== index));
  };

  const handleFileImport = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ext = file.name.split(".").pop()?.toLowerCase();

    if (ext === "csv") {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          const imported = mapImportedRows(results.data as Record<string, string>[]);
          if (imported.length) {
            setRows((prev) => [...prev.filter((r) => r.name), ...imported]);
            toast.success(`${imported.length} alunos importados do CSV`);
          } else {
            toast.error("Nenhum aluno encontrado no arquivo");
          }
        },
        error: () => toast.error("Erro ao ler CSV"),
      });
    } else if (ext === "xlsx" || ext === "xls") {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const data = new Uint8Array(ev.target?.result as ArrayBuffer);
        const wb = XLSX.read(data, { type: "array" });
        const sheet = wb.Sheets[wb.SheetNames[0]];
        const json = XLSX.utils.sheet_to_json<Record<string, string>>(sheet);
        const imported = mapImportedRows(json);
        if (imported.length) {
          setRows((prev) => [...prev.filter((r) => r.name), ...imported]);
          toast.success(`${imported.length} alunos importados da planilha`);
        } else {
          toast.error("Nenhum aluno encontrado na planilha");
        }
      };
      reader.readAsArrayBuffer(file);
    } else {
      toast.error("Formato não suportado. Use CSV ou XLSX.");
    }
    e.target.value = "";
  }, []);

  const mapImportedRows = (data: Record<string, string>[]): StudentRow[] => {
    return data
      .map((row) => {
        const name = row["nome"] || row["name"] || row["Nome"] || row["Name"] || row["NOME"] || row["nome_completo"] || row["full_name"] || "";
        const phone = row["telefone"] || row["phone"] || row["Telefone"] || row["Phone"] || row["TELEFONE"] || row["celular"] || "";
        const email = row["email"] || row["Email"] || row["EMAIL"] || row["e-mail"] || "";
        const notes = row["observacoes"] || row["notes"] || row["obs"] || row["Observações"] || "";
        const id = row["id"] || row["ID"] || row["matricula"] || row["Matrícula"] || "";
        return { name: name.trim(), phone: phone.trim(), email: email.trim(), notes: notes.trim(), id: id.trim() || undefined, photo: null };
      })
      .filter((r) => r.name);
  };

  const handleSubmitAll = async () => {
    const valid = rows.filter((r) => r.name && r.phone);
    if (!valid.length) {
      toast.error("Preencha nome e telefone de pelo menos um aluno");
      return;
    }
    setSubmitting(true);
    let success = 0;
    let failed = 0;

    for (const row of valid) {
      try {
        const result = await registerStudent({
          name: row.name,
          phone: row.phone,
          email: row.email || undefined,
          notes: row.notes || undefined,
          id: row.id || undefined,
          photo: row.photo,
        });
        if (result.success) success++;
        else {
          failed++;
          toast.error(`Erro: ${row.name} — ${result.error}`);
        }
      } catch {
        failed++;
        toast.error(`Falha ao cadastrar: ${row.name}`);
      }
    }

    setSubmitting(false);
    if (success > 0) {
      toast.success(`${success} aluno(s) cadastrado(s) com sucesso!`);
      setRows([emptyRow()]);
      refetch();
    }
    if (failed > 0 && success > 0) {
      toast.warning(`${failed} cadastro(s) falharam`);
    }
  };

  return (
    <div className="min-h-screen" style={{ background: "#F4F6F9" }}>
      {/* Top bar */}
      <header className="border-b px-6 py-4 flex items-center justify-between" style={{ background: "#fff", borderColor: "#E2E8F0" }}>
        <div className="flex items-center gap-4">
          <Link
            to="/"
            className="flex items-center justify-center w-9 h-9 rounded-lg transition-colors"
            style={{ background: "#F0FDFA", color: "#0D9488" }}
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <img src={logo} alt="TeyaTech" className="h-8" />
        </div>
        <span className="text-sm font-medium" style={{ color: "#64748B" }}>
          Sistema de Presença
        </span>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Page title */}
        <div className="mb-8">
          <h1 className="text-2xl font-semibold" style={{ color: "#1E1B4B" }}>
            Cadastro de Alunos
          </h1>
          <p className="text-sm mt-1" style={{ color: "#64748B" }}>
            Cadastre alunos individualmente ou importe em lote via CSV/XLSX.
          </p>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Form */}
          <div className="xl:col-span-2">
            <div className="rounded-xl border shadow-sm" style={{ background: "#fff", borderColor: "#E2E8F0" }}>
              {/* Toolbar */}
              <div className="flex items-center justify-between border-b px-5 py-3" style={{ borderColor: "#E2E8F0" }}>
                <span className="text-xs font-medium" style={{ color: "#64748B" }}>
                  {rows.filter((r) => r.name).length} aluno(s) na fila
                </span>
                <div className="flex gap-2">
                  <label
                    className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-gray-50"
                    style={{ borderColor: "#E2E8F0", color: "#334155" }}
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" style={{ color: "#0D9488" }} />
                    Importar
                    <input type="file" accept=".csv,.xlsx,.xls" onChange={handleFileImport} className="hidden" />
                  </label>
                  <button
                    onClick={addRow}
                    className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-gray-50"
                    style={{ borderColor: "#E2E8F0", color: "#334155" }}
                  >
                    <UserPlus className="h-3.5 w-3.5" style={{ color: "#0D9488" }} />
                    Adicionar
                  </button>
                </div>
              </div>

              {/* Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr style={{ background: "#F8FAFC" }}>
                      <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider" style={{ color: "#64748B" }}>Nome *</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider" style={{ color: "#64748B" }}>Telefone *</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider" style={{ color: "#64748B" }}>E-mail</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider" style={{ color: "#64748B" }}>ID</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider" style={{ color: "#64748B" }}>Foto</th>
                      <th className="w-10 px-2"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row, i) => (
                      <tr key={i} className="border-t" style={{ borderColor: "#F1F5F9" }}>
                        <td className="px-4 py-2.5">
                          <input
                            value={row.name}
                            onChange={(e) => updateRow(i, "name", e.target.value)}
                            placeholder="Nome completo"
                            className="w-full h-9 px-3 rounded-lg border text-sm outline-none transition-colors focus:ring-2"
                            style={{ borderColor: "#E2E8F0", color: "#1E293B", background: "#fff" }}
                            onFocus={(e) => { e.currentTarget.style.borderColor = "#0D9488"; e.currentTarget.style.boxShadow = "0 0 0 3px rgba(13,148,136,0.1)"; }}
                            onBlur={(e) => { e.currentTarget.style.borderColor = "#E2E8F0"; e.currentTarget.style.boxShadow = "none"; }}
                          />
                        </td>
                        <td className="px-4 py-2.5">
                          <input
                            value={row.phone}
                            onChange={(e) => updateRow(i, "phone", e.target.value)}
                            placeholder="+5511999999999"
                            className="w-full h-9 px-3 rounded-lg border text-sm outline-none"
                            style={{ borderColor: "#E2E8F0", color: "#1E293B" }}
                            onFocus={(e) => { e.currentTarget.style.borderColor = "#0D9488"; e.currentTarget.style.boxShadow = "0 0 0 3px rgba(13,148,136,0.1)"; }}
                            onBlur={(e) => { e.currentTarget.style.borderColor = "#E2E8F0"; e.currentTarget.style.boxShadow = "none"; }}
                          />
                        </td>
                        <td className="px-4 py-2.5">
                          <input
                            value={row.email}
                            onChange={(e) => updateRow(i, "email", e.target.value)}
                            placeholder="email@exemplo.com"
                            className="w-full h-9 px-3 rounded-lg border text-sm outline-none"
                            style={{ borderColor: "#E2E8F0", color: "#1E293B" }}
                            onFocus={(e) => { e.currentTarget.style.borderColor = "#0D9488"; e.currentTarget.style.boxShadow = "0 0 0 3px rgba(13,148,136,0.1)"; }}
                            onBlur={(e) => { e.currentTarget.style.borderColor = "#E2E8F0"; e.currentTarget.style.boxShadow = "none"; }}
                          />
                        </td>
                        <td className="px-4 py-2.5">
                          <input
                            value={row.id || ""}
                            onChange={(e) => updateRow(i, "id", e.target.value)}
                            placeholder="Auto"
                            className="w-full h-9 px-3 rounded-lg border text-sm outline-none"
                            style={{ borderColor: "#E2E8F0", color: "#1E293B" }}
                            onFocus={(e) => { e.currentTarget.style.borderColor = "#0D9488"; e.currentTarget.style.boxShadow = "0 0 0 3px rgba(13,148,136,0.1)"; }}
                            onBlur={(e) => { e.currentTarget.style.borderColor = "#E2E8F0"; e.currentTarget.style.boxShadow = "none"; }}
                          />
                        </td>
                        <td className="px-4 py-2.5">
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => updateRow(i, "photo", e.target.files?.[0] || null)}
                            className="text-xs w-full file:mr-2 file:rounded-lg file:border-0 file:px-3 file:py-1.5 file:text-xs file:font-medium file:cursor-pointer"
                            style={{ color: "#64748B" }}
                          />
                        </td>
                        <td className="px-2 py-2.5">
                          <button
                            onClick={() => removeRow(i)}
                            className="p-1.5 rounded-lg transition-colors hover:bg-red-50"
                            style={{ color: "#94A3B8" }}
                            disabled={rows.length <= 1}
                            onMouseEnter={(e) => { if (rows.length > 1) e.currentTarget.style.color = "#EF4444"; }}
                            onMouseLeave={(e) => { e.currentTarget.style.color = "#94A3B8"; }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Submit + info */}
              <div className="px-5 py-4 border-t flex items-center justify-between" style={{ borderColor: "#E2E8F0" }}>
                <p className="text-xs" style={{ color: "#94A3B8" }}>
                  Colunas aceitas na importação: <strong>nome</strong>, <strong>telefone</strong>, <strong>email</strong>, <strong>id</strong>, <strong>observacoes</strong>
                </p>
                <button
                  onClick={handleSubmitAll}
                  disabled={submitting || !rows.some((r) => r.name && r.phone)}
                  className="inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white transition-all disabled:opacity-40"
                  style={{ background: submitting ? "#94A3B8" : "#0D9488" }}
                  onMouseEnter={(e) => { if (!submitting) e.currentTarget.style.background = "#0F766E"; }}
                  onMouseLeave={(e) => { if (!submitting) e.currentTarget.style.background = "#0D9488"; }}
                >
                  <Send className="h-4 w-4" />
                  {submitting ? "Cadastrando..." : "Cadastrar Todos"}
                </button>
              </div>
            </div>
          </div>

          {/* Sidebar - registered students */}
          <div>
            <div className="rounded-xl border shadow-sm" style={{ background: "#fff", borderColor: "#E2E8F0" }}>
              <div className="flex items-center gap-2 border-b px-5 py-3" style={{ borderColor: "#E2E8F0" }}>
                <Users className="h-4 w-4" style={{ color: "#0D9488" }} />
                <span className="text-sm font-semibold" style={{ color: "#1E1B4B" }}>
                  Alunos Cadastrados
                </span>
                <span
                  className="ml-auto inline-flex items-center justify-center h-5 min-w-[20px] rounded-full px-1.5 text-[11px] font-bold text-white"
                  style={{ background: "#0D9488" }}
                >
                  {registeredFaces.length}
                </span>
              </div>

              <div className="p-3 space-y-2 max-h-[65vh] overflow-y-auto">
                {registeredFaces.length === 0 && (
                  <div className="text-center py-12">
                    <Users className="h-10 w-10 mx-auto mb-3" style={{ color: "#CBD5E1" }} />
                    <p className="text-sm" style={{ color: "#94A3B8" }}>
                      Nenhum aluno cadastrado
                    </p>
                  </div>
                )}
                {registeredFaces.map((face) => (
                  <div
                    key={face.id}
                    className="rounded-lg border px-4 py-3 transition-colors hover:bg-gray-50"
                    style={{ borderColor: "#F1F5F9" }}
                  >
                    <p className="text-sm font-medium" style={{ color: "#1E293B" }}>{face.full_name}</p>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-[11px]" style={{ color: "#94A3B8" }}>ID: {face.id?.slice(0, 8)}...</span>
                      {face.phone && (
                        <span className="text-[11px]" style={{ color: "#64748B" }}>📱 {face.phone}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
