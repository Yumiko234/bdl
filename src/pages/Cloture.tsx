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
                  <h2 className="text-3xl font-bold">Fermeture définitive de la plateforme numérique</h2>
                  <p className="text-lg text-muted-foreground leading-relaxed">
                    L'ensemble des services en ligne, des espaces membres et des publications du site du Bureau des Lycéens ont été clôturés.
                  </p>
                  <p className="text-base text-muted-foreground">
                    Pour toute demande administrative ou renseignement concernant la vie lycéenne, merci de vous rapprocher directement de la Vie Scolaire ou de l'équipe actuelle au sein de l'établissement.
                  </p>
                  <p className="text-base text-muted-foreground">
                    Vous pouvez télécharger vos données personnelles depuis votre espace personnel.
                  </p>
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