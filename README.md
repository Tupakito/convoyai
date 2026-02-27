# ConvoyAI v4 — Architecture Vite

## Structure

```
convoyai-v4/
├── src/
│   ├── index.html          ← Shell HTML (856 lignes vs 5000 avant)
│   ├── modules/
│   │   ├── app.js          ← Point d'entrée, orchestration, window.* exports
│   │   ├── db.js           ← localStorage DB + état global APP
│   │   ├── nav.js          ← Routing entre écrans (goTo)
│   │   ├── onboarding.js   ← Walkthrough 5 étapes
│   │   ├── record.js       ← Speech Recognition + waveform
│   │   ├── ai.js           ← Analyse IA + rendu rapport + retours
│   │   ├── pdf.js          ← Export PDF + partage
│   │   ├── photos.js       ← Upload photos justificatives
│   │   ├── history.js      ← Missions, stats, historique
│   │   ├── profile.js      ← Profil, CSV, reset
│   │   └── ui.js           ← Toast, modals, overlay processing
│   └── styles/
│       ├── base.css        ← Variables, reset, shell, nav (382 lignes)
│       ├── onboarding.css  ← Walkthrough (914 lignes)
│       ├── home.css        ← Écran accueil (475 lignes)
│       ├── record.css      ← Enregistrement (341 lignes)
│       ├── report.css      ← Rapport (502 lignes)
│       ├── history-profile.css
│       └── overlays.css    ← Modals, toast, processing
├── public/
│   ├── manifest.json
│   └── icons/             ← icon-192.png, icon-512.png
├── server.js              ← Node.js proxy (API Anthropic + prod)
├── vite.config.js
└── package.json
```

## Installation

```bash
npm install
```

## Variables d'environnement

Créer un fichier `.env` :
```
ANTHROPIC_API_KEY=sk-ant-...
```

## Développement

```bash
npm run dev
# → Vite HMR sur http://localhost:3000
# → API proxy vers http://localhost:3001
```

Dans un second terminal :
```bash
node server.js
# → API Anthropic sur http://localhost:3001
```

## Production

```bash
npm run build
# → génère dist/

npm start
# → sert dist/ + API sur http://localhost:3001
```

## Avantages vs monofichier

| Avant                  | Après                    |
|------------------------|--------------------------|
| 1 fichier, 5000 lignes | 14 fichiers, ~200 lignes chacun |
| 0 HMR (rechargement complet) | HMR par module |
| CSS non optimisé       | CSS minifié + purged     |
| Pas de cache granulaire | Chunks JS cachés séparément |
| Pas de PWA auto        | Service Worker généré par Vite |
| Debug difficile        | Chaque bug → 1 fichier cible |
