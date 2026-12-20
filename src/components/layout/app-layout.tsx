import { useEffect } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/auth-context";
import { useLanguageSync } from "@/hooks/use-language";
import { Header } from "./header";

export function AppLayout() {
  const { user, profile, loading, profileLoaded } = useAuth();
  const navigate = useNavigate();

  // Sync i18n language with user's profile preference
  useLanguageSync();

  useEffect(() => {
    // Wait for both auth and profile to be fully loaded before redirecting
    if (!loading && profileLoaded) {
      if (!user) {
        navigate("/login");
      } else if (!profile) {
        navigate("/onboarding");
      }
    }
  }, [user, profile, loading, profileLoaded, navigate]);

  // Show loading while auth or profile is being loaded
  if (loading || !profileLoaded || !user || !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div
          role="status"
          aria-label="Loading"
          className="h-6 w-6 animate-spin rounded-full border-2 border-border border-t-foreground motion-reduce:animate-none"
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Header />
      {/* Bottom padding keeps content clear of the mobile tab bar */}
      <main className="mx-auto max-w-6xl px-4 pb-[calc(3.5rem+env(safe-area-inset-bottom)+2rem)] pt-8 sm:px-6 md:pb-8">
        <Outlet />
      </main>
    </div>
  );
}
