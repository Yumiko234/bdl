# Règles Claude — BDL Saint-André

## Commits

- Ne jamais inclure `Co-Authored-By` ni `and claude` dans les messages de commit.
- Toujours lancer `npm run dev` et attendre l'accord avant de commit/push.
- Ne jamais pusher les commits d'Alex.

## Changements visuels

Avant de coder tout changement visuel (couleurs, layout, taille, alignement) :
1. Décrire en 2 lignes ce qui va changer visuellement (ex : "fond blanc, texte centré, bouton 40px").
2. Attendre l'accord explicite avant d'écrire le code.

## Checklist avant commit UI

Vérifier systématiquement avant tout commit touchant l'interface :
- [ ] Dark mode : les textes et fonds sont lisibles
- [ ] Mobile : rien ne dépasse, boutons accessibles, centrage correct
- [ ] Centrage : cohérent sur toutes les pages concernées
