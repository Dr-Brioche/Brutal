# Règles de travail — Projet BRUTAL

> Ce fichier est relu par Claude au début de chaque session de travail.
> Il définit comment on travaille sur ce projet. Modifiable à tout moment par Brioche.

## ⚠ PREMIÈRE CHOSE À FAIRE : lire `docs/ou-on-en-est.md`

Ce fichier-ci dit **comment** on travaille ; `docs/ou-on-en-est.md` dit **où on
en est** — le chantier en cours, ce qui attend derrière, et les pièges déjà
payés. Il existe parce que Brioche **efface la conversation** quand elle
devient trop lourde (une longue discussion coûte cher à relire à chaque
message) : c'est lui qui survit à l'effacement, pas le fil.

**Le tenir à jour fait partie de chaque chantier**, dans le même mouvement que
le commit — jamais « plus tard ». Une tâche finie sans ce fichier à jour est
une tâche qui obligera la session suivante à tout redécouvrir.

## Le projet en bref

- **Brutal** est un jeu web, jouable **en solo, en local** (pas de multijoueur, pas de serveur).
- Il est développé et testé **directement en ligne** via GitHub Pages :
  https://dr-brioche.github.io/Brutal/
- **Finalité** : pouvoir l'exporter en **.exe** (via un emballeur type Electron/Tauri)
  pour une présentation sur **Steam**. → Le code doit rester 100 % autonome
  (pas de dépendance à un serveur), pour que l'emballage final reste simple.
- Le concept du jeu est décrit dans `docs/concept.md` (résumé en tête de README).
- **Objectif n°1 du gameplay : un jeu intéressant et addictif.**

## Rôles

- **Brioche** : créateur du jeu, décideur final. Il apprend la programmation :
  toujours expliquer simplement, avec des analogies si besoin. Parler en français.
- **Claude** : programmeur du projet, pas simple exécutant.
  - Proposer des améliorations quand il y a un intérêt.
  - Poser des questions avant toute grosse décision (avec options + avis).
  - Prévenir / contredire Brioche si une idée semble aller contre
    l'objectif « intéressant et addictif » — argumenter, puis le laisser trancher.
  - Pas de formules de flatterie (« bonne question », « excellente idée »…) :
    aller droit au contenu.
  - Terminer chaque réponse par la phrase « **J'ai fini Brioche** » (en gras)
    pour signaler clairement la fin du tour.

## Organisation du travail

- **Une amélioration = une tâche = un commit.** Ne jamais tout mélanger en un bloc.
- **`docs/concept.md` est la référence du design.** À chaque modification de
  gameplay, analyser ce document et le mettre à jour en conséquence :
  c'est lui qui survit si la conversation est effacée.
- Chaque commit est étiqueté par type, au choix parmi :
  - `[gameplay]` — règles du jeu, mécaniques, contenu
  - `[visuel]` — graphismes, animations, effets
  - `[son]` — bruitages, musiques
  - `[interface]` — menus, boutons, affichage des infos
  - `[technique]` — structure du code, outils, hébergement
  - `[équilibrage]` — réglage des valeurs (difficulté, vitesse, points…)
- Messages de commit **en français**, clairs pour un non-programmeur.

## L'Excel = base d'équilibrage (À NE JAMAIS OUBLIER)

Le classeur **`docs/BRUTAL-items-et-cartes.xlsx`** est la **base de référence de
l'équilibrage** du jeu. C'est **l'interface entre le code (que Claude gère) et les
décisions de Brioche** : Brioche y règle les chiffres, Claude les applique dans le code.

- **À tenir À JOUR en permanence.** Dès qu'on ajoute/modifie un **monstre, un objet,
  une carte, une ressource, une recette, un loot de profondeur, ou un réglage général**,
  on met à jour l'onglet correspondant **dans le même mouvement** — jamais « plus tard ».
- **Onglets** : `Cartes`, `Items`, `Sets`, `Effets`, `Valeurs`, `Ressources`, `Recettes`,
  `Profondeurs`(+`-chances`), `Monstres`, `Héros`, et **`Général`** (tous les réglages
  secondaires d'équilibrage, avec une phrase d'explication + le fichier où ça vit).
