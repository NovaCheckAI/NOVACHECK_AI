import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useLocation } from "wouter";
import { ArrowLeft, TestTube, Microscope } from "lucide-react";
import { useTranslation } from "react-i18next";
import { LanguageSelector } from "@/components/language-selector";

export default function TestKitSelection() {
  const [, setLocation] = useLocation();
  const { t } = useTranslation();

  const generateReferenceNumber = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let ref = 'NHT-';
    for (let i = 0; i < 8; i++) {
      ref += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return ref;
  };

  const selectTestKit = (kitType: string) => {
    localStorage.setItem('selectedTestKit', kitType);
    const existingRef = localStorage.getItem('patientReferenceNumber');
    if (!existingRef) {
      localStorage.setItem('patientReferenceNumber', generateReferenceNumber());
    }
    setLocation('/personal-details');
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      <div className="gradient-nova text-white p-6 relative">
        <div className="absolute top-4 right-4">
          <LanguageSelector />
        </div>
        <button 
          onClick={() => setLocation('/')}
          className="absolute top-4 left-4 p-2 hover:bg-white/10 rounded-full transition-colors"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
        
        <div className="text-center pt-8 pb-4">
          <h1 className="text-2xl font-bold mb-2">Select Your Test Kit</h1>
          <p className="text-blue-100">Choose the type of test kit you are using</p>
        </div>
      </div>

      <div className="p-6 space-y-6">
        <Card 
          className="cursor-pointer hover:shadow-xl transition-all duration-300 border-2 hover:border-blue-500 bg-white"
          onClick={() => selectTestKit('hiv-single')}
        >
          <CardContent className="p-6">
            <div className="flex items-start space-x-4">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
                <TestTube className="w-8 h-8 text-red-600" />
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-bold text-gray-900 mb-2">HIV Single Panel Test Kit</h3>
                <p className="text-gray-600 mb-3">
                  Rapid HIV screening test for detecting HIV-1 and HIV-2 antibodies
                </p>
                <ul className="text-sm text-gray-500 space-y-1">
                  <li>• Quick results in 15-20 minutes</li>
                  <li>• Simple finger-prick blood sample</li>
                  <li>• Confidential and accurate</li>
                </ul>
                <div className="mt-4">
                  <span className="inline-block bg-red-100 text-red-700 text-xs font-medium px-3 py-1 rounded-full">
                    HIV Testing
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card 
          className="cursor-pointer hover:shadow-xl transition-all duration-300 border-2 hover:border-purple-500 bg-white"
          onClick={() => selectTestKit('multiplex')}
        >
          <CardContent className="p-6">
            <div className="flex items-start space-x-4">
              <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center flex-shrink-0">
                <Microscope className="w-8 h-8 text-purple-600" />
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-bold text-gray-900 mb-2">Multiplex Panel Test Kit</h3>
                <p className="text-gray-600 mb-3">
                  Comprehensive STI screening covering multiple infections in one test
                </p>
                <ul className="text-sm text-gray-500 space-y-1">
                  <li>• Tests for 10+ STI pathogens</li>
                  <li>• Includes HIV, Syphilis, HSV, Chlamydia & more</li>
                  <li>• Complete sexual health screening</li>
                </ul>
                <div className="mt-4 flex flex-wrap gap-2">
                  <span className="inline-block bg-purple-100 text-purple-700 text-xs font-medium px-3 py-1 rounded-full">
                    Panel 1: 6 Pathogens
                  </span>
                  <span className="inline-block bg-blue-100 text-blue-700 text-xs font-medium px-3 py-1 rounded-full">
                    Panel 2: 4 Pathogens
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="text-center text-sm text-gray-500 mt-8">
          <p>Not sure which kit you have? Check the packaging for the test type.</p>
        </div>

        <div className="text-center mt-8 pt-4 border-t border-gray-200">
          <p className="text-xs text-gray-400">
            Developed and Managed by <span className="font-medium text-gray-600">Nexus Health Technologies</span>
          </p>
        </div>
      </div>
    </div>
  );
}
