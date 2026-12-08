import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertTriangle, Heart, Info } from "lucide-react";

interface PreeclampsiaRiskAssessmentProps {
  medicalHistory?: any;
  testResults?: any;
}

export function PreeclampsiaRiskAssessment({ medicalHistory, testResults }: PreeclampsiaRiskAssessmentProps) {
  // Only show if patient is pregnant
  if (medicalHistory?.pregnancy !== "yes") {
    return null;
  }

  const calculateRiskLevel = () => {
    let riskScore = 0;
    const riskFactors = [];

    // History of pre-eclampsia (highest risk factor)
    if (medicalHistory?.preeclampsiaHistory === "yes") {
      riskScore += 5;
      riskFactors.push("Previous pre-eclampsia");
    }

    // First pregnancy
    if (medicalHistory?.firstPregnancy === "yes") {
      riskScore += 2;
      riskFactors.push("First pregnancy");
    }

    // Maternal age ≥35
    if (medicalHistory?.maternalAge === "yes") {
      riskScore += 2;
      riskFactors.push("Maternal age ≥35 years");
    }

    // Chronic conditions
    if (medicalHistory?.chronicConditions?.hypertension === "yes") {
      riskScore += 3;
      riskFactors.push("Chronic hypertension");
    }

    if (medicalHistory?.chronicConditions?.diabetes === "yes") {
      riskScore += 2;
      riskFactors.push("Diabetes mellitus");
    }

    if (medicalHistory?.chronicConditions?.kidney_disease === "yes") {
      riskScore += 2;
      riskFactors.push("Kidney disease");
    }

    // BMI-related (if we collected weight/height)
    if (medicalHistory?.obesityRisk === "yes") {
      riskScore += 2;
      riskFactors.push("Obesity (BMI ≥30)");
    }

    // Multiple pregnancy (twins, etc.)
    if (medicalHistory?.multiplePregnancy === "yes") {
      riskScore += 2;
      riskFactors.push("Multiple pregnancy");
    }

    // Autoimmune conditions
    if (medicalHistory?.chronicConditions?.autoimmune === "yes") {
      riskScore += 2;
      riskFactors.push("Autoimmune disorder");
    }

    return {
      score: riskScore,
      factors: riskFactors,
      level: riskScore >= 5 ? "high" : riskScore >= 3 ? "moderate" : "low"
    };
  };

  const riskAssessment = calculateRiskLevel();

  const getRiskColor = (level: string) => {
    switch (level) {
      case "high": return "border-red-500 bg-red-50";
      case "moderate": return "border-yellow-500 bg-yellow-50";
      case "low": return "border-green-500 bg-green-50";
      default: return "border-gray-500 bg-gray-50";
    }
  };

  const getRiskIcon = (level: string) => {
    switch (level) {
      case "high": return <AlertTriangle className="w-5 h-5 text-red-600" />;
      case "moderate": return <Info className="w-5 h-5 text-yellow-600" />;
      case "low": return <Heart className="w-5 h-5 text-green-600" />;
      default: return <Info className="w-5 h-5 text-gray-600" />;
    }
  };

  const getTrimesterRecommendations = () => {
    const trimester = medicalHistory?.pregnancyTrimester;
    
    switch (trimester) {
      case "first":
        return {
          monitoring: "Monthly prenatal visits with blood pressure monitoring",
          tests: "Baseline urine protein, kidney function tests",
          symptoms: "Watch for severe headaches, vision changes, upper abdominal pain"
        };
      case "second":
        return {
          monitoring: "Bi-weekly visits with blood pressure monitoring",
          tests: "24-hour urine protein if elevated BP, growth scans",
          symptoms: "Monitor for swelling in face/hands, decreased fetal movement"
        };
      case "third":
        return {
          monitoring: "Weekly visits with blood pressure and protein monitoring",
          tests: "Non-stress tests, biophysical profiles, liver function tests",
          symptoms: "Immediate care for severe headaches, vision problems, epigastric pain"
        };
      default:
        return {
          monitoring: "Regular prenatal care with blood pressure monitoring",
          tests: "Urine protein checks, kidney function monitoring",
          symptoms: "Watch for warning signs throughout pregnancy"
        };
    }
  };

  const trimesterInfo = getTrimesterRecommendations();

  return (
    <Card className={`${getRiskColor(riskAssessment.level)} border-2 mb-6`}>
      <CardHeader>
        <CardTitle className="flex items-center">
          {getRiskIcon(riskAssessment.level)}
          <span className="ml-2">Pre-eclampsia Risk Assessment</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Risk Level */}
        <div className="text-center">
          <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
            riskAssessment.level === "high" ? "bg-red-100 text-red-800" :
            riskAssessment.level === "moderate" ? "bg-yellow-100 text-yellow-800" :
            "bg-green-100 text-green-800"
          }`}>
            {riskAssessment.level.toUpperCase()} RISK
          </div>
        </div>

        {/* Risk Factors */}
        {riskAssessment.factors.length > 0 && (
          <div>
            <h4 className="font-semibold text-gray-900 mb-2">Identified Risk Factors:</h4>
            <ul className="list-disc list-inside space-y-1 text-sm text-gray-700">
              {riskAssessment.factors.map((factor, index) => (
                <li key={index}>{factor}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Risk-specific Alerts */}
        {riskAssessment.level === "high" && (
          <Alert className="border-red-200 bg-red-50">
            <AlertTriangle className="w-4 h-4 text-red-600" />
            <AlertDescription className="text-red-800">
              <strong>High Risk:</strong> Requires specialized prenatal care and close monitoring. 
              Consider aspirin prophylaxis and frequent blood pressure checks.
            </AlertDescription>
          </Alert>
        )}

        {riskAssessment.level === "moderate" && (
          <Alert className="border-yellow-200 bg-yellow-50">
            <Info className="w-4 h-4 text-yellow-600" />
            <AlertDescription className="text-yellow-800">
              <strong>Moderate Risk:</strong> Enhanced monitoring recommended. 
              Regular blood pressure checks and watch for warning signs.
            </AlertDescription>
          </Alert>
        )}

        {/* Trimester-specific Recommendations */}
        <div className="bg-blue-50 p-4 rounded-lg">
          <h4 className="font-semibold text-blue-900 mb-2">
            Current Stage Recommendations ({medicalHistory?.pregnancyTrimester || "Unknown"} Trimester):
          </h4>
          <div className="space-y-2 text-sm text-blue-800">
            <p><strong>Monitoring:</strong> {trimesterInfo.monitoring}</p>
            <p><strong>Tests:</strong> {trimesterInfo.tests}</p>
            <p><strong>Warning Signs:</strong> {trimesterInfo.symptoms}</p>
          </div>
        </div>

        {/* STI Treatment Considerations during Pregnancy */}
        {testResults && (
          <div className="bg-purple-50 p-4 rounded-lg">
            <h4 className="font-semibold text-purple-900 mb-2">STI Treatment & Pre-eclampsia Considerations:</h4>
            <div className="space-y-1 text-sm text-purple-800">
              <p>• Some STI medications may affect blood pressure monitoring</p>
              <p>• Inform your doctor about all treatments when attending prenatal visits</p>
              <p>• Close coordination between STI treatment and prenatal care is essential</p>
              <p>• Report any unusual symptoms immediately during treatment</p>
            </div>
          </div>
        )}

        {/* Emergency Warning */}
        <Alert className="border-red-300 bg-red-50">
          <AlertTriangle className="w-4 h-4 text-red-600" />
          <AlertDescription className="text-red-800">
            <strong>Seek immediate medical attention if you experience:</strong>
            <ul className="list-disc list-inside mt-1 text-sm">
              <li>Severe headache that doesn't go away</li>
              <li>Vision changes (blurry, seeing spots)</li>
              <li>Upper abdominal pain (below ribs)</li>
              <li>Sudden weight gain or severe swelling</li>
              <li>Decreased fetal movement</li>
            </ul>
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  );
}