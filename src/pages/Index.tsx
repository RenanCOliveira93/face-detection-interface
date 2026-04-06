import { useEffect, useCallback, useState } from "react";
import { Link } from "react-router-dom";
import WebcamFeed from "@/components/WebcamFeed";
import DateTimeOverlay from "@/components/DateTimeOverlay";
import LogPanel, { type LogEntry } from "@/components/LogPanel";
import { useBackendStatus } from "@/hooks/useBackendStatus";
import { UserPlus } from "lucide-react";

const Index = () => {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [alert, setAlert] = useState(false);
  const [cameraOn, setCameraOn] = useState(true);
  const { status, events, connected } = useBackendStatus({ enabled: cameraOn });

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

  // Sync backend events into logs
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

  // Backend status into logs
  useEffect(() => {
    if (!status) return;
    if (status.status === "unknown") {
      addLog("Acesso Negado — Face não reconhecida", "error");
    }
  }, [status?.status]);

  // Connection status
  useEffect(() => {
    if (connected) {
      addLog("Conectado ao backend", "info");
    }
  }, [connected]);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background">
      {/* Main monitor area */}
      <div className="relative flex-1">
        {cameraOn ? (
          <WebcamFeed useBackend={true} />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-background">
            <p className="font-mono-display text-lg text-muted-foreground">Câmera desligada</p>
          </div>
        )}

        {/* Scanline effect */}
        <div className="scanline absolute inset-0 z-10" />

        {/* Date/Time overlay */}
        <DateTimeOverlay />

        {/* Connection indicator */}
        <div className="absolute right-4 top-4 z-20 select-none">
          <div className="rounded-sm bg-background/70 px-3 py-1.5 backdrop-blur-sm monitor-border flex items-center gap-2">
            <span className={`inline-block h-2 w-2 rounded-full ${connected ? "bg-log-success animate-pulse" : "bg-log-error"}`} />
            <span className="font-mono-display text-xs uppercase tracking-wider text-muted-foreground">
              {connected ? "Online" : "Offline"}
            </span>
            {status && (
              <span className="font-mono-display text-xs text-muted-foreground ml-2">
                {status.registered_faces} alunos | {status.active_tracks} ativos
              </span>
            )}
          </div>
        </div>

        {/* Alert overlay */}
        {alert && (
          <div className="alert-overlay absolute inset-0 z-30 animate-pulse-alert" />
        )}

        {/* System label */}
        <div className="absolute bottom-4 left-4 z-20 select-none">
          <div className="rounded-sm bg-background/70 px-4 py-2 backdrop-blur-sm monitor-border">
            <span className="font-mono-display text-xs uppercase tracking-[0.2em] text-muted-foreground">
              FaceGuard v1.0 — Sistema de Reconhecimento Facial
            </span>
          </div>
        </div>

        {/* Controls */}
        <div className="absolute bottom-4 right-[calc(20rem+1rem)] z-20 flex gap-2">
          <Link
            to="/cadastro"
            className="rounded-sm border border-border bg-background/70 px-3 py-1.5 font-mono-display text-xs uppercase tracking-wider text-primary backdrop-blur-sm transition-colors hover:bg-secondary flex items-center gap-1.5"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Cadastrar Alunos
          </Link>
          <button
            onClick={() => setCameraOn((prev) => !prev)}
            className="rounded-sm border border-border bg-background/70 px-3 py-1.5 font-mono-display text-xs uppercase tracking-wider text-destructive backdrop-blur-sm transition-colors hover:bg-secondary"
          >
            {cameraOn ? "Desligar Cam" : "Ligar Cam"}
          </button>
        </div>
      </div>

      {/* Log panel */}
      <LogPanel logs={logs} />
    </div>
  );
};

export default Index;
