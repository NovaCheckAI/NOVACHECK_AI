import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useLocation } from "wouter";
import { ArrowLeft, CheckCircle, AlertTriangle, XCircle, Phone, MapPin, Heart, Shield, Users, Calendar, FileText } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { LanguageSelector } from "@/components/language-selector";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function HIVResults() {
  const [, setLocation] = useLocation();
  const { t } = useTranslation();
  const { toast } = useToast();
  const [hivTestData, setHivTestData] = useState<any>(null);
  const [patientData, setPatientData] = useState<any>(null);

  useEffect(() => {
    const testData = localStorage.getItem('hivTestData');
    const patient = localStorage.getItem('patientData');
    
    if (!testData) {
      setLocation('/hiv-test');
      return;
    }
    
    setHivTestData(JSON.parse(testData));
    
    if (patient) {
      setPatientData(JSON.parse(patient));
    }
  }, [setLocation]);

  const submitForReviewMutation = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest('POST', '/api/test-results', data);
    },
    onSuccess: () => {
      toast({
        title: "Results Submitted",
        description: "Your HIV test results have been submitted for medical review.",
      });
      setLocation('/store-selection');
    },
    onError: (error) => {
      toast({
        title: "Submission Error",
        description: "Failed to submit results. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmitForReview = () => {
    const submissionData = {
      patientId: patientData?.id,
      testType: 'hiv-single',
      results: {
        hiv: hivTestData?.hivResult,
      },
      images: hivTestData?.testImages || [],
    };
    submitForReviewMutation.mutate(submissionData);
  };

  const result = hivTestData?.hivResult;

  const getResultDisplay = () => {
    switch (result) {
      case 'negative':
        return {
          icon: CheckCircle,
          title: 'HIV Negative',
          subtitle: 'Non-Reactive Result',
          bgColor: 'bg-green-500',
          borderColor: 'border-green-500',
          textColor: 'text-green-700',
          bgLight: 'bg-green-50',
        };
      case 'positive':
        return {
          icon: AlertTriangle,
          title: 'HIV Reactive',
          subtitle: 'Requires Confirmatory Testing',
          bgColor: 'bg-red-500',
          borderColor: 'border-red-500',
          textColor: 'text-red-700',
          bgLight: 'bg-red-50',
        };
      case 'invalid':
        return {
          icon: XCircle,
          title: 'Invalid Result',
          subtitle: 'Test Must Be Repeated',
          bgColor: 'bg-yellow-500',
          borderColor: 'border-yellow-500',
          textColor: 'text-yellow-700',
          bgLight: 'bg-yellow-50',
        };
      default:
        return {
          icon: AlertTriangle,
          title: 'Unknown',
          subtitle: 'No result recorded',
          bgColor: 'bg-gray-500',
          borderColor: 'border-gray-500',
          textColor: 'text-gray-700',
          bgLight: 'bg-gray-50',
        };
    }
  };

  const resultDisplay = getResultDisplay();
  const ResultIcon = resultDisplay.icon;

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <div className={`${resultDisplay.bgColor} text-white p-6 relative`}>
        <div className="absolute top-4 right-4">
          <LanguageSelector />
        </div>
        <button 
          onClick={() => setLocation('/hiv-test')}
          className="absolute top-4 left-4 p-2 hover:bg-white/10 rounded-full transition-colors"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
        
        <div className="text-center pt-8 pb-4">
          <ResultIcon className="w-16 h-16 mx-auto mb-3" />
          <h1 className="text-2xl font-bold mb-1">{resultDisplay.title}</h1>
          <p className="text-white/80">{resultDisplay.subtitle}</p>
        </div>
      </div>

      <div className="p-6 space-y-6">
        {patientData && (
          <Card className="border-2 border-gray-200">
            <CardContent className="p-4">
              <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
                <FileText className="w-5 h-5 mr-2 text-blue-600" />
                Patient Information
              </h3>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-gray-500">Name:</span>
                  <p className="font-medium">{patientData.firstName} {patientData.lastName}</p>
                </div>
                <div>
                  <span className="text-gray-500">ID Number:</span>
                  <p className="font-medium">{patientData.idNumber}</p>
                </div>
                <div>
                  <span className="text-gray-500">Age:</span>
                  <p className="font-medium">{patientData.age} years</p>
                </div>
                <div>
                  <span className="text-gray-500">Gender:</span>
                  <p className="font-medium capitalize">{patientData.gender}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {result === 'negative' && (
          <>
            <Card className={`border-2 ${resultDisplay.borderColor} ${resultDisplay.bgLight}`}>
              <CardContent className="p-5">
                <h3 className="font-bold text-lg text-green-800 mb-3 flex items-center">
                  <Shield className="w-5 h-5 mr-2" />
                  What This Means
                </h3>
                <p className="text-green-700 mb-4">
                  Your HIV test result is non-reactive (negative). This means that no HIV antibodies were detected in your sample at the time of testing.
                </p>
                <div className="bg-white p-3 rounded-lg">
                  <p className="text-sm text-gray-600">
                    <strong>Important:</strong> If you had a recent potential exposure (within the last 3 months), consider retesting after the window period, as antibodies may take time to develop.
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="border border-gray-200">
              <CardContent className="p-5">
                <h3 className="font-bold text-lg text-gray-900 mb-4 flex items-center">
                  <Heart className="w-5 h-5 mr-2 text-pink-500" />
                  Steps to Stay Protected
                </h3>
                <ul className="space-y-3">
                  <li className="flex items-start">
                    <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center mr-3 mt-0.5 flex-shrink-0">
                      <span className="text-green-600 text-sm font-bold">1</span>
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">Use Protection Consistently</p>
                      <p className="text-sm text-gray-600">Use condoms correctly during every sexual encounter</p>
                    </div>
                  </li>
                  <li className="flex items-start">
                    <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center mr-3 mt-0.5 flex-shrink-0">
                      <span className="text-green-600 text-sm font-bold">2</span>
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">Consider PrEP</p>
                      <p className="text-sm text-gray-600">Pre-exposure prophylaxis can prevent HIV if you're at higher risk</p>
                    </div>
                  </li>
                  <li className="flex items-start">
                    <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center mr-3 mt-0.5 flex-shrink-0">
                      <span className="text-green-600 text-sm font-bold">3</span>
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">Regular Testing</p>
                      <p className="text-sm text-gray-600">Test every 3-6 months if sexually active with multiple partners</p>
                    </div>
                  </li>
                  <li className="flex items-start">
                    <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center mr-3 mt-0.5 flex-shrink-0">
                      <span className="text-green-600 text-sm font-bold">4</span>
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">Know Your Partner's Status</p>
                      <p className="text-sm text-gray-600">Encourage partners to test regularly as well</p>
                    </div>
                  </li>
                </ul>
              </CardContent>
            </Card>
          </>
        )}

        {result === 'positive' && (
          <>
            <Card className={`border-2 ${resultDisplay.borderColor} ${resultDisplay.bgLight}`}>
              <CardContent className="p-5">
                <h3 className="font-bold text-lg text-red-800 mb-3 flex items-center">
                  <AlertTriangle className="w-5 h-5 mr-2" />
                  What This Means
                </h3>
                <p className="text-red-700 mb-4">
                  Your rapid HIV test has shown a reactive (positive) result. This is a preliminary result that <strong>requires confirmatory testing</strong> at a healthcare facility.
                </p>
                <div className="bg-white p-3 rounded-lg border border-red-200">
                  <p className="text-sm text-red-800 font-medium">
                    A reactive rapid test is NOT a diagnosis. Confirmatory laboratory testing is essential.
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="border border-gray-200">
              <CardContent className="p-5">
                <h3 className="font-bold text-lg text-gray-900 mb-4 flex items-center">
                  <Calendar className="w-5 h-5 mr-2 text-blue-500" />
                  Immediate Next Steps
                </h3>
                <ul className="space-y-3">
                  <li className="flex items-start">
                    <div className="w-6 h-6 bg-red-100 rounded-full flex items-center justify-center mr-3 mt-0.5 flex-shrink-0">
                      <span className="text-red-600 text-sm font-bold">1</span>
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">Get Confirmatory Testing</p>
                      <p className="text-sm text-gray-600">Visit a clinic or hospital for a laboratory blood test to confirm the result</p>
                    </div>
                  </li>
                  <li className="flex items-start">
                    <div className="w-6 h-6 bg-red-100 rounded-full flex items-center justify-center mr-3 mt-0.5 flex-shrink-0">
                      <span className="text-red-600 text-sm font-bold">2</span>
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">Speak to a Healthcare Provider</p>
                      <p className="text-sm text-gray-600">A doctor will explain your results and discuss treatment options</p>
                    </div>
                  </li>
                  <li className="flex items-start">
                    <div className="w-6 h-6 bg-red-100 rounded-full flex items-center justify-center mr-3 mt-0.5 flex-shrink-0">
                      <span className="text-red-600 text-sm font-bold">3</span>
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">Start Treatment Early</p>
                      <p className="text-sm text-gray-600">If confirmed, antiretroviral therapy (ART) is highly effective when started early</p>
                    </div>
                  </li>
                  <li className="flex items-start">
                    <div className="w-6 h-6 bg-red-100 rounded-full flex items-center justify-center mr-3 mt-0.5 flex-shrink-0">
                      <span className="text-red-600 text-sm font-bold">4</span>
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">Notify Partners</p>
                      <p className="text-sm text-gray-600">Consider informing sexual partners so they can also get tested</p>
                    </div>
                  </li>
                </ul>
              </CardContent>
            </Card>

            <Card className="border border-blue-200 bg-blue-50">
              <CardContent className="p-5">
                <h3 className="font-bold text-lg text-blue-900 mb-3 flex items-center">
                  <Users className="w-5 h-5 mr-2" />
                  Support Resources
                </h3>
                <ul className="space-y-2 text-sm text-blue-800">
                  <li className="flex items-center">
                    <Phone className="w-4 h-4 mr-2" />
                    <span>National AIDS Helpline: <strong>0800 012 322</strong> (Free, 24/7)</span>
                  </li>
                  <li className="flex items-center">
                    <MapPin className="w-4 h-4 mr-2" />
                    <span>Visit your nearest public clinic for free testing and counseling</span>
                  </li>
                </ul>
                <p className="mt-3 text-sm text-blue-700">
                  Remember: With proper treatment, people living with HIV can live long, healthy lives.
                </p>
              </CardContent>
            </Card>
          </>
        )}

        {result === 'invalid' && (
          <>
            <Card className={`border-2 ${resultDisplay.borderColor} ${resultDisplay.bgLight}`}>
              <CardContent className="p-5">
                <h3 className="font-bold text-lg text-yellow-800 mb-3 flex items-center">
                  <XCircle className="w-5 h-5 mr-2" />
                  What This Means
                </h3>
                <p className="text-yellow-700 mb-4">
                  Your test result is invalid, which means the test did not work correctly. This can happen due to various reasons and <strong>does not indicate your HIV status</strong>.
                </p>
              </CardContent>
            </Card>

            <Card className="border border-gray-200">
              <CardContent className="p-5">
                <h3 className="font-bold text-lg text-gray-900 mb-4">What to Do Next</h3>
                <ul className="space-y-3">
                  <li className="flex items-start">
                    <div className="w-6 h-6 bg-yellow-100 rounded-full flex items-center justify-center mr-3 mt-0.5 flex-shrink-0">
                      <span className="text-yellow-600 text-sm font-bold">1</span>
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">Repeat the Test</p>
                      <p className="text-sm text-gray-600">Use a new, unexpired test kit and follow the instructions carefully</p>
                    </div>
                  </li>
                  <li className="flex items-start">
                    <div className="w-6 h-6 bg-yellow-100 rounded-full flex items-center justify-center mr-3 mt-0.5 flex-shrink-0">
                      <span className="text-yellow-600 text-sm font-bold">2</span>
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">Check Test Kit Expiry</p>
                      <p className="text-sm text-gray-600">Ensure the kit is within its expiration date</p>
                    </div>
                  </li>
                  <li className="flex items-start">
                    <div className="w-6 h-6 bg-yellow-100 rounded-full flex items-center justify-center mr-3 mt-0.5 flex-shrink-0">
                      <span className="text-yellow-600 text-sm font-bold">3</span>
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">Visit a Clinic</p>
                      <p className="text-sm text-gray-600">If repeated tests are invalid, visit a healthcare facility for professional testing</p>
                    </div>
                  </li>
                </ul>
              </CardContent>
            </Card>
          </>
        )}

        <Button 
          onClick={handleSubmitForReview}
          disabled={submitForReviewMutation.isPending}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white py-4 rounded-xl font-semibold text-lg h-auto"
        >
          {submitForReviewMutation.isPending ? "Submitting..." : "Submit for Medical Review"}
        </Button>

        <p className="text-center text-sm text-gray-500">
          Your results will be reviewed by a licensed healthcare professional within 30 minutes.
        </p>

        <div className="text-center mt-4 pt-4 border-t border-gray-200">
          <p className="text-xs text-gray-400">
            Developed and Managed by <span className="font-medium text-gray-600">Nexus Health Technologies</span>
          </p>
        </div>
      </div>
    </div>
  );
}
