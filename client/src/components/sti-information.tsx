import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Heart, Users, AlertTriangle } from "lucide-react";

interface TestResults {
  stdResults?: {
    gonorrhea: string;
    gardnerella: string;
    tv: string;
    candidiasis: string;
    ct: string;
    mg: string;
  };
  bloodResults?: {
    hsv1: string;
    hsv2: string;
    hiv: string;
    syphilis: string;
  };
}

interface STIInformationProps {
  testResults?: TestResults;
}

export function STIInformation({ testResults }: STIInformationProps) {
  // Get all positive results
  const positiveResults: string[] = [];
  
  // STD Blood Panel 1 (STD Test)
  if (testResults?.stdResults) {
    if (testResults.stdResults.gonorrhea === 'positive') positiveResults.push('ng');
    if (testResults.stdResults.gardnerella === 'positive') positiveResults.push('bv');
    if (testResults.stdResults.tv === 'positive') positiveResults.push('tv');
    if (testResults.stdResults.candidiasis === 'positive') positiveResults.push('ca');
    if (testResults.stdResults.ct === 'positive') positiveResults.push('ct');
    if (testResults.stdResults.mg === 'positive') positiveResults.push('mg');
  }
  
  // STD Blood Panel 2 (Blood Test)
  if (testResults?.bloodResults) {
    if (testResults.bloodResults.hsv1 === 'positive') positiveResults.push('hsv1');
    if (testResults.bloodResults.hsv2 === 'positive') positiveResults.push('hsv2');
    if (testResults.bloodResults.hiv === 'positive') positiveResults.push('hiv');
    if (testResults.bloodResults.syphilis === 'positive') positiveResults.push('tp');
  }

  // If no positive results, don't show the component
  if (positiveResults.length === 0) {
    return null;
  }
  return (
    <div className="space-y-6">
      <Alert className="border-red-200 bg-red-50">
        <Heart className="h-4 w-4 text-red-600" />
        <AlertDescription className="text-red-700">
          <strong>Important:</strong> If you test positive for any STI, it's crucial to inform your sexual partners so they can also get tested and treated. This helps prevent reinfection and protects their health.
        </AlertDescription>
      </Alert>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center text-lg">
            <Users className="w-5 h-5 mr-2 text-blue-600" />
            Partner Safety & Prevention
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4">
            <div className="p-4 bg-blue-50 rounded-lg">
              <h4 className="font-semibold text-blue-900 mb-2">If You Test Positive:</h4>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>• Inform all recent sexual partners (past 60 days)</li>
                <li>• Avoid sexual contact until treatment is complete</li>
                <li>• Follow up with healthcare provider for treatment</li>
                <li>• Consider partner treatment (expedited partner therapy)</li>
              </ul>
            </div>
            
            <div className="p-4 bg-green-50 rounded-lg">
              <h4 className="font-semibold text-green-900 mb-2">Prevention Tips:</h4>
              <ul className="text-sm text-green-800 space-y-1">
                <li>• Use barrier protection (condoms) consistently</li>
                <li>• Get regular STI testing</li>
                <li>• Limit number of sexual partners</li>
                <li>• Open communication with partners about sexual health</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center text-lg">
            <AlertTriangle className="w-5 h-5 mr-2 text-orange-600" />
            Understanding Your Test Results
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {/* STD Blood Panel 1 Results */}
            {positiveResults.some(result => ['ng', 'bv', 'tv', 'ca', 'ct', 'mg'].includes(result)) && (
              <div>
                <h4 className="font-semibold text-gray-900 mb-3">STD Blood Panel 1 Results</h4>
                <div className="space-y-4">
                  {positiveResults.includes('ng') && (
                    <div className="border-l-4 border-blue-400 pl-4">
                      <h5 className="font-medium text-blue-900">Gonorrhea - POSITIVE</h5>
                      <p className="text-sm text-gray-600">A common bacterial STI that can infect the genitals, rectum, and throat. Treatable with antibiotics, though some strains are becoming resistant.</p>
                    </div>
                  )}
                  
                  {positiveResults.includes('bv') && (
                    <div className="border-l-4 border-gray-400 pl-4">
                      <h5 className="font-medium text-gray-900">Gardnerella (Bacterial Vaginosis) - POSITIVE</h5>
                      <p className="text-sm text-gray-600">An imbalance of normal vaginal bacteria. While not technically an STI, it can increase STI risk. Treated with antibiotics or probiotics.</p>
                    </div>
                  )}
                  
                  {positiveResults.includes('tv') && (
                    <div className="border-l-4 border-teal-400 pl-4">
                      <h5 className="font-medium text-teal-900">TV (Trichomonas) - POSITIVE</h5>
                      <p className="text-sm text-gray-600">A parasitic infection that can cause discharge, itching, and pain during urination. Easily cured with prescription medication.</p>
                    </div>
                  )}
                  
                  {positiveResults.includes('ca') && (
                    <div className="border-l-4 border-indigo-400 pl-4">
                      <h5 className="font-medium text-indigo-900">Candidiasis (Yeast Infection) - POSITIVE</h5>
                      <p className="text-sm text-gray-600">A yeast infection that can cause itching, burning, and discharge. Common and easily treated with antifungal medications.</p>
                    </div>
                  )}
                  
                  {positiveResults.includes('ct') && (
                    <div className="border-l-4 border-blue-400 pl-4">
                      <h5 className="font-medium text-blue-900">CT (Chlamydia) - POSITIVE</h5>
                      <p className="text-sm text-gray-600">One of the most common STIs. Often has no symptoms but can cause serious reproductive health problems if untreated. Easily curable with antibiotics.</p>
                    </div>
                  )}
                  
                  {positiveResults.includes('mg') && (
                    <div className="border-l-4 border-pink-400 pl-4">
                      <h5 className="font-medium text-pink-900">MG (Mycoplasma Genitalium) - POSITIVE</h5>
                      <p className="text-sm text-gray-600">An emerging STI that can cause urethritis and pelvic inflammatory disease. Requires specific antibiotic treatment.</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* STD Blood Panel 2 Results */}
            {positiveResults.some(result => ['hsv1', 'hsv2', 'hiv', 'tp'].includes(result)) && (
              <div>
                <h4 className="font-semibold text-gray-900 mb-3">STD Blood Panel 2 Results</h4>
                <div className="space-y-4">
                  {positiveResults.includes('hsv1') && (
                    <div className="border-l-4 border-orange-400 pl-4">
                      <h5 className="font-medium text-orange-900">HSV1 (Herpes Simplex Virus 1) - POSITIVE</h5>
                      <p className="text-sm text-gray-600">Usually causes oral herpes but can also cause genital herpes. While incurable, antiviral medications can reduce symptoms and transmission risk.</p>
                    </div>
                  )}
                  
                  {positiveResults.includes('hsv2') && (
                    <div className="border-l-4 border-orange-400 pl-4">
                      <h5 className="font-medium text-orange-900">HSV2 (Herpes Simplex Virus 2) - POSITIVE</h5>
                      <p className="text-sm text-gray-600">Causes genital herpes. While incurable, antiviral medications can reduce symptoms and transmission risk. Many people have few or no symptoms.</p>
                    </div>
                  )}
                  
                  {positiveResults.includes('hiv') && (
                    <div className="border-l-4 border-red-400 pl-4">
                      <h5 className="font-medium text-red-900">HIV (Human Immunodeficiency Virus) - POSITIVE</h5>
                      <p className="text-sm text-gray-600">Human Immunodeficiency Virus attacks the immune system. Early detection and treatment with antiretroviral therapy can help people live normal, healthy lives.</p>
                    </div>
                  )}
                  
                  {positiveResults.includes('tp') && (
                    <div className="border-l-4 border-yellow-400 pl-4">
                      <h5 className="font-medium text-yellow-900">Syphilis (Treponema Pallidum) - POSITIVE</h5>
                      <p className="text-sm text-gray-600">A bacterial infection that progresses through stages if untreated. Completely curable with penicillin, especially when caught early.</p>
                    </div>
                  )}
                </div>
              </div>
            )}


          </div>
        </CardContent>
      </Card>
    </div>
  );
}