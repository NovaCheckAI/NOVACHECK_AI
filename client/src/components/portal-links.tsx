import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import { Users, Stethoscope, Building2, Home, Package, Settings } from "lucide-react";

interface PortalLinksProps {
  currentPage?: 'home' | 'admin' | 'doctor' | 'pharmacy' | 'pharmacy-user' | 'pharmacy-admin';
  compact?: boolean;
}

export function PortalLinks({ currentPage, compact = false }: PortalLinksProps) {
  const [, setLocation] = useLocation();

  const links = [
    { id: 'home', label: 'Home', icon: Home, path: '/' },
    { id: 'admin', label: 'Admin', icon: Users, path: '/admin' },
    { id: 'doctor', label: 'Doctor', icon: Stethoscope, path: '/doctor' },
    { id: 'pharmacy-user', label: 'Pharmacy', icon: Package, path: '/pharmacy-dashboard' },
    { id: 'pharmacy-admin', label: 'Pharm Admin', icon: Settings, path: '/pharmacy-admin' },
  ];

  if (compact) {
    return (
      <div className="flex gap-2">
        {links.filter(link => link.id !== currentPage).map(link => (
          <Button
            key={link.id}
            variant="ghost"
            size="sm"
            onClick={() => setLocation(link.path)}
            className="text-gray-600 hover:text-gray-900"
          >
            <link.icon className="w-4 h-4 mr-1" />
            {link.label}
          </Button>
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-3 justify-center">
      {links.filter(link => link.id !== currentPage).map(link => (
        <Button
          key={link.id}
          variant="outline"
          onClick={() => setLocation(link.path)}
          className="flex items-center gap-2"
        >
          <link.icon className="w-4 h-4" />
          {link.label} Portal
        </Button>
      ))}
    </div>
  );
}
