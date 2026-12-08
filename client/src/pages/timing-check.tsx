import { useState } from "react";
import { useLocation } from "wouter";
import { ArrowLeft, AlertTriangle, CheckCircle, Clock, Calendar, Activity } from "lucide-react";
import { updateSession } from "@/lib/session";

type Step = 'step1' | 'step2a' | 'step2b' | 'blocked';

export default function TimingCheck() {
  const [, setLocation] = useLocation();
  const [step, setStep] = useState<Step>('step1');
  const [lastDoseDate, setLastDoseDate] = useState('');
  const [blockReason, setBlockReason] = useState('');

  const handleTreated = () => setStep('step2a');

  const handleNotTreated = () => {
    updateSession({ treatmentStatus: 'untreated', scenario: 'untreated' });
    setLocation('/disease-selection');
  };

  const handleMissed = () => {
    updateSession({ treatmentStatus: 'missed', scenario: 'untreated' });
    setLocation('/disease-selection');
  };

  const handleSymptomsBetter = () => {
    updateSession({ treatmentStatus: 'completed', stillHasSymptoms: false });
    setStep('step2b');
  };

  const handleSymptomsWorse = () => {
    updateSession({ treatmentStatus: 'completed', stillHasSymptoms: true, scenario: 'suspected-failure' });
    setLocation('/disease-selection');
  };

  const handleDateSubmit = () => {
    if (!lastDoseDate) return;
    const doseDate = new Date(lastDoseDate);
    const today = new Date();
    const daysSince = Math.floor((today.getTime() - doseDate.getTime()) / (1000 * 60 * 60 * 24));

    updateSession({ lastDoseDate });

    if (daysSince < 28) {
      const retestDate = new Date(doseDate);
      retestDate.setDate(retestDate.getDate() + 90);
      setBlockReason(retestDate.toLocaleDateString('en-ZA', { day: 'numeric', month: 'long', year: 'numeric' }));
      updateSession({ scenario: 'too-early' });
      setStep('blocked');
    } else if (daysSince >= 90) {
      updateSession({ scenario: 'routine-rescreen' });
      setLocation('/disease-selection');
    } else {
      updateSession({ scenario: 'proceed' });
      setLocation('/disease-selection');
    }
  };

  const progressStep = step === 'step1' ? 1 : step === 'step2a' ? 2 : step === 'step2b' ? 3 : 3;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <div className="gradient-nova text-white p-4 flex items-center gap-3">
        <button onClick={() => step === 'step1' ? setLocation('/') : setStep(step === 'step2b' ? 'step2a' : 'step1')} className="p-1 hover:bg-white/20 rounded-full">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1">
          <h1 className="font-bold text-base">Patient Status Check</h1>
          <p className="text-blue-100 text-xs">Phase 1 of 6</p>
        </div>
        <div className="flex gap-1">
          {[1,2,3].map(n => (
            <div key={n} className={`w-2 h-2 rounded-full ${n <= progressStep ? 'bg-white' : 'bg-white/30'}`} />
          ))}
        </div>
      </div>

      <div className="flex-1 p-6 flex flex-col">
        {step === 'step1' && (
          <div className="flex-1 flex flex-col">
            <div className="mb-6">
              <div className="w-12 h-12 bg-blue-100 rounded-2xl flex items-center justify-center mb-4">
                <Clock className="w-6 h-6 text-blue-600" />
              </div>
              <h2 className="text-xl font-bold text-gray-900 mb-2">Treatment History</h2>
              <p className="text-gray-600 text-sm leading-relaxed">
                Have you taken or completed any medicine for an STI or discharge in the last few weeks?
              </p>
            </div>

            <div className="space-y-3 flex-1">
              <button
                onClick={handleTreated}
                className="w-full text-left p-4 rounded-2xl border-2 border-gray-200 bg-white hover:border-blue-400 hover:bg-blue-50 transition-all group"
              >
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0 mt-0.5 group-hover:bg-green-200">
                    <CheckCircle className="w-4 h-4 text-green-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">Yes, I finished it all</p>
                    <p className="text-sm text-gray-500 mt-0.5">I completed my full course of treatment</p>
                  </div>
                </div>
              </button>

              <button
                onClick={handleMissed}
                className="w-full text-left p-4 rounded-2xl border-2 border-gray-200 bg-white hover:border-orange-400 hover:bg-orange-50 transition-all group"
              >
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center flex-shrink-0 mt-0.5 group-hover:bg-orange-200">
                    <AlertTriangle className="w-4 h-4 text-orange-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">No, I didn't take it / missed it</p>
                    <p className="text-sm text-gray-500 mt-0.5">I was given medicine but didn't take it properly</p>
                  </div>
                </div>
              </button>

              <button
                onClick={handleNotTreated}
                className="w-full text-left p-4 rounded-2xl border-2 border-gray-200 bg-white hover:border-blue-400 hover:bg-blue-50 transition-all group"
              >
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0 mt-0.5 group-hover:bg-blue-200">
                    <Clock className="w-4 h-4 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">No, I haven't been treated yet</p>
                    <p className="text-sm text-gray-500 mt-0.5">This is my first time testing</p>
                  </div>
                </div>
              </button>
            </div>
          </div>
        )}

        {step === 'step2a' && (
          <div className="flex-1 flex flex-col">
            <div className="mb-6">
              <div className="w-12 h-12 bg-purple-100 rounded-2xl flex items-center justify-center mb-4">
                <Activity className="w-6 h-6 text-purple-600" />
              </div>
              <h2 className="text-xl font-bold text-gray-900 mb-2">How are you feeling?</h2>
              <p className="text-gray-600 text-sm leading-relaxed">
                After completing your treatment, how would you describe your symptoms right now?
              </p>
            </div>

            <div className="space-y-3 flex-1">
              <button
                onClick={handleSymptomsBetter}
                className="w-full text-left p-4 rounded-2xl border-2 border-gray-200 bg-white hover:border-green-400 hover:bg-green-50 transition-all group"
              >
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <CheckCircle className="w-4 h-4 text-green-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">I feel 100% better / no symptoms</p>
                    <p className="text-sm text-gray-500 mt-0.5">No discharge, itching, or pain</p>
                  </div>
                </div>
              </button>

              <button
                onClick={handleSymptomsWorse}
                className="w-full text-left p-4 rounded-2xl border-2 border-gray-200 bg-white hover:border-red-400 hover:bg-red-50 transition-all group"
              >
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <AlertTriangle className="w-4 h-4 text-red-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">I still have discharge, itching, or pain</p>
                    <p className="text-sm text-gray-500 mt-0.5">Symptoms have not fully gone away</p>
                  </div>
                </div>
              </button>
            </div>
          </div>
        )}

        {step === 'step2b' && (
          <div className="flex-1 flex flex-col">
            <div className="mb-6">
              <div className="w-12 h-12 bg-indigo-100 rounded-2xl flex items-center justify-center mb-4">
                <Calendar className="w-6 h-6 text-indigo-600" />
              </div>
              <h2 className="text-xl font-bold text-gray-900 mb-2">Last Dose Date</h2>
              <p className="text-gray-600 text-sm leading-relaxed">
                About what date did you take your last dose of medicine? This helps us check if it's the right time to test.
              </p>
            </div>

            <div className="bg-white rounded-2xl border-2 border-gray-200 p-4 mb-4">
              <label className="text-sm font-medium text-gray-700 mb-2 block">Select date of last dose</label>
              <input
                type="date"
                value={lastDoseDate}
                max={new Date().toISOString().split('T')[0]}
                onChange={e => setLastDoseDate(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="bg-blue-50 rounded-2xl p-4 mb-6 border border-blue-100">
              <p className="text-blue-700 text-xs leading-relaxed">
                <strong>Why we ask:</strong> Running a test too soon after treatment can show a false positive — remnants of dead bacteria can still trigger a positive line. We'll check if it's safe to proceed.
              </p>
            </div>

            <button
              onClick={handleDateSubmit}
              disabled={!lastDoseDate}
              className="w-full bg-nova-blue text-white font-bold py-4 rounded-2xl text-base disabled:opacity-40 disabled:cursor-not-allowed hover:bg-blue-700 transition-colors mt-auto"
            >
              Check Timing
            </button>
          </div>
        )}

        {step === 'blocked' && (
          <div className="flex-1 flex flex-col items-center justify-center text-center">
            <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mb-6">
              <AlertTriangle className="w-10 h-10 text-red-600" />
            </div>
            <h2 className="text-2xl font-bold text-red-700 mb-4">Please Stop</h2>
            <div className="bg-red-50 border-2 border-red-200 rounded-2xl p-5 mb-6 text-left">
              <p className="text-red-800 text-sm leading-relaxed">
                Because you completed treatment <strong>less than 4 weeks ago</strong> and feel fine, running this test right now will show a <strong>false positive</strong>.
              </p>
              <p className="text-red-700 text-sm leading-relaxed mt-3">
                Remnants of dead bacteria can still trigger a positive result on the test strip.
              </p>
              <div className="mt-4 bg-white rounded-xl p-3 border border-red-200">
                <p className="text-red-900 text-sm font-semibold">📅 Please test again after:</p>
                <p className="text-red-700 text-lg font-bold mt-1">{blockReason}</p>
                <p className="text-red-600 text-xs mt-1">(3 months after your treatment date)</p>
              </div>
            </div>
            <p className="text-gray-600 text-sm mb-6">Keep your test kit safely stored for use on the recommended date.</p>
            <button
              onClick={() => setLocation('/')}
              className="w-full bg-gray-800 text-white font-bold py-4 rounded-2xl"
            >
              Return Home
            </button>
          </div>
        )}
      </div>

      <div className="px-6 pb-6">
        <p className="text-center text-xs text-gray-400">
          Nexus Health Technologies — Confidential
        </p>
      </div>
    </div>
  );
}
