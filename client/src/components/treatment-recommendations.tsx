import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Pill, AlertTriangle, Info, CheckCircle, Shield, Clock, Heart, Eye, Calendar } from "lucide-react";

interface TreatmentRecommendationsProps {
  positiveResults: {
    stdResults?: { gonorrhea?: string; gardnerella?: string; tv?: string; candidiasis?: string; ct?: string; mg?: string };
    bloodResults?: { hsv1?: string; hsv2?: string; hiv?: string; syphilis?: string };
  };
}

const treatmentGuidelines = {
  // Chlamydia trachomatis (CT)
  ct: {
    name: "Chlamydia trachomatis",
    firstLine: [
      {
        drug: "Azithromycin",
        dose: "1g single dose",
        generic: "Available as generic azithromycin",
        notes: "Preferred for compliance, single dose therapy"
      },
      {
        drug: "Doxycycline",
        dose: "100mg twice daily for 7 days",
        generic: "Available as generic doxycycline",
        notes: "Alternative first-line, avoid in pregnancy"
      }
    ],
    alternatives: [
      {
        drug: "Amoxicillin",
        dose: "500mg three times daily for 7 days",
        generic: "Available as generic amoxicillin",
        notes: "Safe in pregnancy"
      }
    ],
    resistance: "Low resistance rates in South Africa, avoid fluoroquinolones"
  },

  // Ureaplasma urealyticum (UU)
  uu: {
    name: "Ureaplasma urealyticum",
    firstLine: [
      {
        drug: "Azithromycin",
        dose: "1g single dose or 500mg daily for 3 days",
        generic: "Available as generic azithromycin",
        notes: "Good efficacy against Ureaplasma"
      },
      {
        drug: "Doxycycline",
        dose: "100mg twice daily for 7 days",
        generic: "Available as generic doxycycline",
        notes: "Excellent activity against Ureaplasma"
      }
    ],
    alternatives: [
      {
        drug: "Josamycin",
        dose: "500mg twice daily for 10 days",
        generic: "Limited generic availability",
        notes: "Effective for resistant cases"
      }
    ],
    resistance: "Increasing tetracycline resistance noted, macrolides preferred"
  },

  // Mycoplasma hominis (MH)
  mh: {
    name: "Mycoplasma hominis",
    firstLine: [
      {
        drug: "Doxycycline",
        dose: "100mg twice daily for 7 days",
        generic: "Available as generic doxycycline",
        notes: "First choice for M. hominis"
      },
      {
        drug: "Clindamycin",
        dose: "300mg twice daily for 7 days",
        generic: "Available as generic clindamycin",
        notes: "Alternative first-line option"
      }
    ],
    alternatives: [
      {
        drug: "Moxifloxacin",
        dose: "400mg daily for 7 days",
        generic: "Limited generic availability",
        notes: "Reserve for resistant cases"
      }
    ],
    resistance: "Naturally resistant to macrolides, use tetracyclines or lincosamides"
  },

  // Neisseria gonorrhoeae (NG)
  ng: {
    name: "Neisseria gonorrhoeae",
    firstLine: [
      {
        drug: "Ceftriaxone + Azithromycin",
        dose: "250mg IM single dose + 1g PO single dose",
        generic: "Both available as generics",
        notes: "Dual therapy recommended to prevent resistance"
      }
    ],
    alternatives: [
      {
        drug: "Cefixime + Azithromycin",
        dose: "400mg PO single dose + 1g PO single dose",
        generic: "Both available as generics",
        notes: "Oral alternative to IM ceftriaxone"
      }
    ],
    resistance: "High resistance to fluoroquinolones, dual therapy mandatory"
  },

  // Candida albicans (CA)
  ca: {
    name: "Candida albicans",
    firstLine: [
      {
        drug: "Fluconazole",
        dose: "150mg single dose",
        generic: "Available as generic fluconazole",
        notes: "Highly effective single dose therapy"
      },
      {
        drug: "Clotrimazole",
        dose: "1 vaginal tablet (500mg) single dose",
        generic: "Available as generic clotrimazole",
        notes: "Topical alternative"
      }
    ],
    alternatives: [
      {
        drug: "Nystatin",
        dose: "100,000 units vaginal tablet for 14 days",
        generic: "Available as generic nystatin",
        notes: "Safe in pregnancy"
      }
    ],
    resistance: "Low resistance to azoles in South Africa"
  },

  // Mycoplasma genitalium (MG)
  mg: {
    name: "Mycoplasma genitalium",
    firstLine: [
      {
        drug: "Azithromycin extended",
        dose: "500mg day 1, then 250mg daily for 4 days",
        generic: "Available as generic azithromycin",
        notes: "Extended course reduces resistance"
      }
    ],
    alternatives: [
      {
        drug: "Moxifloxacin",
        dose: "400mg daily for 7-10 days",
        generic: "Limited generic availability",
        notes: "For azithromycin-resistant strains"
      },
      {
        drug: "Doxycycline + Azithromycin",
        dose: "100mg BD x 7 days + 1g single dose",
        generic: "Both available as generics",
        notes: "Sequential therapy option"
      }
    ],
    resistance: "Increasing macrolide resistance, consider resistance testing"
  },

  // Trichomonas vaginalis (TV)
  tv: {
    name: "Trichomonas vaginalis",
    firstLine: [
      {
        drug: "Metronidazole",
        dose: "2g single dose or 400mg twice daily for 7 days",
        generic: "Available as generic metronidazole",
        notes: "Both single dose and extended course effective"
      }
    ],
    alternatives: [
      {
        drug: "Tinidazole",
        dose: "2g single dose",
        generic: "Limited generic availability",
        notes: "Alternative nitroimidazole"
      }
    ],
    resistance: "Low resistance rates, treat sexual partners"
  },

  // Bacterial Vaginosis (BV)
  bv: {
    name: "Bacterial Vaginosis",
    firstLine: [
      {
        drug: "Metronidazole",
        dose: "400mg twice daily for 7 days or 2g single dose",
        generic: "Available as generic metronidazole",
        notes: "First-line oral therapy"
      },
      {
        drug: "Clindamycin",
        dose: "300mg twice daily for 7 days",
        generic: "Available as generic clindamycin",
        notes: "Alternative oral therapy"
      }
    ],
    alternatives: [
      {
        drug: "Metronidazole gel",
        dose: "0.75% intravaginally twice daily for 5 days",
        generic: "Available as generic",
        notes: "Topical alternative"
      }
    ],
    resistance: "Consider probiotics for recurrent cases"
  },

  // HIV
  hiv: {
    name: "HIV",
    firstLine: [
      {
        drug: "Immediate ART referral",
        dose: "Standard first-line: TDF/3TC/EFV",
        generic: "Available through public health system",
        notes: "Urgent HIV clinic referral required"
      }
    ],
    alternatives: [],
    resistance: "Resistance testing before treatment initiation"
  },

  // HSV1 (Herpes Simplex Virus 1)
  hsv1: {
    name: "HSV1 (Herpes Simplex Virus 1)",
    firstLine: [
      {
        drug: "Acyclovir",
        dose: "400mg three times daily for 7-10 days (first episode)",
        generic: "Available as generic acyclovir",
        notes: "Standard antiviral therapy, reduces duration and severity"
      },
      {
        drug: "Valacyclovir",
        dose: "1g twice daily for 7-10 days (first episode)",
        generic: "Available as generic valacyclovir",
        notes: "Better bioavailability, less frequent dosing"
      }
    ],
    alternatives: [
      {
        drug: "Famciclovir",
        dose: "250mg three times daily for 7-10 days",
        generic: "Available as generic famciclovir",
        notes: "Alternative antiviral with good efficacy"
      }
    ],
    resistance: "Resistance rare but increasing, acyclovir remains first-line"
  },

  // Herpes Simplex Virus 2 (HSV-2)
  hsv2: {
    name: "Herpes Simplex Virus 2",
    firstLine: [
      {
        drug: "Acyclovir",
        dose: "400mg three times daily for 7-10 days (first episode)",
        generic: "Available as generic acyclovir",
        notes: "Suppressive therapy: 400mg twice daily"
      },
      {
        drug: "Valacyclovir",
        dose: "1g twice daily for 7-10 days (first episode)",
        generic: "Available as generic valacyclovir",
        notes: "Better bioavailability than acyclovir"
      }
    ],
    alternatives: [
      {
        drug: "Famciclovir",
        dose: "250mg three times daily for 7-10 days",
        generic: "Limited generic availability",
        notes: "Alternative antiviral"
      }
    ],
    resistance: "Resistance rare in immunocompetent patients"
  },

  // Treponema pallidum (Syphilis)
  tp: {
    name: "Syphilis (Treponema pallidum)",
    firstLine: [
      {
        drug: "Benzathine Penicillin G",
        dose: "2.4 million units IM single dose (early syphilis)",
        generic: "Available as generic",
        notes: "Gold standard treatment, no resistance"
      }
    ],
    alternatives: [
      {
        drug: "Doxycycline",
        dose: "100mg twice daily for 14 days",
        generic: "Available as generic doxycycline",
        notes: "For penicillin-allergic patients"
      },
      {
        drug: "Azithromycin",
        dose: "2g single dose",
        generic: "Available as generic azithromycin",
        notes: "Only if resistance testing confirms susceptibility"
      }
    ],
    resistance: "No penicillin resistance, avoid azithromycin due to resistance"
  }
};

