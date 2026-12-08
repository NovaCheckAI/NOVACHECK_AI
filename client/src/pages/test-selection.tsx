import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useLocation } from "wouter";
import { ArrowLeft, TestTubeDiagonal, Droplet, ChevronRight, CheckCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { LanguageSelector } from "@/components/language-selector";
import { useState, useEffect } from "react";

export default function TestSelection() {
  const [, setLocation] = useLocation();
  const { t } = useTranslation();
  const [testData, setTestData] = useState<any>({});

  useEffect(() => {
    const loadData = async () => {
      const { getTestData } = await import('@/lib/storage-utils');
      const data = getTestData();
      setTestData(data);
    };
    loadData();
  }, []);

  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="bg-nova-blue text-white p-4 flex items-center relative">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLocation('/personal-details')}
          className="mr-4 text-white hover:bg-white/20"
          data-testid="back-button"
        >
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <h2 className="text-lg font-semibold">Enter your results</h2>
        <div className="absolute top-2 right-4">
          <LanguageSelector />
        </div>
      </div>

      <div className="p-6">
        <div className="mb-6">
          <div className="flex items-center mb-4">
            <div className="w-8 h-8 bg-nova-blue text-white rounded-full flex items-center justify-center text-sm font-bold mr-3">2</div>
            <span className="text-gray-700 font-medium">Choose Your Tests</span>
          </div>
        </div>

        {/* Test Panel Cards */}
        <div className="space-y-4">
          {/* STD Blood Panel 1 */}
          <Card className="border border-gray-200 hover:border-nova-blue transition-colors cursor-pointer" onClick={() => setLocation('/std-test')} data-testid="card-panel1">
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center mb-2">
                    <Droplet className="w-6 h-6 text-purple-500 mr-3" />
                    <h3 className="font-semibold text-gray-900">{t('test_selection.panel1.title')}</h3>
                    {testData.stdResults && Object.values(testData.stdResults).every(result => result && result !== '') && Object.keys(testData.stdResults).length > 0 && (
                      <CheckCircle className="w-5 h-5 text-green-500 ml-2" />
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(t('test_selection.panel1.pathogens', { returnObjects: true }) as string[]).map((pathogen: string, index: number) => (
                      <span key={index} className="px-2 py-1 bg-purple-100 text-purple-800 text-xs rounded-full">{pathogen}</span>
                    ))}
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-400" />
              </div>
            </CardContent>
          </Card>

          {/* STD Blood Panel 2 */}
          <Card className="border border-gray-200 hover:border-nova-blue transition-colors cursor-pointer" onClick={() => setLocation('/blood-test')} data-testid="card-panel2">
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center mb-2">
                    <Droplet className="w-6 h-6 text-red-500 mr-3" />
                    <h3 className="font-semibold text-gray-900">{t('test_selection.panel2.title')}</h3>
                    {testData.bloodResults && Object.values(testData.bloodResults).every(result => result && result !== '') && Object.keys(testData.bloodResults).length > 0 && (
                      <CheckCircle className="w-5 h-5 text-green-500 ml-2" />
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(t('test_selection.panel2.pathogens', { returnObjects: true }) as string[]).map((pathogen: string, index: number) => (
                      <span key={index} className="px-2 py-1 bg-red-100 text-red-800 text-xs rounded-full">{pathogen}</span>
                    ))}
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-400" />
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="mt-6 bg-blue-50 border-blue-200">
          <CardContent className="p-4">
            <div className="flex flex-col items-center text-center">
              <h4 className="font-medium text-blue-900 mb-3">How to Read Your Results</h4>
              <img 
                src="/attached_assets/Untitled design_1755595577297.png" 
                alt="Test result reading guide showing positive, negative and invalid results" 
                className="w-full max-w-md mb-2"
              />
              <p className="text-xs text-blue-700">Use this guide to interpret your test strip results correctly</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
