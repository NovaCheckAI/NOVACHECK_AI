import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { CheckCircle2, ChevronRight, RotateCcw, ShieldCheck } from "lucide-react";
import { getSession, updateSession, type TestResults, type TestSession } from "@/lib/session";
import { getDisease, normaliseDiseaseKey } from "@shared/diseases";
import { getCassetteKitProfile } from "@shared/cassette-kits";

const resultStyles = {
  positive: "bg-red-50 text-red-800 border-red-200",
  negative: "bg-emerald-50 text-emerald-800 border-emerald-200",
  invalid: "bg-amber-50 text-amber-800 border-amber-200",
};

export default function ScanConfirmation() {
  const [, setLocation] = useLocation();
  const [session, setSession] = useState<TestSession>(() => getSession());
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    const current = getSession();
    setSession(current);
    if (!current.testResults) setLocation("/scan");
  }, [setLocation]);

  const results = session.testResults;
  if (!results) return null;
  const selectedKit = getCassetteKitProfile(results.kitProfileId ?? session.selectedKitId);

  const printedLabelByKey = new Map<string, string>();
  for (const printedLabel of results.printedAbbreviations ?? []) {
    const key = normaliseDiseaseKey(printedLabel);
    if (key && results.detected.includes(key) && !printedLabelByKey.has(key)) {
      printedLabelByKey.set(key, printedLabel);
    }
  }
  const testLines = results.detected.map((key) => ({
    key,
    label: getDisease(key)?.label ?? key,
    printedLabel: printedLabelByKey.get(key),
    status: results.results[key] ?? "invalid",
  }));
  const unassessedLabels = (results.printedAbbreviations ?? []).filter((label) => {
    const key = normaliseDiseaseKey(label);
    return !key || !results.detected.includes(key);
  });
  const positiveCount = testLines.filter((line) => line.status === "positive").length;
  const negativeCount = testLines.filter((line) => line.status === "negative").length;
  const invalidCount = testLines.filter((line) => line.status === "invalid").length;

  const continueToReport = async () => {
    if (!session.backendSaved) {
      if (!session.dataCollectionId || !session.identity || !session.diseaseScanResults) {
        setSaveError("The completed cassette report is incomplete. Please return to the scan and try again.");
        return;
      }
      setSaving(true);
      setSaveError(null);
      try {
        const response = await fetch("/api/patient-scan-sessions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: session.dataCollectionId,
            identity: session.identity,
            clinicalContext: {
              treatmentStatus: session.treatmentStatus,
              stillHasSymptoms: session.stillHasSymptoms,
              lastDoseDate: session.lastDoseDate,
              scenario: session.scenario,
            },
            selectedDiseaseKeys: results.detected,
            diseaseScanResults: session.diseaseScanResults,
            combinedResult: results,
          }),
        });
        if (!response.ok) throw new Error("save_failed");
        const saved = await response.json();
        if (typeof saved.updateToken !== "string") throw new Error("missing_update_token");
        updateSession({ backendSaved: true, dataCollectionUpdateToken: saved.updateToken });
      } catch {
        setSaveError("We could not securely save your cassette report. Check your connection and try again.");
        return;
      } finally {
        setSaving(false);
      }
    }

    setLocation(results.controlLine === "invalid" ? "/results" : "/safety-check");
  };

  const retake = () => {
    if (saving || session.backendSaved) return;
    updateSession({
      selectedDiseaseKeys: [],
      currentDiseaseIndex: 0,
      diseaseScanResults: {},
      testResults: undefined,
      scanComplete: false,
      scanImage: undefined,
      scanBandEvidence: undefined,
    });
    setLocation("/scan");
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="gradient-nova text-white p-5">
        <p className="text-blue-100 text-xs font-semibold uppercase tracking-wide">One cassette · one scan</p>
        <h1 className="text-xl font-bold mt-1">Cassette report ready</h1>
      </header>

      <main className="flex-1 p-5 flex flex-col">
        <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mt-5 mb-4">
          <CheckCircle2 className="w-9 h-9 text-emerald-600" />
        </div>
        <h2 className="text-center text-xl font-bold text-slate-900">All recognized windows are together</h2>
        <p className="text-center text-sm text-slate-500 mt-2 mb-6">
          Review the preliminary results from this cassette before continuing.
        </p>

        <section className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <p className="text-xs uppercase tracking-wide font-semibold text-slate-500">Panel</p>
              <p className="font-bold text-slate-900 mt-1">{selectedKit?.name ?? results.panelName ?? "Rapid test cassette"}</p>
              {(results.kitCode || selectedKit?.kitCode) && (
                <p className="mt-1 font-mono text-xs text-slate-500">Kit code: {results.kitCode || selectedKit?.kitCode}</p>
              )}
            </div>
            <span className="rounded-full bg-blue-50 text-blue-800 px-3 py-1 text-xs font-bold">
              {results.windowCount ?? testLines.length} window{(results.windowCount ?? testLines.length) === 1 ? "" : "s"}
            </span>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <p className="text-xs uppercase tracking-wide font-semibold text-slate-500">Cassette control</p>
            <div className={`mt-2 border rounded-xl px-3 py-2 font-bold capitalize ${
              results.controlLine === "valid" ? resultStyles.negative : resultStyles.invalid
            }`}>
              {results.controlLine}
            </div>
          </div>

          <div className="border-t border-slate-100 mt-4 pt-4">
            <p className="text-xs uppercase tracking-wide font-semibold text-slate-500 mb-2">Detected test results</p>
            <div className="space-y-2">
              {testLines.map(({ key, label, printedLabel, status }) => (
                <div key={key} className={`border rounded-xl px-3 py-2.5 flex items-center justify-between gap-3 font-semibold ${resultStyles[status]}`}>
                  <span className="flex flex-col">
                    <span>{label}</span>
                    {printedLabel && <span className="text-[11px] font-medium opacity-75">Cassette text: {printedLabel}</span>}
                  </span>
                  <span className="uppercase text-xs">{status}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-100 mt-4 pt-4">
            <p className="text-sm text-slate-700">
              {invalidCount > 0
                ? `${invalidCount} result${invalidCount === 1 ? "" : "s"} could not be confirmed.`
                : `${positiveCount} positive and ${negativeCount} negative result${testLines.length === 1 ? "" : "s"} in this report.`}
            </p>
          </div>
        </section>

        {unassessedLabels.length > 0 && (
          <div className="mt-4 bg-amber-50 border border-amber-200 rounded-2xl p-4">
            <p className="text-sm font-semibold text-amber-900">Some cassette labels were not interpreted</p>
            <p className="text-xs text-amber-800 mt-1">
              These windows are not reported as negative: {unassessedLabels.join(", ")}.
            </p>
          </div>
        )}

        <div className="mt-4 bg-blue-50 border border-blue-200 rounded-2xl p-4 flex gap-3">
          <ShieldCheck className="w-5 h-5 text-blue-700 flex-shrink-0" />
          <p className="text-xs text-blue-900 leading-relaxed">
            This is an AI-assisted preliminary reading and does not replace clinician verification.
          </p>
        </div>

        <div className="mt-auto pt-8 space-y-3">
          {saveError && (
            <p role="alert" className="rounded-xl bg-red-50 border border-red-200 p-3 text-sm text-red-700">
              {saveError}
            </p>
          )}
          <button
            onClick={continueToReport}
            disabled={saving}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-2"
          >
            {saving ? "Saving report…" : "Continue to one report"}
            <ChevronRight className="w-5 h-5" />
          </button>
          <button
            onClick={retake}
            disabled={saving || session.backendSaved}
            className="w-full text-slate-600 disabled:text-slate-300 font-semibold py-3 flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            Retake the full cassette
          </button>
        </div>
      </main>
    </div>
  );
}