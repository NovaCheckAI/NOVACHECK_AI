import { useEffect, useRef, useState, type RefObject } from "react";
import { detectScanBox, framesAreStable } from "@/lib/scan-box";
import { encodeScanImage, type PreparedScanImage } from "@/lib/scan-image";

export function useAutoScan(videoRef: RefObject<HTMLVideoElement>, enabled: boolean, paused: boolean, onCapture: (image: PreparedScanImage) => void) {
  const [attempt, setAttempt] = useState(0);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [status, setStatus] = useState("Starting camera…");
  const [progress, setProgress] = useState(0);
  const streamRef = useRef<MediaStream | null>(null);
  const callback = useRef(onCapture);
  callback.current = onCapture;
  const pauseRef = useRef(paused);
  pauseRef.current = paused;

  useEffect(() => {
    if (!enabled) {
      setCameraActive(false);
      setProgress(0);
      setStatus("Camera paused");
      return;
    }
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let canvas: HTMLCanvasElement | undefined;
    let previous: Float32Array | undefined;
    let steady = 0;
    let lastFrameTime = -1;
    let localStream: MediaStream | undefined;
    const reset = () => { previous = undefined; steady = 0; setProgress(0); };
    const stop = () => {
      localStream?.getTracks().forEach((track) => track.stop());
      if (streamRef.current === localStream) streamRef.current = null;
    };
    const scan = async () => {
      if (cancelled) return;
      const video = videoRef.current;
      try {
        if (document.hidden || pauseRef.current || !video || video.readyState < 2 || !video.videoWidth || !video.videoHeight) {
          reset();
        } else if (video.currentTime !== lastFrameTime) {
          lastFrameTime = video.currentTime;
          canvas ??= document.createElement("canvas");
          const scale = 320 / Math.max(video.videoWidth, video.videoHeight);
          canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
          canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
          const ctx = canvas.getContext("2d", { willReadFrequently: true });
          if (!ctx) throw new Error("Camera scanning is unavailable in this browser.");
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const candidate = detectScanBox(ctx.getImageData(0, 0, canvas.width, canvas.height));
          if (candidate.found) {
            steady = previous && framesAreStable(previous, candidate.signature) ? steady + 1 : 1;
            previous = candidate.signature;
            setProgress(Math.min(100, Math.round(steady / 6 * 100)));
            setStatus("Box found — hold steady");
            if (steady >= 6) {
              setStatus("Capturing automatically…");
              const image = await encodeScanImage(video, video.videoWidth, video.videoHeight);
              if (cancelled) return;
              if (document.hidden || pauseRef.current) {
                reset();
                timer = setTimeout(scan, 250);
                return;
              }
              stop();
              setCameraActive(false);
              callback.current(image);
              return;
            }
          } else {
            reset();
            setStatus(candidate.reason);
          }
        } else {
          // A frozen camera feed must not satisfy the stability requirement.
          reset();
        }
      } catch (error) {
        if (cancelled) return;
        reset();
        // Encoding failures can be persistent on memory-constrained phones.
        // Stop instead of repeatedly allocating a capture canvas.
        stop();
        setCameraActive(false);
        setCameraError(error instanceof Error ? error.message : "Camera capture failed. Please retry or upload a photo.");
        return;
      }
      if (!cancelled) timer = setTimeout(scan, 250);
    };
    setCameraError(null);
    setCameraActive(false);
    setStatus("Starting camera…");
    setProgress(0);
    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("Camera access is unavailable. Please upload an image instead.");
        localStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } },
          audio: false,
        });
        if (cancelled) { stop(); return; }
        streamRef.current = localStream;
        setCameraActive(true);
        timer = setTimeout(scan, 250);
      } catch (error) {
        if (!cancelled) setCameraError(error instanceof Error ? error.message : "Camera access failed.");
      }
    })();
    return () => {
      cancelled = true;
      clearTimeout(timer);
      stop();
      if (canvas) { canvas.width = 0; canvas.height = 0; }
    };
  }, [enabled, attempt, videoRef]);

  // The video is mounted only after camera access succeeds.
  useEffect(() => {
    const video = videoRef.current;
    if (!cameraActive || !video || !streamRef.current) return;
    video.srcObject = streamRef.current;
    let cancelled = false;
    video.play().catch(() => {
      if (cancelled) return;
      streamRef.current?.getTracks().forEach((track) => track.stop());
      setCameraError("Could not start the camera preview. Tap Retry camera.");
      setCameraActive(false);
    });
    return () => { cancelled = true; video.srcObject = null; };
  }, [cameraActive, videoRef]);

  return { cameraActive, cameraError, status, progress, startCamera: () => setAttempt((value) => value + 1) };
}