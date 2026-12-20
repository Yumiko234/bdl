import { useEffect, useState, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useSEO } from "@/hooks/useSEO";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FileText, Download, Search, Eye, X, Loader2, RotateCcw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { MaintenanceOverlay } from "@/components/MaintenanceOverlay";
import { PUBLIC_VISIBILITY } from "@/config/publicVisibility";

interface Document {
  id: string;
  title: string;
  description: string;
  category: string;
  file_size: string | null;
  file_url: string | null;
}

const categoryLabels: Record<string, string> = {
  reglement: "Règlements",
  "compte-rendu": "Comptes-rendus",
  formulaire: "Formulaires",
  autre: "Autres",
  jobdl: "JoBDL",
};

// La FAQ générale sur le BDL a été déplacée vers sa propre page : src/pages/FAQ.tsx

const Documents = () => {
  useSEO({
    title: "Documents – Bureau des Lycéens",
    description: "Règlements, comptes-rendus, formulaires et Journal Officiel du Bureau des Lycéens.",
    url: "/documents",
  });
  const [searchParams, setSearchParams] = useSearchParams();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewTitle, setPreviewTitle] = useState("");
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewSlow, setPreviewSlow] = useState(false);
  const slowTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const ALL_CATS = ["reglement", "compte-rendu", "formulaire", "autre", "jobdl"];
  const search = searchParams.get("q") ?? "";
  const selectedCategories: string[] = (() => {
    const raw = searchParams.get("cats");
    return raw ? raw.split(",").filter(Boolean) : ALL_CATS;
  })();

  const setSearch = (val: string) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (val) next.set("q", val); else next.delete("q");
      return next;
    }, { replace: true });
  };

  useEffect(() => {
    loadDocuments();
  }, []);

  const loadDocuments = async () => {
    const { data, error } = await supabase
      .from("documents")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      toast.error("Erreur lors du chargement des documents");
    } else {
      setDocuments(data || []);
    }
  };

  const handleCategoryToggle = (category: string) => {
    const next = selectedCategories.includes(category)
      ? selectedCategories.filter((c) => c !== category)
      : [...selectedCategories, category];
    setSearchParams((prev) => {
      const u = new URLSearchParams(prev);
      if (next.length === ALL_CATS.length) u.delete("cats"); else u.set("cats", next.join(","));
      return u;
    }, { replace: true });
  };

  const filteredDocuments = documents.filter((doc) => {
    if (!PUBLIC_VISIBILITY.documentsVisibleIds.includes(doc.id)) return false;
    const matchesCat = selectedCategories.includes(doc.category);
    const q = search.trim().toLowerCase();
    const matchesSearch = !q || doc.title.toLowerCase().includes(q) || (doc.description || "").toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  // Téléchargement direct
  const handleDownload = async (url: string, filename: string) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const link = document.createElement("a");
      link.href = window.URL.createObjectURL(blob);
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(link.href);
    } catch (err) {
      console.error("Erreur téléchargement:", err);
      toast.error("Impossible de télécharger le fichier");
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />

      <main className="flex-1">
        <MaintenanceOverlay>
        {/* Bannière */}
        <section className="py-16 gradient-institutional text-white">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto text-center space-y-4">
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold">Règlements & Documents</h1>
              <p className="text-xl">
                Accédez aux documents officiels de l'établissement
              </p>
            </div>
          </div>
        </section>

        {/* Documents */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <div className="max-w-4xl mx-auto space-y-8">
              <div>
                <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-6">Documents Officiels</h2>

                {/* Filtres */}
                {/* Recherche */}
                <div className="relative mb-4">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                  <Input
                    className="pl-9"
                    placeholder="Rechercher un document..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>

                {/* Filtres */}
                <div className="flex flex-wrap gap-6 mb-8">
                  {Object.entries(categoryLabels).map(([value, label]) => (
                    <label
                      key={value}
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <Checkbox
                        checked={selectedCategories.includes(value)}
                        onCheckedChange={() => handleCategoryToggle(value)}
                      />
                      <span className="text-sm font-medium">{label}</span>
                    </label>
                  ))}
                </div>

                {/* Liste */}
                {filteredDocuments.length === 0 ? (
                  <Card className="shadow-card">
                    <CardContent className="p-8 text-center text-muted-foreground">
                      Aucun document ne correspond à vos filtres.
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-4">
                    {filteredDocuments.map((doc) => (
                      <Card key={doc.id} className="shadow-card">
                        <CardContent className="p-6">
                          <div className="flex items-start gap-4">
                            <div className="w-12 h-12 rounded-lg gradient-institutional flex items-center justify-center flex-shrink-0">
                              <FileText className="h-6 w-6 text-white" />
                            </div>
                            <div className="flex-1">
                              <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                                <div className="flex-1">
                                  <h3 className="text-xl font-bold mb-2">
                                    {doc.title}
                                  </h3>
                                  <p className="text-muted-foreground mb-2">
                                    {doc.description}
                                  </p>
                                  <div className="flex gap-3 text-sm text-muted-foreground">
                                    <span className="font-medium text-primary capitalize">
                                      {categoryLabels[doc.category]}
                                    </span>
                                    {doc.file_size && (
                                      <>
                                        <span>•</span>
                                        <span>{doc.file_size}</span>
                                      </>
                                    )}
                                  </div>
                                </div>
                                {doc.file_url && (
                                  <div className="flex items-center gap-3 flex-wrap">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      className="gap-1.5"
                                      onClick={() => {
                                        if (slowTimeoutRef.current) clearTimeout(slowTimeoutRef.current);
                                        setPreviewUrl(doc.file_url!);
                                        setPreviewTitle(doc.title);
                                        setPreviewLoading(true);
                                        setPreviewSlow(false);
                                        slowTimeoutRef.current = setTimeout(() => setPreviewSlow(true), 5000);
                                      }}
                                    >
                                      <Eye className="h-4 w-4" />
                                      Aperçu
                                    </Button>
                                    <button
                                      onClick={() => handleDownload(doc.file_url!, doc.title)}
                                      className="text-sm text-muted-foreground hover:text-foreground underline underline-offset-2 flex items-center gap-1"
                                    >
                                      <Download className="h-3.5 w-3.5" />
                                      Télécharger
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Lien vers la FAQ générale (déplacée sur sa propre page) */}
        <section className="py-16 bg-muted/30">
          <div className="container mx-auto px-4 text-center">
            <p className="text-lg text-muted-foreground">
              Une question sur le BDL, l'adhésion ou les clubs ?{" "}
              <Link to="/faq" className="text-primary underline decoration-dotted underline-offset-2 hover:opacity-75 transition-opacity font-semibold">
                Consultez notre FAQ
              </Link>
            </p>
          </div>
        </section>
        </MaintenanceOverlay>
      </main>

      <Footer />

      {/* PDF Preview Dialog */}
      <Dialog open={!!previewUrl} onOpenChange={(open) => { if (!open) { if (slowTimeoutRef.current) clearTimeout(slowTimeoutRef.current); setPreviewUrl(null); setPreviewLoading(false); setPreviewSlow(false); } }}>
        <DialogContent className="max-w-4xl w-full h-[85vh] flex flex-col p-0 gap-0">
          <DialogHeader className="px-6 py-4 border-b shrink-0">
            <DialogTitle className="truncate pr-8">{previewTitle}</DialogTitle>
          </DialogHeader>
          <div className="flex-1 min-h-0 relative">
            {previewLoading && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-background z-10">
                {!previewSlow ? (
                  <>
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    <p className="text-sm text-muted-foreground">Chargement de l'aperçu…</p>
                    <p className="text-xs text-muted-foreground">Le chargement peut prendre quelques secondes.</p>
                  </>
                ) : (
                  <>
                    <div className="text-orange-500 text-4xl">⏱</div>
                    <p className="text-sm font-medium text-foreground">Google Drive ne répond pas.</p>
                    <p className="text-xs text-muted-foreground text-center max-w-xs">
                      Le serveur de prévisualisation met trop de temps à charger.<br />Réessayez ou ouvrez directement le fichier.
                    </p>
                    <div className="flex gap-2 mt-1">
                      <Button
                        size="sm"
                        variant="default"
                        className="gap-1.5"
                        onClick={() => window.location.reload()}
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Recharger la page
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => previewUrl && window.open(previewUrl, "_blank", "noopener,noreferrer")}
                      >
                        Ouvrir dans Drive
                      </Button>
                    </div>
                  </>
                )}
              </div>
            )}
            {previewUrl && (
              <iframe
                src={`https://docs.google.com/viewer?url=${encodeURIComponent(previewUrl)}&embedded=true`}
                className="w-full h-full border-0"
                title={previewTitle}
                sandbox="allow-scripts allow-same-origin"
                onLoad={() => { if (slowTimeoutRef.current) clearTimeout(slowTimeoutRef.current); setPreviewLoading(false); }}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Documents;