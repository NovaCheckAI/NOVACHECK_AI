import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useLocation } from "wouter";
import { CheckCircle, Pill, Shield, Download } from "lucide-react";
import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import { LanguageSelector } from "@/components/language-selector";

export default function Confirmation() {
  const [, setLocation] = useLocation();
  const { t } = useTranslation();
  const { toast } = useToast();
  const [prescription, setPrescription] = useState<any>(null);
  const [testData, setTestData] = useState<any>({});

  const submitForReviewMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/submit-for-review", data);
      return response.json();
    },
    onSuccess: (reviewData) => {
      setPrescription(reviewData);
      toast({
        title: "Test Results Submitted",
        description: "Your results have been sent to our doctor panel for review. You'll receive your prescription within 30 minutes.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to submit test results for review. Please try again.",
        variant: "destructive",
      });
    },
  });

  const createTestResultMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/test-results", data);
      return response.json();
    },
    onSuccess: (testResult) => {
      // Store test result ID for PDF download
      localStorage.setItem('currentTestResultId', testResult.id);
      
      // Submit test results for doctor review
      submitForReviewMutation.mutate({
        testResultId: testResult.id,
        storeInfo: {
          storeType: testData.storeSelection.storeType,
          province: testData.storeSelection.province,
          city: testData.storeSelection.city,
          specificStore: testData.storeSelection.specificStore,
        }
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to save test results. Please try again.",
        variant: "destructive",
      });
    },
  });

  useEffect(() => {
    const loadData = async () => {
      const patientId = localStorage.getItem('currentPatientId');
      
      if (patientId) {
        const { getTestData } = await import('@/lib/storage-utils');
        const parsedData = getTestData();
        setTestData(parsedData);
      
      // Create test result
      createTestResultMutation.mutate({
        patientId,
        stdResults: parsedData.stdResults,
        bloodResults: parsedData.bloodResults,
        uploadedImages: {
          std: parsedData.stdImageIds || [],
          blood: parsedData.bloodImageIds || [],
        },
        });
      }
    };
    loadData();
  }, []);

  const hasPositiveResults = () => {
    const results = testData;
    return (
      Object.values(results.stdResults || {}).includes('positive') ||
      Object.values(results.bloodResults || {}).includes('positive')
    );
  };

  const getPositiveResults = (): string[] => {
    const positive: string[] = [];
    if (testData.stdResults) {
      Object.entries(testData.stdResults).forEach(([key, value]) => {
        if (value === 'positive') {
          const names = { 
            gonorrhea: 'Gonorrhea', 
            gardnerella: 'Gardnerella', 
            tv: 'Trichomonas', 
            candidiasis: 'Candidiasis', 
            ct: 'Chlamydia', 
            mg: 'Mycoplasma' 
          };
          positive.push(names[key as keyof typeof names]);
        }
      });
    }
    if (testData.bloodResults) {
      Object.entries(testData.bloodResults).forEach(([key, value]) => {
        if (value === 'positive') {
          const names = { hiv: 'HIV', hsv1: 'HSV1', hsv2: 'HSV2', syphilis: 'Syphilis' };
          positive.push(names[key as keyof typeof names]);
        }
      });
    }

    return positive;
  };

  const handleNewTest = () => {
    localStorage.removeItem('testData');
    localStorage.removeItem('currentPatientId');
    setLocation('/');
  };

  const handleDownloadPDF = async () => {
    try {
      const testResultId = localStorage.getItem('currentTestResultId');
      if (!testResultId) {
        toast({
          title: "Error",
          description: "No test results found to download.",
          variant: "destructive",
        });
        return;
      }

      const response = await fetch(`/api/test-results/${testResultId}/pdf`);
      if (!response.ok) {
        throw new Error('Failed to download PDF');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = 'test-results.pdf';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast({
        title: "Success",
        description: "Test results downloaded successfully.",
      });
    } catch (error) {
      console.error('PDF download error:', error);
      toast({
        title: "Error", 
        description: "Failed to download PDF. Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="bg-green-600 text-white p-4 text-center">
        <CheckCircle className="w-16 h-16 mx-auto mb-2" />
        <h2 className="text-lg font-semibold">Submission Complete</h2>
      </div>

      <div className="p-6 text-center">
        <div className="mb-6">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Shield className="w-8 h-8 text-blue-600" />
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">Test Results Submitted for Medical Review</h3>
          <p className="text-gray-600">Your test results have been sent to our qualified doctor panel for professional review and prescription approval.</p>
        </div>

        {/* Review Status */}
        {prescription && (
          <Card className="bg-blue-50 mb-6 text-left border-blue-200">
            <CardContent className="p-4">
              <h4 className="font-semibold text-blue-900 mb-3">Review Status</h4>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span>Status:</span>
                  <span className="font-medium text-blue-700 capitalize">{prescription.status || 'Under Review'}</span>
                </div>
                <div className="flex justify-between">
                  <span>Estimated Review Time:</span>
                  <span className="font-medium">30 minutes</span>
                </div>
                <div className="flex justify-between">
                  <span>Selected Pharmacy:</span>
                  <span>{testData.storeSelection?.specificStore}</span>
                </div>
                <div className="p-3 bg-white rounded border border-blue-200">
                  <p className="text-blue-800 text-xs">
                    <strong>What happens next:</strong> Our licensed medical professionals will review your test results and 
                    medical history to generate an appropriate prescription. You'll receive your prescription via WhatsApp, email, or SMS, 
                    and it will also be sent to your selected pharmacy.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Treatment Recommendations */}
        {hasPositiveResults() && (
          <Card className="bg-amber-50 border-amber-200 mb-6 text-left">
            <CardContent className="p-4">
              <h4 className="font-semibold text-amber-900 mb-2">Treatment Required</h4>
              <p className="text-sm text-amber-800 mb-2">Based on your positive results for:</p>
              <ul className="text-sm text-amber-700 list-disc list-inside space-y-1">
                {getPositiveResults().map((result, index) => (
                  <li key={index}>{result}</li>
                ))}
              </ul>
              <div className="mt-3 text-sm text-amber-700">
                <p>• Medication has been prescribed</p>
                <p>• Follow-up testing recommended in 2-3 weeks</p>
                <p>• Partner notification and testing advised</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Next Steps */}
        <div className="space-y-4 text-left">
          <h4 className="font-semibold text-gray-900">Next Steps</h4>
          <div className="space-y-3">
            <div className="flex items-start">
              <div className="w-6 h-6 bg-nova-blue text-white rounded-full flex items-center justify-center text-sm font-bold mr-3 mt-0.5">1</div>
              <div>
                <p className="font-medium">Wait for SMS Notification</p>
                <p className="text-sm text-gray-600">You'll receive a text when your medication is ready for collection</p>
              </div>
            </div>
            <div className="flex items-start">
              <div className="w-6 h-6 bg-nova-blue text-white rounded-full flex items-center justify-center text-sm font-bold mr-3 mt-0.5">2</div>
              <div>
                <p className="font-medium">Collect Medication</p>
                <p className="text-sm text-gray-600">Visit the store with your ID and reference number</p>
              </div>
            </div>
            <div className="flex items-start">
              <div className="w-6 h-6 bg-nova-blue text-white rounded-full flex items-center justify-center text-sm font-bold mr-3 mt-0.5">3</div>
              <div>
                <p className="font-medium">Follow Treatment Plan</p>
                <p className="text-sm text-gray-600">Complete the full course of medication as prescribed</p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 space-y-3">
          <Button 
            onClick={handleNewTest}
            className="w-full bg-nova-blue text-white py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors"
          >
            Test Another Kit
          </Button>
          <Button 
            variant="outline"
            onClick={handleDownloadPDF}
            className="w-full border border-gray-300 text-gray-700 py-3 rounded-lg font-medium hover:bg-gray-50 transition-colors"
          >
            <Download className="w-4 h-4 mr-2" />
            Download Results (PDF)
          </Button>
        </div>

        <Card className="mt-6 bg-blue-50">
          <CardContent className="p-4">
            <p className="text-xs text-blue-700 flex items-center justify-center">
              <Shield className="w-4 h-4 mr-1" />
              Your health information is securely encrypted and protected according to POPIA and medical privacy standards.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
