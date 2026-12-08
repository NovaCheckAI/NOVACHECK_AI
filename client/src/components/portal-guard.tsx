import { useEffect } from "react";
import { useLocation } from "wouter";

interface PortalGuardProps {
  storageKey: string;
  loginPath: string;
  children: React.ReactNode;
}

/**
 * Wraps a portal dashboard route. If the expected localStorage key is absent
 * (i.e. the user never completed a real login), they are immediately redirected
 * to the login page. This prevents bypassing authentication by typing the
 * dashboard URL directly into the address bar.
 */
export function PortalGuard({ storageKey, loginPath, children }: PortalGuardProps) {
  const [, setLocation] = useLocation();

  const isAuthenticated = Boolean(localStorage.getItem(storageKey));

  useEffect(() => {
    if (!isAuthenticated) {
      setLocation(loginPath);
    }
  }, [isAuthenticated, loginPath]);

  if (!isAuthenticated) return null;

  return <>{children}</>;
}
