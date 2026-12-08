import { useEffect } from "react";
import { useLocation } from "wouter";
import { ArrowLeft, ChevronRight, FlaskConical, TestTube2 } from "lucide-react";
import { getSession, updateSession } from "@/lib/session";
import { CASSETTE_KIT_PROFILES, type CassetteKitId } from "@shared/cassette-kits";
import { getScannableDisease } from "@shared/diseases";
import vaginalKitPhoto from "@assets/CA-GV-TV_cassette_1795358666549.jpeg";
import urethralKitPhoto from "@assets/CHl-Gon_Cassette_1795358666550.jpeg";
import bloodKitPhoto from "@assets/HIV-Syphillis_Panel-HBSAg-HCV_Cassette_1795358666551.jpeg";

const kitPhotos: Record<CassetteKitId, string> = {
  "vaginal-ca-tv-gv": vaginalKitPhoto,
  "urethral-chlamydia-gonorrhea": urethralKitPhoto,
  "blood-hbsag-hcv-hiv-syphilis": bloodKitPhoto,
};

export default function DiseaseSelection() {
  const [, setLocation] = useLocation();

  useEffect(() => {
    const session = getSession();
    if (!session.consented) {
      setLocation("/consent");
      return;
    }
  }, [setLocation]);

  const startScan = (kitId?: CassetteKitId) => {
    updateSession({
      selectedKitId: kitId,
      verifiedKitCode: undefined,
      dataCollectionId: crypto.randomUUID(),
      backendSaved: false,
      dataCollectionUpdateToken: undefined,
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
      <header className="gradient-nova text-white px-4 py-4 flex items-center gap-3">
        <button
          onClick={() => setLocation("/timing-check")}
          className="p-1.5 hover:bg-white/15 rounded-full"
          aria-label="Go back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
            <h1 className="font-bold text-lg">Choose your test kit</h1>
            <p className="text-blue-100 text-xs">Select the matching kit before scanning</p>
        </div>
      </header>

      <main className="flex-1 p-4 pb-8 space-y-4">
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex gap-3">
          <FlaskConical className="w-5 h-5 text-blue-700 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-blue-950 text-sm">Choose one of the three configured kits</p>
            <p className="text-blue-800 text-xs mt-1 leading-relaxed">
              Select the matching cassette profile. The printed NovaCheck kit QR must be visible during capture.
            </p>
          </div>
        </div>

        <button
          onClick={() => startScan()}
          className="w-full rounded-2xl border-2 border-blue-600 bg-white p-4 text-left shadow-sm hover:bg-blue-50"
        >
          <span className="block font-semibold text-blue-900">Identify kit from its QR</span>
          <span className="mt-1 block text-sm text-slate-600">
            The printed code selects the matching profile automatically. A missing or unsupported code is rejected.
          </span>
        </button>

        {CASSETTE_KIT_PROFILES.map((kit) => (
          <article key={kit.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="grid grid-cols-[112px_1fr] gap-4 p-4">
              <div className="h-32 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center overflow-hidden">
                <img src={kitPhotos[kit.id]} alt={`${kit.name} cassette`} className="h-full w-full object-contain" />
              </div>
              <div className="min-w-0">
                <h2 className="font-semibold text-slate-900 leading-snug">{kit.name}</h2>
                <p className="mt-1 font-mono text-[11px] text-blue-700">{kit.kitCode}</p>
                <p className="mt-1 text-xs text-slate-500">Specimen profile: {kit.specimen}</p>
                <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Tests in this kit</p>
                <ul className="mt-1 space-y-0.5 text-sm text-slate-700">
                  {kit.diseaseKeys.map((key) => {
                    const disease = getScannableDisease(key);
                    return <li key={key} className="flex items-center gap-2"><TestTube2 className="h-3.5 w-3.5 text-blue-600" />{disease?.fullName ?? key}</li>;
                  })}
                </ul>
              </div>
            </div>
            <div className="border-t border-slate-100 p-3">
              <button
                onClick={() => startScan(kit.id)}
                className="w-full rounded-xl bg-blue-600 py-3 font-semibold text-white flex items-center justify-center gap-2 hover:bg-blue-700"
              >
                Scan this kit
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </article>
        ))}

        <p className="px-1 text-xs leading-relaxed text-slate-500">
          Follow the package insert for specimen collection and reading time. NovaCheck analyses the cassette image; it does not verify specimen type.
        </p>
      </main>
    </div>
  );
}