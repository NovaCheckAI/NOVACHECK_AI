import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Building2, Plus, LogOut, TrendingUp } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from "recharts";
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

interface Prescription {
  id: string;
  referenceNumber: string;
  status: string;
  createdAt: string;
}

export default function PharmacyAdmin() {
  const { toast } = useToast();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authToken, setAuthToken] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  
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
          description: "Welcome to Pharmacy Admin",
        });
      } else {
        setAuthError("Invalid username or password");
      }
    } catch (error) {
      setAuthError("Invalid username or password");
    }
  };

  const { data: prescriptions = [], isLoading } = useQuery<Prescription[]>({
    queryKey: ["/api/pharmacy-admin/prescriptions"],
    enabled: isAuthenticated && !!authToken,
    queryFn: async () => {
      const response = await authFetch("/api/pharmacy-admin/prescriptions");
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

  const chartData = useMemo(() => {
    const now = new Date();
    const today = now.toDateString();
    
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfYear = new Date(now.getFullYear(), 0, 1);

    const todayScripts = prescriptions.filter(p => new Date(p.createdAt).toDateString() === today);
    const weekScripts = prescriptions.filter(p => new Date(p.createdAt) >= startOfWeek);
    const monthScripts = prescriptions.filter(p => new Date(p.createdAt) >= startOfMonth);
    const yearScripts = prescriptions.filter(p => new Date(p.createdAt) >= startOfYear);

    return {
      summary: [
        { name: "Today", Total: todayScripts.length, Fulfilled: todayScripts.filter(p => p.status === "dispensed").length, Pending: todayScripts.filter(p => p.status !== "dispensed").length },
        { name: "This Week", Total: weekScripts.length, Fulfilled: weekScripts.filter(p => p.status === "dispensed").length, Pending: weekScripts.filter(p => p.status !== "dispensed").length },
        { name: "This Month", Total: monthScripts.length, Fulfilled: monthScripts.filter(p => p.status === "dispensed").length, Pending: monthScripts.filter(p => p.status !== "dispensed").length },
        { name: "This Year", Total: yearScripts.length, Fulfilled: yearScripts.filter(p => p.status === "dispensed").length, Pending: yearScripts.filter(p => p.status !== "dispensed").length },
      ],
      weekly: (() => {
        const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
        return days.map((day, index) => {
          const dayDate = new Date(startOfWeek);
          dayDate.setDate(startOfWeek.getDate() + index);
          const dayScripts = prescriptions.filter(p => new Date(p.createdAt).toDateString() === dayDate.toDateString());
          return {
            name: day,
            Scripts: dayScripts.length,
            Fulfilled: dayScripts.filter(p => p.status === "dispensed").length
          };
        });
      })(),
      monthly: (() => {
        const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        return months.map((month, index) => {
          const monthScripts = prescriptions.filter(p => {
            const date = new Date(p.createdAt);
            return date.getMonth() === index && date.getFullYear() === now.getFullYear();
          });
          return {
            name: month,
            Scripts: monthScripts.length,
            Fulfilled: monthScripts.filter(p => p.status === "dispensed").length
          };
        });
      })()
    };
  }, [prescriptions]);

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center mb-4">
              <Building2 className="w-8 h-8 text-white" />
            </div>
            <CardTitle className="text-2xl">Pharmacy Admin</CardTitle>
            <p className="text-gray-500 mt-2">Enter your credentials to access the admin portal</p>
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
            <div className="text-center pt-4">
              <PortalLinks currentPage="pharmacy" compact />
            </div>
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
              <h1 className="text-xl font-bold">Pharmacy Admin</h1>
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
        <div className="mb-6">
          <Button onClick={() => setShowAddForm(!showAddForm)} className="bg-green-600 hover:bg-green-700">
            <Plus className="w-4 h-4 mr-2" />
            Add Pharmacy
          </Button>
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

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          {chartData.summary.map((item) => (
            <Card key={item.name} className="bg-white">
              <CardContent className="p-4">
                <p className="text-sm text-gray-500">{item.name}</p>
                <p className="text-3xl font-bold text-blue-600">{item.Total}</p>
                <div className="flex gap-2 mt-2 text-xs">
                  <span className="text-green-600">{item.Fulfilled} fulfilled</span>
                  <span className="text-orange-600">{item.Pending} pending</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5" />
                Scripts by Period
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="h-64 flex items-center justify-center text-gray-500">Loading...</div>
              ) : (
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={chartData.summary}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="Fulfilled" fill="#22c55e" />
                    <Bar dataKey="Pending" fill="#f97316" />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5" />
                Weekly Overview
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="h-64 flex items-center justify-center text-gray-500">Loading...</div>
              ) : (
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={chartData.weekly}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="Scripts" stroke="#3b82f6" strokeWidth={2} />
                    <Line type="monotone" dataKey="Fulfilled" stroke="#22c55e" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5" />
              Yearly Overview (by Month)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="h-64 flex items-center justify-center text-gray-500">Loading...</div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chartData.monthly}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="Scripts" fill="#3b82f6" />
                  <Bar dataKey="Fulfilled" fill="#22c55e" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <div className="py-4 border-t border-gray-200">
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
