# Gema Live Studio

Prototype desktop (Electron + Vite) pour animer un live avec Gema.

## Fonctionnalités actuelles
- Trois espaces : commentaires, actions/règles et visuel du live.
- Simulateur de commentaires, abonnements et cadeaux.
- Jeu de devinettes avec mot secret et détection de la bonne réponse.
- Réactions et sons simples de Gema.
- Configuration d'un modèle local via une API compatible OpenAI.
- Fenêtre desktop Electron.

## Prérequis
- Node.js 20 ou plus récent
- npm

## Installation et lancement
```bash
npm install
npm run dev
```

Pour compiler l'interface web :
```bash
npm run build
```

## Connexion à Gema
Dans Configuration, renseigne l'URL de ton serveur local compatible OpenAI, par exemple :
`http://127.0.0.1:1234/v1/chat/completions`

Le modèle doit être lancé séparément et exposer une API de chat compatible. Le nom de modèle dépend de ton serveur.

## Important : état du prototype
Les événements TikTok sont simulés dans cette première version. Le connecteur officiel/compatible pour les vrais commentaires, abonnements et cadeaux, ainsi que l'export overlay OBS, restent à intégrer. L'application indique explicitement le mode simulation pour éviter toute confusion.
