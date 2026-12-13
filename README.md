# CommeaDeck

Une télécommande OBS façon Stream Deck pour iPhone, sous forme de PWA.

- Changement de scène
- Démarrer ou arrêter le stream et l'enregistrement, avec minuteur
- Couper ou rétablir le son des sources audio
- Studio mode : choisir la scène en Preview, puis lancer la transition

## Prérequis

- **OBS 28 ou plus récent** : le serveur WebSocket v5 est intégré.
- **Node.js 20 ou plus récent**, installé sur le PC qui fait tourner OBS ([nodejs.org](https://nodejs.org)).
- **L'iPhone et le PC sur le même réseau** (même box ou Wi-Fi).

## Installation (une seule fois)

### Étape 1 : récupérer le projet sur le PC

```powershell
git clone https://github.com/alexcommeau/commeadeck.git
cd commeadeck
npm install
```

### Étape 2 : activer le serveur WebSocket dans OBS

1. Dans OBS, ouvre le menu **Outils → Paramètres du serveur WebSocket**.
2. Coche **Activer le serveur WebSocket**.
3. Laisse le port sur **4455**.
4. Laisse **Activer l'authentification** coché.
5. Clique sur **Afficher les informations de connexion** et copie le **mot de passe du serveur**.
6. Clique sur **OK**.

### Étape 3 : lancer CommeaDeck sur le PC

```powershell
npm start
```

Le serveur compile l'app, puis affiche ses adresses :

```
CommeaDeck prêt — OBS relayé depuis ws://127.0.0.1:4455
  Local :   http://localhost:3455
  Réseau :  http://192.168.1.183:3455
```

Note l'adresse **Réseau** qui commence par `192.168.` : c'est celle de ton PC sur le réseau local.

### Étape 4 : autoriser CommeaDeck dans le pare-feu Windows

Au premier lancement, Windows peut afficher une fenêtre « Pare-feu Windows Defender ». Coche **Réseaux privés**, puis clique sur **Autoriser**.

Si la fenêtre n'apparaît pas et que l'iPhone n'arrive pas à charger la page, ouvre un PowerShell **en administrateur** et lance :

```powershell
New-NetFirewallRule -DisplayName "CommeaDeck" -Direction Inbound -Protocol TCP -LocalPort 3455 -Action Allow -Profile Private
```

Vérifie aussi que ta connexion Wi-Fi ou Ethernet est en profil **Privé** dans Windows : Paramètres → Réseau et Internet → ta connexion → Type de profil réseau.

### Étape 5 : installer l'app sur l'iPhone

1. Ouvre **Safari** sur l'iPhone (pas Chrome : seul Safari peut ajouter une app à l'écran d'accueil sur iOS).
2. Tape l'adresse **Réseau** notée à l'étape 3, par exemple `http://192.168.1.183:3455`.
3. Touche le bouton **Partager** (le carré avec une flèche vers le haut).
4. Choisis **Sur l'écran d'accueil**, puis **Ajouter**.
5. Ouvre **CommeaDeck** depuis l'icône : l'app s'affiche en plein écran, sans la barre de Safari.
6. Colle le mot de passe OBS copié à l'étape 2, puis touche **Se connecter**. Le mot de passe est mémorisé : tu n'auras plus à le saisir.

## Utilisation (à chaque live)

1. Lance **OBS**.
2. Dans le dossier `commeadeck`, lance `npm start`.
3. Ouvre **CommeaDeck** sur l'iPhone : il se connecte tout seul.

Le point en haut à gauche indique l'état de la connexion : vert = connecté, orange = connexion en cours, rouge = OBS injoignable (l'app réessaie toute seule).

### Les boutons

| Bouton | Action |
|---|---|
| **Stream** | Démarre le stream. Il devient rouge « EN DIRECT » avec la durée. Un nouvel appui demande une confirmation avant d'arrêter. |
| **Rec** | Démarre ou arrête l'enregistrement, avec la durée. |
| **Studio** | Active ou désactive le Studio mode d'OBS. |
| **Scènes** | Un appui passe la scène à l'antenne (cadre rouge **PROGRAM**). En Studio mode, l'appui place la scène en **PREVIEW** (cadre vert) : le bouton vert **Transition** l'envoie ensuite à l'antenne. |
| **Audio** | Coupe ou rétablit le son d'une source. Une source coupée est encadrée en rouge 🔇. Comme dans le mélangeur d'OBS, seules les sources de la scène à l'antenne (y compris ses scènes imbriquées et ses groupes) et les périphériques audio globaux (Audio du bureau, Mic/Aux) sont affichés. La liste change avec la scène. |
| **Déconnecter** | Oublie le mot de passe et revient à l'écran de connexion. |

## Dépannage

- **La page ne charge pas sur l'iPhone.** Vérifie que l'iPhone est sur le même Wi-Fi que le PC (pas en 4G/5G), que `npm start` tourne toujours, et que le pare-feu autorise le port 3455 (étape 4).
- **« OBS injoignable »** : OBS n'est pas lancé, ou le serveur WebSocket n'est pas activé (étape 2).
- **« Mot de passe incorrect »** : recopie le mot de passe depuis OBS (étape 2, point 5).
- **L'adresse du PC a changé** (après un redémarrage de la box, par exemple) : relance `npm start`, note la nouvelle adresse Réseau, puis refais l'étape 5. Pour éviter ça, tu peux réserver une adresse IP fixe pour ton PC dans l'interface de ta box.
- **Une source audio n'apparaît pas** : elle n'est pas dans la scène à l'antenne. Sinon, ce n'est pas une source de capture audio : seuls les micros, le son du bureau et les captures audio d'application sont listés. Les sources vidéo avec du son, comme une source média, n'apparaissent pas.

## Fonctionnement

Une page servie en HTTPS ne peut pas ouvrir le WebSocket non chiffré d'OBS. Le petit serveur Node (`server/index.ts`) sert donc l'app en HTTP sur le réseau local. Il relaie aussi `/obs` vers `ws://127.0.0.1:4455`. Le port d'OBS n'a ainsi pas besoin d'être exposé sur le réseau.

Variables d'environnement :
- `PORT` : 3455 par défaut ;
- `OBS_URL` : `ws://127.0.0.1:4455` par défaut.

## Développement

```sh
npm run dev        # Vite sur :5173 (accessible depuis le réseau), proxy /obs inclus
npm run typecheck
npm run build
node scripts/gen-icons.mjs   # régénère les icônes
```
