import { useRef, useEffect } from "react";

export interface LogEntry {
  id: string;
  timestamp: Date;
  message: string;
  type: "success" | "error" | "warning" | "info";
}

interface LogPanelProps {
  logs: LogEntry[];
}

const typeStyles: Record<LogEntry["type"], string> = {
  success: "text-log-success",
  error: "text-log-error",
  warning: "text-log-warning",
  info: "text-log-info",
};

const typeLabels: Record<LogEntry["type"], string> = {
  success: "OK",
  error: "ERR",
  warning: "WRN",
  info: "INF",
};

const LogPanel = ({ logs }: LogPanelProps) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs]);

  return (
    <div className="flex h-full w-80 flex-col border-l border-border bg-background/90 backdrop-blur-sm">
      {/* Header */}
      <div className="flex items-center gap-2 border-b border-border px-4 py-3">
        <span className="inline-block h-2 w-2 rounded-full bg-primary" />
        <span className="font-mono-display text-xs uppercase tracking-[0.2em] text-primary glow-text">
          System Log
        </span>
        <span className="ml-auto text-xs text-muted-foreground">{logs.length} entries</span>
      </div>

      {/* Log entries */}
      <div className="flex-1 overflow-y-auto p-3 scrollbar-thin">
        {logs.length === 0 && (
          <div className="flex h-full items-center justify-center">
            <p className="text-xs text-muted-foreground font-mono-display">
              Aguardando detecção...
            </p>
          </div>
        )}
        {logs.map((log) => (
          <div
            key={log.id}
            className="mb-2 animate-slide-up rounded-sm border border-border bg-secondary/50 px-3 py-2"
          >
            <div className="flex items-center gap-2">
              <span
                className={`font-mono-display text-[10px] font-bold ${typeStyles[log.type]}`}
              >
                [{typeLabels[log.type]}]
              </span>
              <span className="text-[10px] text-muted-foreground">
                {log.timestamp.toLocaleTimeString("pt-BR")}
              </span>
            </div>
            <p className={`mt-1 text-sm ${typeStyles[log.type]}`}>{log.message}</p>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
    </div>
  );
};

export default LogPanel;
