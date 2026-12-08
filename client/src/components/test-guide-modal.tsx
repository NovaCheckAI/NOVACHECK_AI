import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { HelpCircle } from "lucide-react";
import testResultGuide from "@assets/IMG-20250727-WA0005_1753607493271.jpg";

export function TestGuideModal() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="text-xs">
          <HelpCircle className="w-3 h-3 mr-1" />
          How to Read Results
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Test Result Guide</DialogTitle>
          <DialogDescription>
            Learn how to properly interpret your test strip results
          </DialogDescription>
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
  );
}