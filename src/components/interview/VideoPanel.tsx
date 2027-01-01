import { useEffect } from 'react';
import { AlertCircle, Camera, CameraOff } from 'lucide-react';
import { useWebcam } from '../../hooks/useWebcam';

interface VideoPanelProps {
  isRecording: boolean;
}

export default function VideoPanel({ isRecording }: VideoPanelProps) {
  const { videoRef, isActive, error, startCamera, stopCamera } = useWebcam();

  useEffect(() => () => stopCamera(), [stopCamera]);

  return (
    <section className="space-y-3" aria-label="Optional camera preview">
      <div
        className="relative overflow-hidden rounded-2xl"
        style={{ background: '#0d1117', border: '1px solid rgba(255,255,255,0.08)', aspectRatio: '4/3' }}
      >
        {isActive ? (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              aria-label="Your local camera preview"
              className="h-full w-full object-cover"
              style={{ transform: 'scaleX(-1)' }}
            />
            <div className="absolute left-3 top-3 rounded-full bg-black/60 px-3 py-1 text-xs text-green-300">
              Camera preview on
            </div>
            <button
              type="button"
              onClick={stopCamera}
              className="absolute bottom-3 right-3 flex items-center gap-2 rounded-lg bg-black/70 px-3 py-2 text-xs text-white"
            >
              <CameraOff size={14} /> Turn camera off
            </button>
          </>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
            {error ? (
              <>
                <AlertCircle size={22} className="text-amber-400" />
                <p className="text-sm font-medium text-gray-200">Camera unavailable</p>
                <p className="text-xs text-gray-400">{error}</p>
              </>
            ) : (
              <>
                <Camera size={24} className="text-indigo-400" />
                <p className="text-sm font-medium text-gray-200">Camera preview is optional</p>
                <p className="max-w-xs text-xs text-gray-400">
                  Your camera stays off unless you choose to enable it. Mentora does not infer emotion,
                  confidence, or eye contact from this preview.
                </p>
              </>
            )}
            <button
              type="button"
              onClick={() => void startCamera()}
              className="btn-secondary flex items-center gap-2 px-3 py-2 text-xs"
            >
              <Camera size={14} /> {error ? 'Try camera again' : 'Enable camera preview'}
            </button>
          </div>
        )}
        {isActive && isRecording && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-red-500/70" />
        )}
      </div>
      <p className="text-xs text-gray-500">
        Camera access is separate from speech recognition. No camera-based assessment is currently performed.
      </p>
    </section>
  );
}
