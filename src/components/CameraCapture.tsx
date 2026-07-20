import React, { useRef, useState, useEffect } from "react";
import { Camera, RefreshCw, X, Shield, Clock, CircleDot } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface CameraCaptureProps {
  onCapture: (dataUrl: string, fileName: string) => void;
  onClose: () => void;
}

export default function CameraCapture({ onCapture, onClose }: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("environment");
  const [countdown, setCountdown] = useState<number | null>(null);
  const [timerDuration, setTimerDuration] = useState<number>(0); // 0 means instant

  // Request camera stream
  const startCamera = async (mode: "user" | "environment") => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
    }
    setError(null);

    try {
      const constraints: MediaStreamConstraints = {
        video: {
          facingMode: mode,
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      };
      const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err: any) {
      console.error("Camera access failed:", err);
      // Fallback to any camera if environment facing fails
      if (mode === "environment") {
        startCamera("user");
      } else {
        setError(
          "Could not access camera. Please check permissions in your browser or select another upload method."
        );
      }
    }
  };

  useEffect(() => {
    startCamera(facingMode);
    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [facingMode]);

  const toggleCamera = () => {
    setFacingMode((prev) => (prev === "user" ? "environment" : "user"));
  };

  // Capture frame
  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext("2d");

    if (context) {
      // Use video's natural dimensions to get full resolution
      canvas.width = video.videoWidth || 1280;
      canvas.height = video.videoHeight || 720;

      // If we are using the front camera, flip the image horizontally for natural mirroring
      if (facingMode === "user") {
        context.translate(canvas.width, 0);
        context.scale(-1, 1);
      }

      context.drawImage(video, 0, 0, canvas.width, canvas.height);

      // Revert transform
      if (facingMode === "user") {
        context.setTransform(1, 0, 0, 1, 0, 0);
      }

      const dataUrl = canvas.toDataURL("image/png");
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
      onCapture(dataUrl, `camera_capture_${timestamp}.png`);
      onClose();
    }
  };

  // Start capture with timer
  const handleCaptureClick = () => {
    if (timerDuration > 0) {
      setCountdown(timerDuration);
    } else {
      capturePhoto();
    }
  };

  // Handle countdown tick
  useEffect(() => {
    if (countdown === null) return;

    if (countdown === 0) {
      setCountdown(null);
      capturePhoto();
      return;
    }

    const timer = setTimeout(() => {
      setCountdown((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);

    return () => clearTimeout(timer);
  }, [countdown]);

  return (
    <div id="camera_modal_root" className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center z-50 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div id="camera_modal_header" className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950">
          <div className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-indigo-400" />
            <h3 className="font-semibold text-slate-100">Live OCR Document Camera</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Camera Stage */}
        <div id="camera_stage_container" className="relative flex-1 bg-slate-950 flex items-center justify-center min-h-[400px]">
          {error ? (
            <div className="text-center p-6 max-w-md">
              <Shield className="w-12 h-12 text-rose-500 mx-auto mb-3" />
              <p className="text-rose-400 font-medium mb-1">Camera Permission Required</p>
              <p className="text-slate-400 text-sm">{error}</p>
            </div>
          ) : (
            <>
              {/* Video Stream */}
              <video
                ref={videoRef}
                autoPlay
                playsInline
                className={`w-full h-full max-h-[60vh] object-contain ${
                  facingMode === "user" ? "scale-x-[-1]" : ""
                }`}
              />

              {/* Bounding box guide */}
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                <div className="w-[85%] h-[80%] border-2 border-dashed border-indigo-400/60 rounded-lg flex items-center justify-center">
                  <div className="text-xs text-indigo-300 bg-slate-950/80 px-2.5 py-1 rounded border border-indigo-500/30">
                    Align Handwritten Document within Grid
                  </div>
                </div>
              </div>

              {/* Countdown overlay */}
              <AnimatePresence>
                {countdown !== null && (
                  <motion.div
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 1.5, opacity: 0 }}
                    className="absolute inset-0 flex items-center justify-center bg-slate-950/50"
                  >
                    <div className="w-24 h-24 rounded-full bg-indigo-600 text-white flex items-center justify-center text-4xl font-extrabold shadow-lg shadow-indigo-500/50">
                      {countdown}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </>
          )}
        </div>

        {/* Hidden Canvas */}
        <canvas ref={canvasRef} className="hidden" />

        {/* Camera Controls */}
        <div id="camera_controls" className="p-4 bg-slate-950 border-t border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Timer select */}
          <div className="flex items-center gap-3 text-sm">
            <Clock className="w-4 h-4 text-slate-400" />
            <span className="text-slate-300">Countdown:</span>
            <div className="flex bg-slate-800 rounded-lg p-0.5 border border-slate-700">
              {[0, 3, 5, 10].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setTimerDuration(sec)}
                  className={`px-3 py-1 rounded-md transition text-xs font-medium ${
                    timerDuration === sec
                      ? "bg-indigo-600 text-white shadow"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {sec === 0 ? "Off" : `${sec}s`}
                </button>
              ))}
            </div>
          </div>

          {/* Trigger button */}
          <button
            onClick={handleCaptureClick}
            disabled={!!error || countdown !== null}
            className="w-16 h-16 rounded-full bg-red-600 hover:bg-red-500 disabled:bg-slate-800 text-white flex items-center justify-center shadow-lg transition active:scale-95 group focus:outline-none focus:ring-4 focus:ring-red-900"
          >
            <div className="w-12 h-12 rounded-full border-2 border-slate-950 group-hover:scale-95 transition flex items-center justify-center">
              <CircleDot className="w-6 h-6 animate-pulse" />
            </div>
          </button>

          {/* Camera switcher */}
          <button
            onClick={toggleCamera}
            disabled={!!error}
            className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 rounded-lg border border-slate-700 transition"
          >
            <RefreshCw className="w-4 h-4" />
            <span className="text-xs font-medium">Switch Camera</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}
