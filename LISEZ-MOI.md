# La Ludothèque Arc-en-ciel — mise en ligne sur GitHub Pages

Lot 1 : **Tranche-Fruits**, **Croque-Corde** (16 niveaux) et **Glou-Glou** (15 niveaux).

## 1. Créer le dépôt
1. Connecte-toi sur https://github.com (ou crée un compte gratuit).
2. En haut à droite : **+** → **New repository**.
3. Nom du dépôt : `ludotheque` · Visibilité : **Public** · clique sur **Create repository**.

## 2. Déposer les fichiers
1. Décompresse le fichier zip sur ton ordinateur.
2. Sur la page du dépôt, clique sur le lien **uploading an existing file**.
3. Ouvre le dossier décompressé, sélectionne **tout son contenu** (index.html, sw.js, manifest.webmanifest, les dossiers css, js et icons…) et glisse-le dans la page.
   ⚠️ Il faut glisser le *contenu* du dossier, pas le dossier lui-même : `index.html` doit se trouver à la racine du dépôt.
4. En bas, clique sur **Commit changes**.

## 3. Activer le site
1. Dans le dépôt : **Settings** → **Pages** (menu de gauche).
2. Source : **Deploy from a branch** · Branche : **main** · Dossier : **/ (root)** → **Save**.
3. Patiente 1 à 2 minutes, puis recharge la page : l'adresse apparaît en haut, du type
   `https://TON-PSEUDO.github.io/ludotheque/`

## 4. Installer sur le téléphone (jeu hors connexion)
Ouvre l'adresse une première fois **avec une connexion**, puis :
- **Android (Chrome)** : menu ⋮ → **Installer l'application** (ou **Ajouter à l'écran d'accueil**).
- **iPhone (Safari)** : bouton Partager → **Sur l'écran d'accueil**.

Lance ensuite toujours la ludothèque depuis cette icône : elle s'ouvre en plein écran et fonctionne sans réseau.

## 5. Sauvegarde
- La progression est enregistrée automatiquement sur le téléphone.
- ⚠️ Sur iPhone, l'icône de l'écran d'accueil et Safari ne partagent pas la même sauvegarde : joue toujours depuis l'icône.
- ⚙️ **Réglages** → **Exporter la sauvegarde** crée un fichier `.json` (copie de secours, ou transfert vers l'autre téléphone avec **Importer une sauvegarde**).

## 6. Mettre à jour (lots suivants)
Remplace les fichiers sur GitHub (**Add file** → **Upload files**), puis vérifie que la ligne `var VERSION = 'ludotheque-v…'` de `sw.js` a bien changé : c'est ce qui force les téléphones à télécharger la nouvelle version. La progression déjà enregistrée est conservée.
