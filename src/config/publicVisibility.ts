// Visibilité publique du site — interrupteurs centralisés et réversibles.
// Rien n'est supprimé en base : ces drapeaux ne font que masquer l'affichage
// et désactiver certains formulaires. Remettre un flag à true/false suffit
// à restaurer ou masquer à nouveau la fonctionnalité correspondante.
export const PUBLIC_VISIBILITY = {
  // BDL : n'afficher que l'Exécutif, masquer la liste des membres simples.
  bdlShowRegularMembers: false,
  // Scrutins : n'afficher que l'énoncé et le résultat final (masque dates,
  // détail nominatif des votes, tri, recherche, regroupement par période).
  scrutinSimplified: true,
  // Actualités : masque catégories, temps de lecture, recherche/filtres.
  actualitesSimplified: true,
  // Événements : masque les informations secondaires (lieu détaillé, export,
  // filtres) et ne garde que titre, date et description courte.
  eventsSimplified: true,
  // Calendrier : masque les vues/filtres secondaires, ne garde que l'essentiel.
  calendrierSimplified: true,
  // Documents : seuls les id listés ici restent visibles publiquement.
  // Liste vide = plus aucun document public (les données restent en base).
  documentsVisibleIds: [] as string[],
  // JOBDL : seul le Règlement Intérieur (nor commençant par "RI-") reste visible.
  jobdlOnlyReglementInterieur: true,
  // Idées : désactive la soumission de nouvelles idées.
  ideasSubmissionEnabled: false,
  // Contact : désactive le formulaire, remplacé par un mailto.
  contactFormEnabled: false,
  contactFallbackEmail: "hello@mymvweb.fr",
};
