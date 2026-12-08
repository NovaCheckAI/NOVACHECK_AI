import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useLocation } from "wouter";
import { ArrowLeft, UserCheck } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import { LanguageSelector } from "@/components/language-selector";
import { z } from "zod";

const doctorLoginSchema = z.object({
  practiceNumber: z.string().min(1, "Practice number is required"),
  password: z.string().min(1, "Password is required"),
});

export default function DoctorLogin() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { t } = useTranslation();

  const form = useForm({
    resolver: zodResolver(doctorLoginSchema),
    defaultValues: {
      practiceNumber: "",
      password: "",
    },
  });

  const loginMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/doctors/login", data);
      return response.json();
    },
    onSuccess: (doctor) => {
      localStorage.setItem('currentDoctorId', doctor.id);
      localStorage.setItem('doctorToken', doctor.doctorToken);
      toast({
        title: "Login Successful",
        description: "Welcome back, Dr. " + doctor.lastName,
      });
      setLocation('/doctor-dashboard');
    },
    onError: () => {
      toast({
        title: "Login Failed",
        description: "Invalid practice number or password. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: any) => {
    loginMutation.mutate(data);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-nova-blue text-white p-4 flex items-center justify-between">
        <div className="flex items-center">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLocation('/')}
            className="text-white hover:bg-blue-600 mr-3"
            data-testid="back-button"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div className="flex items-center">
            <UserCheck className="w-6 h-6 mr-2" />
            <h1 className="text-xl font-semibold">Doctor Login</h1>
          </div>
        </div>
        <LanguageSelector />
      </div>

      <div className="p-6 max-w-md mx-auto">
        <Card className="mt-8">
          <CardContent className="p-6">
            <div className="text-center mb-6">
              <UserCheck className="w-12 h-12 mx-auto text-nova-blue mb-3" />
              <h2 className="text-2xl font-bold text-gray-900">Doctor Portal</h2>
              <p className="text-gray-600">Access your prescription review dashboard</p>
            </div>

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="practiceNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Practice Number *</FormLabel>
                      <FormControl>
                        <Input 
                          type="text" 
                          placeholder="Enter your practice number" 
                          {...field} 
                          data-testid="input-practice-number"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Password *</FormLabel>
                      <FormControl>
                        <Input 
                          type="password" 
                          placeholder="Enter your password" 
                          {...field} 
                          data-testid="input-password"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button 
                  type="submit"
                  disabled={loginMutation.isPending}
                  className="w-full bg-nova-blue text-white py-2 rounded-lg font-medium hover:bg-blue-700 transition-colors"
                  data-testid="button-login"
                >
                  {loginMutation.isPending ? "Logging in..." : "Login"}
                </Button>
              </form>
            </Form>

            <div className="mt-6 pt-4 border-t border-gray-200 text-center">
              <p className="text-sm text-gray-600">
                Accounts are created by your administrator. Contact your NovaCheck admin to be issued login credentials.
              </p>
            </div>
          </CardContent>
        </Card>
        
        {/* Developer Credit */}
        <div className="text-center py-4 mt-8">
          <p className="text-xs text-gray-400">
            Developed and Managed by <span className="font-medium text-gray-600">Nexus Health Technologies</span>
          </p>
        </div>
      </div>
    </div>
  );
}