# Tester la PWA sur un téléphone

Un téléphone n'installe une PWA que si elle est servie en **HTTPS**. En attendant le serveur
(phase 9), on peut servir l'app depuis le PC de développement grâce à **Tailscale**, qui crée un
réseau privé entre tes appareils et fournit un certificat HTTPS.

Personne d'autre que les appareils de ton compte Tailscale ne peut ouvrir l'adresse.

## 1. Installer Tailscale (une seule fois)

1. Sur le PC : télécharger Tailscale sur <https://tailscale.com/download>, l'installer et se
   connecter.
2. Sur le téléphone : installer l'app **Tailscale** (App Store / Play Store) et se connecter avec
   **le même compte**, puis activer le VPN dans l'app.
3. Dans la console d'administration Tailscale (<https://login.tailscale.com/admin/dns>) :
   - activer **MagicDNS** ;
   - activer **HTTPS Certificates**.
4. Récupérer le nom du PC dans le réseau Tailscale :

   ```sh
   tailscale status
   ```

   Le nom complet ressemble à `pc-fixe.tail1234.ts.net` (il est aussi affiché sur la page DNS de
   la console).

## 2. Configurer et lancer l'app

Dans le fichier `.env` du projet (copie de `.env.example`), ajouter :

```sh
PORT=3000
ORIGIN=https://pc-fixe.tail1234.ts.net   # remplacer par le nom de ton PC
```

> `ORIGIN` indique à SvelteKit l'adresse publique de l'app. Sans elle, il croit être en
> `http://localhost:3000` et refuse les formulaires (dont la connexion) venant de l'adresse
> HTTPS, par sécurité.

Puis :

```sh
npm run build          # version de production : le service worker n'est complet qu'en build
npm run user:create    # si aucun compte n'existe encore
npm start              # lance le serveur sur le port 3000
```

Dans un **second terminal** :

```sh
tailscale serve --bg 3000
```

Tailscale affiche l'adresse HTTPS (`https://pc-fixe.tail1234.ts.net`). La première fois, il peut
demander d'autoriser la fonction « Serve » via un lien.

## 3. Installer l'app sur le téléphone

Tailscale doit être actif sur le téléphone. Ouvrir l'adresse HTTPS, se connecter, puis :

- **Android (Chrome)** : menu ⋮ → **Installer l'application** (ou « Ajouter à l'écran
  d'accueil »).
- **iPhone (Safari)** : bouton Partager → **Sur l'écran d'accueil**. Sur iPhone, il faut passer
  par Safari.

L'icône apparaît sur l'écran d'accueil ; l'app s'ouvre en plein écran, sans barre d'adresse.
Pour voir la page hors ligne : couper le Wi-Fi et les données, puis rouvrir l'app.

## 4. Arrêter

- `Ctrl + C` dans le terminal de `npm start` ;
- `tailscale serve reset` pour ne plus exposer le port 3000.

L'app installée reste sur le téléphone : elle refonctionnera dès que le serveur sera relancé.
Après une modification du code : `npm run build` puis `npm start` à nouveau ; le téléphone prend
la nouvelle version à la réouverture suivante (parfois la deuxième).
