import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Building2, Plus, Search, MapPin, Phone, Mail, Clock, LogOut, Filter } from "lucide-react";
import { PortalLinks } from "@/components/portal-links";

const provinces = [
  "Gauteng",
  "Western Cape",
  "KwaZulu-Natal",
  "Eastern Cape",
  "Free State",
  "Limpopo",
  "Mpumalanga",
  "North West",
  "Northern Cape"
];

interface Pharmacy {
  id: string;
  name: string;
  address: string;
  city: string;
  province: string;
  phoneNumber: string | null;
  email: string | null;
  operatingHours: string | null;
  isActive: string;
  createdAt: string;
}

export default function PharmacyManagement() {
  const { toast } = useToast();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authToken, setAuthToken] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  
  const [showAddForm, setShowAddForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterProvince, setFilterProvince] = useState("");
  
  const [newPharmacy, setNewPharmacy] = useState({
    name: "",
    address: "",
    city: "",
    province: "",
    phoneNumber: "",
    email: "",
    operatingHours: "",
    username: "",
    password: ""
  });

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
      const response = await apiRequest("POST", "/api/pharmacy/auth", { username, password });
      const data = await response.json();
      
      if (data.success && data.token) {
        setAuthToken(data.token);
        setIsAuthenticated(true);
        setAuthError("");
        toast({
          title: "Login Successful",
          description: "Welcome to Pharmacy Management",
        });
      } else {
        setAuthError("Invalid username or password");
      }
    } catch (error) {
      setAuthError("Invalid username or password");
    }
  };

  const { data: pharmacies = [], isLoading } = useQuery<Pharmacy[]>({
    queryKey: ["/api/pharmacies"],
    enabled: isAuthenticated && !!authToken,
    queryFn: async () => {
      const response = await authFetch("/api/pharmacies");
      return response.json();
    }
  });

  const createPharmacyMutation = useMutation({
    mutationFn: async (data: typeof newPharmacy) => {
      return authFetch("/api/pharmacies", {
        method: "POST",
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pharmacies"] });
      setShowAddForm(false);
      setNewPharmacy({
        name: "",
        address: "",
        city: "",
        province: "",
        phoneNumber: "",
        email: "",
        operatingHours: "",
        username: "",
        password: ""
      });
      toast({
        title: "Pharmacy Added",
        description: "New pharmacy has been added successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to add pharmacy",
        variant: "destructive",
      });
    }
  });

  const deactivatePharmacyMutation = useMutation({
    mutationFn: async (id: string) => {
      return authFetch(`/api/pharmacies/${id}`, { method: "DELETE" });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pharmacies"] });
      toast({
        title: "Pharmacy Deactivated",
        description: "Pharmacy has been deactivated",
      });
    }
  });

  const handleAddPharmacy = () => {
    if (!newPharmacy.name || !newPharmacy.address || !newPharmacy.city || !newPharmacy.province) {
      toast({
        title: "Missing Fields",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }
    if (!newPharmacy.username || newPharmacy.password.length < 6) {
      toast({
        title: "Login Credentials Required",
        description: "Set a username and a password (min 6 characters) for this pharmacy's portal login.",
        variant: "destructive",
      });
      return;
    }
    createPharmacyMutation.mutate(newPharmacy);
  };

  const filteredPharmacies = pharmacies.filter(pharmacy => {
    const matchesSearch = 
      pharmacy.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      pharmacy.city.toLowerCase().includes(searchTerm.toLowerCase()) ||
      pharmacy.address.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesProvince = !filterProvince || filterProvince === "all" || pharmacy.province === filterProvince;
    
    return matchesSearch && matchesProvince;
  });

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center mb-4">
              <Building2 className="w-8 h-8 text-white" />
            </div>
            <CardTitle className="text-2xl">Pharmacy Management</CardTitle>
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
            <Button onClick={handleLogin} className="w-full bg-blue-600 hover:bg-blue-700">
              Login
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-blue-600 text-white p-4 shadow-md">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Building2 className="w-8 h-8" />
            <div>
              <h1 className="text-xl font-bold">Pharmacy Management</h1>
              <p className="text-blue-100 text-sm">Nexus Health Technologies</p>
            </div>
          </div>
          <Button
            variant="ghost"
            onClick={() => setIsAuthenticated(false)}
            className="text-white hover:bg-blue-700"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </div>

      <div className="max-w-6xl mx-auto p-6">
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <Input
              placeholder="Search by name, city, or address..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <div className="flex gap-2">
            <Select value={filterProvince} onValueChange={setFilterProvince}>
              <SelectTrigger className="w-48">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Filter by province" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Provinces</SelectItem>
                {provinces.map(province => (
                  <SelectItem key={province} value={province}>{province}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button onClick={() => setShowAddForm(!showAddForm)} className="bg-green-600 hover:bg-green-700">
              <Plus className="w-4 h-4 mr-2" />
              Add Pharmacy
            </Button>
          </div>
        </div>

        {showAddForm && (
          <Card className="mb-6 border-green-200 bg-green-50">
            <CardHeader>
              <CardTitle className="text-green-800">Add New Pharmacy</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Pharmacy Name *</Label>
                  <Input
                    value={newPharmacy.name}
                    onChange={(e) => setNewPharmacy({ ...newPharmacy, name: e.target.value })}
                    placeholder="Enter pharmacy name"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Address *</Label>
                  <Input
                    value={newPharmacy.address}
                    onChange={(e) => setNewPharmacy({ ...newPharmacy, address: e.target.value })}
                    placeholder="Enter street address"
                  />
                </div>
                <div className="space-y-2">
                  <Label>City *</Label>
                  <Input
                    value={newPharmacy.city}
                    onChange={(e) => setNewPharmacy({ ...newPharmacy, city: e.target.value })}
                    placeholder="Enter city"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Province *</Label>
                  <Select value={newPharmacy.province} onValueChange={(value) => setNewPharmacy({ ...newPharmacy, province: value })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select province" />
                    </SelectTrigger>
                    <SelectContent>
                      {provinces.map(province => (
                        <SelectItem key={province} value={province}>{province}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Phone Number</Label>
                  <Input
                    value={newPharmacy.phoneNumber}
                    onChange={(e) => setNewPharmacy({ ...newPharmacy, phoneNumber: e.target.value })}
                    placeholder="Enter phone number"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input
                    value={newPharmacy.email}
                    onChange={(e) => setNewPharmacy({ ...newPharmacy, email: e.target.value })}
                    placeholder="Enter email address"
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label>Operating Hours</Label>
                  <Input
                    value={newPharmacy.operatingHours}
                    onChange={(e) => setNewPharmacy({ ...newPharmacy, operatingHours: e.target.value })}
                    placeholder="e.g., Mon-Fri: 8am-6pm, Sat: 9am-1pm"
                  />
                </div>
                <div className="md:col-span-2 pt-2 border-t border-gray-200">
                  <p className="text-sm font-semibold text-gray-700 mb-1">Portal Login Credentials</p>
                  <p className="text-xs text-gray-500">The pharmacy uses these to sign in to their dashboard.</p>
                </div>
                <div className="space-y-2">
                  <Label>Login Username *</Label>
                  <Input
                    value={newPharmacy.username}
                    onChange={(e) => setNewPharmacy({ ...newPharmacy, username: e.target.value })}
                    placeholder="e.g., clicks-sandton"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Login Password *</Label>
                  <Input
                    type="password"
                    value={newPharmacy.password}
                    onChange={(e) => setNewPharmacy({ ...newPharmacy, password: e.target.value })}
                    placeholder="Min 6 characters"
                  />
                </div>
              </div>
              <div className="flex gap-2 mt-4">
                <Button 
                  onClick={handleAddPharmacy} 
                  disabled={createPharmacyMutation.isPending}
                  className="bg-green-600 hover:bg-green-700"
                >
                  {createPharmacyMutation.isPending ? "Adding..." : "Add Pharmacy"}
                </Button>
                <Button variant="outline" onClick={() => setShowAddForm(false)}>
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-800">
            Active Pharmacies ({filteredPharmacies.length})
          </h2>
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-gray-500">Loading pharmacies...</div>
        ) : filteredPharmacies.length === 0 ? (
          <Card className="text-center py-12">
            <CardContent>
              <Building2 className="w-16 h-16 mx-auto text-gray-300 mb-4" />
              <h3 className="text-lg font-medium text-gray-600 mb-2">No Pharmacies Found</h3>
              <p className="text-gray-500">
                {searchTerm || filterProvince 
                  ? "No pharmacies match your search criteria" 
                  : "Add your first pharmacy to get started"}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredPharmacies.map(pharmacy => (
              <Card key={pharmacy.id} className="hover:shadow-lg transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <h3 className="font-semibold text-lg text-gray-900">{pharmacy.name}</h3>
                    <span className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full">Active</span>
                  </div>
                  
                  <div className="space-y-2 text-sm text-gray-600">
                    <div className="flex items-start gap-2">
                      <MapPin className="w-4 h-4 mt-0.5 text-gray-400" />
                      <span>{pharmacy.address}, {pharmacy.city}, {pharmacy.province}</span>
                    </div>
                    {pharmacy.phoneNumber && (
                      <div className="flex items-center gap-2">
                        <Phone className="w-4 h-4 text-gray-400" />
                        <span>{pharmacy.phoneNumber}</span>
                      </div>
                    )}
                    {pharmacy.email && (
                      <div className="flex items-center gap-2">
                        <Mail className="w-4 h-4 text-gray-400" />
                        <span>{pharmacy.email}</span>
                      </div>
                    )}
                    {pharmacy.operatingHours && (
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-gray-400" />
                        <span>{pharmacy.operatingHours}</span>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => deactivatePharmacyMutation.mutate(pharmacy.id)}
                      className="text-red-600 hover:bg-red-50 hover:text-red-700"
                    >
                      Deactivate
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <div className="py-4 border-t border-gray-200 bg-gray-50/50">
          <div className="flex justify-center">
            <PortalLinks currentPage="pharmacy" compact />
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
