import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useLocation } from "wouter";
import { ArrowLeft, Info, Building2, Star } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { storeData } from "@/lib/store-data";
import { z } from "zod";
import { useTranslation } from "react-i18next";
import { LanguageSelector } from "@/components/language-selector";

interface Pharmacy {
  id: string;
  name: string;
  address: string;
  city: string;
  province: string;
  phoneNumber: string | null;
  email: string | null;
  operatingHours: string | null;
}

const storeSelectionSchema = z.object({
  storeType: z.enum(["retail", "pharmacy", "registered_pharmacy", "clinic", "hospital"]),
  hospitalType: z.enum(["public", "private"]).optional(),
  province: z.string().min(1, "Province is required"),
  city: z.string().min(1, "City is required"),
  specificStore: z.string().min(1, "Store selection is required"),
  pharmacyId: z.string().optional(),
  pharmacyEmail: z.string().optional(),
});

export default function StoreSelection() {
  const [, setLocation] = useLocation();
  const { t } = useTranslation();
  const { toast } = useToast();
  const [selectedPharmacy, setSelectedPharmacy] = useState<Pharmacy | null>(null);

  const { data: registeredPharmacies = [] } = useQuery<Pharmacy[]>({
    queryKey: ["/api/public/pharmacies"],
  });

  const form = useForm({
    resolver: zodResolver(storeSelectionSchema),
    defaultValues: {
      storeType: undefined,
      hospitalType: undefined,
      province: "",
      city: "",
      specificStore: "",
      pharmacyId: "",
      pharmacyEmail: "",
    },
  });

  const watchStoreType = form.watch("storeType");
  const watchHospitalType = form.watch("hospitalType");
  const watchProvince = form.watch("province");
  const watchCity = form.watch("city");

  const getAvailableCities = () => {
    if (!watchProvince) return [];
    if (watchStoreType === "registered_pharmacy") {
      const pharmacyCities = registeredPharmacies
        .filter(p => p.province === watchProvince)
        .map(p => p.city);
      return Array.from(new Set(pharmacyCities));
    }
    return storeData.cities[watchProvince as keyof typeof storeData.cities] || [];
  };

  const getAvailableStores = () => {
    if (!watchStoreType || !watchProvince || !watchCity) return [];
    
    if (watchStoreType === "registered_pharmacy") {
      return registeredPharmacies
        .filter(p => p.province === watchProvince && p.city === watchCity)
        .map(p => p.name);
    }

    if (watchStoreType === "hospital") {
      if (!watchHospitalType) return [];
      const hospitalStores = storeData.stores.hospital[watchHospitalType as keyof typeof storeData.stores.hospital];
      if (hospitalStores && watchProvince in hospitalStores) {
        const cityStores = (hospitalStores as any)[watchProvince];
        if (cityStores && watchCity in cityStores) {
          return cityStores[watchCity] || [];
        }
      }
      return [];
    }
    
    const storeTypeKey = watchStoreType === "pharmacy" ? "pharmacy" : watchStoreType as keyof typeof storeData.stores;
    const provinceStores = storeData.stores[storeTypeKey];
    if (provinceStores && watchProvince in provinceStores) {
      const cityStores = (provinceStores as any)[watchProvince];
      if (cityStores && watchCity in cityStores) {
        return cityStores[watchCity] || [];
      }
    }
    return [];
  };

  const handleStoreSelect = (storeName: string) => {
    form.setValue("specificStore", storeName);
    
    if (watchStoreType === "registered_pharmacy") {
      const pharmacy = registeredPharmacies.find(
        p => p.name === storeName && p.province === watchProvince && p.city === watchCity
      );
      if (pharmacy) {
        setSelectedPharmacy(pharmacy);
        form.setValue("pharmacyId", pharmacy.id);
        form.setValue("pharmacyEmail", pharmacy.email || "");
      }
    } else {
      setSelectedPharmacy(null);
      form.setValue("pharmacyId", "");
      form.setValue("pharmacyEmail", "");
    }
  };

  const onSubmit = async (data: any) => {
    const { safeSetTestData } = await import('@/lib/storage-utils');
    
    const storeSelection = {
      storeType: data.storeType,
      province: data.province,
      city: data.city,
      specificStore: data.specificStore,
      storeName: data.specificStore,
      pharmacyId: data.pharmacyId,
      pharmacyEmail: data.pharmacyEmail,
      isRegisteredPharmacy: data.storeType === "registered_pharmacy",
    };
    
    safeSetTestData({ storeSelection });
    setLocation('/confirmation');
  };

  const getProvinceOptions = () => {
    if (watchStoreType === "registered_pharmacy") {
      const pharmacyProvinces = registeredPharmacies.map(p => p.province);
      return Array.from(new Set(pharmacyProvinces));
    }
    return storeData.provinces;
  };

  return (
    <div className="min-h-screen">
      <div className="bg-nova-blue text-white p-4 flex items-center">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLocation('/review-results')}
          className="mr-4 text-white hover:bg-white/20"
        >
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <h2 className="text-lg font-semibold">Store Selection</h2>
      </div>

      <div className="p-6">
        <div className="mb-6">
          <div className="flex items-center mb-4">
            <div className="w-8 h-8 bg-nova-blue text-white rounded-full flex items-center justify-center text-sm font-bold mr-3">4</div>
            <span className="text-gray-700 font-medium">Select Purchase Location</span>
          </div>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="storeType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Where did you purchase/receive your test kit? *</FormLabel>
                  <FormControl>
                    <RadioGroup
                      onValueChange={(value) => {
                        field.onChange(value);
                        form.setValue("province", "");
                        form.setValue("city", "");
                        form.setValue("specificStore", "");
                        setSelectedPharmacy(null);
                      }}
                      defaultValue={field.value}
                      className="space-y-3"
                    >
                      {registeredPharmacies.length > 0 && (
                        <Card className="hover:bg-green-50 transition-colors border-green-200 bg-green-50/50">
                          <CardContent className="p-3">
                            <div className="flex items-center space-x-3">
                              <RadioGroupItem value="registered_pharmacy" id="registered_pharmacy" />
                              <div className="flex-1">
                                <label htmlFor="registered_pharmacy" className="font-medium cursor-pointer text-green-800 flex items-center gap-2">
                                  <Star className="w-4 h-4 text-green-600" />
                                  Partner Pharmacies (Recommended)
                                </label>
                                <div className="text-sm text-green-600">Registered NovaLabs partner pharmacies - prescriptions sent directly</div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      )}
                      
                      <Card className="hover:bg-gray-50 transition-colors">
                        <CardContent className="p-3">
                          <div className="flex items-center space-x-3">
                            <RadioGroupItem value="retail" id="retail" />
                            <div className="flex-1">
                              <label htmlFor="retail" className="font-medium cursor-pointer">Retail Stores</label>
                              <div className="text-sm text-gray-500">Dischem, Clicks, Pick n Pay, Checkers</div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                      
                      <Card className="hover:bg-gray-50 transition-colors">
                        <CardContent className="p-3">
                          <div className="flex items-center space-x-3">
                            <RadioGroupItem value="pharmacy" id="pharmacy" />
                            <div className="flex-1">
                              <label htmlFor="pharmacy" className="font-medium cursor-pointer">Other Pharmacies</label>
                              <div className="text-sm text-gray-500">The Local Choice, AlphaPharm, Independent pharmacies</div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                      
                      <Card className="hover:bg-gray-50 transition-colors">
                        <CardContent className="p-3">
                          <div className="flex items-center space-x-3">
                            <RadioGroupItem value="clinic" id="clinic" />
                            <div className="flex-1">
                              <label htmlFor="clinic" className="font-medium cursor-pointer">Clinics</label>
                              <div className="text-sm text-gray-500">Unjani Clinics, Private clinics</div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                      
                      <Card className="hover:bg-gray-50 transition-colors">
                        <CardContent className="p-3">
                          <div className="flex items-center space-x-3">
                            <RadioGroupItem value="hospital" id="hospital" />
                            <div className="flex-1">
                              <label htmlFor="hospital" className="font-medium cursor-pointer">Hospitals</label>
                              <div className="text-sm text-gray-500">Public and private hospitals</div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {watchStoreType === "hospital" && (
              <FormField
                control={form.control}
                name="hospitalType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Hospital Type *</FormLabel>
                    <FormControl>
                      <RadioGroup
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        className="space-y-3"
                      >
                        <Card className="hover:bg-gray-50 transition-colors">
                          <CardContent className="p-3">
                            <div className="flex items-center space-x-3">
                              <RadioGroupItem value="public" id="public-hospital" />
                              <div className="flex-1">
                                <label htmlFor="public-hospital" className="font-medium cursor-pointer">Public Hospitals</label>
                                <div className="text-sm text-gray-500">Government hospitals, academic medical centers</div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                        
                        <Card className="hover:bg-gray-50 transition-colors">
                          <CardContent className="p-3">
                            <div className="flex items-center space-x-3">
                              <RadioGroupItem value="private" id="private-hospital" />
                              <div className="flex-1">
                                <label htmlFor="private-hospital" className="font-medium cursor-pointer">Private Hospitals</label>
                                <div className="text-sm text-gray-500">Netcare, Mediclinic, Life Healthcare</div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </RadioGroup>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="province"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Province *</FormLabel>
                  <Select onValueChange={(value) => {
                    field.onChange(value);
                    form.setValue("city", "");
                    form.setValue("specificStore", "");
                  }} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select Province..." />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {getProvinceOptions().map((province) => (
                        <SelectItem key={province} value={province}>
                          {province}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="city"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>City/Town *</FormLabel>
                  <Select onValueChange={(value) => {
                    field.onChange(value);
                    form.setValue("specificStore", "");
                  }} defaultValue={field.value} disabled={!watchProvince}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select City/Town..." />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {getAvailableCities().map((city: string) => (
                        <SelectItem key={city} value={city}>
                          {city}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="specificStore"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Specific Store/Branch *</FormLabel>
                  <Select 
                    onValueChange={handleStoreSelect} 
                    defaultValue={field.value} 
                    disabled={!watchStoreType || !watchCity}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select Store/Branch..." />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {getAvailableStores().map((store: string) => (
                        <SelectItem key={store} value={store}>
                          {store}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {selectedPharmacy && (
              <Card className="bg-green-50 border-green-200">
                <CardContent className="p-4">
                  <div className="flex items-start">
                    <Building2 className="w-5 h-5 text-green-600 mt-1 mr-3 flex-shrink-0" />
                    <div>
                      <h4 className="font-medium text-green-900 mb-1">{selectedPharmacy.name}</h4>
                      <p className="text-sm text-green-700">{selectedPharmacy.address}</p>
                      {selectedPharmacy.phoneNumber && (
                        <p className="text-sm text-green-700">Tel: {selectedPharmacy.phoneNumber}</p>
                      )}
                      {selectedPharmacy.operatingHours && (
                        <p className="text-sm text-green-600 mt-1">Hours: {selectedPharmacy.operatingHours}</p>
                      )}
                      <p className="text-xs text-green-600 mt-2">Your prescription will be sent directly to this pharmacy.</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </form>
        </Form>

        <Card className="mt-6 bg-blue-50 border-blue-200">
          <CardContent className="p-4">
            <div className="flex items-start">
              <Info className="w-5 h-5 text-blue-500 mt-1 mr-3 flex-shrink-0" />
              <div>
                <h4 className="font-medium text-blue-900 mb-1">Prescription & Medication</h4>
                <p className="text-sm text-blue-700">Based on your test results, a prescription will be generated and sent directly to the selected store. You will receive an SMS notification when medication is ready for collection.</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Button 
          onClick={form.handleSubmit(onSubmit)}
          className="w-full bg-nova-blue text-white py-3 rounded-lg font-medium mt-6 hover:bg-blue-700 transition-colors"
        >
          Generate Prescription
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
