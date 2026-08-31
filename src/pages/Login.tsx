import { useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import logo from "@/assets/logo-teyatech.png";

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [apiKey, setApiKey] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!apiKey.trim()) return;
    setLoading(true);
    try {
      await login(apiKey.trim());
      toast.success("Login realizado");
      const redirectTo = (location.state as { from?: string } | null)?.from || "/";
      navigate(redirectTo, { replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao entrar");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <form onSubmit={handleSubmit} className="w-full max-w-sm rounded-xl border bg-white p-6 shadow-sm">
        <img src={logo} alt="TeyaTech" className="mb-6 h-10" />
        <h1 className="mb-1 text-lg font-semibold text-indigo-950">Entrar</h1>
        <p className="mb-4 text-sm text-slate-500">
          Use a chave individual cadastrada pela escola para o seu usuário (professor ou administrador).
        </p>
        <label className="mb-4 block text-sm">
          <span className="mb-1 block text-xs font-medium text-slate-500">Chave de acesso</span>
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            className="w-full rounded-lg border bg-white px-3 py-2 text-sm"
            autoFocus
          />
        </label>
        <button
          type="submit"
          disabled={loading || !apiKey.trim()}
          className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {loading ? "Entrando…" : "Entrar"}
        </button>
      </form>
    </div>
  );
};

export default Login;
