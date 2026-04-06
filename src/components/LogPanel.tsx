import { useRef, useEffect } from "react";
import { Activity } from "lucide-react";

export interface LogEntry {
  id: string;
  timestamp: Date;
  message: string;
  type: "success" | "error" | "warning" | "info";
}

const typeColors: Record<LogEntry["type"], string> = {
  success: "#34D399",
  error: "#F87171",
  warning: "#FBBF24",
  info: "#60A5FA",
};

const typeLabels: Record<LogEntry["type"], string> = {
  success: "OK",
  error: "ERR",
  warning: "WRN",
  info: "INF",
};

const LogPanel = ({ logs }: { logs: LogEntry[] }) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs]);

  return (
    <div
      className="flex h-full w-80 flex-col"
      style={{ background: "#0F172A", borderLeft: "1px solid rgba(255,255,255,0.08)" }}
    >
      {/* Header */}
      <div
        className="flex items-center gap-2 px-4 py-3"
        style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}
      >
        <Activity className="h-4 w-4" style={{ color: "#0D9488" }} />
        <span className="text-sm font-semibold" style={{ color: "#E2E8F0" }}>
          Eventos
        </span>
        <span
          className="ml-auto inline-flex items-center justify-center h-5 min-w-[20px] rounded-full px-1.5 text-[10px] font-bold"
          style={{ background: "rgba(13,148,136,0.15)", color: "#2DD4BF" }}
        >
          {logs.length}
        </span>
      </div>

      {/* Log entries */}
      <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
        {logs.length === 0 && (
          <div className="flex h-full items-center justify-center">
            <p className="text-xs" style={{ color: "#475569" }}>
              Aguardando detecção...
            </p>
          </div>
        )}
        {logs.map((log) => (
          <div
            key={log.id}
            className="rounded-lg px-3 py-2.5 animate-slide-up"
            style={{ background: "rgba(30,41,59,0.6)", border: "1px solid rgba(255,255,255,0.04)" }}
          >
            <div className="flex items-center gap-2">
              <span
                className="text-[10px] font-bold"
                style={{ color: typeColors[log.type] }}
              >
                {typeLabels[log.type]}
              </span>
              <span className="text-[10px]" style={{ color: "#475569" }}>
                {log.timestamp.toLocaleTimeString("pt-BR")}
              </span>
            </div>
            <p className="mt-1 text-sm" style={{ color: typeColors[log.type] }}>{log.message}</p>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
    </div>
  );
};

export default LogPanel;
