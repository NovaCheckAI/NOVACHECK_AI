import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { ArrowLeft, AlertOctagon, FlaskConical, CheckCircle2, XCircle, AlertTriangle, RefreshCw } from "lucide-react";
import { clearSession, getSession, updateSession, type TestResults } from "@/lib/session";
import { getDisease, normaliseDiseaseKey, type Medication, type TreatmentContext } from "@shared/diseases";

interface Referral { title: string; body: string; color: 'red' | 'orange' }

interface PrescriptionOutput {
  type: 'referral-dgi' | 'referral-resistance' | 'prescription' | 'all-clear' | 'invalid';
  medications?: Medication[];
  positiveFor?: string[];
  referrals?: Referral[];
}

interface PatientReviewSummary {
  status: "pending" | "approved" | "not_required" | "unavailable";
  approvedMedications: Medication[];
  patientInstructions: string;
  approvedAt?: string;
}

function buildPrescription(
  results: TestResults,
  safety: TreatmentContext['safety'],
  scenario: string,
  redFlags: { abdominalPain: boolean; swollenJoints: boolean }
): PrescriptionOutput {
  if (
    results.controlLine === 'invalid' ||
    (results.detected ?? []).some((key) => results.results?.[key] === 'invalid' || !results.results?.[key])
  ) return { type: 'invalid' };

  const positiveKeys = (results.detected ?? []).filter((k) => results.results?.[k] === 'positive');
  const positive = positiveKeys.map((k) => getDisease(k)?.label ?? k);
  const unassessedLabels = (results.printedAbbreviations ?? []).filter((label) => {
    const key = normaliseDiseaseKey(label);
    return !key || !results.detected.includes(key);
  });

  const gonorrheaPositive = positiveKeys.includes('gonorrhea');

  if (redFlags.swollenJoints && gonorrheaPositive) {
    return { type: 'referral-dgi', positiveFor: positive };
  }
  if (scenario === 'suspected-failure' && gonorrheaPositive) {
    return { type: 'referral-resistance', positiveFor: positive };
  }

  if (positiveKeys.length === 0) {
    return unassessedLabels.length > 0
      ? { type: 'invalid' }
      : { type: 'all-clear', positiveFor: [] };
  }

  const meds: Medication[] = [];
  const referrals: Referral[] = [];

  for (const key of positiveKeys) {
    // Avoid double-prescribing metronidazole: TV's single 2 g dose covers BV too.
    if (key === 'bv' && positiveKeys.includes('tv')) continue;

    const disease = getDisease(key);
    if (!disease) continue;
    const plan = disease.getTreatment({ safety });
    if (plan.referral) referrals.push(plan.referral);
    if (plan.medications) meds.push(...plan.medications);
  }

  return { type: 'prescription', medications: meds, positiveFor: positive, referrals };
}

