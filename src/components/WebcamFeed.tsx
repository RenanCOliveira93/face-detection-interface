import { useState } from "react";
import { videoFeedUrl } from "@/lib/api";
import { VideoOff } from "lucide-react";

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

  return (
    <div className="flex h-full w-full items-center justify-center" style={{ background: "#F8FAFC" }}>
      <div className="text-center">
        <VideoOff className="h-16 w-16 mx-auto mb-4" style={{ color: "#334155" }} />
        <p className="text-lg font-medium" style={{ color: "#94A3B8" }}>
          {imgError ? "Backend não acessível" : "Câmera não disponível"}
        </p>
        <p className="mt-2 text-sm" style={{ color: "#475569" }}>
          Verifique se o servidor está rodando
        </p>
      </div>
    </div>
  );
};

export default WebcamFeed;
