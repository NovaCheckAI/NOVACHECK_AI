import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { useLocation } from "wouter";
import { ArrowLeft, TestTubeDiagonal, Microscope } from "lucide-react";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";


import { PreeclampsiaRiskAssessment } from "@/components/preeclampsia-risk-assessment";
import { useTranslation } from "react-i18next";
import { LanguageSelector } from "@/components/language-selector";

export default function ReviewResults() {
  const [, setLocation] = useLocation();
  const { t } = useTranslation();
  const { toast } = useToast();
  const [confirmed, setConfirmed] = useState(false);
  const [testData, setTestData] = useState<any>({});

  useEffect(() => {
    const loadData = async () => {
      const { getTestData } = await import('@/lib/storage-utils');
      const data = getTestData();
      setTestData(data);
    };
    loadData();
  }, []);

  const handleContinue = () => {
    if (!confirmed) {
      toast({
        title: "Confirmation Required",
        description: "Please confirm that all results and images are accurate.",
        variant: "destructive",
      });
      return;
    }

    setLocation('/store-selection');
  };

  const formatResult = (result: string) => {
    if (result === 'positive') return { text: 'Positive', color: 'text-red-600' };
    if (result === 'negative') return { text: 'Negative', color: 'text-green-600' };
    if (result === 'invalid') return { text: 'Invalid', color: 'text-yellow-600' };
    return { text: 'Not Set', color: 'text-gray-600' };
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="bg-nova-blue text-white p-4 flex items-center">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLocation('/std-test')}
          className="mr-4 text-white hover:bg-white/20"
        >
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <h2 className="text-lg font-semibold">Review Results</h2>
      </div>

      <div className="p-6">
        <div className="mb-6">
          <div className="flex items-center mb-4">
            <div className="w-8 h-8 bg-nova-blue text-white rounded-full flex items-center justify-center text-sm font-bold mr-3">3</div>
            <span className="text-gray-700 font-medium">Verify Information</span>
          </div>
        </div>

        {/* Results Summary */}
        <div className="space-y-4 mb-6">
          <h3 className="font-semibold text-gray-900">Test Results Summary</h3>
          
          {/* STD Results */}
          {testData.stdResults && (
            <Card className="border border-gray-200">
              <CardContent className="p-4">
                <h4 className="font-medium text-purple-700 mb-3 flex items-center">
                  <Microscope className="w-5 h-5 mr-2" />
                  STD Test Results
                </h4>
                <div className="grid grid-cols-1 gap-2">
                  <div className="flex justify-between">
                    <span>Gonorrhea</span>
                    <span className={`font-medium ${formatResult(testData.stdResults.gonorrhea).color}`}>
                      {formatResult(testData.stdResults.gonorrhea).text}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>TV (Trichomonas Vaginalis)</span>
                    <span className={`font-medium ${formatResult(testData.stdResults.tv).color}`}>
                      {formatResult(testData.stdResults.tv).text}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>BV (Bacterial Vaginosis)</span>
                    <span className={`font-medium ${formatResult(testData.stdResults.bv).color}`}>
                      {formatResult(testData.stdResults.bv).text}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Candida (Yeast Infection)</span>
                    <span className={`font-medium ${formatResult(testData.stdResults.candida).color}`}>
                      {formatResult(testData.stdResults.candida).text}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}


        </div>

        {/* Test Strip Image */}
        {testData.stdImage && (
          <div className="mb-6">
            <h3 className="font-semibold text-gray-900 mb-3">Uploaded Test Image</h3>
            <Card className="border border-gray-200">
              <CardContent className="p-4">
                <h4 className="font-medium text-purple-700 mb-2 flex items-center">
                  <Microscope className="w-4 h-4 mr-2" />
                  STD Test Strip
                </h4>
                <img 
                  src={testData.stdImage} 
                  alt="STD test strip" 
                  className="w-full h-40 object-cover rounded-lg border"
                />
              </CardContent>
            </Card>
          </div>
        )}



        {/* Download Notice */}
        {/* Pre-eclampsia Risk Assessment for Pregnant Women */}
        {(() => {
          const patientData = JSON.parse(localStorage.getItem('currentPatientData') || '{}');
          const medicalHistory = patientData.medicalHistory || testData.medicalHistory || {};
          
          if (medicalHistory.pregnancy === 'yes') {
            let riskScore = 0;
            let riskFactors = [];
            
            // Calculate risk score based on medical history
            if (medicalHistory.preeclampsiaHistory === 'yes') {
              riskScore += 5;
              riskFactors.push('Previous pre-eclampsia');
            }
            if (medicalHistory.firstPregnancy === 'yes') {
              riskScore += 2;
              riskFactors.push('First pregnancy');
            }
            if (medicalHistory.maternalAge === 'yes') {
              riskScore += 2;
              riskFactors.push('Advanced maternal age (>35)');
            }
            if (medicalHistory.highBloodPressure === true) {
              riskScore += 3;
              riskFactors.push('Chronic hypertension');
            }
            if (medicalHistory.diabetes === true) {
              riskScore += 3;
              riskFactors.push('Diabetes');
            }
            if (medicalHistory.kidneyDisease === true) {
              riskScore += 4;
              riskFactors.push('Kidney disease');
            }
            
            // Determine risk level
            let riskLevel = 'Low';
            let riskColor = 'text-green-600';
            let bgColor = 'bg-green-50';
            let borderColor = 'border-green-200';
            
            if (riskScore >= 7) {
              riskLevel = 'High';
              riskColor = 'text-red-600';
              bgColor = 'bg-red-50';
              borderColor = 'border-red-200';
            } else if (riskScore >= 4) {
              riskLevel = 'Moderate';
              riskColor = 'text-orange-600';
              bgColor = 'bg-orange-50';
              borderColor = 'border-orange-200';
            }
            
            return (
              <Card className={`mb-6 ${bgColor} ${borderColor}`}>
                <CardContent className="p-4">
                  <div className="flex items-start">
                    <TestTubeDiagonal className={`w-5 h-5 ${riskColor} mt-1 mr-3 flex-shrink-0`} />
                    <div className="flex-1">
                      <h4 className={`font-semibold ${riskColor} mb-2`}>Pre-eclampsia Risk Assessment</h4>
                      <div className="mb-3">
                        <span className="text-sm text-gray-600">Risk Level: </span>
                        <span className={`font-semibold ${riskColor}`}>{riskLevel} Risk</span>
                        <span className="text-sm text-gray-500 ml-2">(Score: {riskScore}/10)</span>
                      </div>
                      
                      {riskFactors.length > 0 && (
                        <div className="mb-3">
                          <p className="text-sm font-medium text-gray-700 mb-1">Risk Factors Identified:</p>
                          <ul className="list-disc list-inside text-sm text-gray-600">
                            {riskFactors.map((factor, index) => (
                              <li key={index}>{factor}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      
                      <div className="space-y-3 text-sm">
                        <div>
                          <p className="font-medium text-gray-700 mb-1">Recommended Actions:</p>
                          <ul className="list-disc list-inside text-gray-600 space-y-1">
                            <li>Schedule urgent gynecologist consultation within 1-2 weeks</li>
                            <li>Monitor blood pressure daily (target: &lt;140/90 mmHg)</li>
                            <li>Weekly urine protein tests</li>
                            {riskLevel === 'High' && <li>Consider low-dose aspirin therapy (consult doctor first)</li>}
                            <li>Monitor for symptoms: headaches, vision changes, upper abdominal pain</li>
                          </ul>
                        </div>
                        
                        <div>
                          <p className="font-medium text-gray-700 mb-1">Essential Tests to Request:</p>
                          <ul className="list-disc list-inside text-gray-600 space-y-1">
                            <li>24-hour urine protein collection</li>
                            <li>Complete blood count (CBC)</li>
                            <li>Liver function tests (ALT, AST)</li>
                            <li>Kidney function tests (creatinine, BUN)</li>
                            <li>Platelet count</li>
                            <li>Fetal ultrasound and Doppler studies</li>
                          </ul>
                        </div>
                        
                        {riskLevel === 'High' && (
                          <div className="p-3 bg-white rounded border border-red-200">
                            <p className="text-sm font-semibold text-red-700">⚠️ High Risk Alert:</p>
                            <p className="text-sm text-red-600 mt-1">
                              Contact your gynecologist immediately. Consider hospital evaluation if you experience 
                              severe headaches, vision changes, severe abdominal pain, or decreased fetal movement.
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          }
          return null;
        })()}

        <Card className="mb-6 bg-green-50 border-green-200">
          <CardContent className="p-4">
            <div className="flex items-start">
              <TestTubeDiagonal className="w-5 h-5 text-green-500 mt-1 mr-3 flex-shrink-0" />
              <div>
                <h4 className="font-medium text-green-900 mb-1">Results Download</h4>
                <p className="text-sm text-green-700">Your test results can be downloaded after completing the eScript generation process.</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex items-center mb-6 space-x-3">
          <Checkbox
            id="confirm-accuracy"
            checked={confirmed}
            onCheckedChange={(checked) => setConfirmed(checked as boolean)}
          />
          <label htmlFor="confirm-accuracy" className="text-sm text-gray-700">
            I confirm that all results and images are accurate and correctly recorded *
          </label>
        </div>

        <Button 
          onClick={handleContinue}
          className="w-full bg-nova-blue text-white py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors"
        >
          Continue to Store Selection
        </Button>
      </div>
    </div>
  );
}
