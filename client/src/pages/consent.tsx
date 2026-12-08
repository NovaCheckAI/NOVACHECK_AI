import { useState, useRef } from "react";
import { useLocation } from "wouter";
import { Shield, ChevronRight, X, Lock, CheckCircle } from "lucide-react";
import { updateSession } from "@/lib/session";

export default function Consent() {
  const [, setLocation] = useLocation();
  const [accepted, setAccepted] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const handleDecline = () => {
    setLocation('/');
  };

  const handleAccept = () => {
    setAccepted(true);
    updateSession({ consented: true });
    setTimeout(() => setLocation('/identity'), 500);
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <div className="gradient-nova text-white px-4 py-4 flex items-center gap-3 flex-shrink-0">
        <Shield className="w-5 h-5 flex-shrink-0" />
        <div className="flex-1">
          <h1 className="font-bold text-base leading-tight">Data Protection & Medical Disclaimer</h1>
          <p className="text-blue-100 text-xs">Please read carefully before proceeding</p>
        </div>
        <div className="flex items-center gap-1 bg-white/20 px-2 py-1 rounded-lg">
          <Lock className="w-3 h-3" />
          <span className="text-xs font-medium">Camera Locked</span>
        </div>
      </div>

      {/* App / Controller info */}
      <div className="bg-white border-b border-gray-200 px-4 py-3 flex-shrink-0">
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span><span className="font-semibold text-gray-700">Application:</span> NovaCheck AI</span>
          <span><span className="font-semibold text-gray-700">Data Controller:</span> Nexus Health Technologies</span>
        </div>
      </div>

      {/* Scrollable content */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-4 py-4 space-y-5"
      >
        {/* Section: How Your Test is Verified */}
        <Section title="HOW YOUR TEST IS VERIFIED BY A CLINICIAN">
          <p className="text-gray-600 text-sm leading-relaxed mb-3">
            <strong className="text-gray-800">NovaCheck AI</strong> does not independently issue medical diagnoses. This platform serves as a secure processing bridge between your multiplex testing kit and a licensed South African medical professional.
          </p>
          <BulletItem
            title="Automated Assistance"
            body="Our AI analyzes the visual line density of your test kit to prepare a preliminary reading."
          />
          <BulletItem
            title="Professional Verification"
            body="This reading, along with the anonymised image of your test lines, is securely routed to a clinician portal."
          />
          <BulletItem
            title="Final Sign-off & Prescription"
            body="A registered medical practitioner (HPCSA Doctor) or an authorised primary healthcare nurse (SANC Nurse) will personally review your test strip. No prescription or treatment plan will be generated until a clinician applies their legal Advanced Electronic Signature (AES) to your file."
          />
        </Section>

        {/* Section: Privacy & POPIA */}
        <Section title="1. Your Privacy and Data Anonymisation (POPIA)">
          <p className="text-gray-600 text-sm leading-relaxed mb-3">
            To ensure absolute confidentiality regarding sensitive screening parameters, NovaCheck AI utilizes an automated privacy engine:
          </p>
          <BulletItem
            title="Visual Anonymisation"
            body="The photo you take is immediately cropped within a volatile memory sandbox to completely isolate the test kit lines. Ambient details (such as facial reflections, hands, or room backgrounds) are permanently destroyed before transmission."
          />
          <BulletItem
            title="Metadata Stripping"
            body="All embedded file headers (including GPS tracking coordinates, device types, and network timestamps) are scrubbed."
          />
          <BulletItem
            title="Secure Portal Transmission"
            body="The clean, cropped test strip and its text outcome are routed to the clinician portal using end-to-end TLS 1.3 encryption. Your permanent personal identification is never coupled with this data on our public servers."
          />
        </Section>

        {/* Section: Clinician Sign-off Framework */}
        <Section title="2. Clinician Sign-off Framework">
          <BulletItem
            title="HPCSA-Registered Doctor"
            body="May authorise a full formulary treatment plan applicable to all positive results."
          />
          <BulletItem
            title="SANC-Registered Nurse"
            body="May authorise treatment within the Standard Treatment Guidelines (STG) for Primary Health Care under Section 56(6) of the Nursing Act."
          />
          <p className="text-gray-600 text-sm leading-relaxed mt-2">
            Both professionals apply a legally binding <strong>Advanced Electronic Signature (AES)</strong> as defined under the Electronic Communications and Transactions Act (ECT Act) before any treatment recommendation is finalised.
          </p>
        </Section>

        {/* Section: Consent Statement */}
        <Section title="3. Your Consent">
          <p className="text-gray-600 text-sm leading-relaxed mb-3">
            By tapping <strong>"I Consent to Professional Verification"</strong> below, you acknowledge and agree to the following:
          </p>
          <div className="space-y-2">
            {[
              "You are 18 years of age or older, or are using this application under the supervision of a parent or guardian.",
              "You understand that this application is a clinical support tool and not a substitute for direct medical consultation.",
              "You consent to your anonymised test strip image and preliminary AI reading being transmitted to a licensed South African clinician for professional review.",
              "You understand that no prescription or treatment plan is generated automatically — all treatment recommendations require clinician sign-off.",
              "You have read and understood NovaCheck AI's data handling practices as described in this notice, in compliance with the Protection of Personal Information Act (POPIA) No. 4 of 2013.",
            ].map((text, i) => (
              <div key={i} className="flex items-start gap-2">
                <span className="w-5 h-5 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">{i + 1}</span>
                <p className="text-gray-600 text-sm leading-relaxed">{text}</p>
              </div>
            ))}
          </div>
        </Section>

        {/* End spacer so the scroll target is fully clear of the sticky buttons */}
        <div className="h-2" />
        <p className="text-center text-xs text-gray-400 pb-2">
          Nexus Health Technologies · NovaCheck AI · POPIA Compliant
        </p>
      </div>

      {/* Sticky action buttons */}
      <div className="bg-white border-t border-gray-200 p-4 space-y-3 flex-shrink-0 shadow-lg">
        <button
          onClick={handleAccept}
          disabled={accepted}
          className={`w-full font-bold py-4 rounded-2xl text-base flex items-center justify-center gap-2 transition-all ${
            accepted
              ? 'bg-green-500 text-white'
              : 'bg-blue-600 text-white hover:bg-blue-700 active:scale-95'
          }`}
        >
          {accepted ? (
            <>
              <CheckCircle className="w-5 h-5" />
              Consent Recorded — Proceeding…
            </>
          ) : (
            <>
              <ChevronRight className="w-5 h-5" />
              I Consent to Professional Verification
            </>
          )}
        </button>

        <button
          onClick={handleDecline}
          disabled={accepted}
          className="w-full border-2 border-gray-200 text-gray-600 font-semibold py-3 rounded-2xl text-sm flex items-center justify-center gap-2 hover:border-red-300 hover:text-red-600 transition-all"
        >
          <X className="w-4 h-4" />
          Decline &amp; Exit
        </button>

      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm">
      <div className="bg-gray-900 px-4 py-2.5">
        <h2 className="text-white font-bold text-xs tracking-wider uppercase">{title}</h2>
      </div>
      <div className="p-4">{children}</div>
    </div>
  );
}

function BulletItem({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex items-start gap-3 mb-3">
      <div className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0 mt-1.5" />
      <p className="text-gray-600 text-sm leading-relaxed">
        <strong className="text-gray-800">{title}:</strong> {body}
      </p>
    </div>
  );
}
