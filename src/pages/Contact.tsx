import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { useState, useEffect } from "react";
import { useSEO } from "@/hooks/useSEO";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { MaintenanceOverlay } from "@/components/MaintenanceOverlay";
import { AlertCircle, Lightbulb, Mail } from "lucide-react";
import { PUBLIC_VISIBILITY } from "@/config/publicVisibility";

interface ContactInfo {
  section_key: string;
  title: string;
  content: string;
}

const Contact = () => {
  useSEO({
    title: "Contact – Bureau des Lycéens",
    description: "Contactez le Bureau des Lycéens du Lycée Saint-André via notre formulaire ou demandez une audience.",
    url: "/contact",
  });
  const { user } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    type: "",
    message: ""
  });
  const [loading, setLoading] = useState(false);
  const [contactInfos, setContactInfos] = useState<ContactInfo[]>([]);

  useEffect(() => {
    loadContactInfos();
  }, []);

  const loadContactInfos = async () => {
    const { data, error } = await supabase
      .from('contact_info')
      .select('section_key, title, content')
      .order('display_order');

    if (error) {
      console.error("Erreur chargement infos contact", error);
      return;
    }
    if (data) setContactInfos(data);
  };

  const getContactInfo = (key: string) => {
    return contactInfos.find(info => info.section_key === key);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!PUBLIC_VISIBILITY.contactFormEnabled) {
      toast.error("Le formulaire de contact est actuellement fermé.");
      return;
    }

    if (!formData.name || !formData.email || !formData.subject || !formData.type || !formData.message) {
      toast.error("Veuillez remplir tous les champs");
      return;
    }

    // Client-side rate limit (UX only — bypassable). Real enforcement must be done
    // server-side via Supabase RLS or an Edge Function with IP-based throttling.
    try {
      const last = localStorage.getItem("contact_last_submit");
      if (last && Date.now() - parseInt(last) < 30 * 60 * 1000) {
        const remaining = Math.ceil((30 * 60 * 1000 - (Date.now() - parseInt(last))) / 60000);
        toast.error(`Veuillez attendre encore ${remaining} min avant de renvoyer un message.`);
        return;
      }
    } catch {}

    setLoading(true);

    // "audience" → ticket_type audience, tout le reste → support
    const ticketType = formData.type === "audience" ? "audience" : "support";

    const { error } = await supabase
      .from('support_tickets')
      .insert({
        requester_user_id: user?.id ?? null,
        requester_name: formData.name,
        requester_email: formData.email,
        subject: formData.subject,
        description: `[${formData.type.toUpperCase()}] ${formData.message}`,
        ticket_type: ticketType,
        status: 'pending',
      });

    setLoading(false);

    if (error) {
      console.error(error);
      toast.error("Erreur lors de l'envoi du message");
    } else {
      toast.success("Votre message a été envoyé avec succès. Le BDL vous répondra dans les plus brefs délais.");
      setFormData({ name: "", email: "", subject: "", type: "", message: "" });
      try { localStorage.setItem("contact_last_submit", Date.now().toString()); } catch {}
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />
      
      <main className="flex-1">
        <MaintenanceOverlay>
        <section className="py-16 gradient-institutional text-white">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto text-center space-y-4">
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold">Contact & Remarques</h1>
              <p className="text-xl">Nous sommes à votre écoute</p>
            </div>
          </div>
        </section>

        {/* Banner support pour les connectés */}
        {user && (
          <div className="bg-accent/15 border-y-2 border-accent/40 py-4">
            <div className="container mx-auto px-4">
              <div className="flex items-center justify-between gap-4 flex-wrap max-w-4xl mx-auto">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-full bg-accent/20 flex items-center justify-center shrink-0">
                    <Lightbulb className="h-5 w-5 text-accent-foreground" />
                  </div>
                  <div>
                    <p className="font-semibold text-sm">Vous avez un compte BDL</p>
                    <p className="text-xs text-muted-foreground">Passez par le support pour un meilleur suivi de votre demande.</p>
                  </div>
                </div>
                <Button className="shrink-0" onClick={() => navigate("/support")}>
                  Aller sur le support →
                </Button>
              </div>
            </div>
          </div>
        )}

        <section className="py-16">
          <div className="container mx-auto px-4">
            <div className="max-w-4xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="space-y-6">
                <Card className="shadow-card">
                  <CardContent className="p-8 space-y-6">
                    <div>
                      <h2 className="text-2xl font-bold mb-4">Nous contacter</h2>
                      <p className="text-muted-foreground">
                        Le formulaire de contact est fermé. Pour toute question, écrivez-nous à :
                      </p>
                    </div>

                    {!PUBLIC_VISIBILITY.contactFormEnabled ? (
                      <a
                        href={`mailto:${PUBLIC_VISIBILITY.contactFallbackEmail}`}
                        className="flex items-center gap-3 p-4 rounded-lg border bg-muted/30 text-lg font-semibold text-primary hover:opacity-75 transition-opacity"
                      >
                        <Mail className="h-5 w-5" />
                        {PUBLIC_VISIBILITY.contactFallbackEmail}
                      </a>
                    ) : (
                    <form onSubmit={handleSubmit} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="name">Nom et Prénom *</Label>
                        <Input
                          id="name"
                          required
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          placeholder="Votre nom complet"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="email">Email *</Label>
                        <Input
                          id="email"
                          type="email"
                          required
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          placeholder="votre.email@exemple.fr"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="type">Type de demande *</Label>
                        <Select value={formData.type} onValueChange={(value) => setFormData({ ...formData, type: value })}>
                          <SelectTrigger>
                            <SelectValue placeholder="Sélectionnez un type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="question">Question générale</SelectItem>
                            <SelectItem value="suggestion">Suggestion</SelectItem>
                            <SelectItem value="club">Création de club</SelectItem>
                            <SelectItem value="audience">Demande d'audience</SelectItem>
                            <SelectItem value="complaint">Plainte ou médiation</SelectItem>
                            <SelectItem value="other">Autre</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="subject">Objet *</Label>
                        <Input
                          id="subject"
                          required
                          value={formData.subject}
                          onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                          placeholder="Résumé de votre demande"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="message">Message *</Label>
                        <Textarea
                          id="message"
                          required
                          value={formData.message}
                          onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                          placeholder="Détaillez votre demande..."
                          rows={6}
                        />
                      </div>

                      <Button type="submit" className="w-full" size="lg" disabled={loading}>
                        {loading ? "Envoi en cours..." : "Envoyer le message"}
                      </Button>
                    </form>
                    )}
                  </CardContent>
                </Card>
              </div>

              <div className="space-y-6">
                {getContactInfo('audience_info') && (
                  <Card className="shadow-card gradient-gold text-secondary">
                    <CardContent className="p-8 space-y-4">
                      <h3 className="text-2xl font-bold">{getContactInfo('audience_info')?.title}</h3>
                      <p className="whitespace-pre-line">
                        {getContactInfo('audience_info')?.content}
                      </p>
                    </CardContent>
                  </Card>
                )}

                <Card className="shadow-card">
                  <CardContent className="p-8 space-y-4">
                    <h3 className="text-2xl font-bold">Informations de Contact</h3>
                    <div className="space-y-3 text-sm">
                      {getContactInfo('email') && (
                        <div>
                          <div className="font-semibold mb-1">{getContactInfo('email')?.title}</div>
                          <div className="text-muted-foreground whitespace-pre-line">
                            {getContactInfo('email')?.content}
                          </div>
                        </div>
                      )}
                      {getContactInfo('permanences') && (
                        <div>
                          <div className="font-semibold mb-1">{getContactInfo('permanences')?.title}</div>
                          <div className="text-muted-foreground whitespace-pre-line">
                            {getContactInfo('permanences')?.content}
                          </div>
                        </div>
                      )}
                      {getContactInfo('adresse') && (
                        <div>
                          <div className="font-semibold mb-1">{getContactInfo('adresse')?.title}</div>
                          <div className="text-muted-foreground whitespace-pre-line">
                            {getContactInfo('adresse')?.content}
                          </div>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {getContactInfo('response_time') && (
                  <Card className="shadow-card border-primary">
                    <CardContent className="p-6 space-y-3">
                      <h4 className="font-bold">{getContactInfo('response_time')?.title}</h4>
                      <p className="text-sm text-muted-foreground whitespace-pre-line">
                        {getContactInfo('response_time')?.content}
                      </p>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          </div>
        </section>
        </MaintenanceOverlay>
      </main>

      <Footer />
    </div>
  );
};

export default Contact;