import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Building2, FileText, Check, Clock, LogOut, ChevronDown, Package } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { PortalLinks } from "@/components/portal-links";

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

interface Prescription {
  id: string;
  referenceNumber: string;
  patientId: string;
  approvedMedications: any[];
  status: string;
  createdAt: string;
  storeInfo: any;
}

export default function PharmacyDashboard() {
  const { toast } = useToast();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authToken, setAuthToken] = useState("");
  const [selectedPharmacy, setSelectedPharmacy] = useState<Pharmacy | null>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");

  const authFetch = async (url: string, options: RequestInit = {}) => {
    const headers = {
      ...options.headers,
      "Authorization": `Bearer ${authToken}`,
      "Content-Type": "application/json",
    };
    const response = await fetch(url, { ...options, headers });
    if (!response.ok) {
      throw new Error(`Request failed: ${response.status}`);
    }
    return response;
  };

  const handleLogin = async () => {
    try {
      const response = await apiRequest("POST", "/api/pharmacies/login", { username, password });
      const data = await response.json();

      if (data.success && data.token && data.pharmacy) {
        setAuthToken(data.token);
        setSelectedPharmacy(data.pharmacy);
        setIsAuthenticated(true);
        setAuthError("");
        toast({
          title: "Login Successful",
          description: `Welcome, ${data.pharmacy.name}`,
        });
      } else {
        setAuthError("Invalid username or password");
      }
    } catch (error) {
      setAuthError("Invalid username or password");
    }
  };

  const { data: prescriptions = [], isLoading: prescriptionsLoading } = useQuery<Prescription[]>({
    queryKey: ["/api/pharmacies", selectedPharmacy?.id, "prescriptions"],
    enabled: isAuthenticated && !!authToken && !!selectedPharmacy,
    queryFn: async () => {
      if (!selectedPharmacy) return [];
      const response = await authFetch(`/api/pharmacies/${selectedPharmacy.id}/prescriptions`);
      return response.json();
    }
  });

  const fulfillMutation = useMutation({
    mutationFn: async (prescriptionId: string) => {
      return authFetch(`/api/prescriptions/${prescriptionId}/fulfill`, { method: "PATCH" });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pharmacies", selectedPharmacy?.id, "prescriptions"] });
      toast({
        title: "Prescription Fulfilled",
        description: "The prescription has been marked as dispensed",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to fulfill prescription",
        variant: "destructive",
      });
    }
  });

  const today = new Date().toDateString();
  const todayPrescriptions = prescriptions.filter(p => new Date(p.createdAt).toDateString() === today);
  const todayFulfilled = todayPrescriptions.filter(p => p.status === "dispensed");
  const todayPending = todayPrescriptions.filter(p => p.status !== "dispensed");

  const chartData = [
    {
      name: "Today's Scripts",
      Fulfilled: todayFulfilled.length,
      Pending: todayPending.length,
    }
  ];

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto w-16 h-16 bg-green-600 rounded-full flex items-center justify-center mb-4">
              <Package className="w-8 h-8 text-white" />
            </div>
            <CardTitle className="text-2xl">Pharmacy Dashboard</CardTitle>
            <p className="text-gray-500 mt-2">Enter your credentials to access the pharmacy portal</p>
          </CardHeader>
          <CardContent className="space-y-4">
            {authError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm text-center">
                {authError}
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter username"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                onKeyDown={(e) => e.key === "Enter" && handleLogin()}
              />
            </div>
            <Button onClick={handleLogin} className="w-full bg-green-600 hover:bg-green-700">
              Login
            </Button>
            <div className="text-center pt-4">
              <PortalLinks currentPage="pharmacy-user" compact />
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!selectedPharmacy) {
    // Should not happen — login always sets the authenticated pharmacy.
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-green-600 text-white p-4 shadow-md">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Package className="w-8 h-8" />
            <div>
              <h1 className="text-xl font-bold">{selectedPharmacy.name}</h1>
              <p className="text-green-100 text-sm">{selectedPharmacy.city}, {selectedPharmacy.province}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              onClick={() => {
                setSelectedPharmacy(null);
                setIsAuthenticated(false);
              }}
              className="text-white hover:bg-green-700"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-100 text-sm">Today's Total Scripts</p>
                  <p className="text-4xl font-bold">{todayPrescriptions.length}</p>
                </div>
                <FileText className="w-12 h-12 opacity-50" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-green-100 text-sm">Fulfilled Today</p>
                  <p className="text-4xl font-bold">{todayFulfilled.length}</p>
                </div>
                <Check className="w-12 h-12 opacity-50" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-orange-500 to-orange-600 text-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-orange-100 text-sm">Pending</p>
                  <p className="text-4xl font-bold">{todayPending.length}</p>
                </div>
                <Clock className="w-12 h-12 opacity-50" />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <Card>
            <CardHeader>
              <CardTitle>Today's Scripts Overview</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="Fulfilled" fill="#22c55e" />
                  <Bar dataKey="Pending" fill="#f97316" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Quick Stats</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <span className="text-gray-600">All-Time Prescriptions</span>
                  <span className="text-2xl font-bold text-gray-800">{prescriptions.length}</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                  <span className="text-green-600">Total Fulfilled</span>
                  <span className="text-2xl font-bold text-green-800">
                    {prescriptions.filter(p => p.status === "dispensed").length}
                  </span>
                </div>
                <div className="flex items-center justify-between p-3 bg-orange-50 rounded-lg">
                  <span className="text-orange-600">Total Pending</span>
                  <span className="text-2xl font-bold text-orange-800">
                    {prescriptions.filter(p => p.status !== "dispensed").length}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Prescriptions</CardTitle>
            <p className="text-gray-500 text-sm">View and manage all prescriptions sent to your pharmacy</p>
          </CardHeader>
          <CardContent>
            {prescriptionsLoading ? (
              <div className="text-center py-8 text-gray-500">Loading prescriptions...</div>
            ) : prescriptions.length === 0 ? (
              <div className="text-center py-12">
                <FileText className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                <h3 className="text-lg font-medium text-gray-600 mb-2">No Prescriptions Yet</h3>
                <p className="text-gray-500">Prescriptions sent to this pharmacy will appear here</p>
              </div>
            ) : (
              <div className="space-y-4">
                {prescriptions.map(prescription => (
                  <div 
                    key={prescription.id} 
                    className="border rounded-lg p-4 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold text-lg">{prescription.referenceNumber}</h3>
                          <Badge 
                            variant={prescription.status === "dispensed" ? "default" : "secondary"}
                            className={prescription.status === "dispensed" ? "bg-green-500" : "bg-orange-500"}
                          >
                            {prescription.status === "dispensed" ? "Fulfilled" : "Pending"}
                          </Badge>
                        </div>
                        <p className="text-sm text-gray-500">
                          {new Date(prescription.createdAt).toLocaleDateString()} at{" "}
                          {new Date(prescription.createdAt).toLocaleTimeString()}
                        </p>
                        {prescription.approvedMedications && (
                          <div className="mt-2">
                            <p className="text-sm font-medium text-gray-700">Medications:</p>
                            <ul className="text-sm text-gray-600 list-disc list-inside">
                              {(prescription.approvedMedications as any[]).map((med: any, i: number) => (
                                <li key={i}>{med.medication || med.pathogen}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                      {prescription.status !== "dispensed" && (
                        <Button
                          onClick={() => fulfillMutation.mutate(prescription.id)}
                          disabled={fulfillMutation.isPending}
                          className="bg-green-600 hover:bg-green-700"
                        >
                          <Check className="w-4 h-4 mr-2" />
                          Mark Fulfilled
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="py-4 mt-6 border-t border-gray-200">
          <div className="flex justify-center">
            <PortalLinks currentPage="pharmacy-user" compact />
          </div>
        </div>
        
        <div className="text-center mt-4 pt-4 border-t border-gray-200">
          <p className="text-xs text-gray-400">
            Developed and Managed by <span className="font-medium text-gray-600">Nexus Health Technologies</span>
          </p>
        </div>
      </div>
    </div>
  );
}
