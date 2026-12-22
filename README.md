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

# Mise à jour : lot 2 de la Ludothèque Arc-en-ciel

Ce zip ne contient que les fichiers **nouveaux ou modifiés** :

| Fichier | Statut |
|---|---|
| `index.html` | modifié (nouveau décor, 3 nouveaux jeux) |
| `sw.js` | modifié (version `ludotheque-v2`) |
| `js/app.js` | modifié (personnages qui font coucou) |
| `css/decor.css` | nouveau |
| `js/games/cuisine-folle.js` | nouveau |
| `js/games/traverse-tout.js` | nouveau |
| `js/games/village-pastel.js` | nouveau |
| `icons/` (4 images) | modifiés (nouvelle icône) |

Les autres fichiers déjà en ligne (`core.js`, `style.css`, jeux du lot 1, `manifest.webmanifest`) restent en place : ne les supprime pas.

## 1. Déposer les fichiers sur GitHub
1. Décompresse le zip sur ton ordinateur.
2. Ouvre ton dépôt `ludotheque` sur github.com, puis **Add file** → **Upload files**.
3. Ouvre le dossier décompressé, sélectionne **tout son contenu** (`index.html`, `sw.js`, les dossiers `css`, `js` et `icons`) et glisse-le dans la page.
   GitHub remplace automatiquement les fichiers qui portent le même nom et ajoute les nouveaux, en respectant les dossiers.
4. En bas de la page, clique sur **Commit changes**.
5. Patiente 1 à 2 minutes (onglet **Actions** du dépôt : la coche doit devenir verte).

## 2. Vérifier sur ordinateur
Ouvre `https://TON-PSEUDO.github.io/ludotheque/` et recharge la page **deux fois** : tu dois voir le nouveau décor et six jeux.
Si l'ancienne version reste affichée, patiente une dizaine de minutes (GitHub garde parfois l'ancienne version en mémoire), puis recharge à nouveau.

## 3. Mettre à jour les téléphones
L'application installée garde une copie pour fonctionner hors connexion. Pour qu'elle récupère la nouvelle version :
1. Avec une connexion Internet, ouvre la Ludothèque depuis son icône.
2. Attends une dizaine de secondes sur le catalogue.
3. Ferme complètement l'application (balaie-la hors de la liste des applications ouvertes), puis rouvre-la.
4. Si l'ancienne version apparaît encore, refais les étapes 1 à 3.

La progression des jeux du lot 1 est conservée.

**L'icône de l'écran d'accueil** ne change pas toujours automatiquement :
- **iPhone** : supprime l'icône (*Supprimer le signet*), puis réinstalle depuis Safari : Partager → **Sur l'écran d'accueil**. ⚠️ Sur iPhone, supprimer l'icône peut effacer la progression : fais d'abord ⚙️ → **Exporter la sauvegarde**, puis réimporte-la après réinstallation.
- **Android** : la nouvelle icône apparaît généralement d'elle-même au bout de quelques jours. Pour l'obtenir tout de suite, exporte la sauvegarde, désinstalle, réinstalle depuis Chrome, puis réimporte la sauvegarde.
