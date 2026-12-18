import { Link } from "react-router-dom";
import { useSEO } from "@/hooks/useSEO";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";

const Cloture = () => {
  useSEO({
    title: "Clôture du site – Bureau des Lycéens",
    description: "Annonce officielle de la clôture et de la mise hors ligne du portail numérique du Bureau des Lycéens du Lycée Saint-André.",
    url: "/cloture",
  });

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />

      <main className="flex-1">
        <section className="py-16 gradient-institutional text-white">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto text-center space-y-4">
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold">Clôture du portail</h1>
              <p className="text-xl">Ce site n'est désormais plus en service</p>
            </div>
          </div>
        </section>

        <section className="py-16">
          <div className="container mx-auto px-4">
            <div className="max-w-4xl mx-auto">
              <Card className="shadow-card border-2 border-primary/20">
                <CardContent className="p-12 text-center space-y-6">
                  <h2 className="text-2xl font-bold">Fermeture définitive de la plateforme</h2>
                  <p className="text-base text-muted-foreground">
                    L'ensemble des services en ligne, des espaces membres et des publications du site ont été clôturés.
                  </p>
                  <p className="text-base text-muted-foreground">
                    Pour toute demande administrative concernant la vie lycéenne, merci de vous rapprocher de la Vie Scolaire ou de l'équipe actuelle de l'établissement.
                  </p>
                  <p className="text-base text-muted-foreground">
                    Vous pouvez télécharger vos données personnelles depuis votre{" "}
                    <Link to="/profile" className="text-primary underline decoration-dotted underline-offset-2 hover:opacity-75 transition-opacity">
                      espace personnel
                    </Link>
                    . En cas de problème, contactez l'administrateur système à l'adresse{" "}
                    <a href="mailto:hello@mymvweb.fr" className="text-primary underline decoration-dotted underline-offset-2 hover:opacity-75 transition-opacity">
                      hello@mymvweb.fr
                    </a>.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm text-muted-foreground pt-2">
                    <Link to="/legal/mentions-legales" className="text-primary underline decoration-dotted underline-offset-2 hover:opacity-75 transition-opacity">Mentions légales</Link>
                    <Link to="/legal/confidentialite" className="text-primary underline decoration-dotted underline-offset-2 hover:opacity-75 transition-opacity">Politique de confidentialité</Link>
                    <Link to="/legal/cgu" className="text-primary underline decoration-dotted underline-offset-2 hover:opacity-75 transition-opacity">CGU</Link>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default Cloture;