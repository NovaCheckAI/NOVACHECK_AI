import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { ClipboardCheck, LogOut, Plus, Trash2 } from "lucide-react";
import { getDisease } from "@shared/diseases";
import { getCassetteKitProfile } from "@shared/cassette-kits";

interface MedicationDraft {
  name: string;
  dose: string;
  route: string;
}

interface PendingPatientScan {
  id: string;
  createdAt: string | null;
  selectedDiseaseKeys: string[];
  clinicalContext?: Record<string, unknown> | null;
  combinedResult: {
    controlLine: string;
    kitProfileId?: string;
    kitCode?: string;
    detected: string[];
    results: Record<string, string>;
  };
}

const emptyMedication = (): MedicationDraft => ({ name: "", dose: "", route: "" });

export default function PatientScanReviews() {
  const [, setLocation] = useLocation();
  const [reviews, setReviews] = useState<PendingPatientScan[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [medications, setMedications] = useState<MedicationDraft[]>([emptyMedication()]);
  const [patientInstructions, setPatientInstructions] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const selected = reviews.find((review) => review.id === selectedId) ?? null;

  const loadReviews = async () => {
    setLoading(true);
    setError("");
    const token = localStorage.getItem("doctorToken");
    if (!token) {
      setError("Your doctor session has expired. Sign in again to review patient results.");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch("/api/doctor/patient-scan-reviews/pending", {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      if (!response.ok) {
        throw new Error(response.status === 401
          ? "Your doctor session has expired. Sign in again to review patient results."
          : "Could not load patient scan reviews.");
      }
      const data = await response.json() as PendingPatientScan[];
      setReviews(data);
      setSelectedId((current) => data.some((review) => review.id === current)
        ? current
        : data[0]?.id ?? null);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load patient scan reviews.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadReviews();
  }, []);

  useEffect(() => {
    setMedications([emptyMedication()]);
    setPatientInstructions("");
  }, [selectedId]);

  const updateMedication = (index: number, field: keyof MedicationDraft, value: string) => {
    setMedications((current) => current.map((medication, i) =>
      i === index ? { ...medication, [field]: value } : medication,
    ));
  };

  const approve = async () => {
    if (!selected) return;
    setError("");
    setNotice("");

    const entered = medications.filter((medication) =>
      medication.name.trim() || medication.dose.trim() || medication.route.trim(),
    );
    if (entered.some((medication) =>
      !medication.name.trim() || !medication.dose.trim() || !medication.route.trim(),
    )) {
      setError("Complete the medicine name, dose, and route for each medication, or remove the blank row.");
      return;
    }
    if (entered.length === 0 && !patientInstructions.trim()) {
      setError("Add at least one approved medication or patient instructions before approving.");
      return;
    }

    const token = localStorage.getItem("doctorToken");
    if (!token) {
      setError("Your doctor session has expired. Sign in again to approve treatment.");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch(`/api/doctor/patient-scan-reviews/${selected.id}/approve`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          approvedMedications: entered.map((medication) => ({
            name: medication.name.trim(),
            dose: medication.dose.trim(),
            route: medication.route.trim(),
          })),
          patientInstructions: patientInstructions.trim(),
        }),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.message ?? "Could not save doctor approval.");
      }
      setNotice("Approval saved. The patient will see these medication details on their results page.");
      await loadReviews();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save doctor approval.");
    } finally {
      setSaving(false);
    }
  };

  const signOut = () => {
    localStorage.removeItem("currentDoctorId");
    localStorage.removeItem("doctorToken");
    setLocation("/");
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-slate-900 text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4">
          <div className="flex items-center gap-3">
            <ClipboardCheck className="h-6 w-6 text-blue-300" />
            <div>
              <h1 className="font-semibold">Patient scan reviews</h1>
              <p className="text-xs text-slate-300">Review results and record approved treatment</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setLocation("/doctor-dashboard")}
              className="rounded-md border border-slate-600 px-3 py-2 text-sm hover:bg-slate-800"
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={signOut}
              className="flex items-center gap-1 rounded-md border border-slate-600 px-3 py-2 text-sm hover:bg-slate-800"
            >
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-5 px-4 py-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <aside className="rounded-xl border bg-white p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="font-semibold text-slate-900">Awaiting review</h2>
            <button
              type="button"
              onClick={() => void loadReviews()}
              disabled={loading}
              className="text-sm font-medium text-blue-700 disabled:opacity-50"
            >
              Refresh
            </button>
          </div>
          {loading ? (
            <p className="text-sm text-slate-500">Loading reviews…</p>
          ) : reviews.length === 0 ? (
            <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">There are no patient scans awaiting review.</p>
          ) : (
            <ul className="space-y-2">
              {reviews.map((review) => (
                <li key={review.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedId(review.id);
                      setNotice("");
                      setError("");
                    }}
                    className={`w-full rounded-lg border p-3 text-left ${
                      selectedId === review.id ? "border-blue-600 bg-blue-50" : "border-slate-200 hover:border-blue-300"
                    }`}
                  >
                    <span className="block font-mono text-xs text-slate-500">Scan {review.id.slice(0, 8)}</span>
                    <span className="mt-1 block text-sm font-medium text-slate-900">
                      {(review.selectedDiseaseKeys ?? []).map((key) => getDisease(key)?.shortLabel ?? key).join(", ")}
                    </span>
                    <span className="mt-1 block text-xs text-slate-500">
                      {review.createdAt ? new Date(review.createdAt).toLocaleString() : "Date unavailable"}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-4 border-t pt-3 text-xs leading-relaxed text-slate-500">
            Patient identity and cassette proof tokens are not shown in this review list.
          </p>
        </aside>

        <section className="space-y-4">
          {error && (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              {error}
            </div>
          )}
          {notice && (
            <div role="status" className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">
              {notice}
            </div>
          )}
          {!selected ? (
            <div className="rounded-xl border bg-white p-8 text-center text-sm text-slate-600">
              Select an awaiting patient scan to review.
            </div>
          ) : (
            <>
              <div className="rounded-xl border bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-900">Test result summary</h2>
                    <p className="mt-1 font-mono text-xs text-slate-500">Scan ID: {selected.id}</p>
                  </div>
                  <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                    Awaiting review
                  </span>
                </div>
                <div className="mt-4 divide-y rounded-lg border">
                  {selected.combinedResult?.kitProfileId && (
                    <div className="border-b bg-slate-50 px-3 py-2 text-sm">
                      <span className="font-medium text-slate-500">Selected kit: </span>
                      <span className="font-semibold text-slate-800">
                        {getCassetteKitProfile(selected.combinedResult.kitProfileId)?.name ?? "Unrecognised kit profile"}
                      </span>
                      {(selected.combinedResult.kitCode || getCassetteKitProfile(selected.combinedResult.kitProfileId)?.kitCode) && (
                        <span className="ml-2 font-mono text-xs text-slate-500">
                          {selected.combinedResult.kitCode || getCassetteKitProfile(selected.combinedResult.kitProfileId)?.kitCode}
                        </span>
                      )}
                    </div>
                  )}
                  {(selected.selectedDiseaseKeys ?? []).map((key) => {
                    const label = getDisease(key)?.label ?? key;
                    const status = selected.combinedResult?.results?.[key] ?? "invalid";
                    return (
                      <div key={key} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                        <span className="text-slate-700">{label}</span>
                        <span className={`font-semibold ${
                          status === "positive" ? "text-red-700" : status === "negative" ? "text-green-700" : "text-amber-700"
                        }`}>
                          {status.toUpperCase()}
                        </span>
                      </div>
                    );
                  })}
                </div>
                {selected.clinicalContext && (
                  <div className="mt-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
                    <h3 className="mb-2 font-semibold">Clinical context</h3>
                    <dl className="grid gap-1 sm:grid-cols-2">
                      {typeof selected.clinicalContext.scenario === "string" && (
                        <div><dt className="inline font-medium">Scenario: </dt><dd className="inline">{selected.clinicalContext.scenario}</dd></div>
                      )}
                      {typeof selected.clinicalContext.treatmentStatus === "string" && (
                        <div><dt className="inline font-medium">Prior treatment: </dt><dd className="inline">{selected.clinicalContext.treatmentStatus}</dd></div>
                      )}
                      {typeof selected.clinicalContext.stillHasSymptoms === "boolean" && (
                        <div><dt className="inline font-medium">Still has symptoms: </dt><dd className="inline">{selected.clinicalContext.stillHasSymptoms ? "Yes" : "No"}</dd></div>
                      )}
                      {typeof selected.clinicalContext.safetyCategory === "string" && (
                        <div><dt className="inline font-medium">Safety category: </dt><dd className="inline">{selected.clinicalContext.safetyCategory}</dd></div>
                      )}
                    </dl>
                  </div>
                )}
              </div>

              <div className="rounded-xl border bg-white p-5">
                <h2 className="font-semibold text-slate-900">Doctor-approved medication details</h2>
                <p className="mt-1 text-sm text-slate-600">
                  Enter the treatment you have reviewed and approved. These exact details will be shown to the patient.
                </p>
                <div className="mt-4 space-y-3">
                  {medications.map((medication, index) => (
                    <div key={index} className="grid gap-3 rounded-lg border p-3 sm:grid-cols-[1.2fr_1fr_1fr_auto]">
                      <label className="text-xs font-medium text-slate-700">
                        Medicine
                        <input
                          value={medication.name}
                          onChange={(event) => updateMedication(index, "name", event.target.value)}
                          maxLength={160}
                          placeholder="Medicine name and strength"
                          className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
                        />
                      </label>
                      <label className="text-xs font-medium text-slate-700">
                        Dose
                        <input
                          value={medication.dose}
                          onChange={(event) => updateMedication(index, "dose", event.target.value)}
                          maxLength={160}
                          placeholder="Dose and schedule"
                          className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
                        />
                      </label>
                      <label className="text-xs font-medium text-slate-700">
                        Route
                        <input
                          value={medication.route}
                          onChange={(event) => updateMedication(index, "route", event.target.value)}
                          maxLength={120}
                          placeholder="Oral, injection, etc."
                          className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => setMedications((current) => current.filter((_, i) => i !== index))}
                        disabled={medications.length === 1}
                        aria-label="Remove medication"
                        className="self-end rounded-md border p-2 text-slate-500 hover:bg-slate-50 disabled:opacity-40"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => setMedications((current) => [...current, emptyMedication()])}
                    disabled={medications.length >= 12}
                    className="inline-flex items-center gap-1 text-sm font-medium text-blue-700 disabled:opacity-50"
                  >
                    <Plus className="h-4 w-4" /> Add another medication
                  </button>
                </div>
                <label className="mt-4 block text-sm font-medium text-slate-700">
                  Patient instructions
                  <textarea
                    value={patientInstructions}
                    onChange={(event) => setPatientInstructions(event.target.value)}
                    maxLength={2000}
                    rows={3}
                    placeholder="Optional instructions, including a clinic referral or follow-up advice"
                    className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
                  />
                  <span className="mt-1 block text-xs font-normal text-slate-500">
                    These instructions will be visible to the patient.
                  </span>
                </label>
                <button
                  type="button"
                  onClick={() => void approve()}
                  disabled={saving}
                  className="mt-4 w-full rounded-lg bg-blue-700 px-4 py-3 font-semibold text-white hover:bg-blue-800 disabled:opacity-50 sm:w-auto"
                >
                  {saving ? "Saving approval…" : "Approve and send to patient"}
                </button>
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
}