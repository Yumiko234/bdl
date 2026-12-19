import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useSEO } from "@/hooks/useSEO";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { Vote, ThumbsUp, ThumbsDown, Minus, ChevronDown, ChevronUp, EyeOff, Search, ChevronLeft, ChevronRight, Calendar } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { MaintenanceOverlay } from "@/components/MaintenanceOverlay";
import { roleLabel, rolePrecedence, type RoleKey } from "@/lib/roles";
import { PUBLIC_VISIBILITY } from "@/config/publicVisibility";

interface Scrutin {
  id: string;
  title: string;
  description: string;
  status: "open" | "closed";
  is_secret: boolean;
  created_at: string;
  opened_at: string | null;
  closed_at: string | null;
}

interface VoteData {
  user_id: string;
  vote: "pour" | "contre" | "abstention";
  profiles: {
    full_name: string;
    avatar_url: string | null;
    user_roles: Array<{ role: string }>;
  };
}

interface MyVote {
  vote: "pour" | "contre" | "abstention";
}

interface GroupedScrutins {
  [key: string]: Scrutin[];
}

const PAGE_SIZE = 10;

type VoteSort = "vote" | "nom";

const VOTE_ORDER: Record<string, number> = { pour: 0, contre: 1, abstention: 2 };

// Exécutif : vice_president → communication_manager2 (d'après lib/roles : rangs 3 à 5)
const EXECUTIVE_ROLES = [
  "vice_president",
  "vice_presidente",
  "secretary_general",
  "secretary_general2",
  "communication_manager",
  "communication_manager2",
];

// Renvoie le rang dans l'Exécutif (plus petit = plus haut), ou null si non-Exécutif
const getExecutiveRank = (profile: VoteData["profiles"]): number | null => {
  const ranks = (profile?.user_roles ?? [])
    .filter((r) => EXECUTIVE_ROLES.includes(r.role))
    .map((r) => rolePrecedence[r.role as RoleKey]);
  return ranks.length > 0 ? Math.min(...ranks) : null;
};

