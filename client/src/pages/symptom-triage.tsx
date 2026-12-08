import { useState } from "react";
import { useLocation } from "wouter";
import { ArrowLeft, AlertOctagon } from "lucide-react";
import { getSession, updateSession } from "@/lib/session";

export default function SymptomTriage() {
  const [, setLocation] = useLocation();
  const [abdominalPain, setAbdominalPain] = useState(false);
  const [swollenJoints, setSwollenJoints] = useState(false);
  const [noneApply, setNoneApply] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const handleNone = () => {
    setNoneApply(!noneApply);
    if (!noneApply) { setAbdominalPain(false); setSwollenJoints(false); }
  };

  const handleAbdominal = () => { setAbdominalPain(!abdominalPain); setNoneApply(false); };
  const handleJoints = () => { setSwollenJoints(!swollenJoints); setNoneApply(false); };

  const canContinue = noneApply || abdominalPain || swollenJoints;

  const handleContinue = async () => {
    if (saving) return;
    const redFlags = { abdominalPain, swollenJoints };
    updateSession({ redFlags });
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
          body: JSON.stringify({ redFlags }),
        });
        if (!response.ok) throw new Error("context_save_failed");
      } catch {
        setSaveError("We could not securely save these symptom answers. Check your connection and try again.");
        return;
      } finally {
        setSaving(false);
      }
    }
    setLocation('/results');
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <div className="gradient-nova text-white p-4 flex items-center gap-3">
        <button onClick={() => setLocation('/safety-check')} className="p-1 hover:bg-white/20 rounded-full">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1">
          <h1 className="font-bold text-base">Symptom Triage</h1>
          <p className="text-blue-100 text-xs">Phase 5 of 6</p>
        </div>
      </div>

      <div className="flex-1 p-6 flex flex-col">
        <div className="mb-6">
          <div className="w-12 h-12 bg-red-100 rounded-2xl flex items-center justify-center mb-4">
            <AlertOctagon className="w-6 h-6 text-red-600" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Any red-flag symptoms?</h2>
          <p className="text-gray-600 text-sm leading-relaxed">
            Are you currently experiencing any of the following? <strong>Select all that apply.</strong>
          </p>
        </div>

        <div className="space-y-3 flex-1">
          <OptionCard
            selected={abdominalPain}
            onToggle={handleAbdominal}
            icon="🩺"
            label="Severe lower abdominal / stomach pain or fever"
            sub="Intense pelvic cramping, high temperature, or both"
            color="red"
          />

          <OptionCard
            selected={swollenJoints}
            onToggle={handleJoints}
            icon="🦴"
            label="Painful, swollen joints or unexpected skin spots"
            sub="Sudden joint swelling, rash, or unexplained skin lesions"
            color="red"
          />

          <OptionCard
            selected={noneApply}
            onToggle={handleNone}
            icon="✅"
            label="None of the above"
            sub="I do not have any of these symptoms right now"
            color="green"
          />
        </div>

        <div className="mt-6">
          <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-3 mb-4">
            <p className="text-yellow-800 text-xs leading-relaxed">
              <strong>Why this matters:</strong> Certain symptoms combined with a positive gonorrhea result may require immediate medical attention rather than self-treatment.
            </p>
          </div>

          {saveError && (
            <p role="alert" className="mb-3 rounded-xl bg-red-50 border border-red-200 p-3 text-sm text-red-700">
              {saveError}
            </p>
          )}
          <button
            onClick={handleContinue}
            disabled={!canContinue || saving}
            className="w-full bg-nova-blue text-white font-bold py-4 rounded-2xl text-base disabled:opacity-40 disabled:cursor-not-allowed hover:bg-blue-700 transition-colors"
          >
            {saving ? "Saving answers…" : "View My Results →"}
          </button>
        </div>
      </div>
    </div>
  );
}

function OptionCard({ selected, onToggle, icon, label, sub, color }: {
  selected: boolean; onToggle: () => void; icon: string; label: string; sub: string; color: 'red' | 'green';
}) {
  const borderClass = selected ? (color === 'red' ? 'border-red-400 bg-red-50' : 'border-green-400 bg-green-50') : 'border-gray-200 bg-white';
  return (
    <button onClick={onToggle} className={`w-full text-left p-4 rounded-2xl border-2 transition-all ${borderClass}`}>
      <div className="flex items-start gap-3">
        <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 text-lg ${selected ? (color === 'red' ? 'bg-red-100' : 'bg-green-100') : 'bg-gray-100'}`}>
          {icon}
        </div>
        <div className="flex-1">
          <p className="font-semibold text-gray-900 text-sm">{label}</p>
          <p className="text-xs text-gray-500 mt-0.5">{sub}</p>
        </div>
        <div className={`w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 mt-1 ${selected ? (color === 'red' ? 'bg-red-500 border-red-500' : 'bg-green-500 border-green-500') : 'border-gray-300'}`}>
          {selected && <span className="text-white text-xs">✓</span>}
        </div>
      </div>
    </button>
  );
}
