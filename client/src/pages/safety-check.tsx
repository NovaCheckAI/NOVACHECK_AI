import { useLocation } from "wouter";
import { ArrowLeft, AlertTriangle, Baby, Pill } from "lucide-react";
import { getSession, updateSession } from "@/lib/session";
import { useState } from "react";

export default function SafetyCheck() {
  const [, setLocation] = useLocation();
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const select = async (category: 'standard' | 'pregnant' | 'allergy') => {
    if (saving) return;
    updateSession({ safetyCategory: category });
    const session = getSession();
    if (session.backendSaved && session.dataCollectionId && session.dataCollectionUpdateToken) {
      setSaving(true);
      setSaveError(null);
      try {
        const response = await fetch(`/api/patient-scan-sessions/${session.dataCollectionId}/clinical-context`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.dataCollectionUpdateToken}`,
          },
          body: JSON.stringify({ safetyCategory: category }),
        });
        if (!response.ok) throw new Error("context_save_failed");
      } catch {
        setSaveError("We could not securely save this medical safety answer. Check your connection and try again.");
        return;
      } finally {
        setSaving(false);
      }
    }
    setLocation('/symptom-triage');
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <div className="gradient-nova text-white p-4 flex items-center gap-3">
        <button onClick={() => setLocation('/scan-confirmation')} className="p-1 hover:bg-white/20 rounded-full">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1">
          <h1 className="font-bold text-base">Medical Safety Check</h1>
          <p className="text-blue-100 text-xs">Phase 4 of 6</p>
        </div>
      </div>

      <div className="flex-1 p-6 flex flex-col">
        <div className="mb-6">
          <div className="w-12 h-12 bg-orange-100 rounded-2xl flex items-center justify-center mb-4">
            <AlertTriangle className="w-6 h-6 text-orange-600" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">One important question</h2>
          <p className="text-gray-600 text-sm leading-relaxed">
            This helps us choose the safest medication plan for you. Please answer honestly.
          </p>
        </div>

        <div className="bg-orange-50 border border-orange-200 rounded-2xl p-4 mb-6">
          <p className="text-orange-800 font-semibold text-sm leading-relaxed">
            ⚠️ Are you currently pregnant, breastfeeding, or do you have a severe allergy to Penicillin / Ceftriaxone antibiotics?
          </p>
        </div>

        <div className="space-y-3 flex-1">
          {saveError && (
            <p role="alert" className="rounded-xl bg-red-50 border border-red-200 p-3 text-sm text-red-700">
              {saveError}
            </p>
          )}
          <button
            onClick={() => select('standard')}
            disabled={saving}
            className="w-full text-left p-4 rounded-2xl border-2 border-gray-200 bg-white hover:border-green-400 hover:bg-green-50 transition-all group"
          >
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-green-600 font-bold text-lg">✓</span>
              </div>
              <div>
                <p className="font-semibold text-gray-900">No, none of these apply to me</p>
                <p className="text-sm text-gray-500 mt-0.5">I am not pregnant, breastfeeding, or allergic to these antibiotics</p>
              </div>
            </div>
          </button>

          <button
            onClick={() => select('pregnant')}
            disabled={saving}
            className="w-full text-left p-4 rounded-2xl border-2 border-gray-200 bg-white hover:border-pink-400 hover:bg-pink-50 transition-all group"
          >
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-full bg-pink-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                <Baby className="w-5 h-5 text-pink-600" />
              </div>
              <div>
                <p className="font-semibold text-gray-900">Yes, I am pregnant / breastfeeding</p>
                <p className="text-sm text-gray-500 mt-0.5">Currently pregnant or nursing a baby</p>
              </div>
            </div>
          </button>

          <button
            onClick={() => select('allergy')}
            disabled={saving}
            className="w-full text-left p-4 rounded-2xl border-2 border-gray-200 bg-white hover:border-red-400 hover:bg-red-50 transition-all group"
          >
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                <Pill className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <p className="font-semibold text-gray-900">Yes, I have a severe antibiotic allergy</p>
                <p className="text-sm text-gray-500 mt-0.5">Allergic to Penicillin, Ceftriaxone, or related antibiotics</p>
              </div>
            </div>
          </button>
        </div>

        <p className="text-center text-xs text-gray-400 mt-4">
          Your answer only affects which medications are recommended — it does not affect your test result.
        </p>
      </div>
    </div>
  );
}
