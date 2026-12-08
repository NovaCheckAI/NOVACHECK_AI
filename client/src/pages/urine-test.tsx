import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import { ArrowLeft } from "lucide-react";
import { ImageUpload } from "@/components/image-upload";
import { TestResultSelector } from "@/components/test-result-selector";
import { TestGuideModal } from "@/components/test-guide-modal";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

const urinePathogens = [
  {
    code: "ct",
    name: "CT (Chlamydia Trachomatis)",
    panel: "Panel 1"
  },
  {
    code: "uu", 
    name: "UU (Ureaplasma Urealyticum)",
    panel: "Panel 2"
  },
  {
    code: "mh",
    name: "MH (Mycoplasma Hominis)", 
    panel: "Panel 3"
  }
];

export default function UrineTest() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [results, setResults] = useState<Record<string, string>>({});
  const [images, setImages] = useState<any[]>([]);

  const handleResultChange = (pathogen: string, result: string) => {
    setResults(prev => ({ ...prev, [pathogen]: result }));
  };

  const handleContinue = async () => {
    // Validate all results are filled
    const missingResults = urinePathogens.filter(p => !results[p.code]);
    if (missingResults.length > 0) {
      toast({
        title: "Incomplete Results",
        description: "Please record results for all test panels before continuing.",
        variant: "destructive",
      });
      return;
    }

    if (images.length === 0) {
      toast({
        title: "Image Required",
        description: "Please upload an image of your test strip.",
        variant: "destructive",
      });
      return;
    }

    // Store results using optimized storage
    const { safeSetTestData } = await import('@/lib/storage-utils');
    const success = safeSetTestData({
      urineResults: results,
      urineImageIds: images.map((img: any) => img.id || img) // Handle both new format and fallback
    });
    
    if (!success) {
      toast({
        title: "Storage Warning",
        description: "Unable to save test data locally. Please continue to completion quickly.",
        variant: "destructive",
      });
    }

    setLocation('/blood-test');
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="bg-test-yellow text-white p-4 flex items-center">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLocation('/test-selection')}
          className="mr-4 text-white hover:bg-white/20"
        >
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <h2 className="text-lg font-semibold">Urine Test Panel</h2>
      </div>

      <div className="p-6">
        {/* Test Strip Upload */}
        <div className="mb-6">
          <h3 className="font-semibold text-gray-900 mb-3">Upload Test Strip Image</h3>
          <ImageUpload 
            onImagesChange={setImages}
            testType="urine"
            description="Take a clear photo of your urine test strip"
          />
        </div>

        {/* Test Results */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-gray-900">Record Test Results</h3>
            <TestGuideModal />
          </div>
          
          {urinePathogens.map((pathogen) => (
            <TestResultSelector
              key={pathogen.code}
              pathogen={pathogen}
              value={results[pathogen.code] || ""}
              onChange={(result) => handleResultChange(pathogen.code, result)}
            />
          ))}
        </div>

        <Button 
          onClick={handleContinue}
          className="w-full bg-nova-blue text-white py-3 rounded-lg font-medium mt-6 hover:bg-blue-700 transition-colors"
        >
          Continue to Blood Test
        </Button>
      </div>
    </div>
  );
}
