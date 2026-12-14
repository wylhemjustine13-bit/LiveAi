# Gema Live Studio

Application de bureau Electron + Vite : Gema est un robot animateur de live, piloté par Gemma 4 en local.

## Fonctions intégrées
- **Jeu de devinettes piloté par Gemma** : Gemma choisit un mot secret, génère un indice sans révéler la réponse et lance la manche. Gema détecte les bonnes réponses dans le flux de commentaires.
- **Animation du live** : bouton pour demander à Gemma une intervention spontanée, une relance du chat ou une blague.
- **Mode animateur automatique** : option pour relancer le live lorsque le chat reste calme.
- **Voix de Gema** : synthèse vocale française du texte produit par Gemma, avec réglage de vitesse et test vocal. La voix disponible dépend de Windows.
- **Actions & règles** : réactions personnalisables aux abonnements, cadeaux et bonnes réponses.
- **Visuel du live** : aperçu du jeu, du chat et des réactions.

## Gemma 4 en local

Configuration par défaut :
- API : `http://127.0.0.1:8080/v1/chat/completions`
- Modèle : `gemma-4`

Démarre llama.cpp avec ton fichier GGUF (adapte le chemin) :

```cmd
llama-server.exe -m "CHEMIN\\VERS\\gemma-4-E2B-it-Q3_K_M.gguf" --alias gemma-4 --host 127.0.0.1 --port 8080 -c 4096
```

Le binaire llama.cpp doit prendre en charge Gemma 4. Le fichier GGUF reste sur ton ordinateur et n'est pas ajouté à GitHub.

## Installer et lancer dans CMD

```cmd
npm install
npm run dev
```

## Limites à connaître
- Les commentaires, abonnements et cadeaux sont encore simulés : le connecteur des vrais événements TikTok n'est pas encore installé.
- L'overlay est une prévisualisation : l'export OBS n'est pas encore activé.
- La voix est une synthèse vocale locale fournie par le navigateur Electron/Windows, pas une voix générée par un service cloud.
- Gemma 4 doit être lancée séparément dans llama.cpp.
