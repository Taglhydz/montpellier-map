# Déployer Montpellier Map sur le serveur

L'app tourne dans un conteneur Docker sur le serveur Ubuntu. Elle n'est **pas exposée sur
Internet** : seuls les appareils du réseau privé Tailscale y accèdent, en HTTPS.

```
Téléphone ──(Tailscale, HTTPS)──▶ tailscale serve ──▶ 127.0.0.1:3000 ──▶ conteneur « app »
                                                                          └─ ./data (base + photos)
```

## 1. Prérequis sur le serveur (une seule fois)

- **Docker** avec le plugin Compose : <https://docs.docker.com/engine/install/ubuntu/>. Vérifier :
  `docker compose version`.
- **Tailscale**, connecté au même compte que les téléphones :

  ```sh
  curl -fsSL https://tailscale.com/install.sh | sh
  sudo tailscale up
  ```

- Dans la console Tailscale (<https://login.tailscale.com/admin/dns>) : **MagicDNS** et
  **HTTPS Certificates** activés (déjà fait pour le test depuis le PC).

## 2. Installer l'app

```sh
sudo mkdir -p /opt/montpellier-map && sudo chown "$USER" /opt/montpellier-map
git clone https://github.com/Tolhaz/montpellier-map.git /opt/montpellier-map
cd /opt/montpellier-map

# Dossier des données : le conteneur tourne avec l'utilisateur « node » (uid 1000).
mkdir -p data && sudo chown 1000:1000 data
```

Créer le fichier `.env` (il n'est jamais commité) :

```sh
cat > .env <<'EOF'
# Adresse HTTPS donnée par Tailscale (voir étape 4), sans / final
ORIGIN=https://NOM-DU-SERVEUR.TON-RESEAU.ts.net
EOF
```

Les autres réglages (`PORT`, `DATABASE_PATH`, `UPLOAD_DIR`, `BODY_SIZE_LIMIT`) ont déjà la bonne
valeur dans l'image Docker.

## 3. Démarrer

```sh
docker compose pull          # récupère l'image publiée par GitHub (phase 10)
docker compose up -d
docker compose ps            # « healthy » au bout de quelques secondes
```

Tant que l'image n'est pas publiée sur GitHub, la construire sur place :
`docker compose up -d --build`.

La base est créée et les migrations appliquées au démarrage. Créer les deux comptes :

```sh
docker compose exec app npm run user:create
```

## 4. HTTPS avec Tailscale

```sh
sudo tailscale serve --bg 3000
tailscale serve status       # affiche l'adresse https://…ts.net
```

Mettre cette adresse dans `ORIGIN` (`.env`), puis `docker compose up -d` pour la prendre en
compte. `tailscale serve --bg` est mémorisé : il revient tout seul après un redémarrage.

## 5. Donner l'accès à la deuxième personne

Deux possibilités dans la console Tailscale (<https://login.tailscale.com/admin/machines>) :

- **Partager la machine** (recommandé) : menu ⋯ du serveur → **Share…** → envoyer le lien.
  La personne utilise son propre compte Tailscale et ne voit **que** ce serveur.
- Ou l'**inviter dans le réseau** (Users → Invite) : elle voit alors toutes tes machines.

Elle installe l'app Tailscale sur son téléphone, ouvre l'adresse HTTPS, se connecte avec le
compte créé à l'étape 3, puis installe la PWA (voir `docs/tester-sur-telephone.md`, étape 3).

## 6. Sauvegardes

[`deploy/backup.sh`](../deploy/backup.sh) crée chaque jour une archive
`data/backups/montpellier-map-<date>.tar.gz` (copie cohérente de la base + photos) et supprime
celles de plus de 30 jours.

```sh
chmod +x deploy/backup.sh
./deploy/backup.sh                     # test à la main
crontab -e                             # puis ajouter :
15 3 * * * /opt/montpellier-map/deploy/backup.sh >> /opt/montpellier-map/data/backups/backup.log 2>&1
```

Les archives restent sur le disque du serveur : pour survivre à une panne de disque, les copier
aussi ailleurs (autre disque, NAS, ou un service comme `rclone` vers un stockage en ligne).

### Restaurer une sauvegarde

```sh
docker compose down
mkdir -p /tmp/restore && tar -xzf data/backups/montpellier-map-<date>.tar.gz -C /tmp/restore
sudo cp /tmp/restore/backups/db-<date>.db data/montpellier-map.db
sudo rm -f data/montpellier-map.db-wal data/montpellier-map.db-shm
sudo rsync -a --delete /tmp/restore/uploads/ data/uploads/
sudo chown -R 1000:1000 data
docker compose up -d
```

## 7. Mises à jour automatiques

À chaque push sur `main`, GitHub Actions teste le code puis publie une nouvelle image sur
`ghcr.io/tolhaz/montpellier-map`. Sur le serveur, [`deploy/update.sh`](../deploy/update.sh),
lancé par cron, récupère l'image et ne redémarre le conteneur que si elle a changé :

```sh
crontab -e                             # puis ajouter :
*/10 * * * * /opt/montpellier-map/deploy/update.sh >> /opt/montpellier-map/data/update.log 2>&1
```

> **Une seule fois, sur GitHub** : une image publiée sur GHCR est privée par défaut. Pour que le
> serveur puisse la télécharger sans mot de passe : profil GitHub → **Packages** →
> `montpellier-map` → **Package settings** → **Change visibility** → **Public** (le code est
> déjà public, l'image ne contient aucune donnée).

> Pourquoi pas Watchtower ? Le projet a été archivé (plus maintenu) fin 2025, et il demande
> l'accès au socket Docker, qui équivaut à un accès root au serveur. Un script et une ligne de
> cron font la même chose ici.

Pour mettre à jour aussi le `docker-compose.yml` et les scripts : `git pull` dans
`/opt/montpellier-map`.

## Dépannage

| Symptôme                                      | Piste                                                                               |
| --------------------------------------------- | ----------------------------------------------------------------------------------- |
| `docker compose ps` n'indique pas « healthy » | `docker compose logs app`                                                           |
| La connexion échoue avec une erreur 403       | `ORIGIN` ne correspond pas exactement à l'adresse HTTPS utilisée                    |
| L'envoi de photos échoue                      | Espace disque (`df -h`) ; droits du dossier `data` (`sudo chown -R 1000:1000 data`) |
| `EACCES` dans les logs                        | Même chose : le dossier `data` doit appartenir à l'uid 1000                         |
