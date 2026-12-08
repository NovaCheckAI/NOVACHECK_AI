import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";

import Welcome from "@/pages/welcome";
import LineEvidenceWorkbench from "@/pages/line-evidence-workbench";
import Consent from "@/pages/consent";
import Identity from "@/pages/identity";
import TimingCheck from "@/pages/timing-check";
import DiseaseSelection from "@/pages/disease-selection";
import Scan from "@/pages/scan";
import Processing from "@/pages/processing";
import ScanConfirmation from "@/pages/scan-confirmation";
import SafetyCheck from "@/pages/safety-check";
import SymptomTriage from "@/pages/symptom-triage";
import Results from "@/pages/results";

import DoctorDashboard from "@/pages/doctor-dashboard";
import PatientScanReviews from "@/pages/patient-scan-reviews";
import DoctorLogin from "@/pages/doctor-login";
import AdminDashboard from "@/pages/admin-dashboard";
import AdminLogin from "@/pages/admin-login";
import PharmacyManagement from "@/pages/pharmacy-management";
import PharmacyDashboard from "@/pages/pharmacy-dashboard";
import PharmacyAdmin from "@/pages/pharmacy-admin";
import NotFound from "@/pages/not-found";
import { PortalGuard } from "@/components/portal-guard";

const desktopPaths = [
  '/admin', '/doctor', '/admin-dashboard', '/doctor-dashboard',
  '/doctor-login', '/admin-login',
  '/pharmacy', '/pharmacy-dashboard', '/pharmacy-admin',
  '/development/line-evidence',
];

function Router() {
  return (
    <Switch>
      {/* Patient Flow */}
      <Route path="/" component={Welcome} />
      <Route path="/development/line-evidence" component={LineEvidenceWorkbench} />
      <Route path="/consent" component={Consent} />
      <Route path="/identity" component={Identity} />
      <Route path="/timing-check" component={TimingCheck} />
      <Route path="/disease-selection" component={DiseaseSelection} />
      <Route path="/scan" component={Scan} />
      <Route path="/processing" component={Processing} />
      <Route path="/scan-confirmation" component={ScanConfirmation} />
      <Route path="/safety-check" component={SafetyCheck} />
      <Route path="/symptom-triage" component={SymptomTriage} />
      <Route path="/results" component={Results} />

      {/* Admin / Clinical Portals */}
      <Route path="/doctor-login" component={DoctorLogin} />
      <Route path="/admin-login" component={AdminLogin} />
      <Route path="/doctor">
        <PortalGuard storageKey="currentDoctorId" loginPath="/doctor-login">
          <DoctorDashboard />
        </PortalGuard>
      </Route>
      <Route path="/admin">
        <PortalGuard storageKey="currentAdminId" loginPath="/admin-login">
          <AdminDashboard />
        </PortalGuard>
      </Route>
      <Route path="/doctor-dashboard">
        <PortalGuard storageKey="currentDoctorId" loginPath="/doctor-login">
          <DoctorDashboard />
        </PortalGuard>
      </Route>
      <Route path="/doctor-scan-reviews">
        <PortalGuard storageKey="doctorToken" loginPath="/doctor-login">
          <PatientScanReviews />
        </PortalGuard>
      </Route>
      <Route path="/admin-dashboard">
        <PortalGuard storageKey="currentAdminId" loginPath="/admin-login">
          <AdminDashboard />
        </PortalGuard>
      </Route>
      <Route path="/pharmacy" component={PharmacyManagement} />
      <Route path="/pharmacy-dashboard" component={PharmacyDashboard} />
      <Route path="/pharmacy-admin" component={PharmacyAdmin} />

      <Route component={NotFound} />
    </Switch>
  );
}

export default function App() {
  const [location] = useLocation();
  const isDesktop = desktopPaths.some(p => location.startsWith(p));
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <div className={isDesktop ? "w-full min-h-screen" : "max-w-md mx-auto bg-white min-h-screen shadow-xl"}>
          <Toaster />
          <Router />
        </div>
      </TooltipProvider>
    </QueryClientProvider>
  );
}
