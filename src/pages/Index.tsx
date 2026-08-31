import { useEffect, useCallback, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import WebcamFeed from "@/components/WebcamFeed";
import DateTimeOverlay from "@/components/DateTimeOverlay";
import LogPanel, { type LogEntry } from "@/components/LogPanel";
import { useBackendStatus } from "@/hooks/useBackendStatus";
import { useAuth } from "@/contexts/AuthContext";
import {
  UserPlus, Video, VideoOff, Wifi, WifiOff, ClipboardList, GraduationCap,
  ClipboardCheck, Settings, LogIn, LogOut, FileBarChart,
} from "lucide-react";
import logo from "@/assets/logo-teyatech.png";

const Index = () => {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [alert, setAlert] = useState(false);
  const [cameraOn, setCameraOn] = useState(true);
  const { status, events, connected } = useBackendStatus({ enabled: cameraOn });
  const statusValue = status?.status;
  const { principal, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    toast.success("Sessão encerrada");
    navigate("/login");
  };

  const addLog = useCallback((message: string, type: LogEntry["type"]) => {
    const entry: LogEntry = {
      id: crypto.randomUUID(),
      timestamp: new Date(),
      message,
      type,
    };
    setLogs((prev) => [...prev.slice(-99), entry]);
    if (type === "error") {
      setAlert(true);
      setTimeout(() => setAlert(false), 3000);
    }
  }, []);

  const [lastEventId, setLastEventId] = useState<number | null>(null);

  useEffect(() => {
    if (!events.length) return;
    const newest = events[0];
    if (newest.id === lastEventId) return;
    setLastEventId(newest.id);

    if (newest.direction === "entrada") {
      addLog(`Bem-Vindo, ${newest.full_name}!`, "success");
    } else {
      addLog(`Saída: ${newest.full_name}`, "info");
    }

    if (newest.message_ok === false && newest.message_info) {
      addLog(`Msg falhou: ${newest.message_info}`, "warning");
    } else if (newest.message_ok) {
      addLog(`Notificação enviada para ${newest.phone}`, "info");
    }
  }, [events, lastEventId, addLog]);

  useEffect(() => {
    if (statusValue === "unknown") {
      addLog("Acesso Negado — Face não reconhecida", "error");
    }
  }, [statusValue, addLog]);

  useEffect(() => {
    if (connected) {
      addLog("Conectado ao backend", "info");
    }
  }, [connected, addLog]);

  return (
    <div className="flex h-screen w-screen overflow-hidden" style={{ background: "#FFFFFF" }}>
      {/* Main monitor area */}
      <div className="relative flex-1">
        {cameraOn ? (
          <WebcamFeed useBackend={true} />
        ) : (
          <div className="flex h-full w-full items-center justify-center" style={{ background: "#F8FAFC" }}>
            <div className="text-center">
              <VideoOff className="h-16 w-16 mx-auto mb-4" style={{ color: "#334155" }} />
              <p className="text-lg font-medium" style={{ color: "#64748B" }}>Câmera desligada</p>
            </div>
          </div>
        )}

        {/* Date/Time overlay */}
        <DateTimeOverlay />

        {/* Top-right: logo + status */}
        <div className="absolute right-4 top-4 z-20 select-none flex items-center gap-3">
          <div
            className="flex items-center gap-2 rounded-lg px-3 py-2 backdrop-blur-md"
            style={{ background: "rgba(255,255,255,0.85)", border: "1px solid #E2E8F0" }}
          >
            {connected ? (
              <Wifi className="h-3.5 w-3.5" style={{ color: "#34D399" }} />
            ) : (
              <WifiOff className="h-3.5 w-3.5" style={{ color: "#F87171" }} />
            )}
            <span className="text-xs font-medium" style={{ color: connected ? "#34D399" : "#F87171" }}>
              {connected ? "Online" : "Offline"}
            </span>
            {status && (
              <span className="text-xs ml-1" style={{ color: "#94A3B8" }}>
                · {status.registered_faces} alunos · {status.active_tracks} ativos
              </span>
            )}
          </div>
        </div>

        {/* Alert overlay */}
        {alert && (
          <div
            className="absolute inset-0 z-30 pointer-events-none"
            style={{
              background: "radial-gradient(ellipse at center, rgba(220,38,38,0.15) 0%, rgba(220,38,38,0.3) 100%)",
              border: "2px solid rgba(239,68,68,0.5)",
              animation: "pulse-alert 1.5s ease-in-out infinite",
            }}
          />
        )}

        {/* Bottom bar */}
        <div className="absolute bottom-0 left-0 right-0 z-20">
          <div
            className="flex items-center justify-between px-5 py-3 backdrop-blur-md"
            style={{ background: "rgba(255,255,255,0.85)", borderTop: "1px solid #E2E8F0" }}
          >
            {/* Logo + label */}
            <div className="flex items-center gap-3">
              <img src={logo} alt="TeyaTech" className="h-8" />
              <span className="text-xs font-medium" style={{ color: "#64748B" }}>
                Sistema de Presença
              </span>
            </div>

            {/* Controls */}
            <div className="flex items-center gap-2">
              <Link to="/ponto" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700">
                <ClipboardList className="h-3.5 w-3.5" /> Livro de ponto
              </Link>
              <Link to="/aula" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700">
                <GraduationCap className="h-3.5 w-3.5" /> Aula do professor
              </Link>
              <Link to="/notas" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700">
                <ClipboardCheck className="h-3.5 w-3.5" /> Notas
              </Link>
              <Link to="/boletim" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700">
                <FileBarChart className="h-3.5 w-3.5" /> Boletim
              </Link>
              <Link to="/admin" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700">
                <Settings className="h-3.5 w-3.5" /> Admin
              </Link>
              {principal ? (
                <button
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
                  title={`Logado como ${principal.full_name || principal.role}`}
                >
                  <LogOut className="h-3.5 w-3.5" /> Sair
                </button>
              ) : (
                <Link to="/login" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700">
                  <LogIn className="h-3.5 w-3.5" /> Entrar
                </Link>
              )}
              <Link
                to="/cadastro"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all"
                style={{ background: "rgba(13,148,136,0.15)", color: "#2DD4BF", border: "1px solid rgba(13,148,136,0.3)" }}
                onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(13,148,136,0.25)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(13,148,136,0.15)"; }}
              >
                <UserPlus className="h-3.5 w-3.5" />
                Cadastrar
              </Link>
              <button
                onClick={() => setCameraOn((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all"
                style={{
                  background: cameraOn ? "rgba(239,68,68,0.12)" : "rgba(34,197,94,0.12)",
                  color: cameraOn ? "#F87171" : "#4ADE80",
                  border: `1px solid ${cameraOn ? "rgba(239,68,68,0.3)" : "rgba(34,197,94,0.3)"}`,
                }}
              >
                {cameraOn ? <VideoOff className="h-3.5 w-3.5" /> : <Video className="h-3.5 w-3.5" />}
                {cameraOn ? "Desligar" : "Ligar"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Log panel */}
      <LogPanel logs={logs} />
    </div>
  );
};

export default Index;
