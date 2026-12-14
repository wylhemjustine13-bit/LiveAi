# Gema Live Studio

Application de bureau Electron + Vite pour faire de Gema un animateur IA de live.

## Espaces
- **Commentaires** : flux de démonstration, détection du mot secret et réponses de Gemma.
- **Actions & règles** : réactions personnalisées aux abonnements, cadeaux et bonnes réponses.
- **Visuel du live** : aperçu du mini-chat, du jeu de devinettes et de Gema.
- **Gemma 4 & réglages** : connexion au serveur local, test et activation des réponses automatiques.

## Gemma 4 en local

La configuration par défaut cible Gemma 4 E2B-it avec llama.cpp :
- API : `http://127.0.0.1:8080/v1/chat/completions`
- Nom du modèle côté serveur : `gemma-4`

Démarre un serveur llama.cpp avec ton fichier GGUF (commande à adapter au chemin local) :

```cmd
llama-server.exe -m "CHEMIN\\VERS\\gemma-4-E2B-it-Q3_K_M.gguf" --alias gemma-4 --host 127.0.0.1 --port 8080 -c 4096
```

Le serveur doit utiliser une version de llama.cpp qui prend en charge l’architecture Gemma 4. Garde sa fenêtre ouverte pendant l’utilisation de Gema Live Studio. Le modèle GGUF reste sur ton ordinateur et n’est pas envoyé sur GitHub.

La documentation Gemma décrit le serveur llama.cpp et son API compatible OpenAI : https://ai.google.dev/gemma/docs/deploy/llamacpp (ou la documentation officielle Gemma correspondante).

## Installation et lancement (CMD)

```cmd
npm install
npm run dev
```

## Limites actuelles
- Les commentaires, abonnements et cadeaux sont encore simulés : aucun connecteur TikTok réel n’est branché.
- L’overlay est une prévisualisation : l’export OBS n’est pas encore activé.
- Gemma 4 est appelé via un serveur local séparé ; ce dépôt ne contient pas les poids du modèle.
- Les réponses automatiques sont limitées par un délai anti-spam. Elles nécessitent que le serveur local soit démarré.
