import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { useLocation } from "wouter";
import { Shield, LogOut, Users, BarChart3, TrendingUp, AlertTriangle, Calendar, MapPin, Activity, Download, UserPlus, FileText, Search, Database } from "lucide-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { LanguageSelector } from "@/components/language-selector";
import { useTranslation } from "react-i18next";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, AreaChart, Area, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, ReferenceLine } from 'recharts';
import novaLabsLogo from "@assets/logo_1755673447596.png";
import { PortalLinks } from "@/components/portal-links";
import { SCANNABLE_DISEASES } from "@shared/diseases";

// Doctor registration schema
const doctorRegistrationSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email("Invalid email address"),
  practiceNumber: z.string().min(1, "Practice number is required"),
  specialization: z.string().min(1, "Specialization is required"),
  hospitalAffiliation: z.string().optional(),
  contactNumber: z.string().min(10, "Contact number must be at least 10 digits")
});

type DoctorRegistrationForm = z.infer<typeof doctorRegistrationSchema>;

// High contrast color schemes for charts
const COLORS = ['#00ff00', '#ff3333', '#ffff00', '#ff6600', '#9900ff', '#00ffff'];
const HIGH_CONTRAST_COLORS = {
  background: '#000000',
  text: '#ffffff',
  grid: '#333333',
  primary: '#00ff00',
  secondary: '#ff3333',
  accent: '#ffff00'
};