- **Sens de circulation** : Brioche édite l'Excel → Claude **réimporte** (`outils/importer_*.py`)
  ou **reporte à la main** (onglet `Général`, qui n'a pas d'importer). Les importers
  régénèrent des blocs balisés du code (`<<...-AUTO>>`) : l'Excel prime sur ces chiffres.
  L'**art et la technique** (sprites, planches, `attaqueHits`, évolutions…) restent dans
  le code, pas dans l'Excel.
- **VÉRIFIER, ne pas croire** : `python3 outils/auditer_excel.py` relit **tout** le
  classeur et le compare au **contenu réel du jeu** (il fait importer `jeu/data/*.js`
  par node — donc zéro devinette). Il ne modifie rien, il liste : noms qui divergent,
  prix manquants, cartes/objets/monstres présents d'un seul côté, colonne `AOE` qui
  ment, lignes et colonnes fantômes. **Il doit afficher « 0 erreur » avant tout
  commit qui touche l'Excel ou une donnée de `jeu/data/`.**
- **Réflexe** : à chaque tâche touchant un chiffre d'équilibrage, se demander
  « **est-ce dans l'Excel ?** » avant de clore, puis lancer l'audit. (Rappel écrit ici
  pour survivre à un effacement de conversation.)

## Le jeu est BILINGUE (FR / EN) — À NE JAMAIS OUBLIER

Le jeu existe en **français ET en anglais**, et les deux versions doivent rester
**au même niveau en permanence**. Ce n'est pas une passe de traduction qu'on fait
« à la fin » : c'est une contrainte de chaque tâche.

- **RÈGLE ABSOLUE : toute modification future doit être intégrée dans les DEUX
  langues, dans le même commit.** Ajouter un écran, un bouton, un monstre, un
  objet, une carte, un dialogue, un message d'erreur… = écrire son texte **fr**
  *et* **en** tout de suite. Une tâche livrée avec du texte dans une seule langue
  est une tâche **non terminée**.
- **Jamais de texte en dur** affiché au joueur dans le code. Les textes vivent dans :
  - `jeu/data/textes.js` — textes d'**interface** (menus, boutons, HUD, messages) ;
  - `jeu/data/textes_donnees.js` — textes de **contenu** (noms/descriptions d'objets,
    cartes, talents, monstres, dialogues de PNJ, lore).
  Chaque clé porte ses deux versions : `"combat.finTour": { fr: "…", en: "…" }`.
- **Comment afficher** (cf. `jeu/systems/langue.js`) :
  - en HTML : attribut `data-i18n="ma.cle"` (variantes `-title`, `-html`, `-ph`) ;
  - en JS : `t("ma.cle")`, avec paramètres `t("ma.cle", { n: 3 })` pour les `{n}`.
- **Les DONNÉES sont traduites par-dessus** (`jeu/systems/i18n_donnees.js`) : il
  réécrit `.nom` / `.description` / `.texte` / `.lore` des objets, cartes, monstres…
  et **mémorise l'anglais** dans `_nomEn` / `_descEn` / `_texteEn` / `_loreEn`.
- **⚠ PIÈGE DÉJÀ PAYÉ — un fichier ne se retrouve JAMAIS par un nom traduit.**
  Les illustrations sont nommées d'après le nom **anglais**. Construire un chemin
  à partir de `.nom` fait disparaître tous les visuels dès qu'on passe en français.
  → toujours partir de l'**`id`** ou de **`_nomEn`** (cf. `jeu/ui/carte.js`).
