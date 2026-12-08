import { Card, CardContent } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import testResultGuide from "@assets/IMG-20250727-WA0005_1753607493271.jpg";

interface TestResultSelectorProps {
  pathogen: {
    code: string;
    name: string;
    panel: string;
  };
  value: string;
  onChange: (result: string) => void;
}

export function TestResultSelector({ pathogen, value, onChange }: TestResultSelectorProps) {
  return (
    <Card className="border border-gray-200">
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-3">
          <h4 className="font-medium text-gray-900">{pathogen.name}</h4>
          <span className="text-xs text-gray-500">{pathogen.panel}</span>
        </div>
        
        <RadioGroup value={value} onValueChange={onChange} className="grid grid-cols-3 gap-3">
          <div className="test-result-option">
            <RadioGroupItem value="negative" id={`${pathogen.code}-negative`} className="sr-only" />
            <label 
              htmlFor={`${pathogen.code}-negative`}
              className={`flex flex-col items-center justify-center p-3 border-2 rounded-lg cursor-pointer transition-all text-center min-h-[80px] ${
                value === 'negative' 
                  ? 'border-green-500 bg-green-100 shadow-md' 
                  : 'border-gray-200 hover:bg-green-50 hover:border-green-300'
              }`}
            >
              <div className="font-medium text-green-700">Negative</div>
              <div className="text-xs text-gray-500 mt-1">Control line only</div>
            </label>
          </div>
          
          <div className="test-result-option">
            <RadioGroupItem value="positive" id={`${pathogen.code}-positive`} className="sr-only" />
            <label 
              htmlFor={`${pathogen.code}-positive`}
              className={`flex flex-col items-center justify-center p-3 border-2 rounded-lg cursor-pointer transition-all text-center min-h-[80px] ${
                value === 'positive' 
                  ? 'border-red-500 bg-red-100 shadow-md' 
                  : 'border-gray-200 hover:bg-red-50 hover:border-red-300'
              }`}
            >
              <div className="font-medium text-red-700">Positive</div>
              <div className="text-xs text-gray-500 mt-1">Control + Test lines</div>
            </label>
          </div>
          
          <div className="test-result-option">
            <RadioGroupItem value="invalid" id={`${pathogen.code}-invalid`} className="sr-only" />
            <label 
              htmlFor={`${pathogen.code}-invalid`}
              className={`flex flex-col items-center justify-center p-3 border-2 rounded-lg cursor-pointer transition-all text-center min-h-[80px] ${
                value === 'invalid' 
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
  );
}
