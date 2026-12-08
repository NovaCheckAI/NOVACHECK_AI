import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import { ArrowLeft } from "lucide-react";
import { ImageUpload } from "@/components/image-upload";
import { TestResultSelector } from "@/components/test-result-selector";
import { TestGuideModal } from "@/components/test-guide-modal";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

const urethralVaginalPathogens = [
  {
    code: "ca",
    name: "CA (Candida Albicans)",
    panel: "Panel 1"
  },
  {
    code: "mg", 
    name: "MG (Mycoplasma Genitalium)",
    panel: "Panel 2"
  },
  {
    code: "ng",
    name: "NG (Neisseria Gonorrhoeae)", 
    panel: "Panel 3"
  },
  {
    code: "tv",
    name: "TV (Trichomonas Vaginalis)", 
    panel: "Panel 4"
  },
  {
    code: "bv",
    name: "BV (Bacterial Vaginosis)", 
    panel: "Panel 5"
  }
];

export default function UrethralVaginalTest() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [results, setResults] = useState<Record<string, string>>({});
  const [images, setImages] = useState<any[]>([]);

  const handleResultChange = (pathogen: string, result: string) => {
    setResults(prev => ({ ...prev, [pathogen]: result }));
  };

  const handleContinue = async () => {
    // Validate all results are filled
    const missingResults = urethralVaginalPathogens.filter(p => !results[p.code]);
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
      urethralVaginalResults: results,
      urethralVaginalImageIds: images.map((img: any) => img.id || img) // Handle both new format and fallback
    });
    
    if (!success) {
      toast({
        title: "Storage Warning", 
        description: "Unable to save test data locally. Please continue to completion quickly.",
        variant: "destructive",
      });
    }

    setLocation('/review-results');
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="bg-test-purple text-white p-4 flex items-center">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLocation('/blood-test')}
          className="mr-4 text-white hover:bg-white/20"
        >
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <h2 className="text-lg font-semibold">Urethral/Vaginal Test Panel</h2>
      </div>

      <div className="p-6">
        {/* Test Strip Upload */}
        <div className="mb-6">
          <h3 className="font-semibold text-gray-900 mb-3">Upload Test Strip Image</h3>
          <ImageUpload 
            onImagesChange={setImages}
            testType="urethral-vaginal"
            description="Take a clear photo of your urethral/vaginal test strip"
          />
        </div>

        {/* Test Results */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-gray-900">Record Test Results</h3>
            <TestGuideModal />
          </div>
          
          {urethralVaginalPathogens.map((pathogen) => (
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
          Review Results
        </Button>
      </div>
    </div>
  );
}
