import { useState, useEffect, useRef, useCallback } from "react";
import { fetchStatus, fetchPresenceEvents, type BackendStatus, type PresenceEvent } from "@/lib/api";

interface UseBackendStatusOptions {
  pollInterval?: number;
  enabled?: boolean;
}

export function useBackendStatus({ pollInterval = 1500, enabled = true }: UseBackendStatusOptions = {}) {
  const [status, setStatus] = useState<BackendStatus | null>(null);
  const [events, setEvents] = useState<PresenceEvent[]>([]);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const prevStatusRef = useRef<string | null>(null);

  const poll = useCallback(async () => {
    if (!enabled) return;
    try {
      const [statusData, eventsData] = await Promise.all([
        fetchStatus(),
        fetchPresenceEvents(),
      ]);
      setStatus(statusData);
      setEvents(eventsData.events);
      setConnected(true);
      setError(null);
    } catch (err) {
      setConnected(false);
      setError("Backend desconectado");
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    poll();
    const interval = setInterval(poll, pollInterval);
    return () => clearInterval(interval);
  }, [poll, pollInterval, enabled]);

  return { status, events, connected, error };
}
