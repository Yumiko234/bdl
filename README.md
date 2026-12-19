# Site du Bureau des Lycéens — Lycée Saint-André

Application web officielle du **Bureau des Lycéens (BDL)** du Lycée Saint-André.
Elle sert de vitrine publique (présentation du Bureau, actualités, événements,
documents officiels) **et** d'outil de travail interne pour les membres élus
(suivi des actions, présences aux réunions, scrutins, sondages, gestion de tout
le contenu du site).

Prod : <https://bdl-saintandre.fr> — hébergée sur Vercel, déploiement automatique
à chaque push sur `main`.

> ⚠️ **Le site a cessé ses activités.** Une page de clôture (`/cloture`) est
> affichée à tous les utilisateurs non-administrateurs, et **une fermeture
> définitive et irréversible est programmée pour le 1er janvier 2027 à 00h01
> (heure de Paris)** via `middleware.ts` — voir [Fermeture du site](#fermeture-du-site).

---

## Sommaire

- [Fonctionnalités](#fonctionnalités)
- [Fermeture du site](#fermeture-du-site)
- [Stack technique](#stack-technique)
- [Démarrage](#démarrage)
- [Configuration](#configuration)
- [Structure du projet](#structure-du-projet)
- [Rôles et permissions](#rôles-et-permissions)
- [Base de données](#base-de-données)
- [SEO](#seo)
- [Dark mode](#dark-mode)
- [Déploiement](#déploiement)
- [Scripts](#scripts)

---

## Fonctionnalités

### Espace public (sans compte)

| Page | Route | Description |
|------|-------|-------------|
| Accueil | `/` | Hero, message de la présidence, dernières actualités & événements, encart Instagram, accès rapides |
| L'Établissement | `/etablissement` | Présentation du lycée (contenu éditable depuis l'admin) |
| Le BDL | `/bdl` | Mission, responsabilités, trombinoscope de l'équipe en cours |
| Historique | `/bdl/historique`, `/bdl/historique/:year` | Bureaux des années précédentes avec fil d'Ariane |
| Fiche membre | `/bdl/:slug` | Profil détaillé d'un membre (bio, parcours, anecdote…) avec fil d'Ariane |
| Clubs | `/clubs` | Section clubs (en attente de validation) |
| Actualités | `/actualites` | Articles publiés, filtrables par catégorie, avec temps de lecture estimé |
| Événements | `/events` | Événements à venir et passés, téléchargement `.ics` (Ajouter au calendrier) |
| Calendrier | `/calendrier` | Vue mensuelle ou liste, export iCal et Google Agenda |
| Documents | `/documents` | Règlements, comptes-rendus, formulaires, JO — recherche + aperçu PDF (Google Docs viewer) |
| Journal Officiel | `/jo`, `/jo/:nor` | Décrets et communications officielles — QR code par document, historique des modifications accordion |
| Idées | `/idees` | Boîte à idées ouverte aux élèves |
| Contact | `/contact` | Formulaire de contact + demande d'audience (banner support pour les connectés) |
| Support | `/support` | Tickets d'assistance |
| FAQ | `/faq` | Questions fréquentes |
| Vérification de certificat | `/certificat-verif` | Contrôle de l'authenticité d'un certificat émis par le Bureau |
| Équipe technique | `/developers`, `/developers/:slug` | Développeurs du site, avec parcours et statut (actif / a quitté l'aventure) |
| Mentions légales / CGU / Confidentialité | `/legal`, `/legal/cgu`, `/legal/mentions-legales`, `/legal/confidentialite` | Documents juridiques (RGPD) — restent accessibles même pendant la clôture |
| Clôture | `/cloture` | Page affichée à tout utilisateur non-administrateur depuis la fermeture des activités |

### Espace connecté

- **Authentification** e-mail / mot de passe (`/auth`), confirmation d'e-mail
  (`/confirm`), réinitialisation de mot de passe (`/reset-password`).
- **Profil** (`/profile`) : informations personnelles, photo, export des données personnelles.
- **Scrutins** (`/scrutin`) : vote des membres habilités, résultats officiels.
- **Sondages** (`/sondage`) : formulaires ouverts aux élèves.
- **Conférence** (`/conference`) : salle de visioconférence WebRTC du Bureau (LiveKit).
- **Suivi de mes actions** (`/bdl-profile`) : pour les membres de l'Exécutif,
  points, actions assignées et notes.

### Console d'administration (`/admin/:section`)

Interface complète réservée au staff, organisée en sections (`/admin/dashboard`,
`/admin/actions/:slug`…) :

- **Contenu** — Actualités, Événements, Calendrier, Documents, Journal Officiel
- **BDL** — Membres, Profils détaillés, Historique, Notes internes
- **Participation** — Scrutins, Sondages, Suivi des actions, Certificats
- **Assistance** — Support & Audiences, Conférence
- **Site** — Message de la présidence, page Établissement, page Contact, thèmes saisonniers
- **Gestion** — Bandeau global, Mode maintenance, gestion des comptes
- **Administration** — Utilisateurs & rôles

L'éditeur de contenu riche est basé sur `react-quill` (+ `quill-table-better`).

> Seul le rôle `administrator` continue d'accéder au site complet après la
> fermeture des activités (voir [Rôles et permissions](#rôles-et-permissions)) —
> **cette exception disparaît avec la fermeture définitive du 1er janvier 2027**,
> qui s'applique sans exception à tout le monde, y compris aux administrateurs
> (voir ci-dessous).

---

## Fermeture du site

Le site traverse (ou traversera) trois états successifs :

1. **Normal** — jusqu'à la clôture des activités : toutes les routes ci-dessus
   sont accessibles à tous.
2. **Clôturé** — depuis la fermeture des activités du Bureau : tout utilisateur
   qui n'a pas le rôle `administrator` est redirigé vers `/cloture`. Seules les
   pages légales (`/legal/*`), `/auth` et `/profile` restent accessibles en plus
   de `/cloture`. Logique portée par `src/App.tsx` (vérification `hasRole("administrator")`
   au niveau du routeur React).
3. **Fermeture définitive** — à partir du **1er janvier 2027, 00h01 (Europe/Paris)** :
   `middleware.ts`, à la racine du projet, intercepte **absolument toutes** les
   requêtes Vercel (Routing Middleware), avant même que l'application React ne
   s'exécute, et renvoie un vrai statut **HTTP 404** avec une page minimale,
   sans aucune ressource externe (pas de favicon, pas de logo, pas de police
   distante). **Aucun rôle ne peut contourner cette étape** : le contrôle a lieu
   au niveau de la requête HTTP, avant toute authentification.

Le seuil est un timestamp UTC absolu (`2026-12-31T23:01:00Z`, soit 00h01 heure
de Paris le 1er janvier 2027 — la France étant en heure d'hiver UTC+1 en
janvier), comparé à `Date.now()` à chaque requête : pas de dépendance à une
tâche cron, donc pas de risque de fermeture manquée si le serveur redémarre ou
si l'app est redéployée entre-temps.

**Simuler la fermeture définitive en local**, sans attendre la date, ni
affecter la production (la variable n'existe nulle part en production et est
en plus restreinte à `localhost`) :

```bash
SIMULATE_CLOSURE_LOCAL=1 npx vercel dev
```

---

## Stack technique

| Domaine | Technologie |
|---------|-------------|
| Framework | **React 18** + **TypeScript**, bundler **Vite 7** |
| Routage | `react-router-dom` v7 (`BrowserRouter`) |
| UI | **Tailwind CSS 3** + **shadcn/ui** (primitives **Radix UI**), icônes `lucide-react` |
| État serveur | `@tanstack/react-query` (installé, migration des listes admin en cours) |
| Graphiques | `recharts` |
| Backend | **Supabase** — PostgreSQL, Auth, Row Level Security, Realtime, Storage, Edge Functions (Deno) |
| Notifications | `sonner` (toasts) |
| QR codes | `qr-code-styling` — QR codes stylisés avec logo BDL circulaire |
| PDF | `jspdf` (certificats), Google Docs viewer (aperçu documents) |
| Visioconférence | `livekit-client` / `@livekit/components-react` |
| Sécurité | `dompurify` pour tout HTML injecté (`src/lib/sanitize.ts`) |
| Analytics | `@vercel/analytics` |
| Hébergement | **Vercel** — fermeture définitive gérée via `middleware.ts` (Routing Middleware) |

Le build Vite sépare React et Radix UI dans des chunks `vendor-*` dédiés
(`vite.config.ts`, `build.rollupOptions.output.manualChunks`) pour un meilleur
cache navigateur entre deux déploiements.

---

## Démarrage

Prérequis : **Node ≥ 18**.

```bash
npm install
npm run dev       # http://localhost:5173
```

Autres commandes :

```bash
npm run build     # génère le sitemap puis build de production dans dist/
npm run preview   # sert le build de production localement
```

---

## Configuration

### Variables d'environnement (`.env` à la racine)

```
VITE_SUPABASE_URL="https://<projet>.supabase.co"
VITE_SUPABASE_PUBLISHABLE_KEY="<clé anon publique>"
VITE_SUPABASE_PROJECT_ID="<ref projet>"
```

> ⚠️ `src/integrations/supabase/client.ts` contient actuellement l'URL et la clé
> `anon` en dur (clé publique, non sensible). À terme, faire lire les `VITE_*`.

Variable supplémentaire, **locale uniquement**, pour prévisualiser la fermeture
définitive sans attendre 2027 (voir [Fermeture du site](#fermeture-du-site)) :

```
SIMULATE_CLOSURE_LOCAL=1
```

### Configuration Supabase — Authentification

Pour que la réinitialisation de mot de passe fonctionne sur **tous** les
environnements, dans *Authentication → URL Configuration* :

1. **Site URL** = `https://bdl-saintandre.fr`
2. **Redirect URLs** : `https://bdl-saintandre.fr/reset-password`,
   `https://*.vercel.app/reset-password`, `http://localhost:5173/reset-password`
3. **Email template « Reset Password »** : lien vers
   `{{ .SiteURL }}/reset-password?token_hash={{ .TokenHash }}&type=recovery`

---

## Structure du projet

```
middleware.ts                  Fermeture définitive (Routing Middleware Vercel) — voir plus haut
src/
├── pages/                     Pages (une par route)
│   ├── developers/             Équipe technique (hub + profil)
│   ├── jobdl/                  Journal Officiel (liste + article :nor)
│   ├── legals/                 Mentions légales, CGU, confidentialité
│   ├── profile/                Profil utilisateur + suivi des actions
│   └── Cloture.tsx             Page affichée pendant la clôture des activités
├── components/
│   ├── admin/                 35+ composants de la console d'administration
│   ├── ui/                    Composants shadcn/ui
│   ├── legal/                 Layout des pages légales
│   ├── conference/             Visioconférence LiveKit
│   ├── BdlQRCode.tsx              QR code stylisé avec logo BDL (utilisé JO + certificats)
│   ├── Navigation.tsx  Footer.tsx  GlobalBanner.tsx
│   ├── MaintenanceOverlay.tsx  RichTextEditor.tsx  ErrorBoundary.tsx
│   └── ScrollToTop.tsx  ProfilePhotoUpload.tsx
├── hooks/
│   ├── useAuth.tsx             Authentification Supabase
│   ├── useBdlLogo.ts           Logo BDL (variantes saisonnières)
│   ├── useSEO.ts              Meta tags dynamiques (title, og:*, twitter:*, canonical)
│   ├── use-mobile.tsx
│   └── use-toast.ts
├── themes/                    Thèmes saisonniers (EventThemeProvider, catalogue, effets)
├── data/                      developers.ts (équipe technique, parcours, statut)
├── lib/                       utils.ts (cn), sanitize.ts (DOMPurify), roles.ts
├── integrations/supabase/     client.ts + types générés
└── App.tsx                    Déclaration des routes
public/
├── robots.txt                 Indexation : exclut /admin, /profile, /support…
└── sitemap.xml                Sitemap statique pour Google
supabase/
├── migrations/                Migrations SQL
└── functions/admin-users/     Edge Function (création / bannissement de comptes)
scripts/
└── generate-sitemap.ts        Sitemap généré au build (prebuild)
```

---

## Rôles et permissions

L'autorisation repose **entièrement sur les Row Level Security policies de
Supabase**. Les contrôles côté React (`src/pages/Admin.tsx`, `useAuth`) ne font
que masquer l'interface — ils ne protègent pas les données.

Les rôles sont stockés dans la table `user_roles` (séparée de `profiles`), et
comparés via `src/lib/roles.ts` (`ROLE_KEYS`, `rolePrecedence`, `getPrimaryRole`).
`administrator` est le rôle de plus haute précédence — c'est le seul à
continuer d'accéder au site complet pendant la phase de clôture des activités
(voir [Fermeture du site](#fermeture-du-site)) ; aucun rôle n'y échappe après
la fermeture définitive du 1er janvier 2027.

---

## Base de données

⚠️ **Le schéma vit dans le dashboard Supabase et n'est pas entièrement reflété
dans `supabase/migrations/`.** Pour resynchroniser :

```bash
npx supabase login
npx supabase link --project-ref <ref>
npx supabase db pull
npx supabase gen types typescript --project-id <ref> > src/integrations/supabase/types.ts
```

Principales tables : `profiles`, `user_roles`, `bdl_members`,
`bdl_member_profiles`, `bdl_years`, `bdl_historical_members`, `bdl_actions`,
`bdl_meetings`, `bdl_meeting_attendance`, `bdl_member_notes`, `news`, `events`,
`calendar_events`, `documents`, `official_journal`, `scrutins`, `scrutin_votes`,
`surveys` / `survey_questions` / `survey_options` / `survey_responses`,
`support_tickets` / `support_messages`, `conferences`, `bdl_certificates`,
`president_message`, `establishment_info`, `contact_info`, `bdl_content`,
`site_content`, `global_banners`, `maintenance_mode`, `audience_requests`,
`class_forums` / `forum_messages`.

---

## SEO

Le SEO est géré à trois niveaux :

1. **`public/robots.txt`** — autorise l'indexation des pages publiques et bloque
   `/admin`, `/profile`, `/support`, `/scrutin`, `/sondage`,
   `/conference`, `/confirm`, `/reset-password`.

2. **`public/sitemap.xml`** — sitemap statique listé dans `robots.txt`, contenant
   toutes les URLs publiques avec priorité et fréquence de changement. Régénéré
   automatiquement à chaque `npm run build` via `scripts/generate-sitemap.ts`.

3. **`src/hooks/useSEO.ts`** — hook React injecté dans chaque page publique.
   Il positionne dynamiquement :
   - `<title>` du document
   - `<meta name="description">`
   - `<meta property="og:title">`, `og:description`, `og:url`, `og:image`
   - `<meta name="twitter:title">`, `twitter:description`, `twitter:image`
   - `<link rel="canonical">` avec l'URL canonique (`https://bdl-saintandre.fr/...`)

   **Usage :**
   ```tsx
   useSEO({
     title: "Actualités – Bureau des Lycéens",
     description: "Toutes les actualités du BDL.",
     url: "/actualites",         // optionnel — ajoute canonical + og:url
     image: "https://...",       // optionnel — og:image + twitter:image
   });
   ```

---

## Dark mode

Le dark mode suit la préférence système par défaut (`prefers-color-scheme`) et
peut être basculé manuellement via le bouton dans le pied de page. Le choix est
persisté dans `localStorage` (clé `theme`).

- **Hook `useDarkMode`** — gère l'état et ajoute/retire la classe `dark` sur
  `<html>`.
- **Script anti-flash** dans `index.html` — applique la classe `dark` avant le
  premier rendu React pour éviter le flash blanc au chargement.
- **`tailwind.config.ts`** — `darkMode: ["class"]` (activation par classe CSS).

---

## Déploiement

Vercel est connecté au dépôt GitHub :

- push sur **`main`** → déploiement **production** (`bdl-saintandre.fr`)
- push sur toute autre branche ou Pull Request → **déploiement Preview** avec URL
  dédiée

`vercel.json` réécrit toutes les routes vers l'app (SPA) et pose les en-têtes
de sécurité (CSP, X-Frame-Options…). `middleware.ts`, lui, s'exécute **avant**
ces règles — voir [Fermeture du site](#fermeture-du-site).

---

## Scripts

| Commande | Effet |
|----------|-------|
| `npm run dev` | Serveur de développement Vite |
| `npm run build` | `prebuild` (sitemap) + build Vite → `dist/` |
| `npm run preview` | Prévisualise le build |
