import { Link, useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Menu, X, User, LogOut, LayoutDashboard, Ticket } from "lucide-react";
import { useState, useEffect, useCallback } from "react";
import { useBdlLogo } from "@/hooks/useBdlLogo";
import GlobalBanner from "./GlobalBanner";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
const Navigation = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { user, signOut } = useAuth();
  const logoBdl = useBdlLogo();
  const [navProfile, setNavProfile] = useState<{ full_name: string; avatar_url: string | null } | null>(null);
  const [unreadTickets, setUnreadTickets] = useState(0);

  useEffect(() => {
    if (!user) { setNavProfile(null); setUnreadTickets(0); return; }
    supabase.from("profiles").select("full_name, avatar_url").eq("id", user.id).maybeSingle().then(({ data }) => {
      if (data) setNavProfile(data);
    });
    checkUnreadTickets();
  }, [user]);

  const checkUnreadTickets = useCallback(async () => {
    if (!user) return;
    const { data: tickets } = await supabase
      .from("support_tickets")
      .select("id")
      .eq("requester_user_id", user.id);
    if (!tickets?.length) { setUnreadTickets(0); return; }

    const ids = (tickets as { id: string }[]).map(({ id }) => id);
    const { data: messages } = await supabase
      .from("support_messages")
      .select("ticket_id, created_at")
      .in("ticket_id", ids)
      .eq("is_staff", true);

    const unread = ids.filter((id) => {
      const lastSeen = (() => { try { return localStorage.getItem(`ticket_seen_${id}`) || "1970-01-01T00:00:00Z"; } catch { return "1970-01-01T00:00:00Z"; } })();
      return (messages || []).some((m) => m.ticket_id === id && m.created_at > lastSeen);
    });
    setUnreadTickets(unread.length);
  }, [user]);

  useEffect(() => {
    const handler = (e: Event) => {
      const url = (e as CustomEvent<{ url: string }>).detail?.url;
      if (url) setNavProfile(prev => prev ? { ...prev, avatar_url: url } : prev);
    };
    window.addEventListener("avatar-updated", handler);
    return () => window.removeEventListener("avatar-updated", handler);
  }, []);

  useEffect(() => {
    const handler = () => checkUnreadTickets();
    window.addEventListener("tickets-read", handler);
    return () => window.removeEventListener("tickets-read", handler);
  }, [checkUnreadTickets]);

  const getInitials = (name: string) =>
    name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);

  const navItems = [
    { path: "/etablissement", label: "L'Établissement" },
    { path: "/bdl", label: "Le BDL" },
    { path: "/scrutin", label: "Scrutins" },
    { path: "/actualites", label: "Actualités" },
    { path: "/events", label: "Événements" },
    { path: "/documents", label: "Documents" },
    { path: "/jo", label: "Journal Officiel" },
    { path: "/idees", label: "Idées" },
    { path: "/contact", label: "Contact" },
  ];

  return (
    <>
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-1/2 focus:-translate-x-1/2 focus:z-[200] focus:bg-background focus:text-foreground focus:border focus:border-border focus:px-4 focus:py-2 focus:rounded-md focus:text-sm focus:font-medium focus:shadow-md"
    >
      Aller au contenu principal
    </a>
    <header className="sticky top-0 z-50 w-full">
      <nav className="bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 border-b border-border">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16 md:h-20">

            {/* Logo */}
            <Link to="/" className="flex items-center gap-3 shrink-0">
              <img src={logoBdl} alt="Logo BDL" className="h-14 w-14 object-contain rounded-full" />
              <div className="hidden md:block">
                <div className="text-lg font-semibold text-foreground">Bureau des Lycéens</div>
                <div className="text-xs text-muted-foreground">Lycée Saint-André</div>
              </div>
            </Link>

            {/* Nav links + Auth groupés à droite */}
            <div className="hidden xl:flex items-center gap-1">
              {navItems.map((item) => (
                <Link key={item.path} to={item.path} aria-current={location.pathname === item.path ? "page" : undefined}>
                  <Button size="sm" variant={location.pathname === item.path ? "default" : "ghost"} className="font-medium">
                    {item.label}
                  </Button>
                </Link>
              ))}
              <div className="ml-2">
              {user ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="relative rounded-full ring-2 ring-primary/30 hover:ring-primary/60 transition-all focus:outline-none">
                      <Avatar className="h-9 w-9">
                        <AvatarImage src={navProfile?.avatar_url ?? undefined} alt={navProfile?.full_name ?? "Photo de profil"} />
                        <AvatarFallback className="gradient-institutional text-white text-sm font-bold">
                          {navProfile ? getInitials(navProfile.full_name) : "?"}
                        </AvatarFallback>
                      </Avatar>
                      {unreadTickets > 0 && (
                        <span className="absolute -top-0.5 -right-0.5 h-4 w-4 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center">
                          {unreadTickets}
                        </span>
                      )}
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-52">
                    {navProfile && (
                      <>
                        <div className="px-3 py-2">
                          <p className="text-sm font-semibold truncate">{navProfile.full_name}</p>
                          <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                        </div>
                        <DropdownMenuSeparator />
                      </>
                    )}
                    <DropdownMenuItem onClick={() => navigate("/admin")}>
                      <LayoutDashboard className="h-4 w-4 mr-2" /> Administration
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate("/profile")}>
                      <User className="h-4 w-4 mr-2" /> Mon profil
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate("/support")} className="justify-between">
                      <span className="flex items-center"><Ticket className="h-4 w-4 mr-2" /> Mes tickets</span>
                      {unreadTickets > 0 && (
                        <span className="ml-2 h-5 w-5 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center">
                          {unreadTickets}
                        </span>
                      )}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => signOut()} className="text-destructive focus:text-destructive">
                      <LogOut className="h-4 w-4 mr-2" /> Déconnexion
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <Link to="/auth">
                  <Button variant="outline" className="border-primary text-primary hover:bg-primary hover:text-primary-foreground">
                    Se connecter
                  </Button>
                </Link>
              )}
              </div>
            </div>

            {/* Bouton menu mobile */}
            <Button variant="ghost" size="icon" className="xl:hidden" aria-label={isMenuOpen ? "Fermer le menu" : "Ouvrir le menu"} onClick={() => setIsMenuOpen(!isMenuOpen)}>
              {isMenuOpen ? <X /> : <Menu />}
            </Button>
          </div>

        </div>
      </nav>
      <GlobalBanner />

      {/* Menu mobile — overlay plein écran */}
      {isMenuOpen && (
        <div className="xl:hidden fixed inset-0 top-16 md:top-20 z-40 bg-background overflow-y-auto border-t">
          <div className="px-4 py-4 space-y-1">
            {navItems.map((item) => (
              <Link key={item.path} to={item.path} onClick={() => setIsMenuOpen(false)} aria-current={location.pathname === item.path ? "page" : undefined}>
                <Button variant={location.pathname === item.path ? "default" : "ghost"} className="w-full justify-start">
                  {item.label}
                </Button>
              </Link>
            ))}

            <div className="pt-3 mt-3 border-t space-y-1">
              {user ? (
                <>
                  <div className="flex items-center gap-3 px-3 py-2 rounded-lg bg-muted/40 mb-2">
                    <Avatar className="h-9 w-9">
                      <AvatarImage src={navProfile?.avatar_url ?? undefined} alt={navProfile?.full_name ?? "Photo de profil"} />
                      <AvatarFallback className="gradient-institutional text-white text-xs font-bold">
                        {navProfile ? getInitials(navProfile.full_name) : "?"}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{navProfile?.full_name ?? "—"}</p>
                      <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                    </div>
                  </div>
                  <Link to="/admin" onClick={() => setIsMenuOpen(false)}>
                    <Button variant="ghost" className="w-full justify-start gap-2">
                      <LayoutDashboard className="h-4 w-4" /> Administration
                    </Button>
                  </Link>
                  <Link to="/profile" onClick={() => setIsMenuOpen(false)}>
                    <Button variant="ghost" className="w-full justify-start gap-2">
                      <User className="h-4 w-4" /> Mon profil
                    </Button>
                  </Link>
                  <Link to="/support" onClick={() => setIsMenuOpen(false)}>
                    <Button variant="ghost" className="w-full justify-start gap-2">
                      <Ticket className="h-4 w-4" /> Mes tickets
                    </Button>
                  </Link>
                  <Button variant="ghost" className="w-full justify-start gap-2 text-destructive hover:text-destructive"
                    onClick={() => { signOut(); setIsMenuOpen(false); }}>
                    <LogOut className="h-4 w-4" /> Déconnexion
                  </Button>
                </>
              ) : (
                <Link to="/auth" onClick={() => setIsMenuOpen(false)}>
                  <Button variant="outline" className="w-full justify-start border-primary text-primary">
                    Se connecter
                  </Button>
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
    </>
  );
};

export default Navigation;
