import { lazy, Suspense, useEffect, useState } from "react";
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
import { useAuth } from "./hooks/useAuth";

const Cloture = lazy(() => import("./pages/Cloture"));
const Auth    = lazy(() => import("./pages/Auth"));
const Profile = lazy(() => import("./pages/profile/Profile"));
const Legal            = lazy(() => import("./pages/legals/Legal"));
const CGU              = lazy(() => import("./pages/legals/CGU"));
const MentionsLegales  = lazy(() => import("./pages/legals/Mentionslegales"));
const Confidentialite  = lazy(() => import("./pages/legals/Confidentialite"));

const Index            = lazy(() => import("./pages/Index"));
const Etablissement    = lazy(() => import("./pages/Etablissement"));
const BDL              = lazy(() => import("./pages/BDL"));
const Clubs            = lazy(() => import("./pages/Clubs"));
const BDLHistory       = lazy(() => import("./pages/BDLHistory"));
const BDLYearDetail    = lazy(() => import("./pages/BDLYearDetail"));
const BDLMemberProfile = lazy(() => import("./pages/BDLMemberProfile"));
const Actualites       = lazy(() => import("./pages/Actualites"));
const Documents        = lazy(() => import("./pages/Documents"));
const Events           = lazy(() => import("./pages/Events"));
const Calendrier       = lazy(() => import("./pages/Calendrier"));
const JOBDL            = lazy(() => import("./pages/jobdl/JOBDL"));
const JobdlArticle     = lazy(() => import("./pages/jobdl/[nor]"));
const Idees            = lazy(() => import("./pages/Idees"));
const Scrutin          = lazy(() => import("./pages/Scrutin"));
const Sondage          = lazy(() => import("./pages/Sondage"));
const Admin            = lazy(() => import("./pages/Admin"));
const AdminMemberActionLog = lazy(() => import("./pages/AdminMemberActionLog"));
const Contact          = lazy(() => import("./pages/Contact"));
const Support          = lazy(() => import("./pages/Support"));
const FAQ              = lazy(() => import("./pages/FAQ"));
const Conference       = lazy(() => import("./pages/Conference"));
const CertificatVerif  = lazy(() => import("./pages/CertificatVerif"));
const Confirm          = lazy(() => import("./pages/Confirm"));
const ResetPassword    = lazy(() => import("./pages/ResetPassword"));
const ProfileBDLSuivi  = lazy(() => import("./pages/profile/ProfileBDLSuivi"));
const NotFound         = lazy(() => import("./pages/NotFound"));
const DevelopersHub    = lazy(() => import("./pages/developers/DevelopersHub"));
const DeveloperProfile = lazy(() => import("./pages/developers/DeveloperProfile"));

const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center">
    <Loader2 className="h-8 w-8 animate-spin text-primary" />
  </div>
);

const queryClient = new QueryClient();

const App = () => {
  const location = useLocation();
  const { user, loading: authLoading, hasRole } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setIsAdmin(false);
      setCheckingAdmin(false);
      return;
    }
    hasRole("administrator").then((result) => {
      setIsAdmin(result);
      setCheckingAdmin(false);
    });
  }, [user, authLoading, hasRole]);

  if (authLoading || checkingAdmin) return <PageLoader />;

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
                {isAdmin ? (
                  <Routes>
                    <Route path="/" element={<Index />} />

                    <Route path="/legal" element={<Legal />} />
                    <Route path="/legal/cgu" element={<CGU />} />
                    <Route path="/legal/mentions-legales" element={<MentionsLegales />} />
                    <Route path="/legal/confidentialite" element={<Confidentialite />} />

                    <Route path="/developers" element={<DevelopersHub />} />
                    <Route path="/developers/:slug" element={<DeveloperProfile />} />

                    <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
                    <Route path="/admin/actions/:slug" element={<AdminMemberActionLog />} />
                    <Route path="/admin/:section" element={<Admin />} />

                    <Route path="/etablissement" element={<Etablissement />} />
                    <Route path="/bdl" element={<BDL />} />
                    <Route path="/bdl/historique" element={<BDLHistory />} />
                    <Route path="/bdl/historique/:year" element={<BDLYearDetail />} />
                    <Route path="/bdl/:slug" element={<BDLMemberProfile />} />

                    <Route path="/clubs" element={<Clubs />} />
                    <Route path="/actualites" element={<Actualites />} />
                    <Route path="/events" element={<Events />} />
                    <Route path="/calendrier" element={<Calendrier />} />
                    <Route path="/documents" element={<Documents />} />
                    <Route path="/jo" element={<JOBDL />} />
                    <Route path="/jo/:nor" element={<JobdlArticle />} />
                    <Route path="/auth" element={<Auth />} />
                    <Route path="/intranet" element={<Navigate to="/admin" replace />} />
                    <Route path="/scrutin" element={<Scrutin />} />
                    <Route path="/idees" element={<Idees />} />

                    <Route path="/contact" element={<Contact />} />
                    <Route path="/support" element={<Support />} />
                    <Route path="/faq" element={<FAQ />} />

                    <Route path="/certificat-verif" element={<CertificatVerif />} />
                    <Route path="/conference" element={<Conference />} />
                    <Route path="/sondage" element={<Sondage />} />
                    <Route path="/profile" element={<Profile />} />
                    <Route path="/bdl-profile" element={<ProfileBDLSuivi />} />

                    <Route path="/reset-password" element={<ResetPassword />} />
                    <Route path="/confirm" element={<Confirm />} />
                    <Route path="/cloture" element={<Cloture />} />

                    <Route path="*" element={<NotFound />} />
                  </Routes>
                ) : (
                  <Routes>
                    <Route path="/cloture" element={<Cloture />} />
                    <Route path="/auth" element={<Auth />} />
                    <Route path="/profile" element={<Profile />} />

                    <Route path="/legal" element={<Legal />} />
                    <Route path="/legal/cgu" element={<CGU />} />
                    <Route path="/legal/mentions-legales" element={<MentionsLegales />} />
                    <Route path="/legal/confidentialite" element={<Confidentialite />} />

                    {/* Toutes les autres routes redirigent vers la page de clôture */}
                    <Route path="*" element={<Navigate to="/cloture" replace />} />
                  </Routes>
                )}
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
