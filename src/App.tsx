import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { Analytics } from "@vercel/analytics/react";
import { Loader2 } from "lucide-react";

import ScrollToTop from "./components/ScrollToTop";
import NavigationProgress from "./components/NavigationProgress";
import ScrollToTopButton from "./components/ScrollToTopButton";
import ErrorBoundary from "./components/ErrorBoundary";
import { EventThemeProvider } from "./themes/EventThemeProvider";
import { EventThemeOverlay } from "./themes/EventThemeOverlay";

const Cloture = lazy(() => import("./pages/Cloture"));
const Auth    = lazy(() => import("./pages/Auth"));
const Profile = lazy(() => import("./pages/profile/Profile"));

const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center">
    <Loader2 className="h-8 w-8 animate-spin text-primary" />
  </div>
);

const queryClient = new QueryClient();

const App = () => {
  const location = useLocation();
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <EventThemeProvider>
          <EventThemeOverlay />
          <Toaster />
          <Sonner />
          <NavigationProgress />
          <ScrollToTop />
          <ScrollToTopButton />
          <ErrorBoundary key={location.pathname.split('/')[1]}>
            <Suspense fallback={<PageLoader />}>
              <div key={location.pathname.split('/')[1]} id="main-content" tabIndex={-1} className="page-fade-in outline-none">
                <Routes>
                  <Route path="/cloture" element={<Cloture />} />
                  <Route path="/auth" element={<Auth />} />
                  <Route path="/profile" element={<Profile />} />

                  {/* Toutes les autres routes redirigent vers la page de clôture */}
                  <Route path="*" element={<Navigate to="/cloture" replace />} />
                </Routes>
              </div>
            </Suspense>
          </ErrorBoundary>

          <Analytics />
        </EventThemeProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;