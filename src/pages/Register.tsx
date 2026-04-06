import { useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Upload, UserPlus, FileSpreadsheet, Trash2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { registerStudent, fetchFaces, type RegisteredFace } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";
import * as XLSX from "xlsx";
import Papa from "papaparse";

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

  const updateRow = (index: number, field: keyof StudentRow, value: any) => {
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
        const fd = new FormData();
        fd.append("name", row.name);
        fd.append("phone", row.phone);
        if (row.email) fd.append("email", row.email);
        if (row.notes) fd.append("notes", row.notes);
        if (row.id) fd.append("id", row.id);
        if (row.photo) fd.append("image", row.photo);

        const result = await registerStudent(fd);
        if (result.success) {
          success++;
        } else {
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
    <div className="min-h-screen bg-background text-foreground p-6">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <Link
          to="/"
          className="rounded-sm border border-border bg-secondary/50 p-2 transition-colors hover:bg-secondary"
        >
          <ArrowLeft className="h-5 w-5 text-primary" />
        </Link>
        <div>
          <h1 className="font-mono-display text-2xl uppercase tracking-wider text-primary glow-text">
            Cadastro de Alunos
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Cadastre alunos individualmente ou importe em lote via CSV/XLSX
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Registration form */}
        <div className="xl:col-span-2">
          <div className="rounded-sm border border-border bg-card p-5 monitor-border">
            {/* Toolbar */}
            <div className="flex items-center justify-between mb-4">
              <span className="font-mono-display text-xs uppercase tracking-wider text-muted-foreground">
                {rows.filter((r) => r.name).length} aluno(s) na fila
              </span>
              <div className="flex gap-2">
                <label className="cursor-pointer rounded-sm border border-border bg-secondary/50 px-3 py-1.5 font-mono-display text-xs uppercase tracking-wider text-primary transition-colors hover:bg-secondary flex items-center gap-1.5">
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  Importar CSV/XLSX
                  <input
                    type="file"
                    accept=".csv,.xlsx,.xls"
                    onChange={handleFileImport}
                    className="hidden"
                  />
                </label>
                <button
                  onClick={addRow}
                  className="rounded-sm border border-border bg-secondary/50 px-3 py-1.5 font-mono-display text-xs uppercase tracking-wider text-primary transition-colors hover:bg-secondary flex items-center gap-1.5"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Adicionar Linha
                </button>
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left">
                    <th className="pb-2 font-mono-display text-xs uppercase tracking-wider text-muted-foreground pr-2">Nome *</th>
                    <th className="pb-2 font-mono-display text-xs uppercase tracking-wider text-muted-foreground pr-2">Telefone *</th>
                    <th className="pb-2 font-mono-display text-xs uppercase tracking-wider text-muted-foreground pr-2">E-mail</th>
                    <th className="pb-2 font-mono-display text-xs uppercase tracking-wider text-muted-foreground pr-2">ID/Matrícula</th>
                    <th className="pb-2 font-mono-display text-xs uppercase tracking-wider text-muted-foreground pr-2">Foto</th>
                    <th className="pb-2 font-mono-display text-xs uppercase tracking-wider text-muted-foreground w-10"></th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, i) => (
                    <tr key={i} className="border-b border-border/50">
                      <td className="py-2 pr-2">
                        <Input
                          value={row.name}
                          onChange={(e) => updateRow(i, "name", e.target.value)}
                          placeholder="Nome completo"
                          className="h-8 text-xs bg-secondary/30 border-border"
                        />
                      </td>
                      <td className="py-2 pr-2">
                        <Input
                          value={row.phone}
                          onChange={(e) => updateRow(i, "phone", e.target.value)}
                          placeholder="+5511999999999"
                          className="h-8 text-xs bg-secondary/30 border-border"
                        />
                      </td>
                      <td className="py-2 pr-2">
                        <Input
                          value={row.email}
                          onChange={(e) => updateRow(i, "email", e.target.value)}
                          placeholder="email@exemplo.com"
                          className="h-8 text-xs bg-secondary/30 border-border"
                        />
                      </td>
                      <td className="py-2 pr-2">
                        <Input
                          value={row.id || ""}
                          onChange={(e) => updateRow(i, "id", e.target.value)}
                          placeholder="Auto"
                          className="h-8 text-xs bg-secondary/30 border-border"
                        />
                      </td>
                      <td className="py-2 pr-2">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => updateRow(i, "photo", e.target.files?.[0] || null)}
                          className="text-xs text-muted-foreground file:mr-2 file:rounded-sm file:border file:border-border file:bg-secondary/50 file:px-2 file:py-0.5 file:text-xs file:text-primary file:cursor-pointer w-full"
                        />
                      </td>
                      <td className="py-2">
                        <button
                          onClick={() => removeRow(i)}
                          className="p-1 text-muted-foreground hover:text-destructive transition-colors"
                          disabled={rows.length <= 1}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Submit */}
            <div className="mt-4 flex justify-end">
              <Button
                onClick={handleSubmitAll}
                disabled={submitting || !rows.some((r) => r.name && r.phone)}
                className="font-mono-display uppercase tracking-wider gap-2"
              >
                <Send className="h-4 w-4" />
                {submitting ? "Cadastrando..." : "Cadastrar Todos"}
              </Button>
            </div>

            {/* Import instructions */}
            <div className="mt-4 rounded-sm border border-border/50 bg-secondary/20 p-3">
              <p className="font-mono-display text-xs uppercase tracking-wider text-muted-foreground mb-2">
                Formato do arquivo de importação
              </p>
              <p className="text-xs text-muted-foreground">
                Colunas aceitas: <span className="text-primary">nome</span> (ou name), <span className="text-primary">telefone</span> (ou phone),{" "}
                <span className="text-primary">email</span>, <span className="text-primary">id</span> (ou matricula),{" "}
                <span className="text-primary">observacoes</span> (ou notes).
                A foto deve ser adicionada manualmente após importação.
              </p>
            </div>
          </div>
        </div>

        {/* Registered students list */}
        <div>
          <div className="rounded-sm border border-border bg-card p-5 monitor-border">
            <div className="flex items-center gap-2 mb-4">
              <span className="inline-block h-2 w-2 rounded-full bg-primary" />
              <span className="font-mono-display text-xs uppercase tracking-[0.2em] text-primary glow-text">
                Alunos Cadastrados
              </span>
              <span className="ml-auto text-xs text-muted-foreground">{registeredFaces.length}</span>
            </div>

            <div className="space-y-2 max-h-[70vh] overflow-y-auto scrollbar-thin">
              {registeredFaces.length === 0 && (
                <p className="text-xs text-muted-foreground text-center py-8">
                  Nenhum aluno cadastrado ou backend offline
                </p>
              )}
              {registeredFaces.map((face) => (
                <div
                  key={face.id}
                  className="rounded-sm border border-border/50 bg-secondary/30 px-3 py-2"
                >
                  <p className="text-sm text-foreground font-medium">{face.full_name}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[10px] text-muted-foreground font-mono-display">ID: {face.id}</span>
                    {face.phone && (
                      <span className="text-[10px] text-muted-foreground">📱 {face.phone}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