export default function TreatmentRecommendations({ positiveResults }: TreatmentRecommendationsProps) {
  const getPositiveInfections = () => {
    const positive: string[] = [];
    
    // STD Blood Panel 1 (STD Test)
    if (positiveResults.stdResults?.gonorrhea === 'positive') positive.push('ng');
    if (positiveResults.stdResults?.gardnerella === 'positive') positive.push('bv');
    if (positiveResults.stdResults?.tv === 'positive') positive.push('tv');
    if (positiveResults.stdResults?.candidiasis === 'positive') positive.push('ca');
    if (positiveResults.stdResults?.ct === 'positive') positive.push('ct');
    if (positiveResults.stdResults?.mg === 'positive') positive.push('mg');
    
    // STD Blood Panel 2 (Blood Test)
    if (positiveResults.bloodResults?.hsv1 === 'positive') positive.push('hsv1');
    if (positiveResults.bloodResults?.hsv2 === 'positive') positive.push('hsv2');
    if (positiveResults.bloodResults?.hiv === 'positive') positive.push('hiv');
    if (positiveResults.bloodResults?.syphilis === 'positive') positive.push('tp');
    
    return positive;
  };

  const positiveInfections = getPositiveInfections();

  if (positiveInfections.length === 0) {
    return null;
  }

  const hasCoInfection = positiveInfections.length > 1;
  const hasGonorrheaChlamydia = positiveInfections.includes('ng') && positiveInfections.includes('ct');

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Pill className="w-5 h-5 mr-2 text-blue-600" />
            Treatment Recommendations
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Resistance Prevention Alert */}
          <Alert>
            <AlertTriangle className="w-4 h-4" />
            <AlertDescription>
              <strong>Important:</strong> Complete the full course of antibiotics as prescribed to prevent drug resistance. 
              Do not share medications or save leftover antibiotics.
            </AlertDescription>
          </Alert>

          {/* Co-infection Alert */}
          {hasCoInfection && (
            <Alert>
              <Info className="w-4 h-4" />
              <AlertDescription>
                <strong>Multiple Infections Detected:</strong> Broad-spectrum coverage recommended. 
                Some treatments may cover multiple infections simultaneously.
              </AlertDescription>
            </Alert>
          )}

          {/* Special Combined Treatment for NG + CT */}
          {hasGonorrheaChlamydia && (
            <Card className="border-orange-200 bg-orange-50">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg text-orange-800">
                  Combined Treatment: Gonorrhea + Chlamydia
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="p-3 bg-white rounded border">
                    <div className="flex items-center mb-2">
                      <Badge variant="secondary" className="mr-2">Recommended</Badge>
                      <span className="font-medium">Dual Therapy</span>
                    </div>
                    <p className="text-sm mb-1">
                      <strong>Ceftriaxone 250mg IM single dose + Azithromycin 1g PO single dose</strong>
                    </p>
                    <p className="text-xs text-gray-600">
                      Both available as generics. Covers both infections effectively and prevents resistance.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Individual Treatment Recommendations */}
          {positiveInfections.map((infection) => {
            const treatment = treatmentGuidelines[infection as keyof typeof treatmentGuidelines];
            
            return (
              <Card key={infection} className="border-red-200">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg text-red-800">
                    {treatment.name}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {/* First-line treatments */}
                    <div>
                      <h4 className="font-medium mb-2 flex items-center">
                        <CheckCircle className="w-4 h-4 mr-1 text-green-600" />
                        First-line Treatment
                      </h4>
                      <div className="space-y-2">
                        {treatment.firstLine.map((drug, index) => (
                          <div key={index} className="p-3 bg-green-50 rounded border border-green-200">
                            <div className="flex items-center mb-1">
                              <Badge variant="secondary" className="mr-2">Option {index + 1}</Badge>
                              <span className="font-medium">{drug.drug}</span>
                            </div>
                            <p className="text-sm mb-1"><strong>Dose:</strong> {drug.dose}</p>
                            <p className="text-xs text-green-700 mb-1"><strong>Generic:</strong> {drug.generic}</p>
                            <p className="text-xs text-gray-600">{drug.notes}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Alternative treatments */}
                    {treatment.alternatives.length > 0 && (
                      <div>
                        <h4 className="font-medium mb-2">Alternative Treatments</h4>
                        <div className="space-y-2">
                          {treatment.alternatives.map((drug, index) => (
                            <div key={index} className="p-3 bg-blue-50 rounded border border-blue-200">
                              <div className="flex items-center mb-1">
                                <span className="font-medium">{drug.drug}</span>
                              </div>
                              <p className="text-sm mb-1"><strong>Dose:</strong> {drug.dose}</p>
                              <p className="text-xs text-blue-700 mb-1"><strong>Generic:</strong> {drug.generic}</p>
                              <p className="text-xs text-gray-600">{drug.notes}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Resistance information */}
                    <div className="p-3 bg-yellow-50 rounded border border-yellow-200">
                      <h5 className="font-medium text-yellow-800 mb-1">Resistance Notes</h5>
                      <p className="text-xs text-yellow-700">{treatment.resistance}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}

          {/* General Guidelines */}
          <Card className="bg-blue-50 border-blue-200">
            <CardHeader className="pb-3">
              <CardTitle className="text-blue-800">General Treatment Guidelines</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="text-sm space-y-2">
                <p><strong>Partner Treatment:</strong> All sexual partners from the last 60 days should be treated simultaneously.</p>
                <p><strong>Follow-up:</strong> Test-of-cure recommended for gonorrhea and mycoplasma infections.</p>
                <p><strong>Pregnancy:</strong> Avoid doxycycline and fluoroquinolones. Use pregnancy-safe alternatives.</p>
                <p><strong>HIV Co-infection:</strong> Immediate ART initiation and enhanced STI screening recommended.</p>
                <div className="mt-3 p-3 bg-red-50 border-l-4 border-red-400 rounded">
                  <div className="flex items-start">
                    <Shield className="w-4 h-4 text-red-600 mt-0.5 mr-2 flex-shrink-0" />
                    <div>
                      <h5 className="font-medium text-red-800 mb-1">Special HIV+ Treatment Considerations:</h5>
                      <ul className="text-xs text-red-700 space-y-1">
                        <li>• Extended treatment courses may be required (e.g., 3-dose syphilis treatment)</li>
                        <li>• Higher medication doses for gonorrhea to overcome resistance</li>
                        <li>• Avoid drug interactions with antiretroviral therapy (ART)</li>
                        <li>• Continue HIV treatment without interruption during STI therapy</li>
                        <li>• Enhanced partner notification and testing essential</li>
                        <li>• Close follow-up monitoring required for treatment response</li>
                      </ul>
                    </div>
                  </div>
                </div>
                <p><strong>Adherence:</strong> Complete full course even if symptoms resolve to prevent resistance.</p>
              </div>
            </CardContent>
          </Card>

          <Alert className="border-red-200 bg-red-50">
            <AlertTriangle className="w-4 h-4 text-red-600" />
            <AlertDescription className="text-red-800">
              <strong>Medical Consultation Required:</strong> These recommendations are for guidance only. 
              Consult with a healthcare provider for proper diagnosis and treatment, especially for drug allergies, 
              pregnancy, or treatment failures.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    </div>
  );
}