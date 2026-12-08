import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { getSession, updateSession, type TestResults } from "@/lib/session";
import { getScannableDisease } from "@shared/diseases";
import { getCassetteKitProfile } from "@shared/cassette-kits";

const baseSteps = [
  "Uploading image...",
  "Identifying every labeled window...",
  "Checking control and test bands...",
  "Reading all test windows with AI vision...",
  "Validating each result...",
  "Preparing one cassette report...",
];

export default function Processing() {
  const [, setLocation] = useLocation();
  const [currentStep, setCurrentStep] = useState(0);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [steps] = useState<string[]>(baseSteps);

  useEffect(() => {
    const session = getSession();
    const kitProfile = getCassetteKitProfile(session.selectedKitId);
    if (!session.scanComplete || !session.scanImage || !kitProfile ||
        session.verifiedKitCode !== kitProfile.kitCode) {
      setLocation('/scan');
      return;
    }
    let cancelled = false;

    // Drive the visual progress while the real request runs.
    const stepTimer = setInterval(() => {
      setCurrentStep((prev) => Math.min(prev + 1, steps.length - 1));
    }, 900);
    const progressTimer = setInterval(() => {
      // Ease towards 90% while waiting; the response finishes the bar.
      setProgress((prev) => (prev >= 90 ? 90 : prev + 2));
    }, 120);

    const finish = () => {
      clearInterval(stepTimer);
      clearInterval(progressTimer);
    };

    (async () => {
      try {
        const resp = await fetch('/api/analyze-cassette', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            image: session.scanImage,
            bandEvidence: session.scanBandEvidence,
            kitProfileId: kitProfile.id,
          }),
        });

        const data = await resp.json().catch(() => ({}));
        if (cancelled) return;

        if (!resp.ok) {
          finish();
          if (data?.message === 'not_a_cassette') {
            setError("We couldn't recognise a test cassette in that photo. Please retake the photo of your test device.");
          } else if (data?.message === 'missing_kit_code') {
            setError("The required NovaCheck kit QR was not found. Retake the photo with the printed code visible.");
          } else if (data?.message === 'kit_mismatch') {
            setError("The cassette does not match the kit selected. Choose the correct kit and retake the photo.");
          } else if (data?.message === 'no_test_lines') {
            setError("We couldn't identify any supported test windows on that cassette. Please retake a clear photo showing all labels.");
          } else if (data?.message === 'invalid_control') {
            setError("The cassette control bands could not be confirmed in every test window. The result was not accepted. Please retake a close, well-lit photo with all windows visible.");
          } else if (data?.message === 'low_confidence' || data?.message === 'unreadable') {
            setError("The photo wasn't clear enough to read reliably. Please retake it in good light, holding the camera steady and close to the cassette.");
          } else if (resp.status === 429) {
            setError("Too many attempts in a short time. Please wait a minute and try again.");
          } else if (resp.status === 413) {
            setError("That image was too large. Please retake the photo and try again.");
          } else if (resp.status === 503) {
            setError("The AI reading service isn't available right now. Please try again shortly.");
          } else {
            setError("Something went wrong while reading your test. Please try again.");
          }
          return;
        }

        /*
         * A successful response is still not usable unless every detected
         * window has an explicit result. In particular, do not turn a missing
         * result into "negative": an incomplete response must be shown as an
         * error rather than presented as reassuring.
         */
        const isRecord = (value: unknown): value is Record<string, unknown> =>
          typeof value === 'object' && value !== null && !Array.isArray(value);
        const isResultValue = (value: unknown): value is TestResults['results'][string] =>
          value === 'positive' || value === 'negative' || value === 'invalid';

        if (!isRecord(data) || data.isCassette !== true ||
          data.kitProfileId !== kitProfile.id ||
          data.kitCode !== kitProfile.kitCode ||
          (data.controlLine !== 'valid' && data.controlLine !== 'invalid') ||
          !Array.isArray(data.detected) ||
          !data.detected.every((key: unknown) => typeof key === 'string' && Boolean(getScannableDisease(key))) ||
          !isRecord(data.results) ||
          !isRecord(data.collectionProofs)) {
          finish();
          setError("The reading service returned an incomplete cassette report. We could not safely interpret this scan. Please retake the photo.");
          return;
        }

        const detected = data.detected as string[];
        const expectedTargets = new Set<string>(kitProfile.diseaseKeys);
        const collectionProofs = data.collectionProofs as Record<string, unknown>;
        const detectedSet = new Set(detected);
        const resultKeys = Object.keys(data.results);
        const proofKeys = Object.keys(collectionProofs);
        if (detected.length !== expectedTargets.size ||
            Array.from(expectedTargets).some((key) => !detectedSet.has(key)) ||
            detectedSet.size !== detected.length ||
            resultKeys.length !== detected.length ||
            proofKeys.length !== detected.length ||
            detected.some((key) => !Object.prototype.hasOwnProperty.call(data.results, key) ||
              !Object.prototype.hasOwnProperty.call(collectionProofs, key) ||
              typeof collectionProofs[key] !== 'string')) {
          finish();
          setError("The cassette report does not contain exactly the tests expected for this kit. Check the selected kit and retake the photo.");
          return;
        }
        const results: TestResults['results'] = {};
        for (const key of detected) {
          const value = data.results[key];
          if (!isResultValue(value)) {
            finish();
            setError("The reading service returned an invalid result value. Please retake the full cassette.");
            return;
          }
          results[key] = value;
        }

        // One invalid zone invalidates the cassette-level safety gate, while
        // preserving valid observations for the other windows in the report.
        const controlLine: TestResults['controlLine'] =
          data.controlLine === 'invalid' || Object.values(results).some((value) => value === 'invalid')
            ? 'invalid'
            : 'valid';

        const testResults: TestResults = {
          controlLine,
          kitProfileId: kitProfile.id,
          kitCode: kitProfile.kitCode,
          panelName: typeof data.panelName === 'string' ? data.panelName : undefined,
          cassetteType: data.cassetteType === 'single' ? 'single' : 'multiplex',
          windowCount: typeof data.windowCount === 'number' ? data.windowCount : detected.length,
          abbreviationCount: typeof data.abbreviationCount === 'number' ? data.abbreviationCount : detected.length,
          lineCount: typeof data.lineCount === 'number' ? data.lineCount : undefined,
          printedAbbreviations: Array.isArray(data.printedAbbreviations)
            ? data.printedAbbreviations.filter((v: unknown): v is string => typeof v === 'string')
            : undefined,
          confidence: typeof data.confidence === 'number' ? data.confidence : undefined,
          detected,
          results,
          notes: typeof data.notes === 'string' ? data.notes : undefined,
        };

        const diseaseScanResults: Record<string, TestResults> = {};
        for (const key of detected) {
          const disease = getScannableDisease(key)!;
          diseaseScanResults[key] = {
            controlLine: results[key] === 'invalid' ? 'invalid' : 'valid',
            kitProfileId: kitProfile.id,
            kitCode: kitProfile.kitCode,
            panelName: testResults.panelName,
            cassetteType: 'single',
            windowCount: 1,
            abbreviationCount: 1,
            printedAbbreviations: [disease.abbreviation],
            confidence: testResults.confidence,
            detected: [key],
            results: { [key]: results[key] },
            notes: testResults.notes,
            collectionProof: collectionProofs[key] as string,
          };
        }

        updateSession({
          selectedDiseaseKeys: detected,
          currentDiseaseIndex: 0,
          diseaseScanResults,
          testResults,
          scanComplete: false,
          scanImage: undefined,
          scanBandEvidence: undefined,
        });
        setProgress(100);
        finish();
        // An invalid-control kit is a recognised kit with an unusable result.
        // Show it directly so the patient is not asked for safety information
        // or accidentally guided toward treatment.
        setTimeout(() => {
          if (!cancelled) setLocation('/scan-confirmation');
        }, 500);
      } catch (e) {
        if (cancelled) return;
        finish();
        setError("We couldn't reach the reading service. Please check your connection and try again.");
      }
    })();

    return () => {
      cancelled = true;
      finish();
    };
  }, []);

  const clampedProgress = Math.min(progress, 100);

  if (error) {
    return (
      <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-center p-8 text-center">
        <div className="w-full max-w-sm">
          <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-red-900/40 border border-red-700 flex items-center justify-center text-3xl">⚠️</div>
          <h1 className="text-white text-xl font-bold mb-2">Could not read the test</h1>
          <p className="text-gray-400 text-sm mb-8">{error}</p>
          <button
            onClick={() => setLocation('/scan')}
            className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-4 rounded-2xl text-base"
          >
            Retake photo
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-center p-8 text-center">
      <div className="w-full max-w-sm">
        <div className="relative w-28 h-28 mx-auto mb-8">
          <svg className="w-28 h-28 -rotate-90" viewBox="0 0 112 112">
            <circle cx="56" cy="56" r="48" stroke="#1f2937" strokeWidth="8" fill="none" />
            <circle
              cx="56" cy="56" r="48"
              stroke="#3b82f6"
              strokeWidth="8"
              fill="none"
              strokeLinecap="round"
              strokeDasharray={`${2 * Math.PI * 48}`}
              strokeDashoffset={`${2 * Math.PI * 48 * (1 - clampedProgress / 100)}`}
              style={{ transition: 'stroke-dashoffset 0.1s linear' }}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-white text-xl font-bold">{Math.round(clampedProgress)}%</span>
          </div>
        </div>

        <div className="mb-2">
          <span className="inline-block bg-blue-900/60 text-blue-300 text-xs font-semibold px-3 py-1 rounded-full mb-3 border border-blue-700">
            🔬 AI Computer Vision
          </span>
        </div>

        <h1 className="text-white text-xl font-bold mb-2">
          Analyzing every window on your cassette...
        </h1>
        <p className="text-gray-400 text-sm mb-8">Please do not close the app. (Takes 5–15 seconds)</p>

        <div className="bg-gray-900 rounded-2xl p-4 border border-gray-800 text-left space-y-2">
          {steps.map((s, i) => (
            <div key={i} className={`flex items-center gap-2.5 text-xs transition-all duration-300 ${i < currentStep ? 'text-green-400' : i === currentStep ? 'text-blue-300 font-semibold' : 'text-gray-600'}`}>
              <span className="flex-shrink-0 w-3.5 h-3.5">
                {i < currentStep ? '✓' : i === currentStep ? '›' : '○'}
              </span>
              {s}
            </div>
          ))}
        </div>

        <div className="mt-6 bg-yellow-900/30 border border-yellow-700/50 rounded-2xl p-3">
          <p className="text-yellow-400 text-xs">
            ⚠️ Keep your test cassette available. You may be asked to confirm results.
          </p>
        </div>
      </div>
    </div>
  );
}