export default function Results() {
  const [, setLocation] = useLocation();
  const [session, setSession] = useState(getSession());
  const [editMode, setEditMode] = useState(false);
  const [localResults, setLocalResults] = useState<TestResults | null>(null);
  const [patientReview, setPatientReview] = useState<PatientReviewSummary | null>(() => {
    const current = getSession();
    const results = current.testResults;
    const allZonesValid = results
      ? results.detected.length > 0 &&
        results.detected.every((key) => results.results[key] === "positive" || results.results[key] === "negative")
      : false;
    const hasPositive = results
      ? results.detected.some((key) => results.results[key] === "positive")
      : false;
    return current.backendSaved && results?.controlLine === "valid" && allZonesValid && hasPositive
      ? { status: "pending", approvedMedications: [], patientInstructions: "" }
      : null;
  });

  useEffect(() => {
    const s = getSession();
    setSession(s);
    if (s.testResults) setLocalResults({ ...s.testResults });
    else setLocation('/scan');
  }, []);

  useEffect(() => {
    const sessionId = session.dataCollectionId;
    const token = session.dataCollectionUpdateToken;
    if (!sessionId || !token || !session.backendSaved) {
      setPatientReview({ status: "unavailable", approvedMedications: [], patientInstructions: "" });
      return;
    }

    let active = true;
    let timer: number | undefined;
    const loadReview = async () => {
      try {
        const response = await fetch(`/api/patient-scan-sessions/${sessionId}/summary`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });
        if (!response.ok) {
          if (active) setPatientReview({ status: "unavailable", approvedMedications: [], patientInstructions: "" });
          return;
        }
        const review = await response.json() as PatientReviewSummary;
        if (!active) return;
        setPatientReview(review);
        if (review.status === "pending") timer = window.setTimeout(loadReview, 10000);
      } catch {
        if (!active) return;
        setPatientReview((current) => current?.status === "pending"
          ? current
          : { status: "unavailable", approvedMedications: [], patientInstructions: "" });
        timer = window.setTimeout(loadReview, 15000);
      }
    };

    void loadReview();
    return () => {
      active = false;
      if (timer) window.clearTimeout(timer);
    };
  }, [session.dataCollectionId, session.dataCollectionUpdateToken, session.backendSaved]);

  const toggleResult = (key: string) => {
    if (!localResults) return;
    const current = localResults.results?.[key];
    if (
      localResults.controlLine === 'invalid' ||
      current === 'invalid' ||
      current === undefined ||
      localResults.detected.some((detectedKey) => localResults.results?.[detectedKey] === 'invalid' || localResults.results?.[detectedKey] === undefined)
    ) return;
    const updated: TestResults = {
      ...localResults,
      results: { ...localResults.results, [key]: current === 'positive' ? 'negative' : 'positive' },
    };
    setLocalResults(updated);
    updateSession({ testResults: updated });
  };

  const toggleControl = () => {
    if (!localResults) return;
    if (
      localResults.controlLine === 'invalid' ||
      localResults.detected.some((key) => localResults.results?.[key] === 'invalid' || localResults.results?.[key] === undefined)
    ) return;
    const updated: TestResults = { ...localResults, controlLine: localResults.controlLine === 'valid' ? 'invalid' : 'valid' };
    setLocalResults(updated);
    updateSession({ testResults: updated });
  };

  const results = localResults ?? session.testResults;
  if (!results) return null;

  const safety = session.safetyCategory ?? 'standard';
  const scenario = session.scenario ?? 'proceed';
  const redFlags = session.redFlags ?? { abdominalPain: false, swollenJoints: false };

  // Treat any invalid/missing zone as an invalid kit, even for sessions
  // written by an older client that did not propagate the global status.
  const kitInvalid = results.controlLine === 'invalid' ||
    (results.detected ?? []).some((key) => {
      const value = results.results?.[key];
      return value === 'invalid' || value === undefined;
    });
  const output = buildPrescription(results, safety, scenario, redFlags);

  const printedLabelByKey = new Map<string, string>();
  for (const printedLabel of results.printedAbbreviations ?? []) {
    const key = normaliseDiseaseKey(printedLabel);
    if (key && results.detected.includes(key) && !printedLabelByKey.has(key)) {
      printedLabelByKey.set(key, printedLabel);
    }
  }
  const testLines = (results.detected ?? []).map((key) => ({
    key,
    label: getDisease(key)?.label ?? key,
    printedLabel: printedLabelByKey.get(key),
    status: results.results?.[key] ?? 'invalid',
  }));
  const unassessedLabels = (results.printedAbbreviations ?? []).filter((label) => {
    const key = normaliseDiseaseKey(label);
    return !key || !results.detected.includes(key);
  });
  const invalidLabels = testLines.filter(({ status }) => status === 'invalid').map(({ label }) => label);
  const positiveCount = testLines.filter(({ status }) => status === "positive").length;
  const negativeCount = testLines.filter(({ status }) => status === "negative").length;
  const invalidCount = testLines.filter(({ status }) => status === "invalid").length;

  const handleRetest = () => {
    updateSession({
      dataCollectionId: crypto.randomUUID(),
      dataCollectionUpdateToken: undefined,
      backendSaved: false,
      selectedDiseaseKeys: [],
      currentDiseaseIndex: 0,
      diseaseScanResults: {},
      scanComplete: false,
      scanImage: undefined,
      scanBandEvidence: undefined,
      testResults: undefined,
    });
    setLocation('/scan');
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <div className="gradient-nova text-white p-4 flex items-center gap-3">
        <button onClick={() => setLocation('/symptom-triage')} className="p-1 hover:bg-white/20 rounded-full">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1">
          <h1 className="font-bold text-base">Your Health Result</h1>
          <p className="text-blue-100 text-xs">Results and treatment status</p>
        </div>
        <button
          onClick={() => setEditMode(!editMode)}
          disabled={kitInvalid}
          className={`text-xs bg-white/20 px-2 py-1 rounded-lg font-medium flex items-center gap-1 ${kitInvalid ? 'opacity-50 cursor-not-allowed' : ''}`}
        >
          <RefreshCw className="w-3 h-3" />
          {editMode ? 'Done' : 'Adjust'}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="p-4 space-y-4">

          {editMode && !kitInvalid && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 text-center">
              <p className="text-amber-700 text-xs font-medium">Adjustment mode: tap any line to toggle its result if the AI reading looks incorrect.</p>
            </div>
          )}

          {session.scenario === 'routine-rescreen' && (
            <div className="bg-blue-50 border border-blue-200 rounded-2xl p-3 flex items-start gap-2">
              <FlaskConical className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
              <p className="text-blue-700 text-xs">🔁 <strong>Routine 3-Month Re-screening</strong> — This test was flagged as a routine follow-up check.</p>
            </div>
          )}
          {session.scenario === 'suspected-failure' && (
            <div className="bg-orange-50 border border-orange-200 rounded-2xl p-3 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-orange-600 flex-shrink-0 mt-0.5" />
              <p className="text-orange-700 text-xs">⚠️ <strong>Suspected Treatment Failure / Test of Cure</strong> — This test was flagged because you still had symptoms after treatment.</p>
            </div>
          )}

          <div className="bg-white rounded-2xl border-2 border-gray-200 overflow-hidden shadow-sm">
            <div className="bg-gray-900 px-4 py-3 text-center">
              <p className="text-white font-bold text-sm tracking-wider uppercase">YOUR HEALTH RESULT</p>
            </div>
            <div className="divide-y divide-gray-100">
              <ResultRow
                label="Control Line"
                status={kitInvalid ? 'invalid' : 'valid'}
                onToggle={editMode && !kitInvalid ? toggleControl : undefined}
              />
              {testLines.map(({ key, label, printedLabel, status }) => (
                <ResultRow
                  key={key}
                  label={label}
                  printedLabel={printedLabel}
                  status={status}
                  onToggle={editMode && !kitInvalid && status !== 'invalid' ? () => toggleResult(key) : undefined}
                />
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-sm">
            <h2 className="font-bold text-gray-900 text-sm mb-1">Results summary</h2>
            <p className="text-gray-600 text-sm">
              {kitInvalid
                ? `${invalidCount} of ${testLines.length} test result${testLines.length === 1 ? "" : "s"} could not be confirmed.`
                : positiveCount > 0
                  ? `${positiveCount} positive and ${negativeCount} negative result${testLines.length === 1 ? "" : "s"} across ${testLines.length} test${testLines.length === 1 ? "" : "s"}.`
                  : `All ${negativeCount} recognized, supported result${negativeCount === 1 ? "" : "s"} are negative.`}
            </p>
          </div>

          {unassessedLabels.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
              <h2 className="font-bold text-amber-900 text-sm mb-1">Some cassette windows were not interpreted</h2>
              <p className="text-amber-800 text-sm">
                {unassessedLabels.join(", ")}. These are not reported as negative.
              </p>
            </div>
          )}

          {kitInvalid && (
            <div className="bg-red-50 border-2 border-red-300 rounded-2xl p-5">
              <div className="flex items-center gap-3 mb-3">
                <AlertOctagon className="w-6 h-6 text-red-600 flex-shrink-0" />
                <h3 className="font-bold text-red-800 text-base">Kit recognised — invalid result</h3>
              </div>
              <p className="text-red-700 text-sm leading-relaxed mb-3">
                The cassette was recognised, but its result cannot be used because one or more required control lines or test zones are invalid.
                {invalidLabels.length > 0 && <> Affected test: <strong>{invalidLabels.join(', ')}</strong>.</>}
                {' '}<strong>Please do not take any medicine based on this result.</strong>
              </p>
              <p className="text-red-600 text-sm leading-relaxed">
                Use a new test kit and repeat the test, or visit your nearest clinic for assistance.
              </p>
              <button
                onClick={handleRetest}
                className="w-full mt-4 bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2"
              >
                <RefreshCw className="w-4 h-4" />
                Use a new kit and retest
              </button>
            </div>
          )}

          {output.type === 'referral-dgi' && (
            <ReferralCard
              title="🚨 Doctor Referral Required Immediately"
              color="red"
              body="Your symptoms suggest the infection may be entering your joints or blood (Disseminated Gonococcal Infection — DGI). Please go immediately to a General Practitioner (GP) or regional hospital emergency room. Do not self-treat."
            />
          )}

          {output.type === 'referral-resistance' && (
            <ReferralCard
              title="🔬 Laboratory Testing Needed"
              color="orange"
              body="Your infection has not cleared after initial treatment. This could be antibiotic-resistant Gonorrhea. Please go to a clinic or GP immediately. Ask the clinician to take an endocervical/urethral charcoal culture swab for drug susceptibility testing."
            />
          )}

          {output.type === 'prescription' && output.referrals?.map((r, i) => (
            <ReferralCard key={i} title={r.title} color={r.color} body={r.body} />
          ))}

          {output.type === "prescription" && positiveCount > 0 && (
            <div className="bg-white rounded-2xl border border-blue-200 shadow-sm overflow-hidden">
              <div className="bg-blue-700 px-4 py-3">
                <h3 className="text-white font-bold text-sm">Doctor review and approved treatment</h3>
              </div>
              <div className="p-4">
                {patientReview?.status === "approved" ? (
                  <div className="space-y-3">
                    <p className="text-green-800 text-sm font-semibold">A doctor has reviewed your results.</p>
                    {patientReview.approvedAt && (
                      <p className="text-gray-500 text-xs">Approved {new Date(patientReview.approvedAt).toLocaleString()}</p>
                    )}
                    {patientReview.approvedMedications.length > 0 ? (
                      <div className="space-y-2">
                        {patientReview.approvedMedications.map((medication, index) => (
                          <div key={`${medication.name}-${index}`} className="rounded-xl border border-green-200 bg-green-50 p-3">
                            <p className="font-bold text-gray-900 text-sm">{medication.name}</p>
                            <p className="text-gray-700 text-xs mt-1">{medication.route}</p>
                            <p className="text-green-800 text-sm font-medium mt-1">{medication.dose}</p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-gray-700 text-sm">No medication was prescribed.</p>
                    )}
                    {patientReview.patientInstructions && (
                      <div className="rounded-xl border border-blue-200 bg-blue-50 p-3">
                        <p className="text-xs font-semibold text-blue-900 mb-1">Doctor's instructions</p>
                        <p className="text-sm text-blue-900 whitespace-pre-wrap">{patientReview.patientInstructions}</p>
                      </div>
                    )}
                  </div>
                ) : patientReview?.status === "pending" ? (
                  <p className="text-blue-800 text-sm">
                    Your positive result is awaiting doctor review. This page checks for an update automatically.
                    No medicine has been doctor-approved yet.
                  </p>
                ) : patientReview?.status === "not_required" ? (
                  <p className="text-gray-700 text-sm">No doctor-approved medication is recorded for these results.</p>
                ) : (
                  <p className="text-amber-800 text-sm">
                    We could not load the doctor review status. Please contact your clinic to confirm whether treatment was approved.
                  </p>
                )}
              </div>
            </div>
          )}

          {output.type === 'all-clear' && results.controlLine === 'valid' && (
            <div className="bg-green-50 border-2 border-green-300 rounded-2xl p-5 text-center">
              <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto mb-3" />
              <h3 className="font-bold text-green-800 text-lg mb-2">Great News!</h3>
              <p className="text-green-700 text-sm leading-relaxed">All recognized, supported test windows were negative. No treatment is indicated by this preliminary scan.</p>
              <p className="text-green-600 text-xs mt-2">Continue to practice safe sex and consider re-testing in 3 months.</p>
            </div>
          )}

          <button
            disabled={patientReview?.status === "pending"}
            onClick={() => {
              clearSession();
              setLocation("/");
            }}
            className="w-full bg-nova-blue text-white font-bold py-4 rounded-2xl text-base mt-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {patientReview?.status === "pending" ? "Doctor review pending" : "Finish and start a new test"}
          </button>
          {patientReview?.status === "pending" && (
            <p className="text-center text-xs text-gray-500">
              Keep this result on the device until the doctor review is complete so you can see the approved treatment.
            </p>
          )}

          <p className="text-center text-xs text-gray-400 pb-4">
            Results generated by AI image analysis. Always confirm with a healthcare professional.
          </p>
        </div>
      </div>
    </div>
  );
}

function ResultRow({ label, printedLabel, status, onToggle }: {
  label: string;
  printedLabel?: string;
  status: string;
  onToggle?: () => void;
}) {
  const isPositive = status === 'positive';
  const isInvalid = status === 'invalid';
  const isValid = status === 'valid';

  return (
    <div
      className={`flex items-center justify-between px-4 py-3 ${onToggle ? 'cursor-pointer hover:bg-gray-50 active:bg-gray-100' : ''}`}
      onClick={onToggle}
    >
      <div className="flex items-center gap-2 min-w-0">
        {isPositive ? <span className="text-red-500 font-bold text-base">●</span>
          : isInvalid ? <span className="text-yellow-500 font-bold text-base">⚠</span>
          : isValid ? <span className="text-green-500 font-bold text-base">✓</span>
          : <span className="text-green-500 font-bold text-base">○</span>}
        <span className="flex flex-col min-w-0">
          <span className="text-gray-800 text-sm font-medium">{label}</span>
          {printedLabel && <span className="text-gray-500 text-[11px]">Cassette text: {printedLabel}</span>}
        </span>
      </div>
      <div className="flex items-center gap-2">
        {isPositive ? (
          <span className="bg-red-100 text-red-700 font-bold text-xs px-2.5 py-1 rounded-full">POSITIVE</span>
        ) : isInvalid ? (
          <span className="bg-yellow-100 text-yellow-700 font-bold text-xs px-2.5 py-1 rounded-full">INVALID</span>
        ) : isValid ? (
          <span className="bg-green-100 text-green-700 font-bold text-xs px-2.5 py-1 rounded-full">Valid</span>
        ) : (
          <span className="bg-gray-100 text-gray-600 font-semibold text-xs px-2.5 py-1 rounded-full">Negative</span>
        )}
        {onToggle && <span className="text-gray-300 text-xs">↕</span>}
      </div>
    </div>
  );
}

function ReferralCard({ title, color, body }: { title: string; color: 'red' | 'orange'; body: string }) {
  const bg = color === 'red' ? 'bg-red-50 border-red-300' : 'bg-orange-50 border-orange-300';
  const text = color === 'red' ? 'text-red-800' : 'text-orange-800';
  const sub = color === 'red' ? 'text-red-700' : 'text-orange-700';
  return (
    <div className={`rounded-2xl border-2 p-5 ${bg}`}>
      <h3 className={`font-bold text-base mb-3 ${text}`}>{title}</h3>
      <p className={`text-sm leading-relaxed ${sub}`}>{body}</p>
    </div>
  );
}