// Nom de famille : les mots en MAJUSCULES s'il y en a (« Marie DUPONT »), sinon le dernier mot
const getLastName = (fullName: string): string => {
  const parts = (fullName ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  const upper = parts.filter((w) => w.length > 1 && w === w.toUpperCase() && w !== w.toLowerCase());
  return upper.length > 0 ? upper.join(" ") : parts[parts.length - 1];
};

const compareNames = (a: VoteData, b: VoteData) => {
  const byLast = getLastName(a.profiles.full_name).localeCompare(
    getLastName(b.profiles.full_name), "fr", { sensitivity: "base" }
  );
  if (byLast !== 0) return byLast;
  return (a.profiles.full_name ?? "").localeCompare(b.profiles.full_name ?? "", "fr", { sensitivity: "base" });
};

const sortVoters = (list: VoteData[], sort: VoteSort): VoteData[] =>
  [...list].sort((a, b) => {
    // 1. L'Exécutif toujours en haut, dans l'ordre vice_president → communication_manager2
    const ra = getExecutiveRank(a.profiles);
    const rb = getExecutiveRank(b.profiles);
    if (ra !== null && rb === null) return -1;
    if (ra === null && rb !== null) return 1;
    if (ra !== null && rb !== null && ra !== rb) return ra - rb;

    // 2. Au sein d'un même groupe : tri choisi
    if (sort === "vote") {
      const byVote = (VOTE_ORDER[a.vote] ?? 9) - (VOTE_ORDER[b.vote] ?? 9);
      if (byVote !== 0) return byVote;
    }
    return compareNames(a, b);
  });

const Scrutin = () => {
  useSEO({
    title: "Scrutin – Bureau des Lycéens",
    description: "Participez aux votes et élections organisés par le Bureau des Lycéens du Lycée Saint-André.",
    url: "/scrutin",
  });
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [scrutins, setScrutins] = useState<Scrutin[]>([]);
  const scrutinsRef = useRef<Scrutin[]>([]);
  const loadGenRef = useRef(0);
  const [votes, setVotes] = useState<Record<string, VoteData[]>>({});
  const [myVotes, setMyVotes] = useState<Record<string, MyVote>>({});
  const [loading, setLoading] = useState(true);

  const [canVote, setCanVote] = useState(false);
  const [isPresident, setIsPresident] = useState(false);

  const [openDetails, setOpenDetails] = useState<Record<string, boolean>>({});
  const [voteSort, setVoteSort] = useState<Record<string, VoteSort>>({});

  // Deux états séparés : ce que l'utilisateur tape, et ce qui est effectivement recherché
  const [inputValue, setInputValue] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    scrutinId: string;
    voteValue: "pour" | "contre" | "abstention";
    scrutinTitle: string;
  }>({
    open: false,
    scrutinId: "",
    voteValue: "pour",
    scrutinTitle: "",
  });

  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  useEffect(() => {
    if (!user) return;
    checkVotingRights();
    // Catch-up : si les scrutins étaient déjà chargés avant la résolution de la session,
    // on charge les votes maintenant. Si scrutins est vide, loadScrutins s'en charge.
    if (scrutinsRef.current.length > 0) {
      loadMyVotesBatch(scrutinsRef.current.map((s) => s.id));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  // intentional: checkVotingRights/loadMyVotesBatch capture `user` via closure; re-running on user change is correct
  }, [user]);

  useEffect(() => {
    loadScrutins();
  }, [currentPage, searchQuery]);

  // Realtime : met à jour les résultats provisoires admin sans refresh
  useEffect(() => {
    if (!isPresident) return;

    const channel = supabase
      .channel("scrutin-votes-realtime")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "scrutin_votes" },
        (payload) => {
          const v = payload.new as { scrutin_id: string; user_id: string; vote: string };
          setVotes((prev) => ({
            ...prev,
            [v.scrutin_id]: [
              ...(prev[v.scrutin_id] ?? []),
              {
                user_id: v.user_id,
                vote: v.vote as "pour" | "contre" | "abstention",
                profiles: { full_name: "", avatar_url: null, user_roles: [] },
              },
            ],
          }));
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [isPresident]);

  // La recherche ne se déclenche que quand searchQuery change (via Enter)
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      setSearchQuery(inputValue);
      setCurrentPage(1);
    }
  };

  const handleInputChange = (value: string) => {
    setInputValue(value);
    // Si le champ est vidé, on réinitialise la recherche immédiatement
    if (value === "") {
      setSearchQuery("");
      setCurrentPage(1);
    }
  };

  const checkVotingRights = async () => {
    if (!user) return;

    const [rolesRes, bdlRes] = await Promise.all([
      supabase.from("user_roles").select("role").eq("user_id", user.id),
      supabase.from("bdl_members").select("id").eq("user_id", user.id).maybeSingle(),
    ]);

    if (rolesRes.error) { console.error("checkVotingRights roles", rolesRes.error); return; }

    const rolesData = rolesRes.data;
    const bdlMember = bdlRes.data;

    const roles = (rolesData ?? []).map((r) => r.role);

    const isPresidentRole =
      roles.includes("president") ||
      roles.includes("presidente") ||
      roles.includes("administrator");

    setIsPresident(isPresidentRole);

    if (isPresidentRole) {
      setCanVote(false);
      return;
    }

    const votingRoles = [
      "bdl_member",
      "communication_manager",
      "communication_manager2",
      "secretary_general",
      "secretary_general2",
      "vice_president",
      "vice_presidente",
      "vie_scolaire",
    ];

    // Peut voter si rôle BDL OU présent dans bdl_members avec un compte lié
    setCanVote(roles.some((r) => votingRoles.includes(r)) || !!bdlMember);
  };

  const loadScrutins = async () => {
    const gen = ++loadGenRef.current;
    setLoading(true);

    // Neutralise les caractères qui permettraient d'injecter des filtres
    // PostgREST supplémentaires via .or() ( , ( ) et le méta-caractère * ).
    const term = searchQuery.trim().replace(/[,()*\\]/g, " ").trim();

    let countQuery = supabase
      .from("scrutins")
      .select("*", { count: "exact", head: true });

    if (term) {
      countQuery = countQuery.or(
        `title.ilike.%${term}%,description.ilike.%${term}%`
      );
    }

    const { count, error: countError } = await countQuery;
    if (countError) {
      toast.error("Erreur lors du chargement");
      setLoading(false);
      return;
    }
    setTotalCount(count ?? 0);

    const from = (currentPage - 1) * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;

    let dataQuery = supabase
      .from("scrutins")
      .select("*")
      .order("created_at", { ascending: false })
      .range(from, to);

    if (term) {
      dataQuery = dataQuery.or(
        `title.ilike.%${term}%,description.ilike.%${term}%`
      );
    }

    const { data, error } = await dataQuery;

    if (error) {
      toast.error("Erreur lors du chargement");
      setLoading(false);
      return;
    }

    if (gen !== loadGenRef.current) return;
    scrutinsRef.current = data || [];
    setScrutins(data || []);

    const initialOpenDetails: Record<string, boolean> = {};
    (data || []).forEach((s) => {
      initialOpenDetails[s.id] = false;
    });
    setOpenDetails(initialOpenDetails);

    const ids = (data || []).map((s) => s.id);
    await Promise.all([
      loadMyVotesBatch(ids),
      ...((data || []).map((s) => loadVotes(s.id))),
    ]);

    setLoading(false);
  };

  const loadVotes = async (scrutinId: string) => {
    const { data, error } = await supabase
      .from("scrutin_votes")
      .select(`
        user_id,
        vote,
        profiles!scrutin_votes_user_id_fkey(
          full_name,
          avatar_url,
          user_roles(role)
        )
      `)
      .eq("scrutin_id", scrutinId);

    if (error) {
      console.error("Error loading votes:", error);
      return;
    }

    setVotes((prev) => ({ ...prev, [scrutinId]: (data as any) || [] }));
  };

  const loadMyVotesBatch = async (scrutinIds: string[]) => {
    if (!user || scrutinIds.length === 0) return;
    const { data, error } = await supabase
      .from("scrutin_votes")
      .select("scrutin_id, vote")
      .in("scrutin_id", scrutinIds)
      .eq("user_id", user.id);
    if (error) { console.error("Error loading my votes batch:", error); return; }
    const newVotes: Record<string, MyVote> = {};
    (data || []).forEach((v: any) => { newVotes[v.scrutin_id] = { vote: v.vote }; });
    setMyVotes((prev) => ({ ...prev, ...newVotes }));
  };

  const loadMyVote = async (scrutinId: string) => {
    if (!user) return;
    const { data, error } = await supabase
      .from("scrutin_votes")
      .select("vote")
      .eq("scrutin_id", scrutinId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (error) { console.error(`Error loading vote for ${scrutinId}:`, error); return; }
    if (data) setMyVotes((prev) => ({ ...prev, [scrutinId]: data }));
  };

  const openConfirmDialog = (
    scrutinId: string,
    voteValue: "pour" | "contre" | "abstention",
    scrutinTitle: string
  ) => {
    setConfirmDialog({ open: true, scrutinId, voteValue, scrutinTitle });
  };

  const closeConfirmDialog = () => {
    setConfirmDialog({ open: false, scrutinId: "", voteValue: "pour", scrutinTitle: "" });
  };

  const handleVote = async (
    scrutinId: string,
    voteValue: "pour" | "contre" | "abstention"
  ) => {
    if (!user || !canVote) {
      toast.error("Vous n'avez pas les droits pour voter");
      closeConfirmDialog();
      return;
    }

    if (myVotes[scrutinId]) {
      toast.error("Vous avez déjà voté sur ce scrutin");
      closeConfirmDialog();
      return;
    }

    const { data: existingVote } = await supabase
      .from("scrutin_votes")
      .select("id")
      .eq("scrutin_id", scrutinId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (existingVote) {
      toast.error("Vous avez déjà voté sur ce scrutin");
      await loadMyVote(scrutinId);
      closeConfirmDialog();
      return;
    }

    const { error } = await supabase.from("scrutin_votes").insert({
      scrutin_id: scrutinId,
      user_id: user.id,
      vote: voteValue,
    });

    if (error) {
      if (error.code === "23505" || error.message.includes("duplicate")) {
        toast.error("Vous avez déjà voté sur ce scrutin");
        await loadMyVote(scrutinId);
      } else {
        toast.error("Erreur lors du vote : " + (error.message || "Erreur inconnue"));
      }
    } else {
      toast.success("Vote enregistré avec succès");
      setMyVotes((prev) => ({ ...prev, [scrutinId]: { vote: voteValue } }));
      setVotes((prev) => ({ ...prev, [scrutinId]: [...(prev[scrutinId] ?? []), { user_id: user.id, vote: voteValue, profiles: { full_name: "", avatar_url: null, user_roles: [] } }] }));
    }

    closeConfirmDialog();
  };

  const confirmVote = () => {
    handleVote(confirmDialog.scrutinId, confirmDialog.voteValue);
  };

  const toggleDetails = (scrutinId: string) => {
    setOpenDetails((prev) => ({ ...prev, [scrutinId]: !prev[scrutinId] }));
  };

  const getVoteIcon = (vote: string) => {
    switch (vote) {
      case "pour": return <ThumbsUp className="h-4 w-4 text-green-600" />;
      case "contre": return <ThumbsDown className="h-4 w-4 text-red-600" />;
      case "abstention": return <Minus className="h-4 w-4 text-blue-600" />;
    }
  };

  const getVoteLabel = (vote: string) => {
    switch (vote) {
      case "pour": return "Pour";
      case "contre": return "Contre";
      case "abstention": return "Abstention";
    }
  };

  const getButtonClassName = (
    scrutinId: string,
    voteValue: "pour" | "contre" | "abstention"
  ) => {
    const hasVoted = myVotes[scrutinId];
    const isThisVote = hasVoted?.vote === voteValue;

    if (isThisVote) {
      switch (voteValue) {
        case "pour": return "bg-green-600 hover:bg-green-700 text-white border-green-600";
        case "contre": return "bg-red-600 hover:bg-red-700 text-white border-red-600";
        case "abstention": return "bg-blue-600 hover:bg-blue-700 text-white border-blue-600";
      }
    }

    if (hasVoted) return "opacity-50 cursor-not-allowed";

    switch (voteValue) {
      case "pour": return "hover:bg-green-100 dark:hover:bg-green-900/40 hover:border-green-600 hover:text-green-700 dark:hover:text-green-300";
      case "contre": return "hover:bg-red-100 dark:hover:bg-red-900/40 hover:border-red-600 hover:text-red-700 dark:hover:text-red-300";
      case "abstention": return "hover:bg-blue-100 dark:hover:bg-blue-900/40 hover:border-blue-600 hover:text-blue-700 dark:hover:text-blue-300";
    }
  };

  const getRoleLabel = (profile: VoteData["profiles"]) => {
    if (!profile?.user_roles || profile.user_roles.length === 0) return "Membre BDL";
    const rolePriority = ["president", "presidente", "vice_president", "vice_presidente", "secretary_general", "secretary_general2", "communication_manager", "communication_manager2", "bdl_member"];
    for (const priority of rolePriority) {
      if (profile.user_roles.some((r) => r.role === priority)) {
        return roleLabel(priority);
      }
    }
    return "Membre BDL";
  };

  const getPeriodLabel = (dateString: string) => {
    const date = new Date(dateString);
    const months = [
      "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
      "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre",
    ];
    return `${months[date.getMonth()]} ${date.getFullYear()}`;
  };

  const groupScrutinsByPeriod = (list: Scrutin[]): GroupedScrutins =>
    list.reduce((groups: GroupedScrutins, scrutin) => {
      const period = getPeriodLabel(scrutin.created_at);
      if (!groups[period]) groups[period] = [];
      groups[period].push(scrutin);
      return groups;
    }, {});

  const groupedScrutins = groupScrutinsByPeriod(scrutins);
  const periods = Object.keys(groupedScrutins).sort((a, b) => {
    const dateA = new Date(groupedScrutins[a][0].created_at);
    const dateB = new Date(groupedScrutins[b][0].created_at);
    return dateB.getTime() - dateA.getTime();
  });

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navigation />
        <section className="py-16 gradient-institutional text-white">
          <div className="container mx-auto px-4 text-center space-y-4">
            <Vote className="h-20 w-20 mx-auto" />
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold">Scrutins BDL</h1>
          </div>
        </section>
        <section className="py-16">
          <div className="container mx-auto px-4 max-w-4xl space-y-6">
            {[...Array(3)].map((_, i) => (
              <Card key={i} className="shadow-card">
                <CardContent className="p-6 space-y-3">
                  <div className="flex gap-2">
                    <Skeleton className="h-6 w-24 rounded-full" />
                    <Skeleton className="h-6 w-16 rounded-full" />
                  </div>
                  <Skeleton className="h-8 w-2/3" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-4/5" />
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />

      <main className="flex-1">
        <MaintenanceOverlay>
        <section className="py-16 gradient-institutional text-white">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto text-center space-y-4">
              <Vote className="h-20 w-20 mx-auto" />
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold">Scrutins BDL</h1>
              <p className="text-xl">Votez sur les décisions du Bureau</p>
            </div>
          </div>
        </section>

        <section className="py-16">
          <div className="container mx-auto px-4">
            <div className="max-w-4xl mx-auto space-y-6">

              {!user && (
                <Card className="border-accent bg-accent/10">
                  <CardContent className="p-6">
                    <p className="text-center text-muted-foreground">
                      Vous devez être connecté pour voter sur les scrutins.{" "}
                      <a href="/auth" className="text-primary underline decoration-dotted underline-offset-2 hover:opacity-75 transition-opacity font-semibold">
                        Se connecter
                      </a>
                    </p>
                  </CardContent>
                </Card>
              )}

              {user && isPresident && (
                <Card className="border-primary bg-primary/10">
                  <CardContent className="p-6">
                    <p className="text-center font-semibold">
                      En tant que Président / Administrateur, vous ne pouvez pas voter (neutralité).
                    </p>
                  </CardContent>
                </Card>
              )}

              {user && !canVote && !isPresident && (
                <Card className="border-accent bg-accent/10">
                  <CardContent className="p-6">
                    <p className="text-center text-muted-foreground">
                      Seuls les membres du BDL peuvent voter.
                    </p>
                  </CardContent>
                </Card>
              )}

              {/* Barre de recherche — déclenchée par Entrée */}
              {!PUBLIC_VISIBILITY.scrutinSimplified && (
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="text"
                    placeholder="Rechercher un scrutin… (appuyez sur Entrée)"
                    value={inputValue}
                    onChange={(e) => handleInputChange(e.target.value)}
                    onKeyDown={handleKeyDown}
                    className="pl-10 h-12"
                  />
                </div>
              )}

              {!PUBLIC_VISIBILITY.scrutinSimplified && totalCount > 0 && (
                <p className="text-sm text-muted-foreground">
                  {totalCount} scrutin{totalCount > 1 ? "s" : ""} au total —
                  page {currentPage} sur {totalPages}
                  {searchQuery && <span className="ml-1 italic">· filtré par « {searchQuery} »</span>}
                </p>
              )}

              {scrutins.length === 0 ? (
                <Card className="shadow-card">
                  <CardContent className="p-8 text-center text-muted-foreground">
                    {searchQuery
                      ? "Aucun scrutin ne correspond à votre recherche"
                      : "Aucun scrutin pour le moment"}
                  </CardContent>
                </Card>
              ) : (
                periods.map((period) => (
                  <div key={period} className="space-y-4">
                    {!PUBLIC_VISIBILITY.scrutinSimplified && (
                      <div className="flex items-center gap-3">
                        <div className="h-px bg-border flex-1" />
                        <h2 className="text-lg font-semibold text-muted-foreground uppercase tracking-wide">
                          {period}
                        </h2>
                        <div className="h-px bg-border flex-1" />
                      </div>
                    )}

                    {groupedScrutins[period].map((scrutin) => (
                      <Card
                        key={scrutin.id}
                        className={`shadow-card ${
                          scrutin.status === "open" ? "border-2 border-accent" : ""
                        }`}
                      >
                        <CardContent className={PUBLIC_VISIBILITY.scrutinSimplified ? "p-6" : "p-6 space-y-4"}>
                          <div className="flex items-center justify-between gap-3 flex-wrap">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="text-2xl font-bold">{scrutin.title}</h3>
                              <Badge variant={scrutin.status === "open" ? "default" : "secondary"}>
                                {scrutin.status === "open" ? "En cours" : "Terminé"}
                              </Badge>
                              {!PUBLIC_VISIBILITY.scrutinSimplified && scrutin.is_secret && (
                                <Badge variant="outline" className="gap-1">
                                  <EyeOff className="h-3 w-3" />
                                  Secret
                                </Badge>
                              )}
                            </div>

                            {PUBLIC_VISIBILITY.scrutinSimplified && scrutin.status === "closed" && votes[scrutin.id] && (() => {
                              const v = votes[scrutin.id];
                              const pour = v.filter((x) => x.vote === "pour").length;
                              const contre = v.filter((x) => x.vote === "contre").length;
                              const exprimes = pour + contre;
                              const majoriteAbsolue = Math.floor(exprimes / 2) + 1;
                              const estAdopte = pour >= majoriteAbsolue && exprimes > 0;
                              return exprimes > 0 ? (
                                <Badge
                                  className={`text-sm py-1 px-4 ${
                                    estAdopte
                                      ? "bg-green-100 dark:bg-green-900/40 text-green-800 dark:text-green-300 border-green-200 dark:border-green-700 hover:bg-green-100 dark:hover:bg-green-900/40"
                                      : "bg-red-100 dark:bg-red-900/40 text-red-800 dark:text-red-300 border-red-200 dark:border-red-700 hover:bg-red-100 dark:hover:bg-red-900/40"
                                  }`}
                                  variant="outline"
                                >
                                  {estAdopte ? "ADOPTÉ" : "REJETÉ"}
                                </Badge>
                              ) : (
                                <Badge variant="secondary">AUCUN SUFFRAGE EXPRIMÉ</Badge>
                              );
                            })()}
                          </div>

                          {!PUBLIC_VISIBILITY.scrutinSimplified && (
                            <p className="text-muted-foreground">{scrutin.description}</p>
                          )}
                          {!PUBLIC_VISIBILITY.scrutinSimplified && (
                            <div className="flex flex-wrap gap-3 text-xs text-muted-foreground pt-1">
                              {scrutin.opened_at && (
                                <span className="flex items-center gap-1">
                                  <Calendar className="h-3 w-3" />
                                  Ouvert le {new Date(scrutin.opened_at).toLocaleDateString("fr-FR")}
                                </span>
                              )}
                              {scrutin.closed_at && scrutin.status === "closed" && (
                                <span className="flex items-center gap-1">
                                  <Calendar className="h-3 w-3" />
                                  Clos le {new Date(scrutin.closed_at).toLocaleDateString("fr-FR")}
                                </span>
                              )}
                            </div>
                          )}

                          {scrutin.status === "open" && user && canVote && !isPresident && (
                            <div className="flex gap-3 pt-4 border-t">
                              {(["pour", "contre", "abstention"] as const).map((v) => (
                                <Button
                                  key={v}
                                  onClick={() => openConfirmDialog(scrutin.id, v, scrutin.title)}
                                  variant="outline"
                                  className={`flex-1 transition-all ${getButtonClassName(scrutin.id, v)}`}
                                  disabled={!!myVotes[scrutin.id]}
                                >
                                  {v === "pour" && <ThumbsUp className="h-4 w-4 mr-2" />}
                                  {v === "contre" && <ThumbsDown className="h-4 w-4 mr-2" />}
                                  {v === "abstention" && <Minus className="h-4 w-4 mr-2" />}
                                  {v.charAt(0).toUpperCase() + v.slice(1)}
                                </Button>
                              ))}
                            </div>
                          )}

                          {scrutin.status === "open" && myVotes[scrutin.id] && (
                            <div className="text-sm text-muted-foreground pt-2">
                              Votre vote :{" "}
                              <span className="font-semibold">
                                {getVoteLabel(myVotes[scrutin.id].vote)}
                              </span>
                            </div>
                          )}

                          {scrutin.status === "open" && isPresident && votes[scrutin.id] && votes[scrutin.id].length > 0 && (() => {
                            const v = votes[scrutin.id];
                            const pour = v.filter((x) => x.vote === "pour").length;
                            const contre = v.filter((x) => x.vote === "contre").length;
                            const abstention = v.filter((x) => x.vote === "abstention").length;
                            const total = v.length;
                            return (
                              <div className="pt-4 border-t space-y-2">
                                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1">
                                  <EyeOff className="h-3 w-3" /> Résultats provisoires — admin uniquement
                                </p>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 bg-muted/20 rounded-lg border text-center">
                                  {[
                                    { label: "Votants", value: total, color: "" },
                                    { label: "Pour", value: pour, color: "text-green-600" },
                                    { label: "Contre", value: contre, color: "text-red-600" },
                                    { label: "Abstention", value: abstention, color: "" },
                                  ].map(({ label, value, color }) => (
                                    <div key={label} className="flex flex-col">
                                      <span className={`text-xs text-muted-foreground uppercase font-medium ${color}`}>{label}</span>
                                      <span className={`text-xl font-bold ${color}`}>{value}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            );
                          })()}

                          {!PUBLIC_VISIBILITY.scrutinSimplified && scrutin.status === "closed" && votes[scrutin.id] && (() => {
                            const currentVotes = votes[scrutin.id];
                            const pour = currentVotes.filter((v) => v.vote === "pour").length;
                            const contre = currentVotes.filter((v) => v.vote === "contre").length;
                            const abstention = currentVotes.filter((v) => v.vote === "abstention").length;
                            const votants = pour + contre + abstention;
                            const exprimes = pour + contre;
                            const majoriteAbsolue = Math.floor(exprimes / 2) + 1;
                            const estAdopte = pour >= majoriteAbsolue && exprimes > 0;

                            return (
                              <div className="pt-4 border-t space-y-4">
                                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                  <h4 className="font-semibold text-lg">Résultats officiels</h4>
                                  {exprimes > 0 ? (
                                    <Badge
                                      className={`text-sm py-1 px-4 self-start md:self-center ${
                                        estAdopte
                                          ? "bg-green-100 dark:bg-green-900/40 text-green-800 dark:text-green-300 border-green-200 dark:border-green-700 hover:bg-green-100 dark:hover:bg-green-900/40"
                                          : "bg-red-100 dark:bg-red-900/40 text-red-800 dark:text-red-300 border-red-200 dark:border-red-700 hover:bg-red-100 dark:hover:bg-red-900/40"
                                      }`}
                                      variant="outline"
                                    >
                                      {estAdopte ? "SCRUTIN ADOPTÉ" : "SCRUTIN REJETÉ"}
                                    </Badge>
                                  ) : (
                                    <Badge variant="secondary">AUCUN SUFFRAGE EXPRIMÉ</Badge>
                                  )}
                                </div>

                                {!PUBLIC_VISIBILITY.scrutinSimplified && (
                                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-muted/20 rounded-lg border">
                                    {[
                                      { label: "Votants", value: votants, color: "" },
                                      { label: "Exprimés", value: exprimes, color: "" },
                                      { label: "Majorité", value: majoriteAbsolue, color: "text-blue-600" },
                                      { label: "Pour", value: pour, color: "text-green-600" },
                                      { label: "Contre", value: contre, color: "text-red-600" },
                                      { label: "Abstention", value: abstention, color: "" },
                                    ].map(({ label, value, color }) => (
                                      <div key={label} className="flex flex-col">
                                        <span className={`text-xs text-muted-foreground uppercase font-medium ${color}`}>
                                          {label}
                                        </span>
                                        <span className={`text-xl font-bold ${color}`}>{value}</span>
                                      </div>
                                    ))}
                                  </div>
                                )}

                                {!PUBLIC_VISIBILITY.scrutinSimplified && !scrutin.is_secret && (
                                  <Collapsible
                                    open={openDetails[scrutin.id] || false}
                                    onOpenChange={() => toggleDetails(scrutin.id)}
                                  >
                                    <CollapsibleTrigger asChild>
                                      <Button variant="ghost" size="sm" className="w-full text-muted-foreground">
                                        {openDetails[scrutin.id] ? (
                                          <><ChevronUp className="h-4 w-4 mr-2" /> Masquer le détail des votes</>
                                        ) : (
                                          <><ChevronDown className="h-4 w-4 mr-2" /> Voir le détail des votes par membre</>
                                        )}
                                      </Button>
                                    </CollapsibleTrigger>
                                    <CollapsibleContent className="space-y-2 mt-3">
                                      <div className="flex items-center gap-2 pb-1">
                                        <span className="text-xs text-muted-foreground">Trier par :</span>
                                        {([
                                          { key: "vote", label: "Type de vote" },
                                          { key: "nom", label: "Nom de famille" },
                                        ] as const).map(({ key, label }) => (
                                          <Button
                                            key={key}
                                            size="sm"
                                            variant={(voteSort[scrutin.id] ?? "vote") === key ? "default" : "outline"}
                                            className="h-7 text-xs"
                                            onClick={() => setVoteSort((prev) => ({ ...prev, [scrutin.id]: key }))}
                                          >
                                            {label}
                                          </Button>
                                        ))}
                                      </div>
                                      {sortVoters(currentVotes, voteSort[scrutin.id] ?? "vote").map((voteData) => (
                                        <div
                                          key={voteData.user_id}
                                          className="flex items-center gap-3 p-3 bg-background border rounded-md"
                                        >
                                          <Avatar className="h-8 w-8">
                                            <AvatarImage src={voteData.profiles.avatar_url || undefined} />
                                            <AvatarFallback>
                                              {voteData.profiles.full_name.charAt(0)}
                                            </AvatarFallback>
                                          </Avatar>
                                          <div className="flex-1">
                                            <div className="text-sm font-medium">{voteData.profiles.full_name}</div>
                                            <div className="text-xs text-muted-foreground">{getRoleLabel(voteData.profiles)}</div>
                                          </div>
                                          <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-muted/50">
                                            {getVoteIcon(voteData.vote)}
                                            <span className="text-xs font-bold uppercase">{voteData.vote}</span>
                                          </div>
                                        </div>
                                      ))}
                                    </CollapsibleContent>
                                  </Collapsible>
                                )}

                                {!PUBLIC_VISIBILITY.scrutinSimplified && scrutin.is_secret && (
                                  <div className="text-center text-sm text-muted-foreground italic p-3 bg-muted/20 rounded-md border">
                                    <EyeOff className="h-4 w-4 inline mr-2" />
                                    Scrutin secret : le détail nominatif des votes est masqué
                                  </div>
                                )}
                              </div>
                            );
                          })()}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ))
              )}

              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 pt-4">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>

                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
                    const isVisible =
                      page === 1 ||
                      page === totalPages ||
                      Math.abs(page - currentPage) <= 1;
                    const showLeftEllipsis = page === 2 && currentPage > 4;
                    const showRightEllipsis = page === totalPages - 1 && currentPage < totalPages - 3;

                    if (showLeftEllipsis) return <span key="ellipsis-left" className="px-2 text-muted-foreground">…</span>;
                    if (showRightEllipsis) return <span key="ellipsis-right" className="px-2 text-muted-foreground">…</span>;
                    if (!isVisible) return null;

                    return (
                      <Button
                        key={page}
                        variant={currentPage === page ? "default" : "outline"}
                        size="sm"
                        onClick={() => setCurrentPage(page)}
                        className="w-9 h-9 p-0"
                      >
                        {page}
                      </Button>
                    );
                  })}

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              )}

            </div>
          </div>
        </section>
        </MaintenanceOverlay>
      </main>

      <Dialog open={confirmDialog.open} onOpenChange={closeConfirmDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmer votre vote</DialogTitle>
            <DialogDescription>
              Vous êtes sur le point de voter{" "}
              <strong className="text-foreground">
                {getVoteLabel(confirmDialog.voteValue)}
              </strong>{" "}
              pour le scrutin :
            </DialogDescription>
          </DialogHeader>

          <div className="py-4">
            <p className="font-semibold text-lg">{confirmDialog.scrutinTitle}</p>
          </div>

          <div className="bg-amber-100/60 dark:bg-amber-900/30 border border-amber-300 dark:border-amber-700 rounded-md p-4 flex gap-3">
            <div className="text-amber-600 dark:text-amber-400 mt-0.5">⚠️</div>
            <p className="text-sm text-amber-800 dark:text-amber-300">
              Attention : une fois enregistré, votre vote ne pourra plus être modifié.
            </p>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={closeConfirmDialog}>
              Annuler
            </Button>
            <Button
              onClick={confirmVote}
              className={
                confirmDialog.voteValue === "pour"
                  ? "bg-green-600 hover:bg-green-700"
                  : confirmDialog.voteValue === "contre"
                  ? "bg-red-600 hover:bg-red-700"
                  : "bg-blue-600 hover:bg-blue-700"
              }
            >
              Confirmer mon vote
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
};

export default Scrutin;