export default function AdminDashboard() {
  const [, setLocation] = useLocation();
  const { t } = useTranslation();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("analytics");
  const [generatedCredentials, setGeneratedCredentials] = useState<{ login: string; password: string } | null>(null);
  
  // Doctor management states
  const [doctorResetPassword, setDoctorResetPassword] = useState("");
  const [resetMessage, setResetMessage] = useState("");
  const [isResetting, setIsResetting] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState<string>("");
  
  // Mock simulation state
  const [useMockData, setUseMockData] = useState(true);
  
  // Generate mock monthly data from January 2025
  const generateMockMonthlyData = () => {
    if (!useMockData) return [];
    
    const months = [
      { month: 'Jan 2025', positive: 45, negative: 105 },
      { month: 'Feb 2025', positive: 52, negative: 118 },
      { month: 'Mar 2025', positive: 48, negative: 127 },
      { month: 'Apr 2025', positive: 41, negative: 134 },
      { month: 'May 2025', positive: 38, negative: 142 },
      { month: 'Jun 2025', positive: 44, negative: 156 },
      { month: 'Jul 2025', positive: 39, negative: 161 },
      { month: 'Aug 2025', positive: 53, negative: 147 } // Current month
    ];
    return months;
  };

  // Generate mock STI monthly trend data with percentage changes
  const generateMockSTITrendsData = () => {
    if (!useMockData) return [];
    
    const stiData = [
      { 
        month: 'Jan 2025',
        gonorrhea: 12, chlamydia: 15, syphilis: 8, hiv: 5, hsv1: 3, hsv2: 2,
        gonorrheaChange: null, chlamydiaChange: null, syphilisChange: null, 
        hivChange: null, hsv1Change: null, hsv2Change: null
      },
      { 
        month: 'Feb 2025',
        gonorrhea: 14, chlamydia: 18, syphilis: 9, hiv: 6, hsv1: 3, hsv2: 2,
        gonorrheaChange: 16.7, chlamydiaChange: 20.0, syphilisChange: 12.5, 
        hivChange: 20.0, hsv1Change: 0.0, hsv2Change: 0.0
      },
      { 
        month: 'Mar 2025',
        gonorrhea: 11, chlamydia: 16, syphilis: 10, hiv: 7, hsv1: 2, hsv2: 2,
        gonorrheaChange: -21.4, chlamydiaChange: -11.1, syphilisChange: 11.1, 
        hivChange: 16.7, hsv1Change: -33.3, hsv2Change: 0.0
      },
      { 
        month: 'Apr 2025',
        gonorrhea: 9, chlamydia: 14, syphilis: 8, hiv: 6, hsv1: 2, hsv2: 2,
        gonorrheaChange: -18.2, chlamydiaChange: -12.5, syphilisChange: -20.0, 
        hivChange: -14.3, hsv1Change: 0.0, hsv2Change: 0.0
      },
      { 
        month: 'May 2025',
        gonorrhea: 8, chlamydia: 12, syphilis: 9, hiv: 5, hsv1: 2, hsv2: 2,
        gonorrheaChange: -11.1, chlamydiaChange: -14.3, syphilisChange: 12.5, 
        hivChange: -16.7, hsv1Change: 0.0, hsv2Change: 0.0
      },
      { 
        month: 'Jun 2025',
        gonorrhea: 10, chlamydia: 15, syphilis: 10, hiv: 6, hsv1: 2, hsv2: 1,
        gonorrheaChange: 25.0, chlamydiaChange: 25.0, syphilisChange: 11.1, 
        hivChange: 20.0, hsv1Change: 0.0, hsv2Change: -50.0
      },
      { 
        month: 'Jul 2025',
        gonorrhea: 9, chlamydia: 13, syphilis: 8, hiv: 6, hsv1: 2, hsv2: 1,
        gonorrheaChange: -10.0, chlamydiaChange: -13.3, syphilisChange: -20.0, 
        hivChange: 0.0, hsv1Change: 0.0, hsv2Change: 0.0
      },
      { 
        month: 'Aug 2025',
        gonorrhea: 13, chlamydia: 17, syphilis: 11, hiv: 8, hsv1: 3, hsv2: 1,
        gonorrheaChange: 44.4, chlamydiaChange: 30.8, syphilisChange: 37.5, 
        hivChange: 33.3, hsv1Change: 50.0, hsv2Change: 0.0
      }
    ];
    return stiData;
  };
  
  // Generate mock yearly data 
  const generateMockYearlyData = () => {
    if (!useMockData) return [];
    
    return [
      { year: 2025, totalTests: 2000, positiveCases: 360, negativeCase: 1640 }
    ];
  };
  
  // Generate mock province data
  const generateMockProvinceData = () => {
    if (!useMockData) return [];
    
    return [
      { province: 'Gauteng', positive: 98, negative: 402, total: 500, totalTests: 500, positiveCases: 98, totalPatients: 410, positiveRate: '19.6%' },
      { province: 'Western Cape', positive: 72, negative: 328, total: 400, totalTests: 400, positiveCases: 72, totalPatients: 330, positiveRate: '18.0%' },
      { province: 'KwaZulu-Natal', positive: 63, negative: 287, total: 350, totalTests: 350, positiveCases: 63, totalPatients: 290, positiveRate: '18.0%' },
      { province: 'Eastern Cape', positive: 45, negative: 205, total: 250, totalTests: 250, positiveCases: 45, totalPatients: 210, positiveRate: '18.0%' },
      { province: 'Limpopo', positive: 32, negative: 168, total: 200, totalTests: 200, positiveCases: 32, totalPatients: 165, positiveRate: '16.0%' },
      { province: 'Mpumalanga', positive: 27, negative: 123, total: 150, totalTests: 150, positiveCases: 27, totalPatients: 125, positiveRate: '18.0%' },
      { province: 'North West', positive: 14, negative: 86, total: 100, totalTests: 100, positiveCases: 14, totalPatients: 85, positiveRate: '14.0%' },
      { province: 'Free State', positive: 6, negative: 34, total: 40, totalTests: 40, positiveCases: 6, totalPatients: 35, positiveRate: '15.0%' },
      { province: 'Northern Cape', positive: 3, negative: 7, total: 10, totalTests: 10, positiveCases: 3, totalPatients: 8, positiveRate: '30.0%' }
    ];
  };

  // Generate mock city data based on selected province
  const generateMockCityData = (selectedProvince: string) => {
    if (!useMockData || !selectedProvince || selectedProvince === 'all') return [];
    
    const cityData: Record<string, any[]> = {
      'Gauteng': [
        { city: 'Johannesburg', positive: 45, negative: 180, total: 225, totalTests: 225, positiveCases: 45, totalPatients: 185, positiveRate: '20.0%' },
        { city: 'Pretoria', positive: 25, negative: 100, total: 125, totalTests: 125, positiveCases: 25, totalPatients: 105, positiveRate: '20.0%' },
        { city: 'Soweto', positive: 18, negative: 72, total: 90, totalTests: 90, positiveCases: 18, totalPatients: 75, positiveRate: '20.0%' },
        { city: 'Sandton', positive: 10, negative: 50, total: 60, totalTests: 60, positiveCases: 10, totalPatients: 50, positiveRate: '16.7%' }
      ],
      'Western Cape': [
        { city: 'Cape Town', positive: 50, negative: 225, total: 275, totalTests: 275, positiveCases: 50, totalPatients: 230, positiveRate: '18.2%' },
        { city: 'Stellenbosch', positive: 12, negative: 53, total: 65, totalTests: 65, positiveCases: 12, totalPatients: 55, positiveRate: '18.5%' },
        { city: 'George', positive: 8, negative: 32, total: 40, totalTests: 40, positiveCases: 8, totalPatients: 35, positiveRate: '20.0%' },
        { city: 'Paarl', positive: 2, negative: 18, total: 20, totalTests: 20, positiveCases: 2, totalPatients: 18, positiveRate: '10.0%' }
      ],
      'KwaZulu-Natal': [
        { city: 'Durban', positive: 35, negative: 165, total: 200, totalTests: 200, positiveCases: 35, totalPatients: 170, positiveRate: '17.5%' },
        { city: 'Pietermaritzburg', positive: 15, negative: 60, total: 75, totalTests: 75, positiveCases: 15, totalPatients: 65, positiveRate: '20.0%' },
        { city: 'Newcastle', positive: 8, negative: 32, total: 40, totalTests: 40, positiveCases: 8, totalPatients: 35, positiveRate: '20.0%' },
        { city: 'Richards Bay', positive: 5, negative: 30, total: 35, totalTests: 35, positiveCases: 5, totalPatients: 30, positiveRate: '14.3%' }
      ],
      'Eastern Cape': [
        { city: 'Port Elizabeth', positive: 25, negative: 100, total: 125, totalTests: 125, positiveCases: 25, totalPatients: 105, positiveRate: '20.0%' },
        { city: 'East London', positive: 15, negative: 60, total: 75, totalTests: 75, positiveCases: 15, totalPatients: 65, positiveRate: '20.0%' },
        { city: 'Grahamstown', positive: 3, negative: 27, total: 30, totalTests: 30, positiveCases: 3, totalPatients: 26, positiveRate: '10.0%' },
        { city: 'Uitenhage', positive: 2, negative: 18, total: 20, totalTests: 20, positiveCases: 2, totalPatients: 18, positiveRate: '10.0%' }
      ],
      'Limpopo': [
        { city: 'Polokwane', positive: 18, negative: 82, total: 100, totalTests: 100, positiveCases: 18, totalPatients: 85, positiveRate: '18.0%' },
        { city: 'Thohoyandou', positive: 8, negative: 42, total: 50, totalTests: 50, positiveCases: 8, totalPatients: 45, positiveRate: '16.0%' },
        { city: 'Tzaneen', positive: 4, negative: 26, total: 30, totalTests: 30, positiveCases: 4, totalPatients: 27, positiveRate: '13.3%' },
        { city: 'Giyani', positive: 2, negative: 18, total: 20, totalTests: 20, positiveCases: 2, totalPatients: 18, positiveRate: '10.0%' }
      ]
    };
    
    return cityData[selectedProvince] || [];
  };
  
  // Geographic search states
  const [geoFilters, setGeoFilters] = useState({
    province: "all",
    city: "all",
    suburb: "all",
    populationDensity: "all",
    healthcareAccess: "all"
  });
  
  // Filter states  
  const [filters, setFilters] = useState({
    gender: "all",
    pregnant: "all",
    startDate: "",
    endDate: "",
    disease: "all",
    province: "all",
    city: "all",
    ageGroup: "all",
    socioeconomicStatus: "all",
    educationLevel: "all",
    employmentStatus: "all",
    hivStatus: "all",
    previousSTI: "all",
    healthcareAccess: "all",
    populationDensity: "all"
  });

  // Doctor registration form
  const doctorForm = useForm<DoctorRegistrationForm>({
    resolver: zodResolver(doctorRegistrationSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      practiceNumber: "",
      specialization: "",
      hospitalAffiliation: "",
      contactNumber: ""
    }
  });

  const handleLogout = () => {
    localStorage.removeItem('currentAdminId');
    localStorage.removeItem('adminAccessToken');
    setLocation('/');
  };

  // Doctor registration mutation
  const registerDoctorMutation = useMutation({
    mutationFn: async (data: DoctorRegistrationForm) => {
      // Generate unique credentials
      const practiceNumber = data.practiceNumber;
      const password = 'Dr' + Math.random().toString(36).substring(2, 10) + '!23';
      
      const response = await apiRequest("POST", "/api/doctors/register", {
        ...data,
        password,
        isActive: "true"
      });
      const result = await response.json();
      return { ...result, generatedPassword: password, generatedLogin: practiceNumber };
    },
    onSuccess: (data) => {
      setGeneratedCredentials({
        login: data.generatedLogin,
        password: data.generatedPassword
      });
      toast({
        title: "Doctor Registered Successfully",
        description: `Credentials generated for Dr. ${doctorForm.getValues('firstName')} ${doctorForm.getValues('lastName')}`
      });
      doctorForm.reset();
      queryClient.invalidateQueries({ queryKey: ['/api/doctors'] });
    },
    onError: () => {
      toast({
        title: "Registration Failed",
        description: "Failed to register doctor. Please try again.",
        variant: "destructive"
      });
    }
  });

  // PDF Download function
  const downloadPDF = async () => {
    try {
      toast({
        title: "Generating PDF",
        description: "Your data export is being prepared..."
      });
      
      // Create comprehensive report
      const reportData = {
        title: "NovaLabs Dx Analytics Report",
        exportDate: new Date().toISOString(),
        totalTests: useMockData ? 2000 : (analyticsData?.totalTests || 0),
        totalPatients: useMockData ? 1650 : (analyticsData?.totalPatients || 0),
        positiveCases: useMockData ? 360 : (analyticsData?.positiveCases || 0),
        monthlyData: monthlyStats || [],
        yearlyData: yearlyStats || [],
        filters: filters,
        summary: {
          positiveRate: useMockData ? '18.00%' : (analyticsData?.totalTests > 0 ? ((analyticsData?.positiveCases || 0) / analyticsData.totalTests * 100).toFixed(2) + '%' : '0%'),
          totalRevenue: useMockData ? 'R 300,000' : `R ${((analyticsData?.totalTests || 0) * 150).toLocaleString()}`, // Assuming R150 per test
          avgTestsPerMonth: useMockData ? 167 : (monthlyStats?.length > 0 ? Math.round((analyticsData?.totalTests || 0) / monthlyStats.length) : 0)
        }
      };
      
      // Create formatted report content
      const reportContent = `NovaLabs Dx - Analytics Report
Generated: ${new Date().toLocaleDateString()}

EXECUTIVE SUMMARY
================
Total Tests Conducted: ${reportData.totalTests}
Total Patients Registered: ${reportData.totalPatients}
Positive Cases Detected: ${reportData.positiveCases}
Positive Detection Rate: ${reportData.summary.positiveRate}
Estimated Total Revenue: ${reportData.summary.totalRevenue}
Average Tests per Month: ${reportData.summary.avgTestsPerMonth}

MONTHLY BREAKDOWN
================
${monthlyStats?.map((stat: { month: string; positive: number; negative: number }) => 
  `${stat.month}: ${stat.positive} positive / ${stat.negative} negative`
).join('\n') || 'No monthly data available'}

FILTERING APPLIED
================
Gender Filter: ${filters.gender}
Pregnancy Filter: ${filters.pregnant}
Date Range: ${filters.startDate || 'All time'} to ${filters.endDate || 'Present'}
Disease Filter: ${filters.disease}

This report was generated from the NovaLabs Dx Admin Dashboard.
For questions, contact: admin@novalabs.co.za
`;
      
      const dataBlob = new Blob([reportContent], {type: 'text/plain'});
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `NovaLabs-Analytics-Report-${new Date().toISOString().split('T')[0]}.txt`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      toast({
        title: "Report Downloaded",
        description: "Analytics report has been downloaded successfully."
      });
    } catch (error) {
      toast({
        title: "Download Failed",
        description: "Failed to generate report. Please try again.",
        variant: "destructive"
      });
    }
  };

  const onSubmitDoctor = (data: DoctorRegistrationForm) => {
    registerDoctorMutation.mutate(data);
  };

  // Fetch admin analytics data
  const { data: analyticsData, isLoading: analyticsLoading } = useQuery({
    queryKey: ['/api/admin/analytics', filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value && value !== 'all') params.append(key, value);
      });
      
      const response = await fetch(`/api/admin/analytics?${params}`);
      if (!response.ok) throw new Error('Failed to fetch analytics');
      return response.json();
    }
  });

  const { data: diseaseScanStats, isLoading: diseaseScanStatsLoading } = useQuery({
    queryKey: ['/api/admin/disease-scan-stats', filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value && value !== 'all') params.append(key, value);
      });
      const response = await fetch(`/api/admin/disease-scan-stats?${params}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('adminAccessToken') ?? ''}` },
      });
      if (!response.ok) throw new Error('Failed to fetch disease scan statistics');
      return response.json();
    },
  });

  // Fetch monthly disease statistics or use mock data
  const { data: monthlyStatsRaw, isLoading: monthlyLoading } = useQuery({
    queryKey: ['/api/admin/monthly-stats', filters],
    enabled: !useMockData,
    queryFn: async () => {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value && value !== 'all') params.append(key, value);
      });
      
      const response = await fetch(`/api/admin/monthly-stats?${params}`);
      if (!response.ok) throw new Error('Failed to fetch monthly stats');
      return response.json();
    }
  });
  
  // Use mock data for monthly stats when enabled
  const monthlyStats = useMockData ? generateMockMonthlyData() : monthlyStatsRaw;

  // Fetch yearly statistics or use mock data
  const { data: yearlyStatsRaw, isLoading: yearlyLoading } = useQuery({
    queryKey: ['/api/admin/yearly-stats', filters],
    enabled: !useMockData,
    queryFn: async () => {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value && value !== 'all') params.append(key, value);
      });
      
      const response = await fetch(`/api/admin/yearly-stats?${params}`);
      if (!response.ok) throw new Error('Failed to fetch yearly stats');
      return response.json();
    }
  });
  
  // Use mock data for yearly stats when enabled
  const yearlyStats = useMockData ? generateMockYearlyData() : yearlyStatsRaw;
  
  // Get STI trends data for the chart
  const stiTrendsData = generateMockSTITrendsData();

  // Fetch pre-eclampsia risk data
  const { data: preEclampsiaData, isLoading: preEclampsiaLoading } = useQuery({
    queryKey: ['/api/admin/preeclampsia-risk', filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value && value !== 'all') params.append(key, value);
      });
      
      const response = await fetch(`/api/admin/preeclampsia-risk?${params}`);
      if (!response.ok) throw new Error('Failed to fetch pre-eclampsia data');
      return response.json();
    },
    enabled: filters.gender === 'female' && filters.pregnant === 'yes'
  });

  const updateFilter = (key: string, value: string) => {
    setFilters(prev => {
      const newFilters = { ...prev, [key]: value };
      
      // Reset dependent filters
      if (key === 'gender' && value !== 'female') {
        newFilters.pregnant = 'all';
      }
      
      // Reset city when province changes
      if (key === 'province' && value !== prev.province) {
        newFilters.city = 'all';
      }
      
      return newFilters;
    });
  };

  // Available provinces from South Africa
  const provinces = [
    'Eastern Cape', 'Free State', 'Gauteng', 'KwaZulu-Natal',
    'Limpopo', 'Mpumalanga', 'Northern Cape', 'North West', 'Western Cape'
  ];

  // Fetch geographic analytics data or use mock data
  const { data: provinceDataRaw, isLoading: provinceLoading } = useQuery({
    queryKey: ['/api/admin/province-stats', filters],
    enabled: !useMockData,
    queryFn: async () => {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value && value !== 'all') params.append(key, value);
      });
      
      const response = await fetch(`/api/admin/province-stats?${params}`);
      if (!response.ok) throw new Error('Failed to fetch province stats');
      return response.json();
    }
  });
  
  // Use mock data for province stats when enabled
  const provinceData = useMockData ? generateMockProvinceData() : provinceDataRaw;

  // Fetch city data based on selected province or use mock data
  const { data: cityDataRaw, isLoading: cityLoading } = useQuery({
    queryKey: ['/api/admin/city-stats', filters.province, filters],
    enabled: !useMockData && filters.province !== 'all',
    queryFn: async () => {
      if (!filters.province || filters.province === 'all') return [];
      
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value && value !== 'all') params.append(key, value);
      });
      params.append('province', filters.province);
      
      const response = await fetch(`/api/admin/city-stats?${params}`);
      if (!response.ok) throw new Error('Failed to fetch city stats');
      return response.json();
    }
  });
  
  // Use mock data for city stats when enabled
  const cityData = useMockData ? generateMockCityData(filters.province) : cityDataRaw;

  // Prepare pie chart data for disease distribution
  const diseaseDistribution = monthlyStats?.reduce((acc: { positive: number; negative: number }, stat: { positive?: number; negative?: number }) => {
    acc.positive += stat.positive || 0;
    acc.negative += stat.negative || 0;
    return acc;
  }, { positive: 0, negative: 0 });

  const pieChartData = diseaseDistribution ? [
    { name: 'Positive Cases', value: diseaseDistribution.positive, color: HIGH_CONTRAST_COLORS.secondary },
    { name: 'Negative Cases', value: diseaseDistribution.negative, color: HIGH_CONTRAST_COLORS.primary }
  ] : [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-teal-50 to-cyan-100 dark:from-slate-900 dark:via-teal-900 dark:to-blue-900 relative overflow-hidden">
      {/* Animated Hexagon Background Pattern */}
      <div className="absolute inset-0 opacity-25">
        <div className="absolute top-20 left-20 w-48 h-48 hexagon-large bg-gradient-to-r from-blue-400 to-teal-500 animate-pulse"></div>
        <div className="absolute top-40 right-20 w-36 h-36 hexagon-medium bg-gradient-to-r from-teal-400 to-cyan-500 animate-pulse animation-delay-2000"></div>
        <div className="absolute bottom-40 left-40 w-32 h-32 hexagon-small bg-gradient-to-r from-cyan-400 to-blue-500 animate-pulse animation-delay-4000"></div>
        <div className="absolute bottom-20 right-40 w-40 h-40 hexagon-medium bg-gradient-to-r from-blue-300 to-teal-400 animate-pulse animation-delay-6000"></div>
        <div className="absolute top-1/2 left-1/4 w-24 h-24 hexagon-small bg-gradient-to-r from-teal-300 to-cyan-400 animate-pulse animation-delay-3000"></div>
        <div className="absolute top-1/3 right-1/3 w-28 h-28 hexagon-small bg-gradient-to-r from-cyan-300 to-blue-400 animate-pulse animation-delay-5000"></div>
      </div>
      {/* Header */}
      <div className="relative z-10 bg-gradient-to-r from-slate-800 via-teal-800 to-blue-800 text-white p-4 md:p-6 lg:px-12 lg:py-6 flex items-center justify-between shadow-2xl border-b border-teal-500/20">
        <div className="flex items-center">
          <img 
            src={novaLabsLogo} 
            alt="NovaLabs Dx"
            className="w-8 h-8 md:w-10 md:h-10 lg:w-12 lg:h-12 mr-3 md:mr-4 lg:mr-5"
          />
          <h1 className="text-xl md:text-2xl lg:text-3xl font-bold">NovaLabs Dx Admin Dashboard</h1>
        </div>
        <div className="flex items-center space-x-4">
          <LanguageSelector />
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            className="text-white hover:bg-gray-700"
            data-testid="logout-button"
          >
            <LogOut className="w-4 h-4 mr-2" />
            <span className="hidden sm:inline">Home</span>
          </Button>
        </div>
      </div>

      <div className="relative z-10 p-4 md:p-8 lg:p-12">
        <div className="w-full max-w-none mx-auto">
          <div className="mb-8">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">Analytics Dashboard</h2>
            <p className="text-gray-600 md:text-lg">Comprehensive health data analysis and reporting</p>
          </div>

          {/* Tab Navigation */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full h-auto grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1 p-1 mb-8 bg-white/80 backdrop-blur-md border border-teal-200/50 shadow-lg">
              <TabsTrigger value="analytics" className="flex items-center justify-center gap-1.5 py-2 px-2 text-xs md:text-sm whitespace-normal text-center leading-tight data-[state=active]:bg-gradient-to-r data-[state=active]:from-teal-500 data-[state=active]:to-blue-500 data-[state=active]:text-white">
                <BarChart3 className="w-4 h-4" />
                Analytics
              </TabsTrigger>
              <TabsTrigger value="geographic" className="flex items-center justify-center gap-1.5 py-2 px-2 text-xs md:text-sm whitespace-normal text-center leading-tight data-[state=active]:bg-gradient-to-r data-[state=active]:from-teal-500 data-[state=active]:to-blue-500 data-[state=active]:text-white">
                <MapPin className="w-4 h-4" />
                Geographic Data
              </TabsTrigger>
              <TabsTrigger value="management" className="flex items-center justify-center gap-1.5 py-2 px-2 text-xs md:text-sm whitespace-normal text-center leading-tight data-[state=active]:bg-gradient-to-r data-[state=active]:from-teal-500 data-[state=active]:to-blue-500 data-[state=active]:text-white">
                <Users className="w-4 h-4" />
                Doctor Management
              </TabsTrigger>
              <TabsTrigger value="registration" className="flex items-center justify-center gap-1.5 py-2 px-2 text-xs md:text-sm whitespace-normal text-center leading-tight data-[state=active]:bg-gradient-to-r data-[state=active]:from-teal-500 data-[state=active]:to-blue-500 data-[state=active]:text-white">
                <UserPlus className="w-4 h-4" />
                Doctor Registration
              </TabsTrigger>
              <TabsTrigger value="preeclampsia" className="flex items-center justify-center gap-1.5 py-2 px-2 text-xs md:text-sm whitespace-normal text-center leading-tight data-[state=active]:bg-gradient-to-r data-[state=active]:from-teal-500 data-[state=active]:to-blue-500 data-[state=active]:text-white">
                <Activity className="w-4 h-4" />
                Preeclampsia Risk
              </TabsTrigger>
              <TabsTrigger value="downloads" className="flex items-center justify-center gap-1.5 py-2 px-2 text-xs md:text-sm whitespace-normal text-center leading-tight data-[state=active]:bg-gradient-to-r data-[state=active]:from-teal-500 data-[state=active]:to-blue-500 data-[state=active]:text-white">
                <Download className="w-4 h-4" />
                PDF Downloads
              </TabsTrigger>
            </TabsList>

            {/* Analytics Tab */}
            <TabsContent value="analytics" className="space-y-8">
              {/* Filter Controls */}
              <Card className="bg-white/70 backdrop-blur-lg border border-white/30 shadow-2xl">
                <CardHeader>
                  <CardTitle className="text-teal-800">Data Filters</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                    <div>
                      <Label htmlFor="gender-filter">Gender</Label>
                      <Select value={filters.gender} onValueChange={(value) => updateFilter('gender', value)}>
                        <SelectTrigger id="gender-filter">
                          <SelectValue placeholder="All Genders" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Genders</SelectItem>
                          <SelectItem value="male">Male</SelectItem>
                          <SelectItem value="female">Female</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {filters.gender === 'female' && (
                      <div>
                        <Label htmlFor="pregnant-filter">Pregnancy Status</Label>
                        <Select value={filters.pregnant} onValueChange={(value) => updateFilter('pregnant', value)}>
                          <SelectTrigger id="pregnant-filter">
                            <SelectValue placeholder="All" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All</SelectItem>
                            <SelectItem value="yes">Pregnant</SelectItem>
                            <SelectItem value="no">Not Pregnant</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    )}

                    <div>
                      <Label htmlFor="start-date">Start Date</Label>
                      <Input
                        id="start-date"
                        type="date"
                        value={filters.startDate}
                        onChange={(e) => updateFilter('startDate', e.target.value)}
                      />
                    </div>

                    <div>
                      <Label htmlFor="end-date">End Date</Label>
                      <Input
                        id="end-date"
                        type="date"
                        value={filters.endDate}
                        onChange={(e) => updateFilter('endDate', e.target.value)}
                      />
                    </div>

                    <div>
                      <Label htmlFor="disease-filter">Disease</Label>
                      <Select value={filters.disease} onValueChange={(value) => updateFilter('disease', value)}>
                        <SelectTrigger id="disease-filter">
                          <SelectValue placeholder="All Diseases" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Diseases</SelectItem>
                          <SelectItem value="gonorrhea">Gonorrhea</SelectItem>
                          {SCANNABLE_DISEASES.filter((disease) => disease.key !== "gonorrhea").map((disease) => (
                            <SelectItem key={disease.key} value={disease.key}>{disease.selectionLabel}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Mock Data Banner */}
              {useMockData && (
                <Card className="bg-gradient-to-r from-blue-50 to-cyan-50 border border-blue-200 mb-6">
                  <CardHeader>
                    <CardTitle className="flex items-center text-blue-800">
                      <Activity className="w-5 h-5 mr-2" />
                      Mock Simulation Active (2000 Test Results)
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-blue-700 text-sm">
                      Displaying simulated data for 2000 test results across South Africa. 
                      This simulation includes 1650 unique patients with realistic medical scenarios.
                    </p>
                  </CardContent>
                </Card>
              )}

              {/* Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                <Card className="bg-white/60 backdrop-blur-md border border-white/40 shadow-xl hover:shadow-2xl transition-all duration-300 hover:bg-white/70">
                  <CardContent className="p-6">
                    <div className="flex items-center mb-4">
                      <Activity className="w-8 h-8 text-teal-500 mr-3" />
                      <div>
                        <h3 className="text-lg font-semibold text-teal-800">Total Tests</h3>
                        <p className="text-2xl font-bold bg-gradient-to-r from-teal-600 to-blue-600 bg-clip-text text-transparent">
                          {useMockData ? "2000" : (analyticsData?.totalTests || 0)}
                        </p>
                        <p className="text-sm text-teal-600">completed</p>
                      </div>
                    </div>
                    <Badge variant="outline" className="bg-teal-50/80 text-teal-700 border-teal-300">
                      All Time
                    </Badge>
                  </CardContent>
                </Card>

                <Card className="bg-white/60 backdrop-blur-md border border-white/40 shadow-xl hover:shadow-2xl transition-all duration-300 hover:bg-white/70">
                  <CardContent className="p-6">
                    <div className="flex items-center mb-4">
                      <Users className="w-8 h-8 text-emerald-500 mr-3" />
                      <div>
                        <h3 className="text-lg font-semibold text-teal-800">Patients</h3>
                        <p className="text-2xl font-bold bg-gradient-to-r from-emerald-500 to-teal-600 bg-clip-text text-transparent">
                          {useMockData ? "1650" : (analyticsData?.totalPatients || 0)}
                        </p>
                        <p className="text-sm text-emerald-600">registered</p>
                      </div>
                    </div>
                    <Badge variant="outline" className="bg-emerald-50/80 text-emerald-700 border-emerald-300">
                      Active
                    </Badge>
                  </CardContent>
                </Card>

                <Card className="bg-white/60 backdrop-blur-md border border-white/40 shadow-xl hover:shadow-2xl transition-all duration-300 hover:bg-white/70">
                  <CardContent className="p-6">
                    <div className="flex items-center mb-4">
                      <AlertTriangle className="w-8 h-8 text-red-500 mr-3" />
                      <div>
                        <h3 className="text-lg font-semibold text-teal-800">Positive Cases</h3>
                        <p className="text-2xl font-bold bg-gradient-to-r from-red-500 to-orange-500 bg-clip-text text-transparent">
                          {useMockData ? "360" : (analyticsData?.positiveCases || 0)}
                        </p>
                        <p className="text-sm text-red-600">detected</p>
                      </div>
                    </div>
                    <Badge variant="outline" className="bg-red-50/80 text-red-700 border-red-300">
                      Requires Treatment
                    </Badge>
                  </CardContent>
                </Card>

                <Card className="bg-white/60 backdrop-blur-md border border-white/40 shadow-xl hover:shadow-2xl transition-all duration-300 hover:bg-white/70">
                  <CardContent className="p-6">
                    <div className="flex items-center mb-4">
                      <TrendingUp className="w-8 h-8 text-violet-500 mr-3" />
                      <div>
                        <h3 className="text-lg font-semibold text-teal-800">This Month</h3>
                        <p className="text-2xl font-bold bg-gradient-to-r from-cyan-500 to-teal-600 bg-clip-text text-transparent">
                          {useMockData ? "500" : (analyticsData?.thisMonthTests || 0)}
                        </p>
                        <p className="text-sm text-cyan-600">tests</p>
                      </div>
                    </div>
                    <Badge variant="outline" className="bg-cyan-50/80 text-cyan-700 border-cyan-300">
                      Current Period
                    </Badge>
                  </CardContent>
                </Card>
              </div>

              <Card className="bg-white/80 backdrop-blur-md border border-white/50 shadow-xl">
                <CardHeader>
                  <CardTitle className="flex items-center text-slate-800">
                    <Database className="w-6 h-6 mr-2 text-blue-600" />
                    Individual Disease Scan Collection
                  </CardTitle>
                  <p className="text-sm text-slate-500">
                    Live backend statistics from completed patient scan journeys.
                  </p>
                </CardHeader>
                <CardContent>
                  {diseaseScanStatsLoading ? (
                    <p className="text-slate-500 py-8 text-center">Loading collected scan data…</p>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
                        <div className="rounded-xl bg-blue-50 border border-blue-100 p-4">
                          <p className="text-xs font-semibold text-blue-700 uppercase">Completed sessions</p>
                          <p className="text-2xl font-bold text-blue-950 mt-1">{diseaseScanStats?.completedSessions ?? 0}</p>
                        </div>
                        <div className="rounded-xl bg-violet-50 border border-violet-100 p-4">
                          <p className="text-xs font-semibold text-violet-700 uppercase">Disease selections</p>
                          <p className="text-2xl font-bold text-violet-950 mt-1">{diseaseScanStats?.totalSelections ?? 0}</p>
                        </div>
                        <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-4">
                          <p className="text-xs font-semibold text-emerald-700 uppercase">Individual scans saved</p>
                          <p className="text-2xl font-bold text-emerald-950 mt-1">{diseaseScanStats?.totalScans ?? 0}</p>
                        </div>
                      </div>

                      <div className="overflow-x-auto rounded-xl border border-slate-200">
                        <table className="w-full text-sm">
                          <thead className="bg-slate-100 text-slate-700">
                            <tr>
                              <th className="text-left px-4 py-3">Disease</th>
                              <th className="text-right px-4 py-3">Selected</th>
                              <th className="text-right px-4 py-3">Positive</th>
                              <th className="text-right px-4 py-3">Negative</th>
                              <th className="text-right px-4 py-3">Invalid</th>
                            </tr>
                          </thead>
                          <tbody>
                            {(diseaseScanStats?.diseases ?? []).map((row: any) => {
                              const disease = SCANNABLE_DISEASES.find((item) => item.key === row.diseaseKey);
                              return (
                                <tr key={row.diseaseKey} className="border-t border-slate-200 bg-white">
                                  <td className="px-4 py-3">
                                    <p className="font-semibold text-slate-900">{disease?.selectionLabel ?? row.diseaseKey}</p>
                                    <p className="text-xs text-slate-500">{disease?.abbreviation}</p>
                                  </td>
                                  <td className="text-right px-4 py-3 font-medium">{row.selected}</td>
                                  <td className="text-right px-4 py-3 font-semibold text-red-600">{row.positive}</td>
                                  <td className="text-right px-4 py-3 font-semibold text-emerald-600">{row.negative}</td>
                                  <td className="text-right px-4 py-3 font-semibold text-amber-600">{row.invalid}</td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>

              {/* High Contrast Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Monthly Trend - High Contrast Line Chart */}
                <Card className="bg-black border-gray-700">
                  <CardHeader className="bg-black text-white border-b border-gray-700">
                    <CardTitle className="flex items-center text-white">
                      <TrendingUp className="w-6 h-6 mr-2 text-green-400" />
                      Monthly Trends
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="bg-black p-6">
                    {monthlyLoading ? (
                      <div className="h-80 flex items-center justify-center">
                        <div className="text-white">Loading monthly statistics...</div>
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height={320}>
                        <AreaChart data={monthlyStats}>
                          <defs>
                            <linearGradient id="colorPositive" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#ff3333" stopOpacity={0.8}/>
                              <stop offset="95%" stopColor="#ff3333" stopOpacity={0.1}/>
                            </linearGradient>
                            <linearGradient id="colorNegative" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#00ff00" stopOpacity={0.8}/>
                              <stop offset="95%" stopColor="#00ff00" stopOpacity={0.1}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke={HIGH_CONTRAST_COLORS.grid} />
                          <XAxis 
                            dataKey="month" 
                            tick={{ fill: HIGH_CONTRAST_COLORS.text, fontSize: 12 }}
                            axisLine={{ stroke: HIGH_CONTRAST_COLORS.text }}
                          />
                          <YAxis 
                            tick={{ fill: HIGH_CONTRAST_COLORS.text, fontSize: 12 }}
                            axisLine={{ stroke: HIGH_CONTRAST_COLORS.text }}
                          />
                          <Tooltip 
                            contentStyle={{ 
                              backgroundColor: HIGH_CONTRAST_COLORS.background, 
                              border: `1px solid ${HIGH_CONTRAST_COLORS.grid}`,
                              color: HIGH_CONTRAST_COLORS.text
                            }} 
                          />
                          <Legend wrapperStyle={{ color: HIGH_CONTRAST_COLORS.text }} />
                          <Area 
                            type="monotone" 
                            dataKey="positive" 
                            stroke="#ff3333" 
                            fillOpacity={1}
                            fill="url(#colorPositive)"
                            strokeWidth={3}
                            name="Positive Cases"
                          />
                          <Area 
                            type="monotone" 
                            dataKey="negative" 
                            stroke="#00ff00" 
                            fillOpacity={1}
                            fill="url(#colorNegative)"
                            strokeWidth={3}
                            name="Negative Cases"
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    )}
                  </CardContent>
                </Card>

                {/* Disease Distribution - High Contrast Pie Chart */}
                <Card className="bg-black border-gray-700">
                  <CardHeader className="bg-black text-white border-b border-gray-700">
                    <CardTitle className="flex items-center text-white">
                      <Activity className="w-6 h-6 mr-2 text-yellow-400" />
                      Test Results Distribution
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="bg-black p-6">
                    <ResponsiveContainer width="100%" height={320}>
                      <PieChart>
                        <Pie
                          data={pieChartData}
                          cx="50%"
                          cy="50%"
                          outerRadius={100}
                          fill="#8884d8"
                          dataKey="value"
                          stroke="#333333"
                          strokeWidth={2}
                        >
                          {pieChartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: HIGH_CONTRAST_COLORS.background, 
                            border: `1px solid ${HIGH_CONTRAST_COLORS.grid}`,
                            color: HIGH_CONTRAST_COLORS.text
                          }} 
                        />
                        <Legend wrapperStyle={{ color: HIGH_CONTRAST_COLORS.text }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                {/* STI Percentage Change Trends */}
                <Card className="bg-black border-gray-700">
                  <CardHeader className="bg-black text-white border-b border-gray-700">
                    <CardTitle className="flex items-center text-white">
                      <TrendingUp className="w-6 h-6 mr-2 text-cyan-400" />
                      STI Monthly Percentage Changes
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="bg-black p-6">
                    <ResponsiveContainer width="100%" height={320}>
                      <LineChart data={stiTrendsData}>
                        <CartesianGrid strokeDasharray="3 3" stroke={HIGH_CONTRAST_COLORS.grid} />
                        <XAxis 
                          dataKey="month" 
                          tick={{ fill: HIGH_CONTRAST_COLORS.text, fontSize: 12 }}
                          axisLine={{ stroke: HIGH_CONTRAST_COLORS.text }}
                        />
                        <YAxis 
                          tick={{ fill: HIGH_CONTRAST_COLORS.text, fontSize: 12 }}
                          axisLine={{ stroke: HIGH_CONTRAST_COLORS.text }}
                          domain={[-60, 60]}
                          label={{ value: 'Percentage Change (%)', angle: -90, position: 'insideLeft', style: { textAnchor: 'middle', fill: HIGH_CONTRAST_COLORS.text } }}
                        />
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: HIGH_CONTRAST_COLORS.background, 
                            border: `1px solid ${HIGH_CONTRAST_COLORS.grid}`,
                            color: HIGH_CONTRAST_COLORS.text
                          }}
                          formatter={(value: any) => value !== null ? `${value}%` : 'N/A'}
                        />
                        <Legend wrapperStyle={{ color: HIGH_CONTRAST_COLORS.text }} />
                        <ReferenceLine y={0} stroke="#666" strokeDasharray="5 5" />
                        
                        <Line 
                          type="monotone" 
                          dataKey="gonorrheaChange" 
                          stroke="#ff6b6b" 
                          strokeWidth={2}
                          name="Gonorrhea"
                          connectNulls={false}
                          dot={{ fill: "#ff6b6b", r: 4 }}
                        />
                        <Line 
                          type="monotone" 
                          dataKey="chlamydiaChange" 
                          stroke="#4ecdc4" 
                          strokeWidth={2}
                          name="Chlamydia"
                          connectNulls={false}
                          dot={{ fill: "#4ecdc4", r: 4 }}
                        />
                        <Line 
                          type="monotone" 
                          dataKey="syphilisChange" 
                          stroke="#45b7d1" 
                          strokeWidth={2}
                          name="Syphilis"
                          connectNulls={false}
                          dot={{ fill: "#45b7d1", r: 4 }}
                        />
                        <Line 
                          type="monotone" 
                          dataKey="hivChange" 
                          stroke="#f7b731" 
                          strokeWidth={2}
                          name="HIV"
                          connectNulls={false}
                          dot={{ fill: "#f7b731", r: 4 }}
                        />
                        <Line 
                          type="monotone" 
                          dataKey="hsv1Change" 
                          stroke="#5f27cd" 
                          strokeWidth={2}
                          name="HSV1"
                          connectNulls={false}
                          dot={{ fill: "#5f27cd", r: 4 }}
                        />
                        <Line 
                          type="monotone" 
                          dataKey="hsv2Change" 
                          stroke="#00d2d3" 
                          strokeWidth={2}
                          name="HSV2"
                          connectNulls={false}
                          dot={{ fill: "#00d2d3", r: 4 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                {/* Yearly Statistics - High Contrast Bar Chart */}
              <Card className="bg-black border-gray-700">
                <CardHeader className="bg-black text-white border-b border-gray-700">
                  <CardTitle className="flex items-center text-white">
                    <BarChart3 className="w-6 h-6 mr-2 text-blue-400" />
                    Yearly Statistics
                  </CardTitle>
                </CardHeader>
                <CardContent className="bg-black p-6">
                  {yearlyLoading ? (
                    <div className="h-80 flex items-center justify-center">
                      <div className="text-white">Loading yearly statistics...</div>
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height={320}>
                      <BarChart data={yearlyStats} barCategoryGap="20%">
                        <CartesianGrid strokeDasharray="3 3" stroke={HIGH_CONTRAST_COLORS.grid} />
                        <XAxis 
                          dataKey="year" 
                          tick={{ fill: HIGH_CONTRAST_COLORS.text, fontSize: 14 }}
                          axisLine={{ stroke: HIGH_CONTRAST_COLORS.text }}
                        />
                        <YAxis 
                          tick={{ fill: HIGH_CONTRAST_COLORS.text, fontSize: 14 }}
                          axisLine={{ stroke: HIGH_CONTRAST_COLORS.text }}
                        />
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: HIGH_CONTRAST_COLORS.background, 
                            border: `1px solid ${HIGH_CONTRAST_COLORS.grid}`,
                            color: HIGH_CONTRAST_COLORS.text
                          }} 
                        />
                        <Legend wrapperStyle={{ color: HIGH_CONTRAST_COLORS.text }} />
                        <Bar 
                          dataKey="totalTests" 
                          fill="#00ff00" 
                          name="Total Tests"
                          stroke="#ffffff"
                          strokeWidth={1}
                        />
                        <Bar 
                          dataKey="positiveCases" 
                          fill="#ff3333" 
                          name="Positive Cases"
                          stroke="#ffffff"
                          strokeWidth={1}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>
              </div>
            </TabsContent>

            {/* PDF Downloads Tab */}
            <TabsContent value="downloads" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <FileText className="w-6 h-6 mr-2" />
                    Data Export & Reports
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <Card className="border-2 border-blue-200">
                      <CardContent className="p-6">
                        <h3 className="text-lg font-semibold mb-4">Analytics Report</h3>
                        <p className="text-gray-600 mb-4">
                          Comprehensive analytics report including test statistics, patient demographics, and trend analysis.
                        </p>
                        <ul className="text-sm text-gray-500 mb-4 space-y-1">
                          <li>• Total tests and patient counts</li>
                          <li>• Monthly and yearly trends</li>
                          <li>• Positive case analysis</li>
                          <li>• Revenue projections</li>
                        </ul>
                        <Button onClick={downloadPDF} className="w-full">
                          <Download className="w-4 h-4 mr-2" />
                          Download Analytics Report
                        </Button>
                      </CardContent>
                    </Card>

                    <Card className="border-2 border-green-200">
                      <CardContent className="p-6">
                        <h3 className="text-lg font-semibold mb-4">Summary Statistics</h3>
                        <div className="space-y-3">
                          <div className="flex justify-between">
                            <span>Total Tests:</span>
                            <span className="font-semibold">{useMockData ? "2000" : (analyticsData?.totalTests || 0)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Total Patients:</span>
                            <span className="font-semibold">{useMockData ? "1650" : (analyticsData?.totalPatients || 0)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Positive Cases:</span>
                            <span className="font-semibold text-red-600">{useMockData ? "360" : (analyticsData?.positiveCases || 0)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Detection Rate:</span>
                            <span className="font-semibold">
                              {useMockData ? "18.0%" : 
                                (analyticsData?.totalTests > 0 ? 
                                ((analyticsData?.positiveCases || 0) / analyticsData.totalTests * 100).toFixed(1) + '%' : 
                                '0%')
                              }
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Est. Revenue:</span>
                            <span className="font-semibold text-green-600">
                              R {useMockData ? "300,000" : ((analyticsData?.totalTests || 0) * 150).toLocaleString()}
                            </span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  <div className="bg-yellow-50 p-4 rounded-lg">
                    <h4 className="font-semibold mb-2">Export Options</h4>
                    <p className="text-sm text-gray-600">
                      All reports include filtered data based on your current filter settings. 
                      Change the filters in the Analytics tab to customize your export data.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Geographic Data Tab */}
            <TabsContent value="geographic" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <MapPin className="w-6 h-6 mr-2" />
                    Geographic Analysis & Research Data Collection
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Geographic Filters */}
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <h4 className="font-semibold mb-4">Geographic Search Filters</h4>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      <div>
                        <Label htmlFor="province-search">Province</Label>
                        <Select value={filters.province} onValueChange={(value) => updateFilter('province', value)}>
                          <SelectTrigger id="province-search">
                            <SelectValue placeholder="Select Province" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All Provinces</SelectItem>
                            {provinces.map((province: string) => (
                              <SelectItem key={province} value={province}>{province}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label htmlFor="city-search">City/Town</Label>
                        <Select 
                          value={filters.city} 
                          onValueChange={(value) => updateFilter('city', value)}
                          disabled={filters.province === 'all'}
                        >
                          <SelectTrigger id="city-search">
                            <SelectValue placeholder="Select City" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All Cities</SelectItem>
                            {(cityData || []).map((cityInfo: any) => (
                              <SelectItem key={cityInfo.city} value={cityInfo.city}>{cityInfo.city}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label htmlFor="density-filter">Population Density</Label>
                        <Select value={filters.populationDensity} onValueChange={(value) => updateFilter('populationDensity', value)}>
                          <SelectTrigger id="density-filter">
                            <SelectValue placeholder="All Areas" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All Areas</SelectItem>
                            <SelectItem value="urban">Urban</SelectItem>
                            <SelectItem value="peri-urban">Peri-Urban</SelectItem>
                            <SelectItem value="rural">Rural</SelectItem>
                            <SelectItem value="remote">Remote/Deep Rural</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label htmlFor="healthcare-access">Healthcare Access</Label>
                        <Select value={filters.healthcareAccess} onValueChange={(value) => updateFilter('healthcareAccess', value)}>
                          <SelectTrigger id="healthcare-access">
                            <SelectValue placeholder="All Levels" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All Levels</SelectItem>
                            <SelectItem value="excellent">Excellent</SelectItem>
                            <SelectItem value="good">Good</SelectItem>
                            <SelectItem value="moderate">Moderate</SelectItem>
                            <SelectItem value="limited">Limited</SelectItem>
                            <SelectItem value="poor">Poor</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>

                  {/* Enhanced Research Data Collection */}
                  <div className="bg-green-50 p-4 rounded-lg">
                    <h4 className="font-semibold mb-4">Comprehensive Research Data Collection</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Additional Research Data Points */}
                      <div>
                        <h5 className="font-medium text-green-800 mb-3">Enhanced Demographics & Risk Factors</h5>
                        <div className="bg-white p-3 rounded border">
                          <ul className="text-sm space-y-1">
                            <li>• <strong>Age Groups:</strong> 5-year intervals (15-19, 20-24, etc.)</li>
                            <li>• <strong>Socioeconomic Status:</strong> Income quintiles with LSM data</li>
                            <li>• <strong>Education:</strong> Detailed education levels</li>
                            <li>• <strong>Employment:</strong> Occupation categories & employment status</li>
                            <li>• <strong>Housing:</strong> Formal/informal, overcrowding indices</li>
                            <li>• <strong>Healthcare Access:</strong> Distance to facilities, insurance status</li>
                            <li>• <strong>Sexual Behavior:</strong> Partner numbers, condom use patterns</li>
                            <li>• <strong>Previous STI History:</strong> Detailed infection history</li>
                            <li>• <strong>Co-morbidities:</strong> HIV, TB, diabetes status</li>
                            <li>• <strong>Treatment History:</strong> Adherence patterns, resistance data</li>
                          </ul>
                        </div>
                      </div>

                      {/* Research Applications */}
                      <div>
                        <h5 className="font-medium text-green-800 mb-3">Research Applications</h5>
                        <div className="space-y-3">
                          <div className="bg-white p-3 rounded border">
                            <h6 className="font-medium text-sm mb-1">National Research:</h6>
                            <ul className="text-xs space-y-1 text-gray-600">
                              <li>• NICD surveillance reporting</li>
                              <li>• MRC epidemiological studies</li>
                              <li>• DOH policy development</li>
                              <li>• Provincial health planning</li>
                            </ul>
                          </div>
                          
                          <div className="bg-white p-3 rounded border">
                            <h6 className="font-medium text-sm mb-1">International Research:</h6>
                            <ul className="text-xs space-y-1 text-gray-600">
                              <li>• WHO global surveillance</li>
                              <li>• UNAIDS HIV/STI monitoring</li>
                              <li>• Global Health Observatory data</li>
                              <li>• Academic research collaborations</li>
                            </ul>
                          </div>

                          <div className="bg-white p-3 rounded border">
                            <h6 className="font-medium text-sm mb-1">Quality Indicators:</h6>
                            <ul className="text-xs space-y-1 text-gray-600">
                              <li>• Sample collection timestamps</li>
                              <li>• Laboratory processing quality</li>
                              <li>• Chain of custody tracking</li>
                              <li>• Data completeness scores</li>
                            </ul>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Geographic Analytics Results */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Province Overview */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center">
                          <MapPin className="w-5 h-5 mr-2" />
                          Provincial Distribution
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        {provinceLoading ? (
                          <div className="h-40 flex items-center justify-center">
                            <div className="text-gray-500">Loading geographic data...</div>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {(provinceData || []).slice(0, 5).map((item: any) => (
                              <div key={item.province} className="flex justify-between items-center p-3 bg-gradient-to-r from-slate-50 to-blue-50 dark:from-slate-800 dark:to-blue-900 rounded-lg border border-slate-200 dark:border-slate-700 hover:shadow-md transition-all">
                                <div>
                                  <span className="font-medium text-slate-900 dark:text-slate-100">{item.province}</span>
                                  <span className="text-sm text-slate-500 ml-2">({item.totalPatients} patients)</span>
                                </div>
                                <div className="text-right">
                                  <div className="font-semibold text-slate-900 dark:text-slate-100">{item.totalTests} tests</div>
                                  <div className="text-sm text-red-600 dark:text-red-400">{item.positiveCases} positive</div>
                                  <div className="text-xs text-slate-500">{item.positiveRate}% rate</div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    {/* City/Area Analysis */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center">
                          <Database className="w-5 h-5 mr-2" />
                          City/Area Breakdown
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        {filters.province === 'all' ? (
                          <div className="h-40 flex items-center justify-center text-slate-500">
                            Select a province to view city data
                          </div>
                        ) : cityLoading ? (
                          <div className="h-40 flex items-center justify-center">
                            <div className="text-slate-500">Loading city data...</div>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {(cityData || []).slice(0, 8).map((item: any) => (
                              <div key={item.city} className="flex justify-between items-center p-3 bg-gradient-to-r from-slate-50 to-blue-50 dark:from-slate-800 dark:to-blue-900 rounded-lg border border-slate-200 dark:border-slate-700 hover:shadow-md transition-all">
                                <div>
                                  <span className="font-medium text-slate-900 dark:text-slate-100">{item.city}</span>
                                  <div className="text-xs text-slate-500">
                                    <span className="mr-3">{item.totalPatients} patients</span>
                                  </div>
                                </div>
                                <div className="text-right">
                                  <div className="font-semibold text-slate-900 dark:text-slate-100">{item.totalTests} tests</div>
                                  <div className="text-sm text-red-600 dark:text-red-400">{item.positiveCases} positive</div>
                                  <div className="text-xs text-slate-500">{item.positiveRate}% rate</div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </div>

                  {/* Research Data Export */}
                  <Card className="border-2 border-green-200">
                    <CardHeader>
                      <CardTitle className="text-green-800">Research-Grade Data Export</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <h5 className="font-medium mb-2">Available Export Formats:</h5>
                          <div className="space-y-2">
                            <Button variant="outline" className="w-full justify-start">
                              <FileText className="w-4 h-4 mr-2" />
                              WHO Standard Format (CSV)
                            </Button>
                            <Button variant="outline" className="w-full justify-start">
                              <Database className="w-4 h-4 mr-2" />
                              Research Database Export (JSON)
                            </Button>
                            <Button variant="outline" className="w-full justify-start">
                              <BarChart3 className="w-4 h-4 mr-2" />
                              Statistical Analysis Format (SPSS/R)
                            </Button>
                          </div>
                        </div>
                        
                        <div>
                          <h5 className="font-medium mb-2">Compliance & Standards:</h5>
                          <div className="space-y-2 text-sm">
                            <div className="flex items-center text-green-600">
                              <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
                              POPIA Compliant (SA)
                            </div>
                            <div className="flex items-center text-green-600">
                              <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
                              WHO Reporting Standards
                            </div>
                            <div className="flex items-center text-green-600">
                              <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
                              NICD Research Guidelines
                            </div>
                            <div className="flex items-center text-green-600">
                              <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
                              International Epidemiological Standards
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      <div className="mt-4 p-3 bg-blue-50 rounded border-l-4 border-blue-400">
                        <h6 className="font-medium text-sm mb-1">Geographic Data Enhancement:</h6>
                        <p className="text-xs text-gray-700">
                          All data includes GPS coordinates, municipal boundaries, population density metrics, 
                          healthcare facility proximity, and socioeconomic indicators for comprehensive spatial analysis.
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Preeclampsia Risk Analytics Tab */}
            <TabsContent value="preeclampsia" className="space-y-6">
              <PreeclampsiaRiskAnalytics useMockData={useMockData} />
            </TabsContent>

            {/* Doctor Management Tab */}
            <TabsContent value="management" className="space-y-6">
              <Card className="bg-white/70 backdrop-blur-lg border border-white/30 shadow-2xl">
                <CardHeader>
                  <CardTitle className="flex items-center text-teal-800">
                    <Users className="w-6 h-6 mr-2" />
                    Doctor Management
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {/* Master Admin Credentials Display */}
                  <Card className="bg-gradient-to-r from-amber-50 to-yellow-50 border border-amber-200 mb-6">
                    <CardHeader>
                      <CardTitle className="flex items-center text-amber-800">
                        <Shield className="w-5 h-5 mr-2" />
                        Master Admin Emergency Access
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-white rounded-lg border">
                        <div>
                          <Label className="text-sm font-medium text-gray-700">Username</Label>
                          <div className="p-2 bg-gray-100 rounded font-mono text-sm">masteradmin</div>
                        </div>
                        <div>
                          <Label className="text-sm font-medium text-gray-700">Password</Label>
                          <div className="p-2 bg-gray-100 rounded font-mono text-sm">NexusHealth2024!</div>
                        </div>
                      </div>
                      <p className="mt-2 text-xs text-amber-700">
                        Emergency master admin credentials for system recovery and critical access scenarios
                      </p>
                    </CardContent>
                  </Card>

                  {/* Doctor Management Grid */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Doctor List */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center">
                          <Users className="w-5 h-5 mr-2" />
                          Registered Doctors
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="p-4 text-center text-gray-500">
                          Doctor list will be populated from database queries
                        </div>
                      </CardContent>
                    </Card>

                    {/* Password Reset Panel */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center">
                          <AlertTriangle className="w-5 h-5 mr-2" />
                          Password Reset
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div>
                          <Label htmlFor="doctor-select">Select Doctor</Label>
                          <Select value={selectedDoctor} onValueChange={setSelectedDoctor}>
                            <SelectTrigger id="doctor-select">
                              <SelectValue placeholder="Choose a doctor..." />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="sample-doctor">Sample Doctor (for testing)</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div>
                          <Label htmlFor="new-password">New Password</Label>
                          <Input
                            id="new-password"
                            type="password"
                            value={doctorResetPassword}
                            onChange={(e) => setDoctorResetPassword(e.target.value)}
                            placeholder="Enter new password..."
                          />
                        </div>

                        <Button 
                          disabled={isResetting || !selectedDoctor || !doctorResetPassword}
                          className="w-full bg-gradient-to-r from-teal-500 to-blue-500 hover:from-teal-600 hover:to-blue-600"
                        >
                          {isResetting ? "Resetting..." : "Reset Password"}
                        </Button>

                        {resetMessage && (
                          <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                            <p className="text-green-800 text-sm font-medium">Success!</p>
                            <p className="text-green-700 text-xs mt-1">{resetMessage}</p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Doctor Registration Tab */}
            <TabsContent value="registration" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <UserPlus className="w-6 h-6 mr-2" />
                    Doctor Registration
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Registration Form */}
                    <div>
                      <h3 className="text-lg font-semibold mb-4">Register New Doctor</h3>
                      <Form {...doctorForm}>
                        <form onSubmit={doctorForm.handleSubmit(onSubmitDoctor)} className="space-y-4">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField
                              control={doctorForm.control}
                              name="firstName"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>First Name</FormLabel>
                                  <FormControl>
                                    <Input {...field} placeholder="Enter first name" />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />

                            <FormField
                              control={doctorForm.control}
                              name="lastName"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Last Name</FormLabel>
                                  <FormControl>
                                    <Input {...field} placeholder="Enter last name" />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>

                          <FormField
                            control={doctorForm.control}
                            name="email"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Email Address</FormLabel>
                                <FormControl>
                                  <Input {...field} type="email" placeholder="doctor@example.com" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={doctorForm.control}
                            name="practiceNumber"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Practice Number</FormLabel>
                                <FormControl>
                                  <Input {...field} placeholder="Enter HPCSA practice number" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={doctorForm.control}
                            name="specialization"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Specialization</FormLabel>
                                <FormControl>
                                  <Input {...field} placeholder="e.g., General Practitioner, Infectious Diseases" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={doctorForm.control}
                            name="hospitalAffiliation"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Hospital Affiliation (Optional)</FormLabel>
                                <FormControl>
                                  <Input {...field} placeholder="Enter hospital or clinic name" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={doctorForm.control}
                            name="contactNumber"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Contact Number</FormLabel>
                                <FormControl>
                                  <Input {...field} placeholder="Enter phone number" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <Button 
                            type="submit" 
                            className="w-full"
                            disabled={registerDoctorMutation.isPending}
                          >
                            {registerDoctorMutation.isPending ? 'Registering...' : 'Register Doctor'}
                          </Button>
                        </form>
                      </Form>
                    </div>

                    {/* Generated Credentials Display */}
                    <div>
                      <h3 className="text-lg font-semibold mb-4">Generated Credentials</h3>
                      {generatedCredentials ? (
                        <Card className="border-2 border-green-200 bg-green-50">
                          <CardContent className="p-6">
                            <div className="text-center mb-4">
                              <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-2">
                                <UserPlus className="w-6 h-6 text-white" />
                              </div>
                              <h4 className="text-lg font-semibold text-green-800">Registration Successful!</h4>
                            </div>
                            
                            <div className="space-y-3">
                              <div className="bg-white p-3 rounded border">
                                <Label className="text-sm font-semibold">Login (Practice Number):</Label>
                                <p className="font-mono text-lg">{generatedCredentials.login}</p>
                              </div>
                              
                              <div className="bg-white p-3 rounded border">
                                <Label className="text-sm font-semibold">Password:</Label>
                                <p className="font-mono text-lg">{generatedCredentials.password}</p>
                              </div>
                            </div>

                            <div className="mt-4 p-3 bg-yellow-100 rounded border-l-4 border-yellow-400">
                              <p className="text-sm text-yellow-800">
                                <strong>Important:</strong> Please securely share these credentials with the doctor. 
                                They can now access the doctor portal at <code>/doctor</code> or using the login page.
                              </p>
                            </div>

                            <Button 
                              onClick={() => setGeneratedCredentials(null)}
                              variant="outline"
                              className="w-full mt-4"
                            >
                              Generate New Doctor
                            </Button>
                          </CardContent>
                        </Card>
                      ) : (
                        <Card className="border-2 border-gray-200">
                          <CardContent className="p-6 text-center">
                            <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
                              <UserPlus className="w-6 h-6 text-gray-400" />
                            </div>
                            <h4 className="text-lg font-semibold text-gray-600 mb-2">No Credentials Generated</h4>
                            <p className="text-gray-500">
                              Fill out the registration form and submit to generate unique login credentials for the new doctor.
                            </p>
                          </CardContent>
                        </Card>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
        
        {/* Portal Links */}
        <div className="py-4 border-t border-teal-200 dark:border-teal-700 bg-teal-50/50 dark:bg-teal-900/50">
          <div className="flex justify-center">
            <PortalLinks currentPage="admin" compact />
          </div>
        </div>
        
        {/* Developer Credit */}
        <div className="text-center py-4 border-t border-teal-200 dark:border-teal-700 bg-teal-50 dark:bg-teal-900">
          <p className="text-xs text-teal-400">
            Developed and Managed by <span className="font-medium text-teal-600 dark:text-teal-400">Nexus Health Technologies</span>
          </p>
        </div>
      </div>
    </div>
  );
}

// Preeclampsia Risk Analytics Component
function PreeclampsiaRiskAnalytics({ useMockData }: { useMockData: boolean }) {
  // Generate mock preeclampsia risk data
  const generateMockPreeclampsiaData = () => {
    if (!useMockData) return null;
    
    const totalPregnantPatients = 145;
    const highRiskCount = 28;
    const mediumRiskCount = 52;
    const lowRiskCount = 65;
    
    return {
      totalPregnantPatients,
      highRiskCount,
      mediumRiskCount,
      lowRiskCount,
      riskFactors: [
        { factor: "High Blood Pressure", count: 35, percentage: 24.1 },
        { factor: "Previous Preeclampsia", count: 18, percentage: 12.4 },
        { factor: "Diabetes", count: 22, percentage: 15.2 },
        { factor: "Kidney Disease", count: 8, percentage: 5.5 },
        { factor: "Autoimmune Disorders", count: 12, percentage: 8.3 },
        { factor: "Multiple Pregnancy", count: 6, percentage: 4.1 }
      ],
      ageDistribution: [
        { ageGroup: "Under 20", count: 8, riskLevel: "Medium" },
        { ageGroup: "20-24", count: 22, riskLevel: "Low" },
        { ageGroup: "25-29", count: 35, riskLevel: "Low" },
        { ageGroup: "30-34", count: 42, riskLevel: "Medium" },
        { ageGroup: "35-39", count: 28, riskLevel: "High" },
        { ageGroup: "40+", count: 10, riskLevel: "High" }
      ]
    };
  };

  const mockData = generateMockPreeclampsiaData();

  return (
    <div className="space-y-6">
      {/* Mock Data Toggle */}
      <Card className="bg-gradient-to-r from-blue-50 to-cyan-50 border border-blue-200">
        <CardHeader>
          <CardTitle className="flex items-center text-blue-800">
            <Activity className="w-5 h-5 mr-2" />
            Mock Simulation Active (2000 Test Results)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-blue-700 text-sm">
            Displaying simulated data for 2000 test results including 145 pregnant patients. 
            This simulation will automatically revert to live data when real-time results are available.
          </p>
        </CardContent>
      </Card>

      {mockData && (
        <>
          {/* Risk Level Overview */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <Card className="bg-gradient-to-br from-red-50 to-red-100 border border-red-200">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-red-600 text-sm font-medium">High Risk</p>
                    <p className="text-2xl font-bold text-red-800">{mockData.highRiskCount}</p>
                  </div>
                  <AlertTriangle className="w-8 h-8 text-red-500" />
                </div>
                <p className="text-xs text-red-600 mt-2">
                  {((mockData.highRiskCount / mockData.totalPregnantPatients) * 100).toFixed(1)}% of pregnant patients
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-yellow-50 to-yellow-100 border border-yellow-200">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-yellow-600 text-sm font-medium">Medium Risk</p>
                    <p className="text-2xl font-bold text-yellow-800">{mockData.mediumRiskCount}</p>
                  </div>
                  <Activity className="w-8 h-8 text-yellow-500" />
                </div>
                <p className="text-xs text-yellow-600 mt-2">
                  {((mockData.mediumRiskCount / mockData.totalPregnantPatients) * 100).toFixed(1)}% of pregnant patients
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-green-50 to-green-100 border border-green-200">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-green-600 text-sm font-medium">Low Risk</p>
                    <p className="text-2xl font-bold text-green-800">{mockData.lowRiskCount}</p>
                  </div>
                  <Shield className="w-8 h-8 text-green-500" />
                </div>
                <p className="text-xs text-green-600 mt-2">
                  {((mockData.lowRiskCount / mockData.totalPregnantPatients) * 100).toFixed(1)}% of pregnant patients
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-blue-600 text-sm font-medium">Total Assessed</p>
                    <p className="text-2xl font-bold text-blue-800">{mockData.totalPregnantPatients}</p>
                  </div>
                  <Users className="w-8 h-8 text-blue-500" />
                </div>
                <p className="text-xs text-blue-600 mt-2">
                  Pregnant patients screened
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Risk Factors Analysis */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="bg-white/70 backdrop-blur-lg border border-white/30 shadow-2xl">
              <CardHeader>
                <CardTitle className="text-teal-800">Risk Factors Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {mockData.riskFactors.map((factor, index) => (
                    <div key={index} className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-800">{factor.factor}</p>
                        <p className="text-sm text-gray-600">{factor.count} patients</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-teal-600">{factor.percentage}%</p>
                        <div className="w-20 h-2 bg-gray-200 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-teal-500 rounded-full transition-all duration-300"
                            style={{ width: `${factor.percentage * 4}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Age Distribution */}
            <Card className="bg-white/70 backdrop-blur-lg border border-white/30 shadow-2xl">
              <CardHeader>
                <CardTitle className="text-teal-800">Age Group Risk Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {mockData.ageDistribution.map((age, index) => (
                    <div key={index} className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-800">{age.ageGroup}</p>
                        <p className="text-sm text-gray-600">{age.count} patients</p>
                      </div>
                      <div className="text-right">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          age.riskLevel === 'High' ? 'bg-red-100 text-red-800' :
                          age.riskLevel === 'Medium' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-green-100 text-green-800'
                        }`}>
                          {age.riskLevel} Risk
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Clinical Recommendations */}
          <Card className="bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-200">
            <CardHeader>
              <CardTitle className="text-purple-800">Clinical Recommendations</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 bg-white rounded-lg border border-purple-200">
                  <h4 className="font-semibold text-purple-800 mb-2">High Risk Patients (28)</h4>
                  <ul className="text-sm text-purple-700 space-y-1">
                    <li>• Immediate specialist referral</li>
                    <li>• Weekly monitoring</li>
                    <li>• Blood pressure management</li>
                    <li>• Protein monitoring</li>
                  </ul>
                </div>
                <div className="p-4 bg-white rounded-lg border border-purple-200">
                  <h4 className="font-semibold text-purple-800 mb-2">Medium Risk Patients (52)</h4>
                  <ul className="text-sm text-purple-700 space-y-1">
                    <li>• Bi-weekly check-ups</li>
                    <li>• Blood pressure monitoring</li>
                    <li>• Lifestyle counseling</li>
                    <li>• Regular screening</li>
                  </ul>
                </div>
                <div className="p-4 bg-white rounded-lg border border-purple-200">
                  <h4 className="font-semibold text-purple-800 mb-2">Low Risk Patients (65)</h4>
                  <ul className="text-sm text-purple-700 space-y-1">
                    <li>• Standard prenatal care</li>
                    <li>• Monthly check-ups</li>
                    <li>• Health education</li>
                    <li>• Preventive measures</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}