import { useState, useCallback } from "react";
import WebcamFeed from "@/components/WebcamFeed";
import DateTimeOverlay from "@/components/DateTimeOverlay";
import LogPanel, { type LogEntry } from "@/components/LogPanel";

const Index = () => {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [alert, setAlert] = useState(false);
  const [cameraOn, setCameraOn] = useState(true);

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

  // Simulate backend messages for demo purposes
  const handleSimulateSuccess = () => {
    addLog("Bem-Vindo, Aluno!", "success");
  };

  const handleSimulateReject = () => {
    addLog("Acesso Negado — Face não reconhecida", "error");
  };

  const handleSimulateInfo = () => {
    addLog("Detectando face...", "info");
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background">
      {/* Main monitor area */}
      <div className="relative flex-1">
        {/* Webcam */}
        {cameraOn ? (
          <WebcamFeed />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-background">
            <p className="font-mono-display text-lg text-muted-foreground">Câmera desligada</p>
          </div>
        )}

        {/* Scanline effect */}
        <div className="scanline absolute inset-0 z-10" />

        {/* Date/Time overlay */}
        <DateTimeOverlay />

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

        {/* Demo controls */}
        <div className="absolute bottom-4 right-[calc(20rem+1rem)] z-20 flex gap-2">
          <button
            onClick={() => setCameraOn((prev) => !prev)}
            className="rounded-sm border border-border bg-background/70 px-3 py-1.5 font-mono-display text-xs uppercase tracking-wider text-destructive backdrop-blur-sm transition-colors hover:bg-secondary"
          >
            {cameraOn ? "Desligar Cam" : "Ligar Cam"}
          </button>
          <button
            onClick={handleSimulateInfo}
            className="rounded-sm border border-border bg-background/70 px-3 py-1.5 font-mono-display text-xs uppercase tracking-wider text-log-info backdrop-blur-sm transition-colors hover:bg-secondary"
          >
            Detectar
          </button>
          <button
            onClick={handleSimulateSuccess}
            className="rounded-sm border border-border bg-background/70 px-3 py-1.5 font-mono-display text-xs uppercase tracking-wider text-log-success backdrop-blur-sm transition-colors hover:bg-secondary"
          >
            Aprovar
          </button>
          <button
            onClick={handleSimulateReject}
            className="rounded-sm border border-border bg-background/70 px-3 py-1.5 font-mono-display text-xs uppercase tracking-wider text-log-error backdrop-blur-sm transition-colors hover:bg-secondary"
          >
            Rejeitar
          </button>
        </div>
      </div>

      {/* Log panel */}
      <LogPanel logs={logs} />
    </div>
  );
};

export default Index;
