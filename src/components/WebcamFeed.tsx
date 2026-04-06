import { useState } from "react";
import { videoFeedUrl } from "@/lib/api";

interface WebcamFeedProps {
  useBackend?: boolean;
}

const WebcamFeed = ({ useBackend = true }: WebcamFeedProps) => {
  const [imgError, setImgError] = useState(false);

  if (useBackend && !imgError) {
    return (
      <img
        src={videoFeedUrl()}
        alt="Video feed do backend"
        className="h-full w-full object-cover"
        onError={() => setImgError(true)}
      />
    );
  }

  // Fallback: mostrar mensagem se o backend não estiver acessível
  return (
    <div className="flex h-full w-full items-center justify-center bg-background">
      <div className="text-center">
        <div className="mb-4 text-6xl">📷</div>
        <p className="font-mono-display text-lg text-destructive glow-text">
          {imgError ? "Backend não acessível" : "Câmera não disponível"}
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Verifique se o servidor Flask está rodando em localhost:5000
        </p>
      </div>
    </div>
  );
};

export default WebcamFeed;