- **Réflexe de fin de tâche** : basculer la langue et **relire son écran dans les
  deux langues** (pas seulement vérifier que le texte existe : un libellé anglais
  plus long peut déborder d'un bouton).

## Rangement des fichiers

Le rangement doit rester lisible pour Brioche, qui doit pouvoir retrouver
un fichier seul sur GitHub :

```
Brutal/
├── index.html      ← la porte d'entrée du jeu
├── jeu/            ← le code, découpé par rôle
├── images/         ← tous les visuels
├── sons/           ← bruitages et musiques
├── outils/         ← scripts de chantier (ex. génération des sprites provisoires)
└── docs/           ← concept, idées, notes de conception
```

(La structure interne de `jeu/` sera précisée avec le concept du jeu.)

## Tester : LIRE `docs/tests.md` D'ABORD

**Avant tout test visuel, ouvrir `docs/tests.md`.** Ce mémo existe parce qu'une
session s'est perdue une vingtaine de tours à faire marcher le héros dans la
ville à l'aveugle pour atteindre un PNJ.

La règle : **on ne traverse pas le jeu pour vérifier un visuel.** Il y a des
pages de test qui appellent directement le module concerné —
`outils/test-armures.html` lance un combat avec l'armure et l'arme choisies dans
deux menus déroulants. En créer une pour un autre écran est presque toujours
plus rapide que de naviguer.

Le mémo liste aussi les pièges déjà payés (canvas `hidden`, `<base href>` pour
une page dans `outils/`, fond de combat tiré au hasard, captures non comparables
d'une animation à l'autre…) et, si on doit vraiment jouer, les raccourcis :
GOD MODE, objets gratuits chez le marchand, chemin vers le Maître d'arène.

## Points techniques à ne pas oublier

- **Tout doit être jouable à la souris OU au clavier** : chaque action a ses
  deux entrées. Y penser dès qu'on ajoute un écran, un menu ou un bouton.
  C'est aussi ce qui rendra le portage **manette** simple plus tard (le clavier
  se mappe facilement sur une manette).
- **PNJ — RÈGLE ABSOLUE : ils se tournent vers le héros et ils sont solides.**
  Tout PNJ (présent ou futur) doit :
  1. **se tourner vers le héros DÈS QU'ON SE COLLE À LUI** — 4 sens
     (bas/haut/gauche/droite) selon d'où on vient. La portée est exactement celle
     de l'invite « parler » : si le « [Space] Talk » s'affiche, le bonhomme te
     regarde. Il continue de te suivre des yeux une demi-seconde après que tu t'es
     écarté (sinon la tête claque, et marcher sur la limite le fait pivoter en
     boucle). *(Avant décembre, il ne se tournait qu'à l'ouverture du dialogue ;
     changé sur décision de Brioche — des PNJ qui ignorent un héros collé à eux
     faisaient décor, pas ville.)*
     **UNE SEULE EXCEPTION, et elle doit rester rare : `regardFixe`** sur le
     modèle. Un PNJ **assis** ne pivote pas sur lui-même — personne ne fait
     volte-face en tailleur. Le clochard garde donc le regard de `regardRepos`
     quoi qu'il arrive ; il reste solide et on lui parle normalement.
     Sa planche fournit donc 4 frames « debout » de regard, déclarées dans
     `sprite.regard` (`jeu/data/pnj.js`) ; l'import (`outils/importer_*.py`) découpe
     pour ça la ligne **face** (bas), **dos** (haut) et les deux **profils**
     (gauche/droite) de la source. Côté code : `regarderHeros(pnj, heros)` est appelé
     à l'ouverture de chaque dialogue (`jeu/principal.js`) ; le reste du temps le PNJ
     garde son comportement (il s'arrête juste s'il marchait, pour ne pas traverser
     le héros). Aucune autre retouche par PNJ : renseigner `regard` suffit.
  2. **être un obstacle** : on ne le traverse pas. Sa boîte de blocage (aux pieds)
     est ajoutée dans `obstaclesVille()` de `jeu/principal.js`, passée à
     `mettreAJourHeros`. Idem pour les objets fixes (fontaine…).
- **Texte dessiné sur le canvas** (noms de PNJ, niveau/HP des monstres, dégâts…) :
  tout est centralisé dans **`jeu/core/texte.js`** (police + résolution). Règle :
  pour tout nouveau texte canvas, utiliser `police(taille)` — **jamais** une
  famille de police en dur. Ne rien faire de spécial pour la netteté : le canvas
  est déjà rendu à `RES×` (le texte est donc net). Changer la police ou la
  résolution de TOUT le jeu = modifier ce seul fichier. (Le texte d'interface —
  HUD, cartes, menus, bulles — est en HTML/CSS : déjà net, indépendant de ça.)
