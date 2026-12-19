import { useEffect, useState } from "react";
import { useSEO } from "@/hooks/useSEO";
import { Link } from "react-router-dom";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { MaintenanceOverlay } from "@/components/MaintenanceOverlay";
import { safeHtml } from "@/lib/sanitize";
import { PUBLIC_VISIBILITY } from "@/config/publicVisibility";

interface Member {
  id: string;
  full_name: string;
  email: string;
  avatar_url?: string | null;
  roles: string[];
}

const BDL = () => {
  useSEO({
    title: "Le BDL – Bureau des Lycéens",
    description: "Découvrez le Bureau des Lycéens du Lycée Saint-André : mission, équipe exécutive et membres.",
    url: "/bdl",
  });
  const [executiveMembers, setExecutiveMembers] = useState<Member[]>([]);
  const [regularMembers, setRegularMembers] = useState<Member[]>([]);
  const [content, setContent] = useState<Record<string, string>>({});
  const [profileSlugMap, setProfileSlugMap] = useState<Record<string, string>>({});

  useEffect(() => {
    loadMembers();
    loadContent();
  }, []);

  const loadContent = async () => {
    const { data } = await supabase
      .from('bdl_content')
      .select('*');
    
    if (data) {
      const contentMap: Record<string, string> = {};
      data.forEach(item => {
        contentMap[item.section_key] = item.content;
      });
      setContent(contentMap);
    }
  };

  // Remplace la fonction loadMembers() dans src/pages/BDL.tsx
  // par celle-ci — elle lit directement full_name, role_label, avatar_url
  // depuis bdl_members (plus besoin de jointure profiles / user_roles)
  const loadMembers = async () => {
    const { data, error } = await supabase
      .from("bdl_members")
      .select("id, user_id, full_name, role_label, avatar_url, is_executive, display_order")
      .order("is_executive", { ascending: false })
      .order("display_order", { ascending: true });

    if (error) {
      toast.error("Erreur lors du chargement des membres");
      return;
    }

    const mapped = (data ?? []).map((m: any) => ({
      id: m.id,
      full_name: m.full_name ?? "—",
      email: "",
      avatar_url: m.avatar_url ?? null,
      roles: [m.role_label ?? "bdl_member"],
      is_executive: m.is_executive,
    }));

    setExecutiveMembers(mapped.filter((m: any) => m.is_executive));
    setRegularMembers(mapped.filter((m: any) => !m.is_executive));

    // Résolution des slugs de profil publiés
    const baseSlugs = Array.from(new Set(mapped.map((m: any) => generateMemberSlugStatic(m.full_name))));
    if (baseSlugs.length > 0) {
      const { data: profiles } = await supabase
        .from("bdl_member_profiles")
        .select("slug, person_slug, year_id")
        .in("person_slug", baseSlugs)
        .eq("is_published", true);

      const map: Record<string, string> = {};
      // Années d'abord (triées croissant : la plus récente écrase la plus ancienne)
      (profiles || [])
        .filter((p: any) => p.year_id !== null)
        .sort((a: any, b: any) => a.slug.localeCompare(b.slug))
        .forEach((p: any) => { map[p.person_slug] = p.slug; });
      // Fiche globale override (URL canonique préférée)
      (profiles || []).filter((p: any) => p.year_id === null).forEach((p: any) => { map[p.person_slug] = p.slug; });
      setProfileSlugMap(map);
    }
  };

  const getRoleLabel = (role: string): string => {
    const labels: Record<string, string> = {
  "administrator": "Administrateur",
  "president": "Président",
  "presidente": "Présidente",
  "vice_president": "Vice-Président",
  "vice_presidente": "Vice-Présidente",
  "secretary_general": "Secrétaire Général",
  "secretary_general2": "Secrétaire Générale",
  "communication_manager": "Directeur de la Communication et de la Communauté",
  "communication_manager2": "Directrice de la Communication et de la Communauté",
  'bdl_member': 'Membre BDL'
    };
    return labels[role] || role;
  };

  const getInitials = (name: string): string => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const getRoleGradient = (roles: string[]): string => {
    if (roles.includes('president') || roles.includes('presidente') || roles.includes('secretary_general2') || roles.includes('secretary_general')) return 'gradient-institutional';
    if (roles.includes('vice_president') || roles.includes('vice_presidente') || roles.includes('communication_manager2') || roles.includes('communication_manager')) return 'gradient-gold';
    return 'gradient-institutional';
  };

  const getPrimaryRole = (roles: string[]): string => {
    const priority = [
      'president', 'presidente',
      'vice_president', 'vice_presidente',
      'secretary_general', 'secretary_general2',
      'communication_manager', 'communication_manager2',
      'bdl_member'];
    for (const role of priority) {
      if (roles.includes(role)) return role;
    }
    return roles[0] || 'bdl_member';
  };

  const generateMemberSlugStatic = (fullName: string): string => {
    return fullName
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9\s-]/g, "")
      .trim()
      .replace(/\s+/g, "_");
  };

  const renderMemberCard = (member: Member) => {
    const primaryRole = getPrimaryRole(member.roles);
    const gradient = getRoleGradient(member.roles);
    const baseSlug = generateMemberSlugStatic(member.full_name);
    const slug = profileSlugMap[baseSlug] || baseSlug;

    return (
      <Link to={`/bdl/${slug}`} key={member.id}>
        <Card 
          className="group hover:shadow-elegant transition-all duration-300 hover:-translate-y-2 cursor-pointer"
        >
          <CardContent className="p-6 space-y-4">
            <div className="flex flex-col items-center space-y-4">
              {member.avatar_url ? (
                <Avatar className="w-24 h-24 ring-4 ring-background group-hover:scale-110 transition-transform duration-300">
                  <AvatarImage src={member.avatar_url} alt={member.full_name} />
                  <AvatarFallback className={`${gradient} text-white text-2xl font-bold`}>
                    {getInitials(member.full_name)}
                  </AvatarFallback>
                </Avatar>
              ) : (
                <div className={`w-24 h-24 rounded-full ${gradient} flex items-center justify-center text-white text-2xl font-bold shadow-elegant ring-4 ring-background group-hover:scale-110 transition-transform duration-300`}>
                  {getInitials(member.full_name)}
                </div>
              )}
              <div className="text-center space-y-2">
                <h3 className="text-xl font-bold">{member.full_name}</h3>
                <Badge variant="secondary" className="text-xs font-medium">
                  {getRoleLabel(primaryRole)}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </Link>
    );
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />
      
      <main className="flex-1">
        <MaintenanceOverlay>
          <section className="py-16 gradient-institutional text-white">
            <div className="container mx-auto px-4">
              <div className="max-w-3xl mx-auto text-center space-y-6">
                <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold">Le Bureau des Lycéens</h1>
                <p className="text-xl">{content.hero_subtitle || 'Votre voix au sein de l\'établissement'}</p>
                
                {/* Bouton Historique BDL Ajouté */}
                <div className="pt-2">
                  <Link 
                    to="/bdl/historique" 
                    className="inline-flex items-center justify-center px-6 py-2.5 bg-white/10 hover:bg-white/20 border border-white/30 text-white rounded-full font-medium transition-all duration-300 backdrop-blur-sm shadow-elegant"
                  >
                    Historique BDL
                  </Link>
                </div>
              </div>
            </div>
          </section>

          <section className="py-16">
            <div className="container mx-auto px-4">
              <div className="max-w-4xl mx-auto space-y-8">
                <Card className="shadow-card">
                  <CardContent className="p-8">
                    <h2 className="text-3xl font-bold mb-6">{content.mission_title || 'Notre Mission'}</h2>
                    <div 
                      className="prose prose-lg max-w-none dark:prose-invert"
                      dangerouslySetInnerHTML={safeHtml(content.mission_content || "<p>Le Bureau des Lycéens (BDL) du Lycée Saint-André est l'instance associative des élèves. Il a pour mission de favoriser l'expression, la participation et l'engagement des lycéens dans la vie de l'établissement, d'assurer le lien permanent entre les élèves, la communauté éducative et la direction, et de promouvoir les valeurs d'initiative, de respect et de responsabilité.</p>")}
                    />
                  </CardContent>
                </Card>
              </div>
            </div>
          </section>

          <section className="py-16 bg-muted/30">
            <div className="container mx-auto px-4">
              <div className="space-y-12">
                <div>
                  <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-center mb-8">Équipe Exécutive</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 max-w-6xl mx-auto">
                    {executiveMembers.map(renderMemberCard)}
                  </div>
                </div>

                {PUBLIC_VISIBILITY.bdlShowRegularMembers && regularMembers.length > 0 && (
                  <div>
                    <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-center mb-8">Membres</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 max-w-6xl mx-auto">
                      {regularMembers.map(renderMemberCard)}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>

          <section className="py-16">
            <div className="container mx-auto px-4">
              <div className="max-w-4xl mx-auto">
                <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-center mb-12">{content.responsibilities_title || 'Nos Responsabilités'}</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {[
                    {
                      title: "Représentation globale des élèves",
                      description: "Porter la voix des lycéens auprès de l'administration."
                    },
                    {
                      title: "Organisation d'événements",
                      description: "Planifier et coordonner des événements culturels, sportifs et festifs..."
                    },
                    {
                      title: "Gestion des clubs",
                      description: "Superviser les activités des clubs étudiants et faciliter leur développement."
                    },
                    {
                      title: "Médiation et écoute",
                      description: "Être à l'écoute des préoccupations des élèves et faciliter le dialogue."
                    }
                  ].map((item, index) => (
                    <Card key={index} className="shadow-card">
                      <CardContent className="p-6 space-y-3">
                        <h3 className="text-xl font-semibold">{item.title}</h3>
                        <p className="text-muted-foreground">{item.description}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            </div>
          </section>
          {/* Crédits techniques */}
          <section className="py-10 border-t border-border/50">
            <div className="container mx-auto px-4 text-center">
              <p className="text-sm text-muted-foreground">
                Site officiel développé et maintenu par{" "}
                <Link to="/developers" className="font-medium text-foreground underline decoration-dotted underline-offset-2 hover:opacity-75 transition-opacity">
                  l'Équipe Technique du BDL
                </Link>
              </p>
            </div>
          </section>
        </MaintenanceOverlay>
      </main>

      <Footer />
    </div>
  );
};

export default BDL;