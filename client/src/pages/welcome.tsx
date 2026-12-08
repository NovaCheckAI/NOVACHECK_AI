import { useLocation } from "wouter";
import { Shield, ChevronRight } from "lucide-react";
import { clearSession } from "@/lib/session";
import novaLabsLogo from "@assets/IMG-20250727-WA0004_1753607493125.jpg";

export default function Welcome() {
  const [, setLocation] = useLocation();

  const handleStart = () => {
    clearSession();
    setLocation('/consent');
  };

  return (
    <div className="min-h-screen flex flex-col">
      <div className="gradient-nova text-white flex-1 flex flex-col items-center justify-center p-8 text-center relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none opacity-10">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="absolute border border-white rounded-full"
              style={{
                width: `${120 + i * 80}px`,
                height: `${120 + i * 80}px`,
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
              }}
            />
          ))}
        </div>

        <div className="relative z-10 max-w-sm w-full">
          <div className="w-28 h-28 mx-auto mb-6 rounded-full overflow-hidden border-4 border-white/30 shadow-xl">
            <img src={novaLabsLogo} alt="NovaLabs DX" className="w-full h-full object-contain" />
          </div>

          <div className="mb-2">
            <span className="inline-block bg-white/20 text-white text-xs font-semibold px-3 py-1 rounded-full tracking-widest uppercase mb-3">
              Multiplex STI Test
            </span>
          </div>

          <h1 className="text-3xl font-bold mb-3 leading-tight">
            Hello. Let's process<br />your health check.
          </h1>

          <p className="text-blue-100 text-base leading-relaxed mb-8">
            Please answer <strong className="text-white">3 quick questions</strong> before we guide you through reading your multiplex test strip.
          </p>

          <button
            onClick={handleStart}
            className="w-full bg-white text-blue-700 font-bold py-4 rounded-2xl text-lg flex items-center justify-center gap-2 shadow-lg hover:bg-blue-50 transition-colors"
          >
            Start Health Check
            <ChevronRight className="w-5 h-5" />
          </button>

          <div className="flex items-center justify-center mt-5 gap-2 text-blue-200 text-sm">
            <Shield className="w-4 h-4" />
            <span>100% private. No personal data stored.</span>
          </div>
        </div>
      </div>

      <div className="bg-white px-6 py-5">
        <p className="text-center text-xs text-gray-400">
          Developed and Managed by <span className="font-semibold text-gray-600">Nexus Health Technologies</span>
        </p>
      </div>
    </div>
  );
}
