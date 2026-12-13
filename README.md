# CommeaDeck

Une télécommande OBS façon Stream Deck pour iPhone, sous forme de PWA.

- Changement de scène
- Démarrer ou arrêter le stream et l'enregistrement, avec minuteur
- Couper ou rétablir le son des sources audio
- Studio mode : choisir la scène en Preview, puis lancer la transition

## Prérequis

- OBS 28 ou plus récent : le serveur WebSocket v5 est intégré.
- Node.js 20 ou plus récent, sur le PC qui fait tourner OBS.
- L'iPhone et le PC doivent être sur le même réseau Wi-Fi.

## Mise en route

1. Dans OBS, ouvre **Outils → Paramètres du serveur WebSocket**. Coche **Activer le serveur WebSocket** (port 4455), puis récupère le mot de passe avec « Afficher les informations de connexion ».
2. Sur le PC :
   ```sh
   npm install
   npm start
   ```
   Le serveur affiche les URL du réseau local, par exemple `http://192.168.1.183:3000`.
3. Sur l'iPhone, ouvre cette URL dans Safari. Touche **Partager → Sur l'écran d'accueil**, puis lance CommeaDeck depuis l'icône.
4. Saisis le mot de passe OBS. Il est mémorisé sur le téléphone.

Si l'iPhone ne joint pas le PC, autorise Node.js (port 3000) dans le pare-feu Windows, pour les réseaux privés.

## Fonctionnement

Une page servie en HTTPS ne peut pas ouvrir le WebSocket non chiffré d'OBS. Le petit serveur Node (`server/index.ts`) sert donc l'app en HTTP sur le réseau local. Il relaie aussi `/obs` vers `ws://127.0.0.1:4455`. Le port d'OBS n'a ainsi pas besoin d'être exposé sur le réseau.

Variables d'environnement :
- `PORT` : 3000 par défaut ;
- `OBS_URL` : `ws://127.0.0.1:4455` par défaut.

## Développement

```sh
npm run dev        # Vite sur :5173 (accessible depuis le réseau), proxy /obs inclus
npm run typecheck
npm run build
node scripts/gen-icons.mjs   # régénère les icônes
```
