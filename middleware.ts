// Pas de config.matcher : sans lui, le middleware Vercel s'exécute sur
// absolument toutes les requêtes (y compris fichiers statiques et /api/*).
// Runtime Node.js par défaut (pas "edge") : Date() se comporte normalement.

// 2027-01-01 00:01 Europe/Paris == 2026-12-31 23:01 UTC (CET = UTC+1, pas d'heure d'été en janvier).
const CLOSURE_TIMESTAMP_UTC = Date.parse("2026-12-31T23:01:00Z");

export default function middleware(request: Request) {
  const url = new URL(request.url);

  // Aperçu visuel : ?theme=block affiche le rendu de la page de fermeture
  // en 200, sans bloquer la requête ni aucune autre route du site.
  if (url.searchParams.get("theme") === "block") {
    return new Response(CLOSURE_PAGE, {
      status: 200,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }

  // Simulation strictement locale : variable jamais définie en production,
  // et restreinte à localhost/127.0.0.1 même si elle l'était par erreur.
  const localSimulation =
    process.env.SIMULATE_CLOSURE_LOCAL === "1" &&
    (url.hostname === "localhost" || url.hostname === "127.0.0.1");

  if (localSimulation || Date.now() >= CLOSURE_TIMESTAMP_UTC) {
    return new Response(CLOSURE_PAGE, {
      status: 404,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
}

// Page auto-suffisante : aucune requête externe (pas de favicon, pas de police,
// pas d'image) pour ne laisser subsister aucune identité du BDL.
const CLOSURE_PAGE = `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<title>Indisponible</title>
</head>
<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#ffffff;font-family:system-ui,sans-serif;">
<div style="border:1px solid #cccccc;border-radius:6px;padding:40px 48px;max-width:420px;display:flex;flex-direction:column;gap:16px;">
<p style="margin:0;font-size:12px;letter-spacing:3px;color:#999999;text-align:center;">NON DISPONIBLE</p>
<p style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:16px;color:#333333;text-align:justify;line-height:1.7;">Ce site n'est plus accessible. L'ensemble de ses services a été définitivement clôturé.</p>
</div>
</body>
</html>`;
