<p align="center"><img src="docs/logo.png" alt="OlaLab" width="160"></p>

# OlaLab

[English](README.md) · **Français**

OlaLab est une extension pour Chrome et Firefox qui traduit, reformule, corrige et résume une
sélection ou une page entière avec les modèles **Olala d’OVHcloud**. Collez un token OVHcloud et tout
est prêt : aucune liste de fournisseurs, aucun routage par tâche, aucun autre compte.

Les requêtes partent directement du navigateur vers OVHcloud AI Endpoints ; aucun serveur
intermédiaire n’est impliqué.

![Barre flottante](docs/barre.png)

## Fonctionnalités

| Action | Sur une sélection | Dans un champ texte | Raccourci |
| --- | --- | --- | --- |
| Traduire (FR ↔ EN auto) | oui | **remplace sur place** | `Ctrl+Maj+Y` |
| Reformuler | oui | **remplace sur place** | `Ctrl+Maj+U` |
| Reformuler + traduire | oui | **remplace sur place** | — |
| Résumer | oui | non | `Ctrl+Maj+H` |
| Corriger l’orthographe et la grammaire | oui | **remplace sur place** | — |
| Résumer la page | page entière | — | `Ctrl+Maj+E` |

- **Un seul fournisseur** : OVHcloud AI Endpoints, avec le token stocké dans `chrome.storage.local`.
- **Modèles Olala préconfigurés** : traduction, résumés et chat sont routés vers le bon modèle sans
  réglage.
- **Diff avant/après** avant de remplacer un champ, avec **Confirmer** / **Annuler** et `Ctrl+Z`.
- **Mode direct** : remplacement dans les champs éditables sans ouvrir le panneau.
- **Actions de suivi** sur chaque résultat : raccourcir, détailler, plus formel, en puces, expliquer.
- **Arrêt** d’une génération en cours, en conservant la réponse partielle.
- **Historique local** avec favoris, restauré en un clic.
- **Conservation du formatage** : les sélections riches sont capturées en Markdown et rendues en HTML
  formaté dans les éditeurs riches ; les champs simples conservent la syntaxe Markdown.
- **Rendu Markdown léger** des résultats : titres, listes, gras/italique, code inline, citations.
- **Règles par site** : désactiver la barre flottante sur certains domaines, forcer une langue cible.
- **Interface localisée** en anglais (par défaut) et en français, selon la langue du navigateur.

| Panneau de résultat | Réglages |
| --- | --- |
| ![Panneau de résultat](docs/panneau.png) | ![Réglages](docs/reglages.png) |

| Popup | Historique |
| --- | --- |
| ![Popup](docs/popup.png) | ![Historique](docs/historique.png) |

> Les captures montrent l’interface en français. Elle suit la langue du navigateur ; le texte généré
> suit les réglages de langue.

## Installation

### Chrome, Edge et Brave (116+)

1. Téléchargez `olalab-chrome.zip` depuis la page Releases et décompressez-le.
2. Ouvrez `chrome://extensions` et activez le **Mode développeur**.
3. Cliquez sur **Charger l’extension non empaquetée** et sélectionnez le dossier décompressé.

### Firefox (142+)

1. Téléchargez `olalab-firefox.zip` depuis la page Releases.
2. Ouvrez `about:debugging#/runtime/this-firefox`.
3. Cliquez sur **Charger un module temporaire** et sélectionnez le zip (ou son `manifest.json`).

Une installation permanente de Firefox nécessite une XPI signée par Mozilla.

## Configuration du token

1. Dans l’espace client OVHcloud, ouvrez **Public Cloud → AI Endpoints** et créez une clé API.
2. Ouvrez les réglages d’OlaLab.
3. Collez le token, cliquez sur **Tester le token**, puis **Enregistrer**.

Le token ne quitte jamais le navigateur, sauf pour appeler OVHcloud. Il n’est ni synchronisé ni
journalisé.

## Modèles Olala

| Tâche | Modèle | Remarques |
| --- | --- | --- |
| Traduction | `Olala-v1.0-translate` | API de traduction dédiée : langues source et cible, sans prompt système, environ 12 000 caractères par requête |
| Résumés | `Olala-v1.0-summarise` | Modèle de résumé dédié, contexte de 32 K |
| Reformulation, correction, suites | `Olala-v1.0-mini-7A1B` | Modèle de chat général, contexte de 32 K |

Ces valeurs sont préconfigurées. Elles peuvent être modifiées dans **Réglages → Modèles Olala** si
OVHcloud renomme un modèle, et rétablies en un clic.

## Utilisation

1. Sélectionnez du texte dans une page ou dans un champ.
2. Cliquez sur une action dans la barre flottante, utilisez le menu contextuel, le raccourci ou le
   popup de la barre d’outils.
3. Le résultat s’affiche en streaming dans le panneau.

Actions du panneau :

