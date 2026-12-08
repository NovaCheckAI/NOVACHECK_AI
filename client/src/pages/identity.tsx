import { useState } from "react";
import { useLocation } from "wouter";
import { ArrowLeft, User, EyeOff, ChevronRight, MapPin } from "lucide-react";
import { updateSession, type PatientIdentity } from "@/lib/session";
import { SA_LOCATIONS } from "@/lib/sa-locations";

type Mode = 'choose' | 'anonymous' | 'named';

export default function Identity() {
  const [, setLocation] = useLocation();
  const [mode, setMode] = useState<Mode>('choose');

  // anonymous fields
  const [sex, setSex] = useState<'Male' | 'Female' | ''>('');
  const [age, setAge] = useState('');
  const [province, setProvince] = useState('');
  const [municipality, setMunicipality] = useState('');
  const [suburb, setSuburb] = useState('');

  // named fields
  const [firstName, setFirstName] = useState('');
  const [surname, setSurname] = useState('');
  const [idOrPhone, setIdOrPhone] = useState('');

  const provinces = Object.keys(SA_LOCATIONS).sort();
  const municipalities = province ? Object.keys(SA_LOCATIONS[province]).sort() : [];
  const suburbs = province && municipality ? SA_LOCATIONS[province][municipality] : [];

  const handleAnonSubmit = () => {
    if (!sex || !age || !province || !municipality || !suburb) return;
    const identity: PatientIdentity = {
      mode: 'anonymous',
      sex,
      age: parseInt(age),
      province,
      municipality,
      suburb,
    };
    updateSession({ identity });
    setLocation('/timing-check');
  };

  const handleNamedSubmit = () => {
    if (!firstName || !surname) return;
    const identity: PatientIdentity = {
      mode: 'named',
      firstName,
      surname,
      idOrPhone: idOrPhone || undefined,
    };
    updateSession({ identity });
    setLocation('/timing-check');
  };

  const anonValid = sex && age && parseInt(age) > 0 && parseInt(age) < 120 && province && municipality && suburb;
  const namedValid = firstName.trim() && surname.trim();

  if (mode === 'choose') {
    return (
      <div className="min-h-screen flex flex-col">
        <div className="gradient-nova text-white p-4 flex items-center gap-3">
          <button onClick={() => setLocation('/')} className="p-1 hover:bg-white/20 rounded-full">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="font-bold text-base">Test Registration</h1>
            <p className="text-blue-100 text-xs">Step 1 of 6</p>
          </div>
        </div>

        <div className="flex-1 p-6 flex flex-col justify-center">
          <div className="mb-8 text-center">
            <h2 className="text-xl font-bold text-gray-900 mb-2">How would you like to proceed?</h2>
            <p className="text-gray-500 text-sm leading-relaxed">
              Choose whether to register your name or proceed anonymously. Both options are safe and confidential.
            </p>
          </div>

          <div className="space-y-4">
            <button
              onClick={() => setMode('anonymous')}
              className="w-full bg-white border-2 border-gray-200 rounded-2xl p-5 text-left hover:border-blue-400 hover:shadow-md transition-all group"
            >
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center flex-shrink-0 group-hover:bg-purple-200 transition-colors">
                  <EyeOff className="w-6 h-6 text-purple-600" />
                </div>
                <div className="flex-1">
                  <p className="font-bold text-gray-900 text-base">Anonymous</p>
                  <p className="text-gray-500 text-sm mt-1 leading-relaxed">
                    No name stored. We collect only your sex, age, and location for health statistics.
                  </p>
                  <span className="inline-block mt-2 text-xs bg-purple-100 text-purple-700 font-semibold px-2 py-0.5 rounded-full">
                    Recommended for privacy
                  </span>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-400 flex-shrink-0 mt-1" />
              </div>
            </button>

            <button
              onClick={() => setMode('named')}
              className="w-full bg-white border-2 border-gray-200 rounded-2xl p-5 text-left hover:border-blue-400 hover:shadow-md transition-all group"
            >
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center flex-shrink-0 group-hover:bg-blue-200 transition-colors">
                  <User className="w-6 h-6 text-blue-600" />
                </div>
                <div className="flex-1">
                  <p className="font-bold text-gray-900 text-base">Not Anonymous</p>
                  <p className="text-gray-500 text-sm mt-1 leading-relaxed">
                    Register with your name and ID/contact number for clinical follow-up.
                  </p>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-400 flex-shrink-0 mt-1" />
              </div>
            </button>
          </div>
        </div>

        <div className="p-4 text-center">
          <p className="text-xs text-gray-400">All data is stored locally on this device only.</p>
        </div>
      </div>
    );
  }

  if (mode === 'anonymous') {
    return (
      <div className="min-h-screen flex flex-col">
        <div className="gradient-nova text-white p-4 flex items-center gap-3">
          <button onClick={() => setMode('choose')} className="p-1 hover:bg-white/20 rounded-full">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="font-bold text-base">Anonymous Registration</h1>
            <p className="text-blue-100 text-xs">Step 1 of 6 — No name required</p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          <div className="bg-purple-50 border border-purple-200 rounded-2xl p-3 flex items-start gap-2">
            <EyeOff className="w-4 h-4 text-purple-600 flex-shrink-0 mt-0.5" />
            <p className="text-purple-700 text-xs">
              <strong>Anonymous mode:</strong> No name or personal ID is collected. The information below is used only for anonymous health statistics.
            </p>
          </div>

          {/* Sex */}
          <div>
            <label className="block text-sm font-semibold text-gray-800 mb-2">Sex <span className="text-red-500">*</span></label>
            <div className="grid grid-cols-2 gap-3">
              {(['Male', 'Female'] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setSex(s)}
                  className={`py-3 rounded-xl border-2 font-semibold text-sm transition-all ${
                    sex === s
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-gray-200 bg-white text-gray-700 hover:border-blue-300'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Age */}
          <div>
            <label className="block text-sm font-semibold text-gray-800 mb-2">Age <span className="text-red-500">*</span></label>
            <input
              type="number"
              min="1"
              max="119"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              placeholder="Enter your age"
              className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 text-gray-900 text-sm focus:border-blue-400 focus:outline-none"
            />
          </div>

          {/* Location */}
          <div>
            <label className="block text-sm font-semibold text-gray-800 mb-1 flex items-center gap-1">
              <MapPin className="w-4 h-4 text-blue-500" />
              Location <span className="text-red-500">*</span>
            </label>
            <p className="text-gray-400 text-xs mb-3">Province → Municipality → Suburb / Town</p>

            {/* Province */}
            <div className="mb-3">
              <label className="block text-xs text-gray-500 font-medium mb-1">Province</label>
              <select
                value={province}
                onChange={(e) => { setProvince(e.target.value); setMunicipality(''); setSuburb(''); }}
                className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 text-gray-900 text-sm focus:border-blue-400 focus:outline-none bg-white"
              >
                <option value="">— Select Province —</option>
                {provinces.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>

            {/* Municipality */}
            {province && (
              <div className="mb-3">
                <label className="block text-xs text-gray-500 font-medium mb-1">Municipality / District</label>
                <select
                  value={municipality}
                  onChange={(e) => { setMunicipality(e.target.value); setSuburb(''); }}
                  className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 text-gray-900 text-sm focus:border-blue-400 focus:outline-none bg-white"
                >
                  <option value="">— Select Municipality —</option>
                  {municipalities.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
            )}

            {/* Suburb / Town */}
            {municipality && (
              <div>
                <label className="block text-xs text-gray-500 font-medium mb-1">Suburb / Town</label>
                <select
                  value={suburb}
                  onChange={(e) => setSuburb(e.target.value)}
                  className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 text-gray-900 text-sm focus:border-blue-400 focus:outline-none bg-white"
                >
                  <option value="">— Select Suburb / Town —</option>
                  {suburbs.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <button
            onClick={handleAnonSubmit}
            disabled={!anonValid}
            className={`w-full font-bold py-4 rounded-2xl text-base flex items-center justify-center gap-2 transition-all ${
              anonValid
                ? 'bg-blue-600 text-white hover:bg-blue-700'
                : 'bg-gray-200 text-gray-400 cursor-not-allowed'
            }`}
          >
            Continue
            <ChevronRight className="w-5 h-5" />
          </button>

          <div className="h-4" />
        </div>
      </div>
    );
  }

  // Named mode
  return (
    <div className="min-h-screen flex flex-col">
      <div className="gradient-nova text-white p-4 flex items-center gap-3">
        <button onClick={() => setMode('choose')} className="p-1 hover:bg-white/20 rounded-full">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="font-bold text-base">Patient Registration</h1>
          <p className="text-blue-100 text-xs">Step 1 of 6</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-3 flex items-start gap-2">
          <User className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
          <p className="text-blue-700 text-xs">
            Your name will be stored only on this device and is used for clinical follow-up purposes.
          </p>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-800 mb-2">First Name <span className="text-red-500">*</span></label>
          <input
            type="text"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            placeholder="Enter first name"
            className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 text-gray-900 text-sm focus:border-blue-400 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-800 mb-2">Surname <span className="text-red-500">*</span></label>
          <input
            type="text"
            value={surname}
            onChange={(e) => setSurname(e.target.value)}
            placeholder="Enter surname"
            className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 text-gray-900 text-sm focus:border-blue-400 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-800 mb-2">ID Number / Phone <span className="text-gray-400 font-normal">(optional)</span></label>
          <input
            type="text"
            value={idOrPhone}
            onChange={(e) => setIdOrPhone(e.target.value)}
            placeholder="SA ID or mobile number"
            className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 text-gray-900 text-sm focus:border-blue-400 focus:outline-none"
          />
        </div>

        <button
          onClick={handleNamedSubmit}
          disabled={!namedValid}
          className={`w-full font-bold py-4 rounded-2xl text-base flex items-center justify-center gap-2 transition-all ${
            namedValid
              ? 'bg-blue-600 text-white hover:bg-blue-700'
              : 'bg-gray-200 text-gray-400 cursor-not-allowed'
          }`}
        >
          Continue
          <ChevronRight className="w-5 h-5" />
        </button>

        <div className="h-4" />
      </div>
    </div>
  );
}
