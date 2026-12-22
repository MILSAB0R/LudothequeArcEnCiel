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