- **Remplacer** (champs éditables) ouvre un diff avant/après ; **Confirmer** applique le
  remplacement, `Ctrl+Z` / `Cmd+Z` l’annule. Le diff est court-circuité si « Remplacement
  automatique » ou « Mode direct » est actif ; une sélection de page ne peut pas être remplacée ;
- **Arrêter** interrompt une génération et conserve le résultat partiel ;
- **Copier** place le texte brut (sans marqueurs Markdown) dans le presse-papiers ;
- **Relancer** rejoue la même requête ;
- l’icône **horloge** ouvre l’historique local : ajoutez des favoris, restaurez une entrée ou effacez
  la liste ;
- l’icône **fermer** — ou `Échap` — ferme le panneau.

## Réglages

- **Token OVHcloud** : la seule credential requise, avec un bouton de test.
- **Modèles Olala** : surcharge avancée des trois noms de modèles.
- **Langues** : traduction FR ↔ EN automatique ou cible fixe ; langue des résumés.
- **Style** : ton de la reformulation (neutre, professionnel, décontracté, académique) et longueur
  du résumé.
- **Interface** : barre flottante, remplacement automatique, mode direct, contexte environnant,
  rendu Markdown, actions visibles.
- **Sites** : désactiver la barre flottante par domaine, forcer une langue cible par domaine.
- **Limites** : taille maximale de la sélection et de la page.
- **Raccourcis** : affiche les touches réellement assignées par Chrome et l’adresse des réglages de
  raccourcis.

## Confidentialité

- Aucun backend, aucun compte, aucune télémétrie, aucune analytique.
- Le texte n’est envoyé qu’à OVHcloud AI Endpoints, avec le token fourni.
- Le token et les réglages restent dans `chrome.storage.local` ; l’historique reste local.
- Rien n’est transmis au développeur.

## Limites

- La détection de langue est une heuristique FR/EN ; les autres langues nécessitent une cible fixe.
- `Olala-v1.0-translate` est réservé à la traduction et limité à environ 12 000 caractères par
  requête.
- `Olala-v1.0-summarise` est entraîné principalement sur des documents anglais ; si un résumé
  français est moins bon que prévu, choisissez `Olala-v1.0-mini-7A1B` comme modèle de résumé dans
  les réglages avancés.
- Les résumés de page sont découpés et bornés par les limites configurées.
- Les quotas OVHcloud s’appliquent ; un 429 demande de réessayer dans un instant.
- Les modèles Olala de chat réfléchissent avant de répondre : le résultat peut mettre quelques
  secondes de plus à apparaître.

## Développement

Aucune dépendance d’exécution, aucun bundler, aucune étape de build pour le JavaScript.

```bash
npm ci
npm run check          # syntaxe, JSON, parité des locales et placeholders
npm run build          # dist/chrome + dist/firefox
npm run build:zip      # produit aussi les zips de release
npm run lint:firefox   # les avertissements sont des erreurs
npm test               # check + e2e (build d'abord)
npm run verify:version
npm run icons          # régénère icônes et logo depuis assets/
```

Les tests e2e nécessitent Chrome :

```bash
npx @puppeteer/browsers install chrome@stable --path .cache/chrome
CHROME_PATH=$(find .cache/chrome -type f -name chrome | head -n 1) npm run test:e2e
```

La suite compte 52 vérifications et force la locale française. `E2E_ARTIFACTS=1` écrit les captures
dans `test/e2e/artifacts`.

```
src/background.js        token, routage Olala, prompts, streaming, map-reduce
src/content/content.js   capture de sélection, barre, panneau, remplacement
src/content/styles.js    CSS du shadow root
src/shared/constants.js  métadonnées des actions
src/shared/i18n.js       helper chrome.i18n
src/_locales/en|fr/      messages de l'interface (anglais par défaut, français)
src/options/             token, modèles, langues, comportement
src/popup/               popup d'actions rapides
src/manifest.base.json   manifest partagé ; les fichiers chrome/firefox le surchargent
assets/                  illustrations sources des icônes et du logo (non livrées)
scripts/                 build, check, version, notes de release, icônes
test/e2e/                harnais Chrome, mock OVHcloud, page de démo
```

## Conventions

- Branches : `main` est stable (releases) ; `dev` sert au développement.
- Les commits suivent **Gitmoji**, avec un sujet à l’impératif en anglais et un corps factuel.
- Le code et les commentaires sont en anglais ; l’interface est localisée en anglais et en français
  (anglais par défaut).
- Les prompts sont en français.
- Les releases sont des tags `v*` sur `main`, avec une version identique dans `package.json` et le
  manifest.

## Licence

OlaLab est distribué sous **Mozilla Public License 2.0** (`MPL-2.0`). Voir [LICENSE](LICENSE).

En résumé : utilisation, modification et redistribution libres. Le copyleft est **au niveau fichier** :
un fichier modifié reste sous MPL-2.0. Aucune garantie.
