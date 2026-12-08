import { useState, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import { ArrowLeft, Camera, Upload, ZapOff, CheckCircle, AlertTriangle, RefreshCw } from "lucide-react";
import { updateSession, getSession } from "@/lib/session";
import { useAutoScan } from "@/hooks/use-auto-scan";
import { encodeScanImage } from "@/lib/scan-image";
import { getCassetteKitProfile, getCassetteKitProfileByCode } from "@shared/cassette-kits";
import { readKitCodeFromImage } from "@/lib/kit-qr";
import vaginalKitPhoto from "@assets/CA-GV-TV_cassette_1795358666549.jpeg";
import urethralKitPhoto from "@assets/CHl-Gon_Cassette_1795358666550.jpeg";
import bloodKitPhoto from "@assets/HIV-Syphillis_Panel-HBSAg-HCV_Cassette_1795358666551.jpeg";

const kitPhotos = {
  "vaginal-ca-tv-gv": vaginalKitPhoto,
  "urethral-chlamydia-gonorrhea": urethralKitPhoto,
  "blood-hbsag-hcv-hiv-syphilis": bloodKitPhoto,
} as const;

export default function Scan() {
  const [, setLocation] = useLocation();
  const initialSession = getSession();
  const kitProfile = getCassetteKitProfile(initialSession.selectedKitId);
  const cassetteBodyAspect = kitProfile?.id === "urethral-chlamydia-gonorrhea"
    ? 0.36
    : kitProfile?.id === "blood-hbsag-hcv-hiv-syphilis"
      ? 0.85
      : 0.73;
  const videoRef = useRef<HTMLVideoElement>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [capturedBandEvidence, setCapturedBandEvidence] = useState<Awaited<ReturnType<typeof encodeScanImage>>["bandEvidence"] | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [showExample, setShowExample] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [scanEnabled, setScanEnabled] = useState(() => Boolean(initialSession.consented));
  const mounted = useRef(true);
  const restartCameraRef = useRef<() => void>(() => {});

  const validateKitCode = async (dataUrl: string) => {
    const code = await readKitCodeFromImage(dataUrl);
    if (!code) throw new Error("Required NovaCheck QR not found. Keep the printed kit code inside the photo.");
    const scannedProfile = getCassetteKitProfileByCode(code);
    if (!scannedProfile) throw new Error("This QR code is not registered to a supported NovaCheck kit.");
    if (kitProfile && scannedProfile.id !== kitProfile.id) {
      throw new Error("This QR code belongs to a different kit. Select the matching kit before scanning.");
    }
    return { code, profile: scannedProfile };
  };

  const handleAutoCapture = async (image: Awaited<ReturnType<typeof encodeScanImage>>) => {
    setScanEnabled(false);
    setValidationError(null);
    try {
      const { code: kitCode, profile } = await validateKitCode(image.dataUrl);
      updateSession({
        selectedKitId: profile.id,
        verifiedKitCode: kitCode,
        scanComplete: true,
        scanImage: image.dataUrl,
        scanBandEvidence: image.bandEvidence,
        testResults: undefined,
      });
      setLocation("/processing");
    } catch (error) {
      setValidationError(error instanceof Error ? error.message : "The cassette QR could not be verified.");
      setScanEnabled(true);
      restartCameraRef.current();
    }
  };

  const { cameraActive, cameraError, status, progress, startCamera } = useAutoScan(
    videoRef, scanEnabled && !capturedImage && !uploading, showExample,
    (image) => { void handleAutoCapture(image); },
  );
  restartCameraRef.current = startCamera;

  useEffect(() => {
    mounted.current = true;
    const session = getSession();
    if (!session.consented) {
      setLocation('/consent');
      return;
    }
    if (!session.dataCollectionId) {
      setLocation('/disease-selection');
      return;
    }
    return () => { mounted.current = false; };
  }, []);

  const loadImage = async (url: string) => {
    setUploading(true);
    setValidationError(null);
    try {
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('This image could not be opened. Try a JPEG or PNG photo.'));
        img.src = url;
      });
      const image = await encodeScanImage(img, img.naturalWidth, img.naturalHeight);
      if (!mounted.current) return;
      const { code: kitCode, profile } = await validateKitCode(image.dataUrl);
      setCapturedImage(image.dataUrl);
      setCapturedBandEvidence(image.bandEvidence);
      updateSession({ selectedKitId: profile.id, verifiedKitCode: kitCode });
      setShowExample(false);
    } catch (error) {
      if (mounted.current) setValidationError(error instanceof Error ? error.message : 'Could not open the image.');
    } finally {
      if (mounted.current) setUploading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    if (file.size > 10 * 1024 * 1024) { setValidationError("File too large (max 10MB)."); return; }
    const url = URL.createObjectURL(file);
    try { await loadImage(url); } finally { URL.revokeObjectURL(url); }
  };

  const handleRetake = () => {
    setCapturedImage(null);
    setCapturedBandEvidence(null);
    setValidationError(null);
    updateSession({ scanImage: undefined, scanBandEvidence: undefined, verifiedKitCode: undefined });
    setScanEnabled(true);
    startCamera();
  };

  const pauseScanner = () => {
    setScanEnabled(false);
    setValidationError(null);
  };

  const resumeScanner = () => {
    setScanEnabled(true);
    startCamera();
  };

  const handleContinue = () => {
    if (!capturedImage || validationError) return;
    const verifiedProfile = getCassetteKitProfileByCode(getSession().verifiedKitCode);
    const selectedProfile = getCassetteKitProfile(getSession().selectedKitId);
    if (!selectedProfile || verifiedProfile?.id !== selectedProfile.id) {
      setValidationError("The cassette QR has not identified a supported kit. Retake the photo with the printed code visible.");
      return;
    }
    updateSession({ scanComplete: true, scanImage: capturedImage, scanBandEvidence: capturedBandEvidence ?? undefined, testResults: undefined });
    setLocation('/processing');
  };

  return (
    <div className="min-h-screen bg-black flex flex-col">
      <div className="bg-black/80 text-white p-4 flex items-center gap-3 z-10 relative">
        <button onClick={() => setLocation('/disease-selection')} className="p-1 hover:bg-white/20 rounded-full">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1">
          <h1 className="font-bold text-base">{kitProfile ? "Scan the selected kit" : "Identify and scan the kit"}</h1>
          <p className="text-gray-400 text-xs">{kitProfile?.name ?? "The QR code selects its kit profile"}</p>
        </div>
        <button
          onClick={() => setShowExample(true)}
          className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold px-3 py-1.5 rounded-full"
        >
          {kitProfile && <img src={kitPhotos[kitProfile.id]} alt="" className="w-5 h-5 rounded object-cover" />}
          See kit
        </button>
      </div>

      {showExample && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-6" onClick={() => setShowExample(false)}>
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 text-center" onClick={e => e.stopPropagation()}>
            <h2 className="font-bold text-gray-900 text-lg mb-1">Selected kit reference</h2>
            <p className="text-gray-500 text-sm mb-4">This photo shows the kit layout and printed labels only; it is not a positive or negative result example. The printed NovaCheck kit QR must also be visible. Scan the used cassette after the package-insert reading time, or upload its original photo.</p>
            {kitProfile && <img src={kitPhotos[kitProfile.id]} alt={`${kitProfile.name} reference cassette`} className="w-full max-h-72 object-contain rounded-xl border border-gray-200 mb-4" />}
            <ul className="text-left text-sm text-gray-700 space-y-1.5 mb-5">
              <li>✓ Whole cassette visible, edges inside the frame</li>
              <li>✓ Test windows and lines facing the camera</li>
              <li>✓ Even lighting, no glare or shadows</li>
            </ul>
            <button
              onClick={() => setShowExample(false)}
              className="w-full mt-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl text-sm"
            >
              Close
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col relative">
        {validationError && !capturedImage && (
          <p role="alert" className="m-4 rounded-xl bg-red-950 p-3 text-sm text-red-200">{validationError}</p>
        )}
        {!capturedImage ? (
          <>
            {cameraActive && !cameraError ? (
              <div className="relative flex-1 min-h-[70dvh] overflow-hidden">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="absolute inset-0 w-full h-full object-contain"
                />
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div
                    className={`relative border-2 rounded-2xl ${progress > 0 ? 'border-emerald-400 bg-emerald-400/5' : 'border-white/70'} shadow-[0_0_0_9999px_rgba(0,0,0,0.28)]`}
                    style={{ width: `min(62vw, ${32 * cassetteBodyAspect}dvh, 280px)`, aspectRatio: `${cassetteBodyAspect} / 1` }}
                  >
                    <div className="absolute -top-1 -left-1 w-7 h-7 border-t-4 border-l-4 border-emerald-300 rounded-tl-xl" />
                    <div className="absolute -top-1 -right-1 w-7 h-7 border-t-4 border-r-4 border-emerald-300 rounded-tr-xl" />
                    <div className="absolute -bottom-1 -left-1 w-7 h-7 border-b-4 border-l-4 border-emerald-300 rounded-bl-xl" />
                    <div className="absolute -bottom-1 -right-1 w-7 h-7 border-b-4 border-r-4 border-emerald-300 rounded-br-xl" />
                    <span className="absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/70 px-3 py-1 text-[11px] font-semibold text-emerald-200">
                      Centre cassette here
                    </span>
                  </div>
                </div>
                <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 to-transparent p-4 text-center">
                    <p className="text-white text-sm mb-3">
                     Centre the cassette and hold steady. Capture starts automatically.
                  </p>
                   <p className="text-white/70 text-xs">For a saved cassette photo, upload the original file—not a camera photo of a laptop or phone display.</p>
                  <p role="status" aria-live="polite" className="text-emerald-200 font-semibold text-sm">{status}</p>
                  <div role="progressbar" aria-label="Steady box detection" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} className="mx-auto mt-3 h-1.5 max-w-56 rounded-full bg-white/20 overflow-hidden">
                    <div className="h-full bg-emerald-400 transition-all" style={{ width: `${progress}%` }} />
                  </div>
                  <p className="text-white/60 text-xs mt-2">Box detection guides capture only. The server checks the test.</p>
                  <button
                    type="button"
                    onClick={pauseScanner}
                    className="mt-3 rounded-full border border-white/40 px-4 py-2 text-white text-sm font-semibold hover:bg-white/10"
                  >
                    Pause scanner to upload
                  </button>
                  <label className="mt-3 inline-flex items-center gap-2 text-white/90 text-sm font-semibold cursor-pointer hover:text-white">
                    <input type="file" accept="image/*" disabled={uploading} onChange={handleFileUpload} className="hidden" />
                    <Upload className="w-4 h-4" />
                    Upload a photo instead
                  </label>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-gray-900">
                {cameraError && (
                  <div className="mb-4 bg-yellow-900/50 border border-yellow-600 rounded-2xl p-4">
                    <ZapOff className="w-8 h-8 text-yellow-400 mx-auto mb-2" />
                    <p className="text-yellow-200 text-sm">{cameraError}</p>
                    <button onClick={startCamera} className="mt-3 rounded-lg bg-white px-4 py-2 text-black font-semibold">Retry camera</button>
                  </div>
                )}
                <div className="w-20 h-20 bg-gray-800 rounded-2xl flex items-center justify-center mb-4 border-2 border-dashed border-gray-600">
                  <Upload className="w-10 h-10 text-gray-400" />
                </div>
                <p role="status" className="text-white font-semibold text-lg mb-2">
                  {uploading ? "Preparing image…" : cameraError ? "Upload Test Photo" : scanEnabled ? "Starting automatic scanner…" : "Scanner paused"}
                </p>
                <p className="text-gray-400 text-sm mb-6">
                  {scanEnabled
                    ? "Allow camera access to scan hands-free, or upload the original cassette photo. Avoid photographing an image shown on a laptop or phone screen."
                    : "The camera is off. Upload the original cassette photo or resume live scanning."}
                </p>
                {!scanEnabled && !cameraError && !uploading && (
                  <button onClick={resumeScanner} className="mb-4 rounded-xl border border-gray-500 px-5 py-3 text-white font-semibold">
                    Resume live scan
                  </button>
                )}
                <label className="bg-blue-600 text-white font-bold px-8 py-4 rounded-2xl cursor-pointer hover:bg-blue-700 transition-colors text-sm">
                  <input type="file" accept="image/*" disabled={uploading} onChange={handleFileUpload} className="hidden" />
                  <Camera className="w-4 h-4 inline mr-2" />
                  Upload Photo
                </label>
              </div>
            )}
          </>
        ) : (
          <div className="flex-1 flex flex-col bg-gray-900">
            <div className="flex-1 relative">
              <img src={capturedImage} alt="Captured test" className="w-full h-full object-contain" style={{ minHeight: '50vh' }} />

              {/* Validation overlay badges */}
              {!validationError ? (
                <div className="absolute top-4 left-4 bg-green-500 text-white text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5">
                  <CheckCircle className="w-3.5 h-3.5" />
                  Image ready for analysis
                </div>
              ) : (
                <div className="absolute top-4 left-4 bg-red-600 text-white text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Image needs attention
                </div>
              )}
            </div>

            <div className="bg-black p-5 space-y-3">
              {/* Cassette mismatch error */}
              {validationError && (
                <div className="bg-red-950 border-2 border-red-500 rounded-2xl p-4">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-red-300 font-bold text-sm mb-1">Image could not be prepared</p>
                      <p className="text-red-400 text-xs leading-relaxed mb-2">{validationError}</p>
                       <p className="text-red-500 text-xs">Retake with the full cassette inside the centred box. The scan needs a rectangular cassette body, test windows, and printed labels.</p>
                    </div>
                  </div>
                </div>
              )}

              {!validationError && (
                <div className="bg-gray-800 rounded-2xl p-4">
                   <p className="text-white text-sm text-center">Keep the cassette rectangle, test windows, and abbreviated labels clearly visible and in focus.</p>
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={handleRetake}
                  className="flex-1 bg-gray-700 text-white font-semibold py-3 rounded-2xl text-sm flex items-center justify-center gap-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  Retake
                </button>
                <button
                  onClick={handleContinue}
                  disabled={!!validationError}
                  className={`flex-1 font-bold py-3 px-6 rounded-2xl text-sm transition-all ${
                    validationError
                      ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                      : 'bg-green-500 text-white hover:bg-green-600'
                  }`}
                >
                  Use This Photo →
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
