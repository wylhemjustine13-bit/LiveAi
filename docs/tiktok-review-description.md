# LiveAI — texte de préparation pour l’examen TikTok

**Statut : brouillon interne — ne pas soumettre avant intégration et test réels de Login Kit.**

## Texte proposé pour le champ « Informations requises pour la soumission »

LiveAI est une application web indépendante destinée à accompagner l’animation de diffusions en direct. L’intégration prévue de TikTok Login Kit permettra à un utilisateur de s’authentifier avec son compte TikTok après avoir été redirigé vers les pages officielles de TikTok et avoir donné son consentement. LiveAI demandera uniquement les autorisations nécessaires à la fonction de connexion de base, notamment l’accès au profil de base si ce périmètre est activé et approuvé. Le retour d’autorisation sera traité côté serveur, avec vérification du paramètre state. Le Client Secret et les jetons ne seront jamais exposés dans le navigateur. L’utilisateur pourra retirer l’autorisation selon les mécanismes prévus par TikTok. Cette connexion sert à identifier et authentifier l’utilisateur ; elle ne prétend pas donner accès aux commentaires, cadeaux ou autres événements LIVE. Ces événements nécessitent des accès distincts et ne seront présentés comme disponibles que si leur intégration est autorisée et fonctionnelle.

## À faire avant soumission

- Intégrer réellement le flux OAuth Login Kit Web côté serveur.
- Configurer une URI HTTPS statique qui correspond exactement à la route de callback implémentée.
- Vérifier le paramètre state et échanger le code côté serveur.
- Stocker les secrets uniquement dans les variables d’environnement côté serveur.
- Tester la connexion de bout en bout dans le Sandbox avec un compte cible autorisé.
- Enregistrer une vidéo réelle montrant le site LiveAI, le clic de connexion, la page de consentement TikTok et le retour réussi vers LiveAI.
- Compléter les coordonnées de contact dans les pages légales.
- Vérifier que les URL Conditions et Confidentialité sont publiquement accessibles et vérifier leur propriété dans Production si TikTok le demande.

**Important :** le texte ci-dessus décrit l’intégration envisagée. Le code actuel de LiveAI n’intègre pas encore TikTok Login Kit. Ne pas déclarer à TikTok que le flux est opérationnel tant qu’il n’a pas été développé et testé.