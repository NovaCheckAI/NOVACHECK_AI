import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useLocation } from "wouter";
import { ArrowLeft, Camera, Upload, HelpCircle } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { safeSetTestData } from "@/lib/storage-utils";
import { useTranslation } from "react-i18next";
import { LanguageSelector } from "@/components/language-selector";

const bloodPathogens = [
  {
    code: "hsv1",
    name: "HSV1 (Herpes Simplex Virus 1)",
    panel: "Panel 1"
  },
  {
    code: "hsv2", 
    name: "HSV2 (Herpes Simplex Virus 2)",
    panel: "Panel 2"
  },
  {
    code: "hiv",
    name: "HIV (Human Immunodeficiency Virus)",
    panel: "Panel 3"
  },
  {
    code: "syphilis",
    name: "Syphilis (Treponema Pallidum)", 
    panel: "Panel 4"
  }
];

export default function BloodTest() {
  const [, setLocation] = useLocation();
  const { t } = useTranslation();
  const [results, setResults] = useState<Record<string, "positive" | "negative" | "invalid">>({});
  const [testImage, setTestImage] = useState<string | null>(null);

  const handleResultChange = (pathogen: string, result: "positive" | "negative" | "invalid") => {
    setResults(prev => ({ ...prev, [pathogen]: result }));
  };

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Check file size (10MB limit)
      if (file.size > 10 * 1024 * 1024) {
        alert("File too large. Please select an image under 10MB.");
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        setTestImage(result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = () => {
    const allResultsEntered = bloodPathogens.every(pathogen => results[pathogen.code]);
    
    if (!allResultsEntered) {
      alert("Please enter results for all pathogens before continuing.");
      return;
    }

    if (!testImage) {
      alert("Please upload a photo of your test strip before continuing.");
      return;
    }

    // Save blood results using optimized storage
    const success = safeSetTestData({
      bloodResults: results,
      bloodImageIds: [testImage] // For now, store image directly
    });
    if (!success) {
      alert("Unable to save test data. Please try again.");
      return;
    }

    setLocation('/review-results');
  };

  const getResultButtonClass = (pathogen: string, result: "positive" | "negative" | "invalid") => {
    const isSelected = results[pathogen] === result;
    const baseClass = "flex-1 py-2 px-3 text-sm font-medium rounded transition-colors border";
    
    if (result === "positive") {
      return isSelected 
        ? `${baseClass} bg-red-100 text-red-700 border-red-200` 
        : `${baseClass} bg-white text-gray-700 border-gray-300 hover:bg-red-50`;
    } else if (result === "negative") {
      return isSelected 
        ? `${baseClass} bg-green-100 text-green-700 border-green-200` 
        : `${baseClass} bg-white text-gray-700 border-gray-300 hover:bg-green-50`;
    } else {
      return isSelected 
        ? `${baseClass} bg-yellow-100 text-yellow-700 border-yellow-200` 
        : `${baseClass} bg-white text-gray-700 border-gray-300 hover:bg-yellow-50`;
    }
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="bg-test-red text-white p-4 flex items-center">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLocation('/std-test')}
          className="mr-4 text-white hover:bg-white/20"
        >
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <h2 className="text-lg font-semibold">STD Blood Panel 2</h2>
      </div>

      <div className="p-6">
        {/* Test Strip Upload */}
        <div className="mb-6">
          <h3 className="font-semibold text-gray-900 mb-3">Upload Test Strip Image</h3>
          <Card className="border-2 border-dashed border-gray-300 hover:border-nova-blue transition-colors">
            <CardContent className="p-6 text-center bg-gray-50">
              <Camera className="w-8 h-8 text-gray-400 mx-auto mb-2" />
              <p className="text-gray-600 mb-2">Take a clear photo of your blood test strip</p>
              <Button 
                onClick={() => document.getElementById('image-upload')?.click()}
                className="bg-nova-blue text-white hover:bg-blue-700"
              >
                <Upload className="w-4 h-4 mr-2" />
                Upload Photo
              </Button>
              <p className="text-xs text-gray-500 mt-2">Ensure good lighting and all test lines are visible</p>
              <input
                id="image-upload"
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
            </CardContent>
          </Card>
          
          {testImage && (
            <div className="mt-4">
              <h4 className="font-medium text-gray-900 mb-2">Uploaded Image</h4>
              <Card>
                <CardContent className="p-3">
                  <img
                    src={testImage}
                    alt="Test strip"
                    className="w-full h-32 object-cover rounded"
                  />
                </CardContent>
              </Card>
            </div>
          )}
        </div>

        {/* How to Read Results Guide */}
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

        {/* Test Results */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-gray-900">Record Test Results</h3>
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <HelpCircle className="w-4 h-4 mr-1" />
                  Help
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>Test Result Guide</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <h4 className="font-medium text-green-700">Negative Result</h4>
                    <p className="text-sm text-gray-600">One line appears (control line only)</p>
                  </div>
                  <div>
                    <h4 className="font-medium text-red-700">Positive Result</h4>
                    <p className="text-sm text-gray-600">Two lines appear (control + test line)</p>
                  </div>
                  <div>
                    <h4 className="font-medium text-yellow-700">Invalid Result</h4>
                    <p className="text-sm text-gray-600">No control line or unclear results</p>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
          
          {bloodPathogens.map((pathogen) => (
            <Card key={pathogen.code} className="p-4">
              <div className="space-y-3">
                <div>
                  <h4 className="font-medium text-gray-900">{pathogen.name}</h4>
                  <p className="text-sm text-gray-600">{pathogen.panel}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleResultChange(pathogen.code, "positive")}
                    className={getResultButtonClass(pathogen.code, "positive")}
                  >
                    Positive
                  </button>
                  <button
                    onClick={() => handleResultChange(pathogen.code, "negative")}
                    className={getResultButtonClass(pathogen.code, "negative")}
                  >
                    Negative
                  </button>
                  <button
                    onClick={() => handleResultChange(pathogen.code, "invalid")}
                    className={getResultButtonClass(pathogen.code, "invalid")}
                  >
                    Invalid
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>

        <Button 
          onClick={handleSubmit}
          className="w-full bg-nova-blue text-white py-3 rounded-lg font-medium mt-6 hover:bg-blue-700 transition-colors"
        >
          Continue to Review Results
        </Button>
      </div>
    </div>
  );
}
