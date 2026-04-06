import { useState, useEffect } from "react";

const DateTimeOverlay = () => {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const date = now.toLocaleDateString("pt-BR", {
    weekday: "short",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  const time = now.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  return (
    <div className="absolute left-4 top-4 z-20 select-none">
      <div
        className="rounded-lg px-4 py-3 backdrop-blur-md"
        style={{ background: "rgba(255,255,255,0.85)", border: "1px solid #E2E8F0" }}
      >
        <div className="text-3xl font-semibold tracking-wide" style={{ color: "#1E293B", fontFamily: "'JetBrains Mono', monospace" }}>
          {time}
        </div>
        <div className="mt-1 text-xs uppercase tracking-widest" style={{ color: "#64748B" }}>
          {date}
        </div>
      </div>
      <div className="mt-2 flex items-center gap-2 ml-1">
        <span className="inline-block h-2 w-2 rounded-full animate-pulse" style={{ background: "#EF4444" }} />
        <span className="text-[11px] font-medium uppercase tracking-widest" style={{ color: "#EF4444" }}>REC</span>
      </div>
    </div>
  );
};

export default DateTimeOverlay;
