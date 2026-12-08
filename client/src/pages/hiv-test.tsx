import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useLocation } from "wouter";
import { ArrowLeft, HelpCircle, Upload, Camera } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useTranslation } from "react-i18next";
import { LanguageSelector } from "@/components/language-selector";
import testResultGuide from "@assets/IMG-20250727-WA0005_1753607493271.jpg";

export default function HIVTest() {
  const [, setLocation] = useLocation();
  const { t } = useTranslation();
  const [hivResult, setHivResult] = useState<string>("");
  const [testImage, setTestImage] = useState<string | null>(null);

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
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

  const handleContinue = () => {
    if (!hivResult) {
      alert("Please select your HIV test result before continuing.");
      return;
    }

    if (!testImage) {
      alert("Please upload a photo of your test strip before continuing.");
      return;
    }

    const testData = {
      testType: 'hiv-single',
      hivResult: hivResult,
      testImage: testImage,
      timestamp: new Date().toISOString()
    };
    
    localStorage.setItem('hivTestData', JSON.stringify(testData));
    setLocation('/hiv-results');
  };

  return (
    <div className="min-h-screen">
      <div className="bg-nova-blue text-white p-4 flex items-center justify-between">
        <div className="flex items-center">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLocation('/personal-details')}
            className="mr-4 text-white hover:bg-white/20"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <h2 className="text-lg font-semibold">HIV Test Results</h2>
        </div>
        <LanguageSelector />
      </div>

      <div className="p-6">
        <div className="mb-6">
          <div className="flex items-center mb-4">
            <div className="w-8 h-8 bg-nova-blue text-white rounded-full flex items-center justify-center text-sm font-bold mr-3">2</div>
            <span className="text-gray-700 font-medium">Record HIV Test Result</span>
          </div>
        </div>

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
                <DialogContent className="max-w-md">
                  <DialogHeader>
                    <DialogTitle>Test Result Guide</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <img 
                      src={testResultGuide} 
                      alt="Test result interpretation guide showing positive, negative, and invalid results"
                      className="w-full rounded-lg border"
                    />
                    <div className="text-sm space-y-2">
                      <div className="flex items-center">
                        <div className="w-3 h-3 bg-green-500 rounded-full mr-2"></div>
                        <span><strong>Negative:</strong> Only control line (C) appears</span>
                      </div>
                      <div className="flex items-center">
                        <div className="w-3 h-3 bg-red-500 rounded-full mr-2"></div>
                        <span><strong>Positive:</strong> Both control (C) and test (T) lines appear</span>
                      </div>
                      <div className="flex items-center">
                        <div className="w-3 h-3 bg-yellow-500 rounded-full mr-2"></div>
                        <span><strong>Invalid:</strong> No control line appears</span>
                      </div>
                    </div>
                    <p className="text-xs text-gray-600">
                      Any line, regardless of intensity, should be considered valid. If you get an invalid result, please repeat the test with a new kit.
                    </p>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
            
            {testImage ? (
              <div className="space-y-3">
                <img src={testImage} alt="HIV Test Strip" className="w-full h-48 object-contain bg-gray-50 rounded border" />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => document.getElementById('hiv-image-upload')?.click()}
                  className="w-full"
                >
                  <Camera className="w-4 h-4 mr-2" />
                  Retake Photo
                </Button>
              </div>
            ) : (
              <div 
                onClick={() => document.getElementById('hiv-image-upload')?.click()}
                className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center cursor-pointer hover:bg-gray-50 transition-colors"
              >
                <Upload className="w-8 h-8 mx-auto text-gray-400 mb-2" />
                <p className="text-sm text-gray-600 mb-1">Take a photo of your test strip</p>
                <p className="text-xs text-gray-400">Click to upload</p>
              </div>
            )}
            <input
              id="hiv-image-upload"
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleImageUpload}
              className="hidden"
            />
          </CardContent>
        </Card>

        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-medium text-gray-900">HIV (Human Immunodeficiency Virus)</h3>
              <span className="text-xs text-gray-500">Single Panel</span>
            </div>
            
            <RadioGroup value={hivResult} onValueChange={setHivResult} className="grid grid-cols-3 gap-3">
              <div className="test-result-option">
                <RadioGroupItem value="negative" id="hiv-negative" className="sr-only" />
                <label 
                  htmlFor="hiv-negative"
                  className={`flex flex-col items-center justify-center p-3 border-2 rounded-lg cursor-pointer transition-all text-center min-h-[80px] ${
                    hivResult === 'negative' 
                      ? 'border-green-500 bg-green-100 shadow-md' 
                      : 'border-gray-200 hover:bg-green-50 hover:border-green-300'
                  }`}
                >
                  <div className="font-medium text-green-700">Negative</div>
                  <div className="text-xs text-gray-500 mt-1">Control line only</div>
                </label>
              </div>
              
              <div className="test-result-option">
                <RadioGroupItem value="positive" id="hiv-positive" className="sr-only" />
                <label 
                  htmlFor="hiv-positive"
                  className={`flex flex-col items-center justify-center p-3 border-2 rounded-lg cursor-pointer transition-all text-center min-h-[80px] ${
                    hivResult === 'positive' 
                      ? 'border-red-500 bg-red-100 shadow-md' 
                      : 'border-gray-200 hover:bg-red-50 hover:border-red-300'
                  }`}
                >
                  <div className="font-medium text-red-700">Positive</div>
                  <div className="text-xs text-gray-500 mt-1">Control + Test lines</div>
                </label>
              </div>
              
              <div className="test-result-option">
                <RadioGroupItem value="invalid" id="hiv-invalid" className="sr-only" />
                <label 
                  htmlFor="hiv-invalid"
                  className={`flex flex-col items-center justify-center p-3 border-2 rounded-lg cursor-pointer transition-all text-center min-h-[80px] ${
                    hivResult === 'invalid' 
                      ? 'border-yellow-500 bg-yellow-100 shadow-md' 
                      : 'border-gray-200 hover:bg-yellow-50 hover:border-yellow-300'
                  }`}
                >
                  <div className="font-medium text-yellow-700">Invalid</div>
                  <div className="text-xs text-gray-500 mt-1">No control line</div>
                </label>
              </div>
            </RadioGroup>
          </CardContent>
        </Card>

        <Button 
          onClick={handleContinue}
          className="w-full bg-nova-blue hover:bg-blue-700 text-white py-4 rounded-xl font-semibold text-lg h-auto"
        >
          Continue to Results
        </Button>

        <div className="text-center mt-6 pt-4 border-t border-gray-200">
          <p className="text-xs text-gray-400">
            Developed and Managed by <span className="font-medium text-gray-600">Nexus Health Technologies</span>
          </p>
        </div>
      </div>
    </div>
  );
}
