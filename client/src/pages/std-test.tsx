import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useLocation } from "wouter";
import { ArrowLeft, Camera, Upload, HelpCircle } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { safeSetTestData } from "@/lib/storage-utils";
import { useTranslation } from "react-i18next";
import { LanguageSelector } from "@/components/language-selector";

const pathogens = [
  { id: 'gonorrhea', name: 'Gonorrhea', description: 'Bacterial STI causing discharge, burning and pain' },
  { id: 'tv', name: 'TV (Trichomonas Vaginalis)', description: 'Parasitic infection causing itching and discharge' },
  { id: 'bv', name: 'BV (Bacterial Vaginosis)', description: 'Bacterial imbalance causing unusual discharge and odour' },
  { id: 'candida', name: 'Candida (Yeast Infection)', description: 'Fungal infection causing itching and white discharge' },
];

export default function StdTest() {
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
    const allResultsEntered = pathogens.every(pathogen => results[pathogen.id]);
    
    if (!allResultsEntered) {
      alert("Please enter results for all pathogens before continuing.");
      return;
    }

    if (!testImage) {
      alert("Please upload a photo of your test strip before continuing.");
      return;
    }

    // Save STD results using optimized storage
    const success = safeSetTestData({
      stdResults: results,
      stdImageIds: [testImage] // For now, store image directly
    });
    if (!success) {
      alert("Unable to save test data. Please try again.");
      return;
    }

    setLocation('/review-results');
  };

  const getResultButtonClass = (pathogen: string, result: "positive" | "negative" | "invalid") => {
    const isSelected = results[pathogen] === result;
    const baseClass = "px-3 py-1 text-xs rounded-full border font-medium transition-colors";
    
    if (result === "positive") {
      return `${baseClass} ${isSelected ? 'bg-red-500 text-white border-red-500' : 'bg-white text-red-600 border-red-200 hover:bg-red-50'}`;
    } else if (result === "negative") {
      return `${baseClass} ${isSelected ? 'bg-green-500 text-white border-green-500' : 'bg-white text-green-600 border-green-200 hover:bg-green-50'}`;
    } else {
      return `${baseClass} ${isSelected ? 'bg-gray-500 text-white border-gray-500' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`;
    }
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="bg-nova-blue text-white p-4 flex items-center">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLocation('/personal-details')}
          className="mr-4 text-white hover:bg-white/20"
        >
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <h2 className="text-lg font-semibold">STD Test Results</h2>
      </div>

      <div className="p-6">
        <div className="mb-6">
          <div className="flex items-center mb-4">
            <div className="w-8 h-8 bg-nova-blue text-white rounded-full flex items-center justify-center text-sm font-bold mr-3">2</div>
            <span className="text-gray-700 font-medium">Record STD Test Results</span>
          </div>
        </div>

        {/* Image Upload */}
        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-medium text-gray-900">Test Strip Photo</h3>
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="ghost" size="sm">
                    <HelpCircle className="w-4 h-4" />
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>How to Read Your STD Test</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <h4 className="font-medium mb-2">Reading Results:</h4>
                      <ul className="text-sm space-y-1 text-gray-600">
                        <li>• <strong>Positive:</strong> Two lines appear (C and T lines)</li>
                        <li>• <strong>Negative:</strong> Only control line (C) appears</li>
                        <li>• <strong>Invalid:</strong> No control line or unclear results</li>
                      </ul>
                    </div>
                    <div>
                      <h4 className="font-medium mb-2">Important:</h4>
                      <p className="text-sm text-gray-600">Take a clear photo showing all test windows. Make sure lighting is good and the image is not blurry.</p>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
            
            {testImage ? (
              <div className="space-y-3">
                <img src={testImage} alt="STD Test Strip" className="w-full h-48 object-contain bg-gray-50 rounded border" />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => document.getElementById('std-image-upload')?.click()}
                  className="w-full"
                >
                  <Camera className="w-4 h-4 mr-2" />
                  Retake Photo
                </Button>
              </div>
            ) : (
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                <Camera className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                <p className="text-gray-600 mb-4">Upload a clear photo of your STD test strip</p>
                <Button
                  onClick={() => document.getElementById('std-image-upload')?.click()}
                  className="bg-nova-blue text-white hover:bg-blue-700"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  Upload Photo
                </Button>
              </div>
            )}
            
            <input
              id="std-image-upload"
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
              data-testid="input-std-image"
            />
          </CardContent>
        </Card>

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

        {/* Results Recording */}
        <div className="space-y-4">
          {pathogens.map((pathogen) => (
            <Card key={pathogen.id} className="border border-gray-200">
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <h3 className="font-medium text-gray-900 mb-1">{pathogen.name}</h3>
                    <p className="text-sm text-gray-600">{pathogen.description}</p>
                  </div>
                </div>
                
                <div className="flex gap-2 mt-3">
                  {["positive", "negative", "invalid"].map((result) => (
                    <Button
                      key={result}
                      variant="ghost"
                      size="sm"
                      onClick={() => handleResultChange(pathogen.id, result as "positive" | "negative" | "invalid")}
                      className={getResultButtonClass(pathogen.id, result as "positive" | "negative" | "invalid")}
                      data-testid={`button-${pathogen.id}-${result}`}
                    >
                      {result.charAt(0).toUpperCase() + result.slice(1)}
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Button
          onClick={handleSubmit}
          className="w-full mt-6 bg-nova-blue text-white py-3 rounded-xl font-semibold hover:bg-blue-700"
          data-testid="button-submit-std-results"
        >
          Continue
        </Button>
      </div>
    </div>
  );
}