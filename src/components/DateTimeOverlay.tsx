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
      <div className="rounded-sm bg-background/70 px-4 py-2 backdrop-blur-sm monitor-border">
        <div className="font-mono-display text-3xl tracking-wider text-primary glow-text">
          {time}
        </div>
        <div className="mt-1 text-xs uppercase tracking-widest text-muted-foreground">
          {date}
        </div>
      </div>
      <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
        <span className="inline-block h-2 w-2 rounded-full bg-primary animate-pulse" />
        <span className="font-mono-display uppercase tracking-widest">REC</span>
      </div>
    </div>
  );
};

export default DateTimeOverlay;