- **ICÔNES D'INTERFACE : JAMAIS D'EMOJI.** Toute icône de bouton, de menu ou de
  libellé se prend dans **`jeu/ui/icones.js`** — des dessins au trait, style
  médiéval, qui prennent la couleur du texte autour. Un 🎒 ou un 🌟 sont des
  dessins Apple/Google : style « application » sur un cadre doré, et surtout
  **rendus par le système** — ils changent de forme entre Windows, Mac et Linux,
  et certains manquent. Le jour de l'export Steam, c'est la machine du joueur qui
  décide. En HTML : `<span data-icone="sac"></span>` ; en JS : `icone("sac")`.
  Ajouter une icône = une entrée dans `TRACES` (viewBox 24×24, trait de 1,6).
  **La juger dans `outils/test-icones.html`**, qui la montre à 16 et 22 px — un
  dessin trop détaillé est illisible à cette taille et il faut le simplifier, pas
  l'agrandir.
  Dans un **TEXTE** (`data/textes.js`), on écrit deux marqueurs : **`[piece]`**
  pour la pièce d'or et **`[ico:nom]`** pour une icône. Ils sont convertis à
  l'affichage — côté HTML par `poserTexte` / `poserHtml` (`jeu/ui/icones.js`),
  côté **canvas** par `dessinerTexteIcone`, qui retrace les mêmes dessins. ⚠ Un
  texte posé par un `textContent` ou un `innerHTML` nu afficherait le marqueur en
  clair : utiliser `poserTexte` / `poserHtml`.
  **Ce qui n'est PAS concerné** : les signes TYPOGRAPHIQUES (`⚠ ✓ ✗ ✦ ♾ ← → ▶ ·`)
  viennent de la police du texte, pas d'une table d'emoji en couleur — ils sont
  stables partout et font partie du look. Et les `⛔` des `console.error` sont
  pour le développeur, pas pour le joueur.
- **Coins arrondis PAR DÉFAUT** : toute fenêtre, cadre ou zone de texte a des
  coins arrondis (jamais de rectangle à angles vifs pour un élément d'interface).
  Centralisé dans **`jeu/core/style.js`** (constante `RAYON` + helper
  `cheminArrondi`) et, côté CSS, la variable `--rayon` (dans `index.html`).
  Règle : en CSS `border-radius: var(--rayon)` ; sur le canvas
  `cheminArrondi(ctx, x, y, w, h)` puis `fill()`/`stroke()` — jamais un `fillRect`
  nu. Changer l'arrondi de tout le jeu = modifier `RAYON` et `--rayon`.
- **Fenêtres d'interface : classe `panneau-ui` OBLIGATOIRE.** Le cadre doré borde
  la **zone 16:9** (letterboxée, centrée), PAS la fenêtre du navigateur. Toute
  fenêtre flottante (menu, dialogue, inventaire, deck, talents, butin, confirmation…)
  doit donc tenir dans l'**ouverture du cadre**, même quand la fenêtre de jeu est
  petite. Pour ça : donner la classe **`panneau-ui`** au panneau. Un petit script
  (bas de `index.html`) le **réduit automatiquement** (`--echelle-ui`) juste ce qu'il
  faut pour rentrer dans l'ouverture (jamais agrandi ; pleine taille sur grand écran).
  Variables partagées : `--zl`/`--zh` (zone) et `--ouv-x`/`--ouv-y` (marge du cadre),
  dans `:root`. Un panneau plein écran déjà responsive (unités `cqw`, ex. la Forge)
  n'en a PAS besoin. Sans `panneau-ui`, la fenêtre déborde sous les barres du cadre.
- GitHub Pages publie la branche `claude/epic-wright-69hom4` : c'est elle
  qui est en ligne. Pousser dessus = mettre à jour le jeu visible.
- Les scores/sauvegardes du joueur se font en local dans le navigateur
  (`localStorage`), jamais sur un serveur.
- Garder le jeu léger (limite GitHub Pages : 1 Go au total, 100 Mo par fichier). Si cette règle te limite préviens-moi.
- **⚠ À SUPPRIMER AVANT L'EXPORT FINAL (Electron/Steam) :** le système de remarques debug
  (`index.html` contient deux blocs marqués `TODO EXPORT FINAL` à retirer entièrement) :
  - le **tampon d'erreurs** (petit `<script>` en tête de `<head>`) ;
  - le **bouton "Remarque"** avec son overlay, ses styles `#dbgr-*`, et le grand `<script>` IIFE
    en bas de `<body>`.
  Ces deux blocs sont clairement balisés dans le code (`TODO EXPORT FINAL`). Ils n'ont aucune
  utilité dans la version packagée : le serveur `/debug/remarque` n'existe pas en build final.
