import { useRef, useEffect, useState } from "react";

interface WebcamFeedProps {
  onStreamReady?: (stream: MediaStream) => void;
}

const WebcamFeed = ({ onStreamReady }: WebcamFeedProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;

    const startCamera = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: 1280, height: 720 },
          audio: false,
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        onStreamReady?.(stream);
      } catch (err) {
        setError("Câmera não disponível. Verifique as permissões.");
        console.error("Webcam error:", err);
      }
    };

    startCamera();

    return () => {
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [onStreamReady]);

  if (error) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-background">
        <div className="text-center">
          <div className="mb-4 text-6xl">📷</div>
          <p className="font-mono-display text-lg text-destructive glow-text">{error}</p>
          <p className="mt-2 text-sm text-muted-foreground">
            Permita o acesso à câmera para continuar
          </p>
        </div>
      </div>
    );
  }

  return (
    <video
      ref={videoRef}
      autoPlay
      playsInline
      muted
      className="h-full w-full object-cover"
    />
  );
};

export default WebcamFeed;
