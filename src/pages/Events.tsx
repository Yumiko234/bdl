import { useState, useEffect, useMemo } from "react";
import { useSEO } from "@/hooks/useSEO";
import { supabase } from "@/integrations/supabase/client";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, Clock, Pin, CalendarDays, CalendarPlus, Share2 } from "lucide-react";
import { Link } from "react-router-dom";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { toast } from "sonner";
import { MaintenanceOverlay } from "@/components/MaintenanceOverlay";
import { ExpandableHtml } from "@/components/ExpandableHtml";
import { roleLabel } from "@/lib/roles";
import { PUBLIC_VISIBILITY } from "@/config/publicVisibility";

interface Event {
  _key: string;
  _source?: "event" | "calendar";
  id: number;
  title: string;
  description: string;
  start_date: string;
  end_date: string;
  start_time?: string;
  end_time?: string;
  is_pinned: boolean;
  author_name?: string;
  author_role?: string;
  author_avatar?: string;
  created_at: string;
}

function downloadICS(event: Event) {
  const pad = (n: number) => String(n).padStart(2, "0");
  const toDateStr = (iso: string) => iso.replace(/-/g, "");
  const stripHtml = (html: string) => html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 500);
  const uid = `bdl-${event.id}-${Date.now()}@mymvweb.fr`;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//BDL Saint-André//FR",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTART;VALUE=DATE:${toDateStr(event.start_date)}`,
    `DTEND;VALUE=DATE:${toDateStr(event.end_date)}`,
    `SUMMARY:${event.title.replace(/,/g, "\\,")}`,
    event.description ? `DESCRIPTION:${stripHtml(event.description).replace(/\n/g, "\\n").replace(/,/g, "\\,")}` : "",
    "END:VEVENT",
    "END:VCALENDAR",
  ].filter(Boolean).join("\r\n");
  const blob = new Blob([lines], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${event.title.replace(/[^a-z0-9]/gi, "_").toLowerCase()}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function EventCard({ event, getRoleLabel, past = false }: { event: Event; getRoleLabel: (r: string | null) => string; past?: boolean }) {
  const handleShare = async () => {
    const url = `${window.location.origin}/events#event-${event.id}`;
    if (navigator.share) {
      try { await navigator.share({ title: event.title, url }); } catch {}
    } else {
      await navigator.clipboard.writeText(url);
      toast.success("Lien copié !");
    }
  };

  return (
    <Card id={`event-${event.id}`} className={`shadow-card ${past ? "opacity-70" : ""} ${event.is_pinned && !past ? "border-2 border-accent" : ""}`}>
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            {!PUBLIC_VISIBILITY.eventsSimplified && (
              <div className="flex items-center gap-2 mb-2">
                {event.is_pinned && !past && (
                  <Badge variant="default" className="gap-1">
                    <Pin className="h-3 w-3" />
                    Épinglé
                  </Badge>
                )}
                {event._source === "calendar" && (
                  <Badge variant="outline" className="gap-1 text-xs">
                    <CalendarDays className="h-3 w-3" />
                    Calendrier
                  </Badge>
                )}
              </div>
            )}
            <CardTitle className="text-2xl">{event.title}</CardTitle>
            <CardDescription className="mt-2 flex flex-wrap gap-4">
              <span className="flex items-center gap-1">
                <Calendar className="h-4 w-4" />
                {format(new Date(event.start_date), "dd MMMM yyyy", { locale: fr })}
                {event.end_date && event.start_date !== event.end_date && (
                  <> - {format(new Date(event.end_date), "dd MMMM yyyy", { locale: fr })}</>
                )}
              </span>
              {(event.start_time || event.end_time) && (
                <span className="flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  {event.start_time}
                  {event.end_time && <> - {event.end_time}</>}
                </span>
              )}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <ExpandableHtml
          html={event.description}
          className="prose prose-sm max-w-none dark:prose-invert mb-4 break-words"
        />
        {!PUBLIC_VISIBILITY.eventsSimplified && (
          <div className="flex items-center justify-between mt-4 pt-4 border-t flex-wrap gap-2">
            {event.author_name ? (
              <span className="text-sm text-muted-foreground">
                Par {event.author_name}
                {event.author_role && ` - ${getRoleLabel(event.author_role)}`}
              </span>
            ) : <span />}
            <div className="flex items-center gap-2">
              {!past && (
                <Button variant="outline" size="sm" className="gap-1.5 text-xs" onClick={() => downloadICS(event)}>
                  <CalendarPlus className="h-3.5 w-3.5" />
                  Ajouter au calendrier
                </Button>
              )}
              <button
                onClick={handleShare}
                className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                <Share2 className="h-3.5 w-3.5" />
                Partager
              </button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function Events() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [pastLimit, setPastLimit] = useState(5);

  useEffect(() => {
    loadEvents();
  }, []);

  useEffect(() => {
    if (!loading && window.location.hash) {
      const el = document.getElementById(window.location.hash.slice(1));
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [loading]);

  const loadEvents = async () => {
    try {
      const [eventsRes, calRes] = await Promise.all([
        supabase.from("events").select("*"),
        supabase.from("calendar_events").select("*"),
      ]);
      if (eventsRes.error) throw eventsRes.error;
      const evts: Event[] = (eventsRes.data || []).map((e: any) => ({ ...e, _key: `ev-${e.id}`, _source: "event" as const }));
      const calEvts: Event[] = (calRes.data || []).map((e: any) => ({
        ...e,
        _key: `cal-${e.id}`,
        _source: "calendar" as const,
        is_pinned: false,
      }));
      const merged = [...evts, ...calEvts].sort((a, b) => {
        if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
        return new Date(a.start_date).getTime() - new Date(b.start_date).getTime();
      });
      setEvents(merged);
    } catch (error) {
      console.error("Error loading events:", error);
      toast.error("Erreur lors du chargement des évènements");
    } finally {
      setLoading(false);
    }
  };

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const getEnd = (e: Event) => new Date(e.end_date || e.start_date);
  const upcomingEvents = events.filter((e) => getEnd(e) >= today);
  const pastEvents    = events.filter((e) => getEnd(e) <  today).reverse();

  const getRoleLabel = (role: string | null): string => role ? roleLabel(role) : "BDL";

  const visiblePast = pastEvents.slice(0, pastLimit);

  const eventsJsonLd = useMemo(() => {
    if (!upcomingEvents.length) return undefined;
    return {
      "@context": "https://schema.org",
      "@type": "ItemList",
      "name": "Événements du Bureau des Lycéens",
      "url": "https://bdl-saintandre.fr/events",
      "itemListElement": upcomingEvents.slice(0, 10).map((event, idx) => ({
        "@type": "ListItem",
        "position": idx + 1,
        "item": {
          "@type": "Event",
          "name": event.title,
          "startDate": event.start_date,
          "endDate": event.end_date || event.start_date,
          "location": { "@type": "Place", "name": "Lycée Saint-André", "address": "Bordeaux, France" },
          "organizer": { "@type": "Organization", "name": "Bureau des Lycéens – Lycée Saint-André", "url": "https://bdl-saintandre.fr" }
        }
      }))
    };
  }, [upcomingEvents]);

  useSEO({
    title: "Événements – Bureau des Lycéens",
    description: "Tous les événements à venir et passés organisés par le Bureau des Lycéens du Lycée Saint-André.",
    url: "/events",
    jsonLd: eventsJsonLd,
  });

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />

      <main className="flex-1">
        <MaintenanceOverlay>
        {/* En-tête harmonisée avec la page Actualités */}
        <section className="py-16 gradient-institutional text-white">
          <div className="container mx-auto px-4">
            <nav className="text-xs text-white/75 flex items-center gap-1.5 flex-wrap mb-6">
              <Link to="/" className="hover:text-white transition-colors">Accueil</Link>
              <span>/</span>
              <span className="text-white/90 font-medium">Événements</span>
            </nav>
            <div className="max-w-3xl mx-auto text-center space-y-4">
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold">Évènements & Activités</h1>
              <p className="text-xl">
                Découvrez tous les évènements organisés par le BDL
              </p>
            </div>
          </div>
        </section>

        {/* Section principale */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <div className="max-w-4xl mx-auto space-y-6">
              {/* Header avec bouton calendrier */}
              <div className="flex items-center justify-between flex-wrap gap-4">
                <h2 className="text-3xl font-bold">Évènements</h2>
                <Link to="/calendrier">
                  <Button variant="outline" className="gap-2">
                    <CalendarDays className="h-4 w-4" />
                    Voir le calendrier
                  </Button>
                </Link>
              </div>

              {loading ? (
                <div className="space-y-4">
                  {[...Array(3)].map((_, i) => (
                    <Card key={i} className="shadow-card">
                      <CardHeader>
                        <Skeleton className="h-7 w-2/3" />
                        <div className="flex gap-3 mt-2">
                          <Skeleton className="h-4 w-32" />
                          <Skeleton className="h-4 w-24" />
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-2">
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-5/6" />
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : events.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  Aucun évènement pour le moment
                </p>
              ) : (
                <>
                  {/* Évènements à venir */}
                  {upcomingEvents.length > 0 && (
                    <div className="space-y-4">
                      <h3 className="text-xl font-semibold text-foreground">À venir</h3>
                      {upcomingEvents.map((event) => <EventCard key={event._key} event={event} getRoleLabel={getRoleLabel} />)}
                    </div>
                  )}

                  {/* Évènements passés */}
                  {pastEvents.length > 0 && (
                    <div className="space-y-4 pt-4">
                      <h3 className="text-xl font-semibold text-muted-foreground">Passés</h3>
                      {visiblePast.map((event) => <EventCard key={event._key} event={event} getRoleLabel={getRoleLabel} past />)}
                      {pastLimit < pastEvents.length && (
                        <div className="flex justify-center pt-2">
                          <button
                            onClick={() => setPastLimit((l) => l + 5)}
                            className="px-6 py-2 rounded-full border border-border text-sm font-medium text-muted-foreground hover:border-primary/50 hover:text-foreground transition-colors"
                          >
                            Voir plus ({pastEvents.length - pastLimit} restants)
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </section>
        </MaintenanceOverlay>
      </main>

      <Footer />
    </div>
  );
}
