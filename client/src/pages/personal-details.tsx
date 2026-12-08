import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertPatientSchema } from "@shared/schema";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useLocation } from "wouter";
import { ArrowLeft, Info } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import { LanguageSelector } from "@/components/language-selector";

export default function PersonalDetails() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [patientId, setPatientId] = useState<string>("");
  const storedRef = localStorage.getItem('patientReferenceNumber') || '';
  const [referenceNumber] = useState<string>(storedRef);

  const form = useForm({
    resolver: zodResolver(insertPatientSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      idNumber: storedRef,
      mobile: "",
      email: "",
      age: "",
      gender: "",
      address: "",
      educationLevel: "",
      sexualPartners: "",
      consent: "false",
      medicalHistory: {
        highBloodPressure: false,
        diabetes: false,
        kidneyDisease: false,
        hiv: false,
        otherConditions: "",
        hasMedications: "no", 
        medicationsDetails: "",
        hasAllergies: "no",
        allergiesDetails: "",
        previousStiHistory: {
          hasPreviousSti: "no",
          stiTypes: {
            gonorrhea: false,
            tv: false,
            bv: false,
            candida: false,
            other: ""
          },
          receivedAntibiotics: "no",
          completedTreatment: "completed"
        },
        recentSymptoms: "no",
        recentSymptomsDetails: "",
        pregnancy: "no",
        pregnancyTrimester: "",
        breastfeeding: "no",
        preeclampsiaHistory: "no",
        firstPregnancy: "no",
        maternalAge: "no",
        autoimmune: {
          antiphospholipidSyndrome: false,
          systemicLupusErythematosus: false,
          type1DiabetesMellitus: false,
          rheumatoidArthritis: false,
          sjogrensyndrome: false,
          autoimmuneThyroidDisease: false,
        },
      },
    },
  });

  const createPatientMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/patients", data);
      return response.json();
    },
    onSuccess: (patient) => {
      setPatientId(patient.id);
      localStorage.setItem('currentPatientId', patient.id);
      localStorage.setItem('currentPatientData', JSON.stringify(patient));
      localStorage.setItem('patientData', JSON.stringify(patient));
      
      const selectedTestKit = localStorage.getItem('selectedTestKit');
      if (selectedTestKit === 'hiv-single') {
        setLocation('/hiv-test');
      } else {
        setLocation('/std-test');
      }
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to save patient details. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: any) => {
    if (data.consent !== "true") {
      toast({
        title: "Consent Required",
        description: "You must consent to proceed with the test registration.",
        variant: "destructive",
      });
      return;
    }
    createPatientMutation.mutate(data);
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="bg-nova-blue text-white p-4 lg:p-6 flex items-center">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLocation('/')}
          className="mr-4 text-white hover:bg-white/20"
        >
          <ArrowLeft className="w-4 h-4 lg:w-5 lg:h-5" />
        </Button>
        <h2 className="text-lg lg:text-xl xl:text-2xl font-semibold">Personal Details</h2>
      </div>

      <div className="p-4 lg:p-8">
        <div className="max-w-6xl xl:max-w-7xl mx-auto">
          <div className="mb-6 lg:mb-8">
            <div className="flex items-center mb-4">
              <div className="w-8 h-8 lg:w-10 lg:h-10 bg-nova-blue text-white rounded-full flex items-center justify-center text-sm lg:text-base font-bold mr-3">1</div>
              <span className="text-gray-700 font-medium lg:text-lg">Patient Information</span>
            </div>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 lg:space-y-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-4 lg:gap-6">
              <FormField
                control={form.control}
                name="firstName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>First Name *</FormLabel>
                    <FormControl>
                      <Input placeholder="John" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="lastName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Last Name *</FormLabel>
                    <FormControl>
                      <Input placeholder="Doe" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            
            <FormItem>
              <FormLabel>Reference Number</FormLabel>
              <div className="flex items-center gap-2 p-3 bg-blue-50 border border-blue-200 rounded-md">
                <span className="text-blue-700 font-mono font-bold text-lg tracking-wider">{referenceNumber || 'Not assigned'}</span>
              </div>
              <p className="text-xs text-blue-600 mt-1 font-medium">⚠ Please save this number — you'll need it to track your test results.</p>
            </FormItem>

            <FormField
              control={form.control}
              name="mobile"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Mobile Number *</FormLabel>
                  <FormControl>
                    <Input placeholder="+27 82 123 4567" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email Address *</FormLabel>
                  <FormControl>
                    <Input type="email" placeholder="john.doe@email.com" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="address"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Home Address *</FormLabel>
                  <FormControl>
                    <Input placeholder="123 Main Street, Cape Town" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="age"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Age *</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="25" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
              </div>
            
            <FormField
              control={form.control}
              name="gender"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Gender *</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select..." />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                      <SelectItem value="prefer-not-say">Prefer not to say</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="educationLevel"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Highest Education Level *</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select education level..." />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="no-schooling">No Schooling</SelectItem>
                      <SelectItem value="primary">Primary School</SelectItem>
                      <SelectItem value="secondary">High School (Grade 8-11)</SelectItem>
                      <SelectItem value="matric">Matric/Grade 12</SelectItem>
                      <SelectItem value="certificate">Certificate/Diploma</SelectItem>
                      <SelectItem value="degree">University Degree</SelectItem>
                      <SelectItem value="postgraduate">Postgraduate</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="sexualPartners"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Number of Sexual Partners (lifetime) *</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select number..." />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="1">1</SelectItem>
                      <SelectItem value="2-3">2-3</SelectItem>
                      <SelectItem value="4-5">4-5</SelectItem>
                      <SelectItem value="5-more">5 or more</SelectItem>
                      <SelectItem value="prefer-not-say">Prefer not to say</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Medical History Section */}
            <Card className="bg-yellow-50 border-yellow-200">
              <CardContent className="p-4">
                <h4 className="font-medium text-yellow-900 mb-3">Medical History (Important for Treatment)</h4>
                <p className="text-sm text-yellow-700 mb-4">Please select any conditions or medications that apply to you. This helps doctors choose the safest treatment options.</p>
                
                {/* Chronic Conditions */}
                <div className="mb-6">
                  <Label className="text-sm font-medium text-gray-700 mb-3 block">Do you have any of the following conditions?</Label>
                  <div className="space-y-3">
                    <FormField
                      control={form.control}
                      name="medicalHistory.highBloodPressure"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <div className="space-y-1 leading-none">
                            <FormLabel className="cursor-pointer">
                              High Blood Pressure
                            </FormLabel>
                          </div>
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="medicalHistory.diabetes"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <div className="space-y-1 leading-none">
                            <FormLabel className="cursor-pointer">
                              Diabetes
                            </FormLabel>
                          </div>
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="medicalHistory.kidneyDisease"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <div className="space-y-1 leading-none">
                            <FormLabel className="cursor-pointer">
                              Kidney Disease
                            </FormLabel>
                          </div>
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="medicalHistory.hiv"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <div className="space-y-1 leading-none">
                            <FormLabel className="cursor-pointer">
                              HIV
                            </FormLabel>
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  <FormField
                    control={form.control}
                    name="medicalHistory.otherConditions"
                    render={({ field }) => (
                      <FormItem className="mt-4">
                        <FormLabel className="text-sm font-medium text-gray-700">Other Conditions (if any)</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Please describe any other health conditions (e.g., heart problems, liver problems, HIV positive, weak immune system, epilepsy, etc.)"
                            className="resize-none"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Current Medications */}
                <div className="mb-6">
                  <FormField
                    control={form.control}
                    name="medicalHistory.hasMedications"
                    render={({ field }) => (
                      <FormItem className="space-y-3">
                        <FormLabel className="text-sm font-medium text-gray-700">Are you currently taking any medications?</FormLabel>
                        <FormControl>
                          <RadioGroup
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                            className="flex flex-row space-x-6"
                          >
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="no" id="meds-no" />
                              <Label htmlFor="meds-no" className="cursor-pointer">No</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="yes" id="meds-yes" />
                              <Label htmlFor="meds-yes" className="cursor-pointer">Yes</Label>
                            </div>
                          </RadioGroup>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  {form.watch("medicalHistory.hasMedications") === "yes" && (
                    <FormField
                      control={form.control}
                      name="medicalHistory.medicationsDetails"
                      render={({ field }) => (
                        <FormItem className="mt-3">
                          <FormLabel className="text-sm font-medium text-gray-700">Please Specify</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Please list your current medications (e.g., blood thinners, blood pressure pills, diabetes medication, seizure medication, immunosuppressants, antacids, birth control pills, antibiotics, etc.)"
                              className="resize-none"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                </div>

                {/* Drug Allergies */}
                <div className="mb-6">
                  <FormField
                    control={form.control}
                    name="medicalHistory.hasAllergies"
                    render={({ field }) => (
                      <FormItem className="space-y-3">
                        <FormLabel className="text-sm font-medium text-gray-700">Are you allergic to any medications?</FormLabel>
                        <FormControl>
                          <RadioGroup
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                            className="flex flex-row space-x-6"
                          >
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="no" id="allergies-no" />
                              <Label htmlFor="allergies-no" className="cursor-pointer">No</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="yes" id="allergies-yes" />
                              <Label htmlFor="allergies-yes" className="cursor-pointer">Yes</Label>
                            </div>
                          </RadioGroup>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  {form.watch("medicalHistory.hasAllergies") === "yes" && (
                    <FormField
                      control={form.control}
                      name="medicalHistory.allergiesDetails"
                      render={({ field }) => (
                        <FormItem className="mt-3">
                          <FormLabel className="text-sm font-medium text-gray-700">Please Specify</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Please list your medication allergies (e.g., penicillin, amoxicillin, doxycycline, azithromycin, fluoroquinolones, sulfa drugs, pain killers like ibuprofen, etc.)"
                              className="resize-none"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                </div>

                {/* Previous STI History Section */}
                <div className="mt-6">
                  <h5 className="text-sm font-semibold text-blue-800 mb-4">Previous STI History (Important for Treatment)</h5>
                  
                  <FormField
                    control={form.control}
                    name="medicalHistory.previousStiHistory.hasPreviousSti"
                    render={({ field }) => (
                      <FormItem className="space-y-3">
                        <FormLabel className="text-sm font-medium text-blue-700">Have you been diagnosed with any STIs before?</FormLabel>
                        <FormControl>
                          <RadioGroup
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                            className="flex flex-row space-x-6"
                          >
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="no" id="previous-sti-no" />
                              <Label htmlFor="previous-sti-no" className="cursor-pointer">No</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="yes" id="previous-sti-yes" />
                              <Label htmlFor="previous-sti-yes" className="cursor-pointer">Yes</Label>
                            </div>
                          </RadioGroup>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {form.watch("medicalHistory.previousStiHistory.hasPreviousSti") === "yes" && (
                    <div className="mt-4 space-y-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
                      <h6 className="text-sm font-medium text-blue-800">Which conditions have you been diagnosed with?</h6>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <FormField
                          control={form.control}
                          name="medicalHistory.previousStiHistory.stiTypes.gonorrhea"
                          render={({ field }) => (
                            <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                              <FormControl>
                                <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                              </FormControl>
                              <FormLabel className="cursor-pointer text-sm">Gonorrhea</FormLabel>
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="medicalHistory.previousStiHistory.stiTypes.tv"
                          render={({ field }) => (
                            <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                              <FormControl>
                                <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                              </FormControl>
                              <FormLabel className="cursor-pointer text-sm">TV (Trichomonas Vaginalis)</FormLabel>
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="medicalHistory.previousStiHistory.stiTypes.bv"
                          render={({ field }) => (
                            <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                              <FormControl>
                                <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                              </FormControl>
                              <FormLabel className="cursor-pointer text-sm">BV (Bacterial Vaginosis)</FormLabel>
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="medicalHistory.previousStiHistory.stiTypes.candida"
                          render={({ field }) => (
                            <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                              <FormControl>
                                <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                              </FormControl>
                              <FormLabel className="cursor-pointer text-sm">Candida (Yeast Infection)</FormLabel>
                            </FormItem>
                          )}
                        />
                      </div>
                      
                      <FormField
                        control={form.control}
                        name="medicalHistory.previousStiHistory.stiTypes.other"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm">Other STI (please specify)</FormLabel>
                            <FormControl>
                              <Input placeholder="e.g., Herpes, Syphilis, HIV..." {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="medicalHistory.previousStiHistory.receivedAntibiotics"
                        render={({ field }) => (
                          <FormItem className="space-y-3">
                            <FormLabel className="text-sm font-medium text-blue-700">Did you receive antibiotic treatment for your STI(s)?</FormLabel>
                            <FormControl>
                              <RadioGroup
                                onValueChange={field.onChange}
                                defaultValue={field.value}
                                className="flex flex-row space-x-4"
                              >
                                <div className="flex items-center space-x-2">
                                  <RadioGroupItem value="yes" id="antibiotics-yes" />
                                  <Label htmlFor="antibiotics-yes" className="cursor-pointer text-sm">Yes</Label>
                                </div>
                                <div className="flex items-center space-x-2">
                                  <RadioGroupItem value="no" id="antibiotics-no" />
                                  <Label htmlFor="antibiotics-no" className="cursor-pointer text-sm">No</Label>
                                </div>
                                <div className="flex items-center space-x-2">
                                  <RadioGroupItem value="unsure" id="antibiotics-unsure" />
                                  <Label htmlFor="antibiotics-unsure" className="cursor-pointer text-sm">Not sure</Label>
                                </div>
                              </RadioGroup>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      {form.watch("medicalHistory.previousStiHistory.receivedAntibiotics") === "yes" && (
                        <FormField
                          control={form.control}
                          name="medicalHistory.previousStiHistory.completedTreatment"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-sm font-medium text-blue-700">What happened with your antibiotic treatment?</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select..." />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="completed">I completed the full course as prescribed</SelectItem>
                                  <SelectItem value="incomplete">I did not complete the full course</SelectItem>
                                  <SelectItem value="changed_medication">I was given a different antibiotic during treatment</SelectItem>
                                  <SelectItem value="unsure">I'm not sure</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      )}
                    </div>
                  )}
                </div>

                {/* Recent Symptoms — Last 2 Weeks */}
                <div className="mb-6">
                  <FormField
                    control={form.control}
                    name="medicalHistory.recentSymptoms"
                    render={({ field }) => (
                      <FormItem className="space-y-3">
                        <FormLabel className="text-sm font-medium text-orange-700">
                          Have you presented the same symptoms or been treated for any of these conditions in the last 2 weeks?
                        </FormLabel>
                        <p className="text-xs text-orange-600">
                          (Gonorrhea, Trichomonas Vaginalis, Bacterial Vaginosis, or Candida/Yeast Infection)
                        </p>
                        <FormControl>
                          <RadioGroup
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                            className="flex flex-row space-x-6"
                          >
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="no" id="recent-symptoms-no" />
                              <Label htmlFor="recent-symptoms-no" className="cursor-pointer">No</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="yes" id="recent-symptoms-yes" />
                              <Label htmlFor="recent-symptoms-yes" className="cursor-pointer">Yes</Label>
                            </div>
                          </RadioGroup>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  {form.watch("medicalHistory.recentSymptoms") === "yes" && (
                    <FormField
                      control={form.control}
                      name="medicalHistory.recentSymptomsDetails"
                      render={({ field }) => (
                        <FormItem className="mt-3">
                          <FormLabel className="text-sm font-medium text-orange-700">Please provide details</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Which condition(s)? Were you treated? Did you complete treatment? Any antibiotics taken?"
                              className="resize-none"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                </div>

                {/* Special Conditions for Women */}
                {form.watch("gender") === "female" && (
                  <div className="space-y-4">
                    <FormField
                      control={form.control}
                      name="medicalHistory.pregnancy"
                      render={({ field }) => (
                        <FormItem className="space-y-3">
                          <FormLabel className="text-sm font-medium text-red-700">Are you currently pregnant?</FormLabel>
                          <FormControl>
                            <RadioGroup
                              onValueChange={field.onChange}
                              defaultValue={field.value}
                              className="flex flex-row space-x-6"
                            >
                              <div className="flex items-center space-x-2">
                                <RadioGroupItem value="no" id="pregnancy-no" />
                                <Label htmlFor="pregnancy-no" className="cursor-pointer">No</Label>
                              </div>
                              <div className="flex items-center space-x-2">
                                <RadioGroupItem value="yes" id="pregnancy-yes" />
                                <Label htmlFor="pregnancy-yes" className="cursor-pointer">Yes</Label>
                              </div>
                            </RadioGroup>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    {form.watch("medicalHistory.pregnancy") === "yes" && (
                      <FormField
                        control={form.control}
                        name="medicalHistory.pregnancyTrimester"
                        render={({ field }) => (
                          <FormItem className="mt-3">
                            <FormLabel className="text-sm font-medium text-red-700">Pregnancy Stage</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select trimester..." />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="first">1st Trimester (1-3 Months)</SelectItem>
                                <SelectItem value="second">2nd Trimester (4-6 Months)</SelectItem>
                                <SelectItem value="third">3rd Trimester (7-9 Months)</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}
                    
                    {/* Pre-eclampsia Risk Assessment for Pregnant Women */}
                    {form.watch("medicalHistory.pregnancy") === "yes" && (
                      <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                        <h4 className="text-sm font-semibold text-red-800 mb-3">Pre-eclampsia Risk Assessment</h4>
                        <p className="text-xs text-red-700 mb-3">Please answer the following questions to assess your risk for pre-eclampsia:</p>
                        
                        <div className="space-y-3">
                          <FormField
                            control={form.control}
                            name="medicalHistory.preeclampsiaHistory"
                            render={({ field }) => (
                              <FormItem className="space-y-2">
                                <FormLabel className="text-xs font-medium text-red-700">Have you had pre-eclampsia in a previous pregnancy?</FormLabel>
                                <FormControl>
                                  <RadioGroup
                                    onValueChange={field.onChange}
                                    value={field.value}
                                    className="flex flex-row space-x-4"
                                  >
                                    <div className="flex items-center space-x-2">
                                      <RadioGroupItem value="no" id="preeclampsia-history-no" />
                                      <Label htmlFor="preeclampsia-history-no" className="cursor-pointer text-xs">No</Label>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                      <RadioGroupItem value="yes" id="preeclampsia-history-yes" />
                                      <Label htmlFor="preeclampsia-history-yes" className="cursor-pointer text-xs">Yes</Label>
                                    </div>
                                  </RadioGroup>
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name="medicalHistory.firstPregnancy"
                            render={({ field }) => (
                              <FormItem className="space-y-2">
                                <FormLabel className="text-xs font-medium text-red-700">Is this your first pregnancy?</FormLabel>
                                <FormControl>
                                  <RadioGroup
                                    onValueChange={field.onChange}
                                    value={field.value}
                                    className="flex flex-row space-x-4"
                                  >
                                    <div className="flex items-center space-x-2">
                                      <RadioGroupItem value="no" id="first-pregnancy-no" />
                                      <Label htmlFor="first-pregnancy-no" className="cursor-pointer text-xs">No</Label>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                      <RadioGroupItem value="yes" id="first-pregnancy-yes" />
                                      <Label htmlFor="first-pregnancy-yes" className="cursor-pointer text-xs">Yes</Label>
                                    </div>
                                  </RadioGroup>
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name="medicalHistory.maternalAge"
                            render={({ field }) => (
                              <FormItem className="space-y-2">
                                <FormLabel className="text-xs font-medium text-red-700">Are you 35 years or older?</FormLabel>
                                <FormControl>
                                  <RadioGroup
                                    onValueChange={field.onChange}
                                    value={field.value}
                                    className="flex flex-row space-x-4"
                                  >
                                    <div className="flex items-center space-x-2">
                                      <RadioGroupItem value="no" id="maternal-age-no" />
                                      <Label htmlFor="maternal-age-no" className="cursor-pointer text-xs">No</Label>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                      <RadioGroupItem value="yes" id="maternal-age-yes" />
                                      <Label htmlFor="maternal-age-yes" className="cursor-pointer text-xs">Yes</Label>
                                    </div>
                                  </RadioGroup>
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                        
                        {/* Autoimmune Disorders for Pregnant Women */}
                        <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                          <h4 className="text-sm font-semibold text-blue-800 mb-3">Autoimmune Disorder Assessment</h4>
                          <p className="text-xs text-blue-700 mb-3">Do you have any of the following autoimmune conditions? (Important for pregnancy monitoring)</p>
                          
                          <div className="space-y-3">
                            <FormField
                              control={form.control}
                              name="medicalHistory.autoimmune.antiphospholipidSyndrome"
                              render={({ field }) => (
                                <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                                  <FormControl>
                                    <Checkbox
                                      checked={field.value}
                                      onCheckedChange={field.onChange}
                                    />
                                  </FormControl>
                                  <div className="space-y-1 leading-none">
                                    <FormLabel className="cursor-pointer text-xs">
                                      Antiphospholipid Syndrome (APS)
                                    </FormLabel>
                                  </div>
                                </FormItem>
                              )}
                            />
                            
                            <FormField
                              control={form.control}
                              name="medicalHistory.autoimmune.systemicLupusErythematosus"
                              render={({ field }) => (
                                <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                                  <FormControl>
                                    <Checkbox
                                      checked={field.value}
                                      onCheckedChange={field.onChange}
                                    />
                                  </FormControl>
                                  <div className="space-y-1 leading-none">
                                    <FormLabel className="cursor-pointer text-xs">
                                      Systemic Lupus Erythematosus (SLE)
                                    </FormLabel>
                                  </div>
                                </FormItem>
                              )}
                            />
                            
                            <FormField
                              control={form.control}
                              name="medicalHistory.autoimmune.type1DiabetesMellitus"
                              render={({ field }) => (
                                <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                                  <FormControl>
                                    <Checkbox
                                      checked={field.value}
                                      onCheckedChange={field.onChange}
                                    />
                                  </FormControl>
                                  <div className="space-y-1 leading-none">
                                    <FormLabel className="cursor-pointer text-xs">
                                      Type 1 Diabetes Mellitus (T1DM)
                                    </FormLabel>
                                  </div>
                                </FormItem>
                              )}
                            />
                            
                            <FormField
                              control={form.control}
                              name="medicalHistory.autoimmune.rheumatoidArthritis"
                              render={({ field }) => (
                                <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                                  <FormControl>
                                    <Checkbox
                                      checked={field.value}
                                      onCheckedChange={field.onChange}
                                    />
                                  </FormControl>
                                  <div className="space-y-1 leading-none">
                                    <FormLabel className="cursor-pointer text-xs">
                                      Rheumatoid Arthritis (RA)
                                    </FormLabel>
                                  </div>
                                </FormItem>
                              )}
                            />
                            
                            <FormField
                              control={form.control}
                              name="medicalHistory.autoimmune.sjogrensyndrome"
                              render={({ field }) => (
                                <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                                  <FormControl>
                                    <Checkbox
                                      checked={field.value}
                                      onCheckedChange={field.onChange}
                                    />
                                  </FormControl>
                                  <div className="space-y-1 leading-none">
                                    <FormLabel className="cursor-pointer text-xs">
                                      Sjögren's Syndrome
                                    </FormLabel>
                                  </div>
                                </FormItem>
                              )}
                            />
                            
                            <FormField
                              control={form.control}
                              name="medicalHistory.autoimmune.autoimmuneThyroidDisease"
                              render={({ field }) => (
                                <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                                  <FormControl>
                                    <Checkbox
                                      checked={field.value}
                                      onCheckedChange={field.onChange}
                                    />
                                  </FormControl>
                                  <div className="space-y-1 leading-none">
                                    <FormLabel className="cursor-pointer text-xs">
                                      Autoimmune Thyroid Disease (Hashimoto's/Graves')
                                    </FormLabel>
                                  </div>
                                </FormItem>
                              )}
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    <FormField
                      control={form.control}
                      name="medicalHistory.breastfeeding"
                      render={({ field }) => (
                        <FormItem className="space-y-3">
                          <FormLabel className="text-sm font-medium text-red-700">Are you currently breastfeeding?</FormLabel>
                          <FormControl>
                            <RadioGroup
                              onValueChange={field.onChange}
                              defaultValue={field.value}
                              className="flex flex-row space-x-6"
                            >
                              <div className="flex items-center space-x-2">
                                <RadioGroupItem value="no" id="breastfeeding-no" />
                                <Label htmlFor="breastfeeding-no" className="cursor-pointer">No</Label>
                              </div>
                              <div className="flex items-center space-x-2">
                                <RadioGroupItem value="yes" id="breastfeeding-yes" />
                                <Label htmlFor="breastfeeding-yes" className="cursor-pointer">Yes</Label>
                              </div>
                            </RadioGroup>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="bg-blue-50 border-blue-200">
              <CardContent className="p-4">
                <div className="flex items-start">
                  <Info className="w-5 h-5 text-blue-500 mt-1 mr-3 flex-shrink-0" />
                  <div>
                    <h4 className="font-medium text-blue-900 mb-1">Privacy Notice</h4>
                    <p className="text-sm text-blue-700">Your personal information is encrypted and securely stored. Test results will only be shared with authorized healthcare providers.</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <FormField
              control={form.control}
              name="consent"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                  <FormControl>
                    <Checkbox
                      checked={field.value === "true"}
                      onCheckedChange={(checked) => field.onChange(checked ? "true" : "false")}
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel className="text-sm text-gray-700">
                      I consent to the processing of my personal health information for medical purposes *
                    </FormLabel>
                  </div>
                </FormItem>
              )}
            />

            <Button 
              type="submit"
              disabled={createPatientMutation.isPending}
              className="w-full lg:w-auto lg:px-8 bg-nova-blue text-white py-3 lg:py-4 rounded-lg font-medium mt-6 lg:mt-8 hover:bg-blue-700 transition-colors text-base lg:text-lg"
            >
              {createPatientMutation.isPending ? "Saving..." : "Continue to Test Panels"}
            </Button>
          </form>
        </Form>
        </div>
      </div>
    </div>
  );
}
