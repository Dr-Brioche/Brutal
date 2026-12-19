# BRUTAL — Concept du jeu

> Document vivant : c'est la « bible » du projet. On le modifie au fil de l'eau.
> Dernière mise à jour : 2026-06-21.
>
> **Récap concret des décisions déjà implémentées** (rendu combat, skins d'arme,
> ombres, fonds, biomes, sauvegarde…) avec leurs valeurs de réglage et où elles
> vivent dans le code : [`docs/decisions.md`](decisions.md).

## Pitch

Jeu web **solo**, en pixel art, dans une **cité naine souterraine** nommée
(provisoirement) **Brütàl**. Le héros, un nain inconnu, doit **maîtriser l'un des
trois grands domaines** de la cité pour rejoindre **The Triad of the Vault**, le
cercle le plus influent qui dirige Brütàl avec le meilleur de chaque faction.

## Direction artistique

- Pixel art **détaillé**, personnages et univers en **64×64**.
  (Décision du 10/06/2026 : on assume le surcoût de travail de pixel art
  pour avoir des personnages réellement détaillés.)
- **Armes & outils** visibles cosmétiquement, chacun son skin.
- **Armures = sets complets** qui changent le sprite global du héros
  (pas pièce par pièce indépendamment).
- Deux bibliothèques de contenu : **armes** (stats + skin) et **sets d'armure**
  (stats + sprite/skin).

## Langue

- **Anglais d'abord** (dialogues + interface) pour toucher un large public.
- **Version française** ajoutée ensuite. → prévoir une structure i18n (`en/`, `fr/`).

## Univers & factions

Trois factions = trois domaines = trois gameplay :

| Faction | Rôle | Domaine de gameplay |
|---|---|---|
| **Rune-Awakener** | les artisans | la **Forge** / craft |
| **Onyx-Guardians** | les légendes militaires | le **combat** |
| **Deep-Market** | les marchands (les plus riches) | l'**économie** |

Objectif : devenir le meilleur **d'une** faction → entrer dans **The Triad of the Vault**.

## Monde & déplacement (validé le 10/06/2026)

- **Tout est SOUS TERRE** : on ne va **jamais** à la surface. Le monde, c'est
  la cité naine et les galeries qui l'entourent.
- **À pied, caméra qui suit le héros** (style Pokémon Bleu). Le monde est
  découpé en **zones**, reliées par des **portes** : marcher sur une porte fait
  passer dans la zone voisine (court fondu au noir). *(fait)*
- **La ville Brütàl** se parcourt à pied ; les bâtiments des factions sont
  les **entrées** vers les écrans d'activité. Elle est traversée de **RUES
  PAVÉES** (10/12/2026) : une grande avenue d'est en ouest qui part de la porte,
  un axe nord-sud au centre, et un anneau autour du quartier des boutiques. Elles
  ne changent **rien** au jeu — on y marche comme sur le reste du sol — mais elles
  donnent sa forme à la ville et **guident l'œil** vers les PNJ et la sortie, au
  lieu d'une grande dalle uniforme où tout se vaut. Techniquement, un chemin est
  un **ruban posé par-dessus le sol** (le pavé de la ville continue dessous), avec
  ses 16 raccords dessinés à la main : cf. `images/tuiles/LISEZMOI.md`, section
  « Les CHEMINS ». Le coin **nord-ouest** — celui du clochard — a sa **ruelle de
  vieilles planches** jetées sur la terre battue (10/12/2026) : le quartier
  pauvre ne se pave pas. Les deux chemins ne se raccordent pas l'un à l'autre,
  c'est voulu : les planches s'arrêtent là où la rue commence.
- **Les bâtiments ont une HAUTEUR** (10/12/2026) : les murs ne sont plus un
  dessus de pierre à plat (ça donnait un plan, pas une ville) mais des **façades
  vues en 3/4**, avec leurs fenêtres et leurs contreforts d'angle, qui montent
  au-dessus de leur case. Et les îlots ne sont plus des **carrés** : ce sont des
  L, des T, des corps décalés, des rectangles ébréchés — une ville naine s'est
  construite par agrandissements successifs, pas au cordeau. Détail du format :
  `images/tuiles/LISEZMOI.md`, section « Les MURS HAUTS ».
- **PNJ de ville** : personnages d'ambiance. Près d'eux, *[Space] Talk* ouvre un
  **dialogue** (texte + choix, navigable au clavier — Z/S, Espace). Le *fanatique*
  propose de **soigner** le héros (ou de l'envoyer balader). À terme : vraies
  quêtes. Format sprite : échelle carte, découpé par un outil dans `outils/`.
  **Règle absolue** (cf. CLAUDE.md) : un PNJ **se tourne vers le héros quand on lui
  parle** (4 sens : face/dos/profils) — pas juste en passant à côté — et il est
  **solide** (on ne le traverse pas), comme les objets fixes (fontaine).
- **La vie PERSISTE entre les combats** (pas de soin gratuit). On se soigne par
  des **PNJ** (le fanatique), et plus tard des **items / cartes**. À la défaite :
  réveil en ville à 1 PV (un vrai système de mort viendra).
- **Les souterrains autour de Brütàl** : galeries et cavernes de **roche
  (style Moria)** — l'exploration et les dangers. C'est là qu'on croise les
  monstres. *(1er jet : une zone reliée à la ville par une porte)*
- **La « Profondeur » / les Mines** : mines **générées procéduralement**, atteintes
  via les **entrées de mine** (`M`). **Brouillard de guerre** : on ne voit qu'autour
  de soi, il faut **explorer** (et aucun minerai près de l'entrée → pas de farm
  entrer/ressortir). On y mine des **veines** dans les **parois** (matériaux →
  farm/craft) — plus de rares **méga-gisements** (piliers) au centre des salles — et
  on combat ; à la sortie on revient au monde, et **re-entrer régénère** une mine
  neuve. La rareté des trouvailles monte avec la profondeur (et la difficulté aussi) :
  chaque minerai a une **fenêtre de profondeur** — il apparaît à partir d'un étage,
  puis **disparaît** quand on descend trop (les communs s'effacent après quelques
  étages → la liste des minerais reste lisible, jamais vide). Les **biomes de mine**
  (décor, palette et **fonds de combat** dédiés) apparaissent selon la profondeur :
  **glace ≥ 3**, **lave ≥ 4**, **inondée ≥ 5**, **cristal ≥ 6** (à partir de l'étage 6
  les quatre sont possibles ; ~60 % des étages restent normaux). Chaque biome donne
  **+15 %** à son minerai emblématique s'il est déjà trouvable à l'étage : **lave→rubis**,
  **cristal→diamant**, **glace→lapis-lazuli**, **inondée→titane**. Les mines profondes
  sans biome utilisent un décor de combat « profondeur » générique.
  **La descente est un « RUN »** : à chaque descente `>`, on **valide la descente**,
  puis on **choisit 1 butin parmi 2**, et **ensuite** le jeu **génère l'étage suivant
  en fonction du choix** (révisé 16/07/2026 : le choix précède la génération). Butins :
  - **cumulatifs** (gardés toute la descente, perdus en ressortant) : **Force**, **Agility
    Stone** (+agilité de combat), **Armure de départ**, **Or à la sortie** (versé si on
    sort vivant) ;
  - **ponctuels** : **Ruby Dust** (soin immédiat) ;
  - **agissant à la génération de l'étage** : **Depth Portal** (passage `>` garanti —
    **rare uniquement**), **Lucky Stone** (+% de minerais), **Wave of Calm** (aucun
    monstre sur l'étage — **épique uniquement**).

  Les valeurs par rareté vivent dans l'onglet **`Profondeurs`** du classeur ; une case
  **`/`** signifie « ce butin n'existe pas à cette rareté-là » (le tirage relance).

  Le talent **Deep Prospector** monte à 3-4 choix.
  ⚠ **LES MINES ONT UN NOM depuis le 18/12/2026** (`jeu/data/mines.js`). Jusque-là
  toutes les entrées `M` ouvraient la même mine, réglée par la zone d'où l'on
  descendait : deux entrées dans deux quartiers donnaient exactement la même
  chose. Une entrée nomme maintenant la mine qu'elle ouvre, et chaque mine
  porte son propre **profil** — profondeur de départ, table de minerais,
  nombre de filons, monstres, forme des salles. Pour l'instant une seule mine
  est au catalogue, avec un profil VIDE : elle est à l'identique de ce qui
  existait. C'est la place où brancher les **raretés différentes** d'une mine
  à l'autre, décidées mais pas encore chiffrées.

  **→ Design complet + journal d'avancement : [`docs/mines.md`](mines.md).**
  *(en cours d'implémentation)*
- **Monstres invisibles sur la carte** : pas de sprite d'ennemi en exploration.
  Dans les zones d'exploration, **chance de rencontre aléatoire** →
  **flash d'écran façon FF9** → bascule sur l'écran de combat.
  Un ennemi n'a donc qu'un **skin de combat**.
- **Taux de rencontre = variable d'équilibrage clé** : ville 0 %, taux qui
  monte avec la profondeur, période de grâce après un combat. Le talent
  **Tunnel Sense** (branche forge) le réduit déjà de 35 % ; d'autres objets/
  talents pourront s'y ajouter (nourrit la progression).
- **LA VILLE SE DÉCOUPE EN QUARTIERS (décidé le 14/12/2026).** Une fois les
  bâtiments dessinés à la main, le compte est tombé : les vingt et un bâtiments
  prévus font plus de 250 cases de façade, et l'intérieur de la ville n'en
  faisait que 42. Trois sorties possibles — agrandir la ville, rapetisser les
  bâtiments, ou la découper. **Brioche a tranché pour le découpage** : plusieurs
  quartiers, reliés par de **petites portes dessinées dans le décor**. On s'en
  approche, fondu au noir, on est dans le quartier d'à côté. C'est le mécanisme
  des zones qui existait déjà pour les souterrains, réemployé à l'intérieur de
  la cité.
  - **La Grand-Rue** est la plaque tournante : on y arrive des souterrains, et
    elle mène aux autres. *(Retracée le 14/12 — 52 × 32 cases, une grande
    avenue et trois rues transversales, ses vrais commerces et ses deux
    portes.)*
    **LA CITÉ EST UN CARRÉ DE QUATRE QUARTIERS** *(16/12/2026)* :

    ```
    ┌───────────────┬───────────────┐
    │   BAS-FONDS   │  HAUTE VILLE  │   ← adossés à la paroi rocheuse
    │   (l'arène)   │  (le palais)  │
    ├───────────────┼───────────────┤
    │    FORGES     │   GRAND-RUE   │ ──→ souterrains de l'Est
    └───────────────┴───────────────┘
    ```

    Deux quartiers voisins se touchent par **un seul couple de portes, sur des
    bords opposés** : on sort de la Grand-Rue par le haut, on arrive en Haute
    Ville par le bas ; on sort des Forges par la droite, on arrive en Grand-Rue
    par la gauche. Sans ça, la cité n'a pas de carte mentale et on finit par ne
    plus savoir où l'on est. Les **diagonales ne se touchent pas** : des
    Bas-Fonds on ne tombe pas dans la Grand-Rue, il faut passer par la Haute
    Ville ou par les Forges.
    Les **deux quartiers du haut sont adossés à la roche** : leur bord nord
    n'est pas un mur de ville mais la falaise, et c'est dedans que sont taillés
    la porte du palais et celle de l'arène.
    Les **quatre quartiers** (15/12/2026) :
    - **La Grand-Rue** (52 × 32) — maison, drapier, marché couvert, échoppe à
      auvent, magasin général, poste de garde. **Renaud** y tient le magasin
      général. Quatre portes : les souterrains à l'est, les Forges au sud, la
      Haute Ville et les Bas-Fonds au nord.
    - **Le quartier des Forges** (40 × 34) — guilde, poste de garde, cour de
      la forge (**Ferran**), entrepôt. L'entrepôt est la **SCIERIE à vendre**.
    - **La Haute Ville** (56 × 46) — le quartier de l'argent et du culte :
      temple (**le fanatique** sur le parvis), banque (**Grimbrück**), hôtel
      des ventes (**Baldrik** au pied des marches, **Magnar** derrière son
      pupitre), comptoir-tour, et la **porte royale** qui ferme le nord — un
      décor : la citadelle n'est pas ouverte.
      **Elle s'organise autour d'un CARREFOUR** *(15/12)* : la **statue du
      roi-forgeron** se dresse au milieu du croisement, dans l'axe exact de la
      porte royale, et les rues en font le tour comme d'un rond-point — un
      anneau et quatre bras. C'est le premier endroit de la cité qui s'ordonne
      autour de quelque chose au lieu de s'aligner le long d'une avenue, et
      c'est ce qui donne à ce quartier son air de capitale.
      La statue **ne bloque que son socle** : le buste et les marteaux levés se
      traversent, on passe derrière le monument en disparaissant à moitié. Une
      statue qu'on ne peut que contourner reste un mur peint.
    - **Les Bas-Fonds** (44 × 34) — porte de l'arène (**le maître d'arène** sur
      son parvis), taverne et sa terrasse, deux taudis, et l'atelier qui est la
      **TANNERIE à vendre**. Une seule rue pavée : le reste est de la terre
      battue, un quartier pauvre ne se paie pas des dalles.
  - **Chaque porte porte l'emblème du quartier où elle MÈNE**, pas celui d'où
    l'on est : la balance pour la cité, le marteau et l'enclume pour les
    Forges, la couronne pour la Haute Ville, la chope pour les Bas-Fonds. On
    sait donc où l'on va avant d'y entrer.
  - **Le SEUIL** (14/12) : une porte se signale au sol par un tapis de dalles
    claires, celui des vieux Pokémon. C'est le seul repère qui marche sous
    toutes les portes dessinées — y compris celles vues de profil ou de dos,
    qui ne montrent aucune ouverture. Les arches font TROIS cases de large :
    une porte d'une seule case, on la rate en marchant.
    **Il ne s'allume qu'à l'approche** : invisible à neuf cases, il monte en
    transparence à mesure qu'on s'en rapproche et n'est franc qu'à quatre. Une
    ville constellée de dalles clignotantes ressemble à un plateau de jeu ;
    allumé au dernier moment, le seuil dit « on passe par là » juste quand la
    question se pose. **Une porte vue DE FACE n'en a pas** : son arche ouverte
    se voit, l'indice ferait doublon et s'alignait mal sur le dessin.
  - **CHAQUE PNJ DEVANT LE SIÈGE DE SON MÉTIER (15/12/2026).** Les sept PNJ de
    la cité s'alignaient sur une même rangée au milieu de la place, sans aucun
    rapport avec les bâtiments dessinés derrière eux. Chacun se tient désormais
    **devant sa boutique** — c'est ce qui transforme une rangée de bonshommes
    en une ville où l'on sait où aller, et ça donne enfin un rôle à chaque
    dessin. Chaque PNJ déclare le quartier où il vit (`zone`).
    Le cas le plus parlant est **Magnar** : il se tient **derrière le pupitre**
    de l'hôtel des ventes. C'est pour lui que ce dessin a trois couches — le
    pupitre se trie ENTRE lui et nous. On monte sur l'estrade par l'escalier
    central (l'empreinte du bâtiment garde ce couloir ouvert exprès) et
    **Baldrik, planté au pied des marches, est le portier** : sans le titre de
    citoyen, il ne vous laisse pas monter. La même mécanique attend un
    tenancier derrière le comptoir de la taverne.
  - **UN FACTIONNAIRE À CHAQUE PORTE, D'OFFICE (14/12/2026)** : planté à côté
    du passage, toujours du même côté — à GAUCHE d'un passage vertical,
    AU-DESSUS d'un passage horizontal, pour que l'œil s'y habitue. C'est une
    règle systématique : toute porte ouverte plus tard reçoit le sien dans le
    même mouvement. Une porte déserte fait décor ; un garde planté dessus fait
    une ville qui se surveille.
    **UN SEUL, PAS DEUX** *(ramené de deux à un le 15/12, décision de
    Brioche)* : les portes de quartier sont des portes de service, pas des
    monuments. Une paire sur chacune des sept, ça faisait quatorze soldats pour
    une cité de huit habitants, et la garde d'honneur ne voulait plus rien dire
    nulle part.
    **LA SEULE PORTE À ESCORTE EST LA PORTE ROYALE** : **quatre** gardes en
    ligne sur son parvis, symétriques de part et d'autre de son arche. Elle ne
    s'ouvre pas — raison de plus pour qu'on voie qu'elle est tenue, et c'est ce
    qui dit d'un coup d'œil que la citadelle n'est pas une porte de quartier de
    plus. *(Piège payé : l'axe du dessin est le MILIEU de sa colonne centrale,
    pas la ligne entre deux colonnes — à une demi-case près le rang de quatre
    penche, et ça se voit.)*
    **ET ILS TOURNENT LE DOS À LA PORTE** *(corrigé le 15/12 sur décision de
    Brioche — ils la regardaient)* : un factionnaire qui contemple le mur qu'il
    garde pendant qu'on lui passe derrière ne garde rien. Une sentinelle tourne
    le dos à ce qu'elle protège et surveille **ce qui arrive**. Porte au nord
    de la carte → gardes de face ; porte au sud → gardes de dos ; porte à
    l'est → gardes de profil vers l'ouest. *(Côté code : le helper
    `gardeDePorte` de `jeu/principal.js` prend le bord vers lequel la porte
    MÈNE et en déduit le regard par la table `DOS_A_LA_PORTE` — on ne peut donc
    plus se tromper porte par porte. Il s'appuie sur `regardRepos`, réglable
    PNJ par PNJ depuis le 14/12.)*
  - **UN POSTE DE GARDE PRÈS DE CHAQUE PORTE (14/12/2026)**, avec sa garnison :
    deux factionnaires plantés de part et d'autre de l'esplanade, et un
    troisième qui fait les cent pas devant la tour. C'est celui qui marche qui
    fait la différence — deux gardes immobiles font un décor, un qui patrouille
    fait une garnison. La tour est dessinée sous **quatre angles** (face, dos,
    deux profils) : on pose celui qui correspond au bord de carte où elle est.
  - Une zone déclare `ville: true` : c'est ce drapeau, et pas son nom, qui dit
    qu'on y dessine les PNJ et les bâtiments, et qu'on n'y croise pas de
    monstres. Passer d'un quartier à l'autre n'est **pas** quitter la cité (la
    sauvegarde auto ne se déclenche pas).
- **LES BÂTIMENTS ILLUSTRÉS (14/12/2026)** : à côté des murs en tuiles, de
  grands **dessins entiers** posés sur la carte, triés par profondeur avec le
  héros et les PNJ — on passe donc derrière eux. Un bâtiment n'a qu'un chiffre
  qui compte : sa **ligne de base**, le bas de son image. Certains se découpent
  en **plusieurs couches**, chacune avec sa propre profondeur : la forge et sa
  cour, la porte de l'arène et son parvis (le fond derrière le héros, le muret
  par-dessus lui) ; et l'hôtel des ventes, qui en demande **trois** — le
  commissaire se tient derrière son pupitre, on vient lui parler devant, et le
  garde-corps de l'estrade passe encore devant nous. Ce qui bloque le passage est écrit
  séparément dans le plan (caractère `B`), ce qui permet de laisser marcher le
  joueur dans une cour ou sous un auvent. Cf. `images/batiments/LISEZMOI.md` et
  `docs/prompts-images.md` (comment on fabrique et on cale ces dessins).
- **CE QUI ARRÊTE LE HÉROS : DEUX BLOCAGES, DEUX MÉTIERS (19/12/2026).**
  Décision de Brioche après trois bugs de blocage en trois jours : « les
  carrés de base, on les enlève tous. Que par défaut il soit marchand
  partout. » Ce qui a disparu, c'est l'**automatisme** — l'empreinte de cases
  que l'éditeur peignait tout seul à la pose d'un décor, puis recalculait au
  moindre déplacement en écrasant le travail fait à la main. Plus rien ne
  calcule ni ne recalcule un blocage.
  Restent deux blocages, voulus tous les deux, et qui **s'additionnent** :
  - **les cases du plan** (le `B`, peint à la main dans l'éditeur, en rouge
    hachuré). Elles appartiennent à la **carte** : du gros œuvre, au grain de
    32 px — fermer une ruelle, murer un fond de place ;
  - **la forme fine d'un bâtiment** (`jeu/data/collisions.js`, peinte au
    pinceau, en magenta). Elle appartient au **bâtiment** : réglée une fois,
    elle vaut pour toutes ses poses dans tous les quartiers, au grain du
    pixel. C'est elle qui permet de bloquer précisément une partie d'un
    dessin — un comptoir, un pilier — en laissant passer le reste.
  Les contours que `outils/calculer_collisions.py` déduit de l'alpha d'un
  dessin sont un **point de départ** ; ce qui fait foi, ce sont les retouches
  au pinceau, rangées dans `COLLISIONS_RETOUCHEES`, que le recalcul ne touche
  jamais.
- **LES FUMÉES MONTENT (14/12/2026).** La fumée des cheminées est peinte dans
  les illustrations, comme les flammes — mais une fumée immobile se remarque
  tout de suite. L'importeur la sort à part, et le jeu en dessine deux copies
  décalées d'une demi-période, chacune qui monte, dérive, grossit et s'efface.
  La fumée peinte reste dessous : la bouffée mobile en sort, elle ne la double
  pas.
- **LES FEUX RESPIRENT (14/12/2026).** Flammes, lanternes, fenêtres éclairées et
  coulées de lave sont peintes **dans** les illustrations : elles ne bougent
  pas. Le jeu leur ajoute par-dessus une **lumière qui vit**, relevée
  automatiquement dans le dessin (les pixels à la fois très clairs et très
  chauds), floutée, puis posée en lumière ajoutée avec deux battements — un
  halo large et lent, un cœur serré et nerveux. Aucun relevé à la main : un
  bâtiment neuf s'allume tout seul. L'effet est **volontairement discret** (le
  premier essai faisait clignoter des bâtiments entiers) et **monte la nuit**.
- **Les 3 piliers (combat, forge, marché) = écrans dédiés plein écran.**
  La carte sert à circuler, explorer et déclencher — l'activité prend tout
  l'écran.

### Décor : catalogue de tuiles (décision d'architecture)

- Le décor est fait de **tuiles** (un **tileset**), **pas** d'images de fond
  peintes + obstacles invisibles. Raisons : léger, réutilisable, indispensable
  pour générer la **Profondeur** procéduralement, et la **collision = la tuile**
  (jamais de décalage visuel/collision).
- **Catalogue** `jeu/data/tuiles.js` : chaque tuile a un **id** (`mur`,
  `sol-caverne`…), et des propriétés (`solide`, `rencontre`, `porte`, `interet`).
  Les cartes restent des **grilles de caractères** (faciles à éditer).
- **AUTOTUILAGE (fait).** Une tuile peut déclarer une `planche` (une image dans
  `images/tuiles/`) qui remplace la peinture au code. Le format retenu est
  l'**autotuilage par quarts** : chaque case est peinte en 4 quarts, chaque
  quart ne regarde que 3 voisins, donc il n'a que 5 aspects possibles
  (remplissage, bord horizontal, bord vertical, coin sortant, coin rentrant).
  Les 47 raccords possibles se recomposent à partir de **6 carrés dessinés**
  (planche de 2 tuiles × 3 ; la taille de tuile est libre, déduite de l'image).
  Mécanisme : `jeu/world/tileset.js` ; format côté dessin :
  `images/tuiles/LISEZMOI.md`.
  - **TEXTURE CONTINUE (10/12/2026)** : le `sol de mine` n'est plus autotuilé.
    Une planche recompose chaque case à partir des mêmes six carrés, et dans
    une galerie qu'on parcourt longtemps l'œil repère le motif en dix cases.
    Il déclare donc une `texture` : une image carrée **raccordable** (128×128)
    où l'on découpe la case à la position de la case **dans le monde**. La
    roche court d'une case à l'autre et le motif ne revient que tous les
    4 pas. Pas de bords — un sol de caverne n'en a pas besoin, c'est la roche
    qui dessine les siens.
  - `groupe` dit quelles tuiles se **fondent** l'une dans l'autre (bordure ou
    pas) ; le groupe `"*"` est neutre (portes, entrées de mine).
  - `variantes: true` : la planche fournit un 2ᵉ remplissage, tiré au hasard
    (environ une case sur cinq) pour qu'un grand sol ne se répète pas.
  - **Brioche ne dessine QU'UNE TUILE.** `outils/planche_depuis_carre.py` monte
    la planche à partir d'un seul carré (rangé dans `images/tuiles/sources/`) :
    îlot, ombres de bordure, coins rentrants. Il place chaque quart de l'îlot à
    la place pour laquelle il a été dessiné (colonnes de quarts 0,1 → moitié
    gauche du carré ; 2,3 → moitié droite), ce qui **lève toute contrainte de
    motif** : le dessin peut occuper la case entière. Seule exigence : le carré
    doit boucler sur lui-même.
  - La contrainte « motif répété tous les 32 px » ne concerne QUE les planches
    dessinées entièrement à la main, où l'on ne maîtrise pas ce placement.
  - **Sans fichier, rien ne casse** : la case est repeinte au code comme avant.
    On remplace donc les matières **une par une**. Les murs (`#`, `H`) sont
    encore peints au code — leur motif est calculé en coordonnées du monde,
    donc jamais répétitif, ce qu'une planche ne sait pas faire.

## Les piliers de gameplay

1. **Collecte** de ressources (minage : minerais, pierres précieuses…).
2. **Craft** à la Forge.
3. **Combat** tour par tour, **deck de cartes** (façon *Slay the Spire*), avec loot.
4. **Commerce** : achat / revente + une **bourse qui fluctue dans le temps**.
5. **Arbre de talents** : se spécialiser dans un domaine, tout en visant des
   talents transverses utiles aux autres spécialisations.

## Trois piliers complets, reliés par l'économie

**Principe de design (validé 10/06/2026)** : les **trois gameplay** (combat, forge,
marché) doivent être **complets et satisfaisants chacun en soi**, avec juste **assez
de passerelles** pour donner envie de toucher aux trois — sans jamais l'imposer.
On peut viser à devenir le meilleur d'**une** faction pour gagner.

Le liant naturel = **matériaux + or** :
- le **combat** rapporte butin (matériaux) et or ;
- la **forge** transforme les matériaux en équipement (qui sert au combat… et se revend) ;
- le **marché** achète / vend / spécule (finance la forge, écoule le butin).

(« Combat d'abord » = ordre de **construction**, pas hiérarchie : c'est le pilier qui
définit ce que font les cartes, donc les items, donc le craft.)

## Le premier pilier : le combat (deck-builder)

Grammaire de base éprouvée : **ressource par tour + défense + intentions ennemies
télégraphées**. Mise en scène : **héros à gauche, ennemis à droite**, on joue ses cartes.

### Initiative / vitesse (ATB) — implémenté le 14/06/2026

Le combat n'est PLUS un simple « je joue tout / ils jouent tout » : chacun (héros
+ chaque ennemi) a une **vitesse** et une **jauge d'initiative** qui se remplit à
cette vitesse ; **le premier à la remplir agit**. Vitesse égale → alternance 1:1
(comme avant) ; **2× plus rapide → 2 tours pour 1** de l'autre, réparti
proportionnellement (≠ tout-ou-rien). « Agir » = un **tour** pour le héros (pioche,
joue, End Turn) ou **une attaque** pour un ennemi.
- **Agilité** = la vitesse. Le héros a une base (10), montée en permanence par des
  **talents** (*Fleet Strikes*). Les cartes, elles, posent des **statuts de vitesse
  TEMPORAIRES** qui tickent par tour (comme le poison) : **Hâte** sur le héros,
  **Gel** (carte *Frostbite*, **−30 %** fixe) sur l'ennemi visé. La **Hâte** fonctionne
  en **stacks** : chaque tick actif = **+5 %** de vitesse (3 stacks = +15 %,
  10 stacks = +50 %). On perd 1 stack par tour ; rejouer la carte cumule les stacks.
  **Double tour à 10 stacks (16/07/2026)** : dès qu'un combattant — **héros OU
  ennemi** — atteint **10 stacks de Hâte**, il **rejoue immédiatement un tour**, mais
  cela **consomme TOUS ses stacks de Hâte** d'un coup (burst ponctuel plutôt que
  vitesse continue). Côté héros, seule la Hâte **temporaire** compte (pas la Hâte
  permanente de *Long Run*, sinon on rejouerait sans fin). Le **Gel** reste à −30 % fixe. Des monstres **véloces** (ex. *Goblin
  Skirmisher*, vitesse 18, **teinté plus froid** pour le repérer d'un coup d'œil)
  peuvent jouer 2× contre un héros lent.
- **Annulation feu ↔ gel** : appliquer du **feu sur un ennemi gelé** supprime
  immédiatement le gel (la glace fond), puis le feu s'applique normalement.
  Appliquer du **gel sur un ennemi en feu** éteint toute la brûlure, puis le
  gel s'applique normalement. Vaut aussi **sur le héros** (futur, si des ennemis
  peuvent appliquer ces statuts au héros). Les deux éléments s'annulent toujours
  en totalité — pas de neutralisation partielle.
- **Glace brisée (révisé 16/07/2026 : seuil 5 → 8)** : le Gel **s'empile** (chaque
  carte de givre en ajoute). Au **début de son tour**, tout combattant — **héros OU
  ennemi** — qui a **8 stacks de Gel ou plus** se **brise** : il **saute ce tour**,
  **perd 8 stacks** de Gel (le surplus reste : 10 → 2) et subit **5 dégâts directs**
  (ignorent la Pierre). Le Gel **continue par ailleurs de s'écouler de 1 par tour**
  comme une durée de ralentissement (choix de design : règle ajoutée *par-dessus* le
  ralentissement, pas à la place) → il faut **empiler vite** pour atteindre 8 avant
  qu'il fonde. Le badge `❄N` passe à **`❄💥N`** dès 8 stacks pour **télégraphier** la
  brisure imminente. *(Réglages — seuil 8, dégâts 5 — calibrables plus tard.)*
- **Tension** : chaque tour du héros recharge la Chaleur **et** subit la surchauffe
  → foncer vite quand on est en surchauffe, ça brûle plus souvent.
- **Affichage** : une **file d'ordre des tours** en haut (carrés-portraits : tête
  de chaque combattant, acteur courant en doré) + une fine **barre d'initiative
  orange** sous chaque barre de vie. Le tour ennemi se joue au ralenti (une action
  à la fois) pour rester lisible.

> **Statuts BONUS vs MALUS — lisibilité (validé 15/06/2026)** : les statuts sont
> rangés en **deux zones** autour de la barre de vie. Les **bonus** (buffs, ex.
> Hâte) au-**dessus** dans une **pastille VERTE** arrondie ; les **malus** (debuffs :
> poison, feu, saignement, étourdissement, Gel) en-**dessous** dans une **pastille
> ROUGE**. Convention « vert = bon / rouge = mauvais **pour le porteur** » (un malus
> rouge sur l'ennemi = bon pour le joueur). Vaut pour tous les statuts à venir.

> **Stats des monstres — FIXES en entrée de combat (validé 15/06/2026)** : chaque
> **type** de monstre a des stats **fixes** inscrites dans sa fiche (PV, attaque,
> vitesse, XP) — **identiques à chaque rencontre, aucun tirage aléatoire** à
> l'apparition. Deux types peuvent différer fortement (ex. *Cave Goblin* 24 PV /
> lent vs *Goblin Skirmisher* 16 PV / rapide). Ces valeurs ne bougent **qu'une fois
> le combat lancé**, via les **bonus/malus** (statuts : Gel −30 % vitesse, etc.).
> Quand deux types **partagent une même planche**, on les distingue par une
> **teinte** (filtre couleur appliqué au sprite ET à son portrait dans la file).

> **Affix `melee` / `range` (validé 15/06/2026)** : chaque type de monstre porte
> un **affix de portée**, qui sert à **deux** choses (et **pas** au placement
> avant/arrière, voir plus bas) :
> - **Spawn** : les monstres `range` n'apparaissent que dans les groupes de 3+
>   (cf. *Rencontres par zone*).
> - **Ordre horizontal** : le groupe est **trié** avant le combat, `melee` d'abord
>   et `range` à la fin de l'array → les casters/soigneurs se regroupent **à
>   droite**, en retrait du héros (qui combat à gauche).
>
> **Placement avant/arrière = quinconce STRICT par position, PAS par affixe**
> (revu le 15/06/2026) : indice **pair** = **avant-plan** (taille normale), indice
> **impair** = **arrière-plan** (15 % plus petit, 18 px plus haut, perspective).
> Barre de vie / états / intention de l'arrière sont mis à la même échelle.
> Soit « 1 devant, 1 derrière, 1 devant… » quel que soit le nombre de monstres et
> leur affixe. Un `range` peut donc se retrouver à l'avant si son indice est pair :
> l'alignement régulier prime sur l'affixe pour la lisibilité.

### Rencontres par zone (validé 15/06/2026)

**Chaque zone déclare sa liste de monstres** (`monstres: [...]` dans
`data/zones.js`). La ville n'en a aucun → c'est un havre. À chaque rencontre,
`composerGroupe()` (`data/ennemis.js`) tire un groupe parmi les monstres de la
zone courante.

**Taille du groupe** (1 à 5 monstres, défaut commun à toutes les zones *sauf
indication contraire* — une zone peut imposer sa propre courbe) :

| Taille | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| Chance | 30 % | 30 % | 20 % | 15 % | 5 % |

> **Survoler un monstre à la souris** (hors ciblage) le fait passer **au premier
> plan**, devant les autres, avec son **halo doré** (le même qu'au ciblage) et sa
> barre de vie par-dessus tout. C'est la loupe du champ de bataille : on lit un
> monstre coincé derrière un colosse sans avoir à sortir une carte. Dès qu'une
> carte est en main, le ciblage reprend la main (un seul halo à l'écran).

### L'AGILITÉ — échelle 100 (27/07/2026)

L'agilité (= vitesse d'initiative en combat, ATB) est **centrée sur 100** : c'est
l'agilité de base du nain (onglet `Héros` de l'Excel). Un monstre à 90 joue un peu
moins souvent que lui, un monstre à 200 joue deux fois plus.

**Pourquoi ce recalage.** Avant, la base du nain valait `6` et l'agilité des bottes
s'y **ajoutait** : une paire à `+18` le faisait passer de 6 à 24, soit **4× la
vitesse d'un gobelin** — il enchaînait plusieurs tours d'affilée et le combat
perdait tout intérêt. Sur une base de 100, les mêmes bottes (`+200` pour la paire
légendaire, `+10` pour des bottes usées) se lisent enfin comme un pourcentage.

- **Fourchette de référence par niveau** : onglet `Lisez-moi` de l'Excel, tableau
  « Équilibrage des monstres / niveau » (dégât par coup, vie, agilité, XP visés).
- ⚠ **L'échelle sert aussi à l'ANIMATION** : `VIT_ANIM_REF` (`ui/combat.js`) est lu
  depuis l'agilité de base du héros. Ne jamais y remettre un nombre en dur — un `10`
  oublié mettait tous les monstres au maximum de vitesse d'animation.
- ⚠ **… et à la FORGE** : l'agilité GAGNÉE (bottes + talents) ralentit la barre du
  mini-jeu, à `AGILITE_RALENTI` par point (`systems/craft.js`). Ce pas suit l'échelle :
  à +1 % par point, les premières bottes valaient déjà l'ancien bonus maximum et les
  bottes d'onyx saturaient le plafond — toute la progression de cet axe disparaissait.
- **Règle générale** : l'agilité de base ne se recopie JAMAIS en dur. Trois endroits
  la lisaient (`systems/combat.js`, `ui/combat.js`, `ui/inventaire.js`) ; tous partent
  maintenant de `STATS_HEROS_BASE.vitesseCombat`.

### LA HÂTE — bonus FIXE (27/07/2026)

La Hâte donne **+30 % de vitesse** — un bonus **fixe**, pas proportionnel au nombre
de ticks. 1 tick ou 12, c'est le même +30 % : les ticks ne servent qu'à la **DURÉE**
(−1 par tour de son porteur). Le **Gel** suit exactement la même forme (×0,70) : les
deux statuts de vitesse sont enfin symétriques.

**À 8 ticks accumulés**, le combattant **rejoue immédiatement** un tour — et ça lui
**coûte 8 ticks** (le surplus reste). Règle identique pour le héros et les monstres.

**Pourquoi.** Avant, chaque tick donnait +5 % de vitesse en plus. Une carte à +2 Hâte
contre une décroissance de −1 par tour, c'est +1 net par tour joué : la vitesse
grimpait sans plafond et on finissait par enchaîner trois ou quatre tours d'affilée.
Enchaîner les tours casse le jeu — c'est la chose à éviter en priorité. Avec un bonus
fixe, le plafond est atteint dès le premier tick et ne bouge plus.

**Combien de tours d'affilée au maximum**, Hâte entretenue en permanence (le pire cas) :

| adversaire | tours d'affilée max |
|---|---|
| Cave Goblin (90) | 2 |
| Ogre masqué (55, le plus lent du jeu) | 3 |

(Ce qui reste vient de l'écart d'agilité lui-même, pas de la Hâte : 130 contre 55,
c'est 2,4× — normal d'enchaîner. Réglages dans l'onglet `Général` de l'Excel.)

**Ce que l'agilité donne en combat** (mesuré sur 4 000 tours, nain sans bottes) :

| adversaire | part des tours du nain | ses tours qui sont un doublon |
|---|---|---|
| Cave Goblin (90) | 52,6 % | 10 % |
| Dire Hound (105) | 48,8 % | 0 % |
| Goblin Skirmisher (125) | 44,5 % | 0 % |

Le doublon occasionnel contre un monstre plus lent que soi n'est pas un bug : c'est
l'ATB. Pour le supprimer complètement, il faudrait que le nain ne soit jamais plus
rapide que le monstre le plus lent de l'étage (base 90 au lieu de 100, ou niveau 1
remonté à 100 dans le tableau d'équilibrage).

> **Le niveau d'un monstre n'est JAMAIS affiché en jeu** (27/07/2026). Il ne dit
> rien d'utile au joueur — ce qu'il regarde, ce sont les PV et l'intention — et sa
> pastille encombrait la scène. Le niveau reste une donnée à part entière : c'est
> lui qui classe les monstres par difficulté dans l'Excel et qui décide de leur
> profondeur d'apparition.

**Types tirés — la rencontre part d'UN monstre** (revu le 27/07/2026). Une
rencontre n'est plus un tas d'emplacements tirés chacun dans son coin : elle a
un **meneur**, et le reste du groupe est sa **compagnie**.

1. **Le meneur** est tiré dans la **fourchette de niveau de l'étage**
   (`filtrerNiveau`), **pondéré par niveau** : les plus faibles de la fourchette
   sortent plus souvent (chaque niveau au-dessus du plus bas divise la fréquence
   par `FACTEUR_NIVEAU` = 2). Ex. cave gobelins : gobelins (niv 1) ~36 % chacun,
   ogre masqué (niv 3) ~9 %. **Il fait toujours partie du groupe.**
2. **La taille** (1 à 5 **emplacements**) suit la distribution habituelle
   30/30/20/15/5. Elle est tirée avant le meneur, parce qu'elle décide de ce
   qu'il a le droit d'être (un `range` demande 3 places, un grand en prend 2).
3. **Les compagnons** sont de la **même famille** que le meneur (clan, voir
   plus bas) et de niveau **au plus** le haut de la fourchette de l'étage — jamais
   au-dessus, sinon l'étage deviendrait injouable. En revanche **en dessous, c'est
   permis** : c'est ce qui donne de la variété (un gobelin niv 1 peut escorter un
   orc niv 4). Plus un compagnon est loin du niveau du meneur — au-dessus comme
   en dessous — plus il est rare (même facteur 2), sinon les groupes se
   rempliraient de bestioles inoffensives.

Les monstres à rencontre dédiée (**Lapin blanc**, **Fou du roi**, **Tour de
siège**) ne passent pas par là : ils ont leur propre tirage, et `soloUniquement`
garantit qu'ils viennent seuls.

Règle des affixes :
- **Groupe de 1-2** : uniquement des monstres **`melee`**.
- **Groupe de 3+** : **tous** les types (melee **et** range), à chances égales →
  un même type peut sortir plusieurs fois, et le groupe peut même être **composé
  uniquement de monstres `range`**.

**Grands monstres (`grand: true`, colonne Excel « grand »)** : un GRAND monstre
occupe **2 emplacements** du groupe (il se centre dessus, affiché plus gros, toujours
à l'avant) et n'apparaît que s'il reste **≥ 2 places libres**. Il pop **plus
rarement** (poids × `GRAND_RARETE` = 0,5, en plus de la pondération par niveau). Règle
**générique** : il suffit de cocher « grand » dans l'Excel pour tout futur gros monstre.
Ex. l'ogre masqué (niv 3, grand) : présent dans ~6 % des groupes seulement.

Conséquence : un `range` est **plus rare** au global (il lui faut un groupe de 3+),
mais une fois ce seuil atteint il n'est ni limité en nombre ni désavantagé.

> **Actions pondérées des ennemis (validé 15/06/2026)** : les monstres
> « intelligents » (ex. chamans, lanceurs de sorts) ont un tableau `actions` avec
> un champ **`poids`** par action. À chaque tour, leur intention est tirée à la
> roulette pondérée (tirage proportionnel au poids). Les monstres sans `actions`
> attaquent toujours (comportement par défaut). Exemples d'actions possibles :
> `"attaque"` (frappe directe), `"soigner"` (soigne un allié — cible verrouillée,
> cf. ci-dessous), `"haste-allie"` (donne `N` tours de Hâte à tous les alliés
> vivants — +30 % vitesse).

> **Cible de soin VERROUILLÉE à la préparation (validé 17/06/2026)** : quand un
> soigneur prépare son sort, il choisit **une seule fois** sa cible — l'allié
> vivant au **% de PV le plus bas** à cet instant — et la **verrouille**. Il n'en
> change **plus**, même si un autre allié descend plus bas en % ensuite. **Seule
> exception** : si la cible verrouillée **meurt** avant le lancement, il en
> reverrouille une autre (pour ne pas soigner dans le vide). Moteur et fil vert
> partagent la même cible (`cibleSoinVerrou`, `systems/combat.js`).

> **Télégraphe visuel des sorts (validé 15/06/2026)** : pour qu'on lise d'un
> coup d'œil qui fait quoi, deux conventions communes à tous les sorts ennemis :
> - **Sort sur une cible alliée unique** (ex. soin) → un **fil coloré pointillé**
>   en **arc** part du lanceur et rejoint sa cible (sens source → cible), icône du
>   sort au bout (💚 vert = soin). L'arc **passe au-dessus de toutes les
>   annotations** (intentions, NEXT, barres) et monte assez haut pour ne jamais
>   croiser les sprites. La cible est **verrouillée à la préparation** (cf.
>   ci-dessus) : le fil ne suit PAS le plus blessé du moment, il ne **bascule que
>   si la cible verrouillée meurt** avant le lancement. Lève l'ambiguïté quand
>   plusieurs lanceurs agissent en même temps.
> - **Sort de groupe** (touche tous les alliés, ex. hâte) → **pas de fil** : son
>   intention, affichée au-dessus du lanceur, porte une petite case **« ALL »**
>   collée à l'icône (⚡ ALL). Inutile de désigner une cible puisque c'est global.
>
> **Ciblage à la souris** : quand on tire une carte d'attaque vers un monstre, un
> **réticule rouge** (croix + rond au centre) suit le pointeur — le vrai curseur est
> masqué le temps du drag. Le monstre visé s'**illumine d'un halo jaune dégradé**
> (pulsation lente) et sa **barre de vie clignote** : on voit clairement quelle cible
> sera touchée. On lâche dessus pour jouer la carte.

### Bestiaire actuel (1er jet)

Stats rééquilibrées le 16/07/2026 (import Excel) :

| Nom | Niv | PV | Attaque | Vitesse | Affix | Notes |
|---|---|---|---|---|---|---|
| *Cave Goblin* | 1 | 24 | 5 | 6 | melee | Gobelin de base. |
| *Goblin Skirmisher* | 1 | 16 | **2 ×2 coups** | 11 | melee | Frappe **deux fois** par tour et pose **1 Poison par coup** (2 poison/tour). Teinte froide pour le repérer. |
| *Goblin Shaman* | 2 | 20 | 4 | 7 | range | **Healer/caster rouge.** Actions pondérées : soigner allié (50 %), hâte de groupe (30 %), attaque (20 %). Affix `range` → groupes de 3+ uniquement, regroupé à droite (placement en quinconce strict). |
| *Masked Ogre* | 3 | 80 | 30 | 5 | melee (grand) | Brute lente qui occupe 2 places ; chaque coup fait très mal. |

**Monstres de PROFONDEUR (ajoutés le 16/07/2026, stats 1er jet à équilibrer)** — ils
apparaissent **uniquement dans la mine** (descentes `>`), **dès l'étage 2**, jamais dans
la zone de surface « eastern door ». Trois familles :

- **Orcs** (`orc`) : *Orc Rogue* (rapide, frappe 2×), *Orc Warrior* (tank bouclier),
  *Orc Warmaiden* (gros dégâts à l'épée), *Orc Berserker* (**grand**, hache), *Orc Shaman*
  (`range` : soigne / hâte / attaque, comme le chaman gobelin mais plus costaud).
- **Blobs** (`blob`) : lents et résistants. *Green/Ochre Slime* posent du **Poison à chaque
  coup** ; *Crimson Slime* (très tanky) ; *Azure Slime* (piquants).
- **Molosses** (`animal`, lâchent du cuir) : rapides et fragiles — *Dire / Ember / Shadow Hound*.
- **Ours** (`animal`, lâchent du cuir, ajout du 23/07/2026) : bruisers lents et **très
  résistants** — *Cave Bear* (niv 4), *Bonehide Bear* (niv 5), *Armored War-Bear* (niv 6,
  **grand**). Même **meute** de spawn que les molosses (« les hyènes ») : ils apparaissent
  ensemble, l'ours en gros membre du groupe.

La colonne **« zone de pop »** de l'onglet Excel *Monstres* note pour chaque monstre où il
apparaît. Techniquement : `monstresProfonds` sur la zone (cf. `zones.js`) + seuil d'étage
dans `mine.js` (`SEUIL_PROFOND`).

**Famille CHAMPIGNONS (`mushroom`, ajout du 23/07/2026, stats 1er jet)** — un petit peuple
guerrier, **clan homogène** (ils n'apparaissent qu'entre eux, comme les blobs). Dans la mine,
en profondeur (via `monstresProfonds`) :

- *Toadstool Lancer* (niv 3, lancier), *Fungal Knight* (niv 4, tank épée+bouclier),
  *Myconid Ronin* (niv 4, **deux katanas → 2 coups**, rapide),
  *Deathcap Reaper* (niv 5, grosse hallebarde, gros dégâts),
  *Myconid Sage* (niv 4, `range` : soigne / hâte / attaque),
  *Mushroom King* (niv 6, **grand** boss : caster, soigne et frappe fort).

**PASSIF DE FAMILLE — « Force collective » (23/07/2026).** En force, les champignons sont
plus dangereux. Chaque champignon **vivant** en combat ajoute **+1 de Force** (dégâts, à
**chaque coup**) à **TOUS** les champignons : 5 champignons → **+5** partout. C'est **dynamique** —
si un champignon **meurt**, la Force retombe de 1 (et ainsi de suite jusqu'au dernier). Le
**Roi champignon** compte **+5** (au lieu de +1) : il muscle nettement sa cour. **Un seul Roi
par combat** (garde-fou dans `composerGroupe`). Côté code : `majForceChampignons()` dans
`systems/combat.js` recalcule `combat.forceChampi` à chaque mort (dans `verifierFin`), la Force
s'ajoute aux intentions d'attaque des champignons (`prevoirIntentions`). Côté écran, le bonus
s'affiche **en haut à droite** (miroir des bonus permanents du héros, à gauche) via
`#combat-permanents-monstres` — survol = explication. Chiffres réglables dans l'onglet Excel
*Général* (section « Passifs de famille »).

**Famille KOBOLDS — « le peuple de la cire » (`kobold`, ajout du 29/07/2026, stats 1er jet).**
Des lézards **mineurs** qui vivent dans les galeries profondes et vouent un culte aux
**chandelles** : ils en portent sur leur casque, sur leur dos, sur leur roi — sous terre, la
lumière est la vraie richesse. **Clan homogène** (comme les champignons et les blobs), en
profondeur via `monstresProfonds`. Ils occupent la tranche **niveau 6 → 11** : ils prennent
le relais des champignons (5-7) et mènent au Roi de cire, juste avant la Tour de siège (12).

- *Candle Kobold* (niv 6, troupier de base, pioche courte),
  *Kobold Hammerhand* (niv 7, maillet à deux mains : lent, mais lourd),
  *Kobold Venomshot* (niv 7, `range` : arbalète, fragile et très rapide),
  *Kobold Deepbreaker* (niv 9, **grand** : deux pioches → **2 coups** par attaque),
  *Kobold War-Cart* (niv 10, **grand** + `range` : un chariot tiré par deux rats, armé
  d'un faisceau de canons → **3 coups** à distance),
  *The Wax King* (niv 11, chef du clan).
- **Butin de famille** : **charbon** (50 %, ×1-2) et **pierre taillée** (25 %) — ce qu'ils
  viennent d'extraire. Réglage dans `data/butin.js` (`BUTIN_FAMILLE.kobold`).

**MÉCANIQUE NOUVELLE — l'ESCORTE OBLIGATOIRE (décision Brioche 29/07/2026).** Le **Roi de
cire** n'apparaît **JAMAIS seul** : ses **deux porte-cire** (*Wax Bearer*, *Candle Servant*)
viennent **toujours** avec lui. La rencontre mange donc **3 places d'un coup** (lui 1 + ses
deux serviteurs), et le jeu **refuse de le tirer** s'il ne reste pas les trois places.
- Le Roi n'est donc **pas** `grand` (sinon 2 + 2 = 4 places) : c'est `tailleRel: 1.15` qui
  lui donne sa stature à l'écran, pas son emprise sur la ligne de combat.
- Les deux porte-cire sont `spawnOnly: true` : exclus de tous les tirages normaux, ils
  n'existent qu'en escorte.
- **Ce que ça change en combat** : l'un **donne de la Pierre** aux alliés (le Roi devient
  très dur à entamer), l'autre **soigne** et **presse** (hâte). Il faut donc choisir —
  abattre les serviteurs d'abord, ou foncer sur le Roi et encaisser.
- Côté code : champ **`escorte: [ids]`** sur la définition + `placesTotales()` et
  `escorteDe()` dans `data/ennemis.js` ; `composerGroupe` les applique au meneur **et** aux
  compagnons. Mécanisme **générique** : tout futur monstre à cortège n'a qu'à déclarer
  `escorte`. (À ne pas confondre avec `splitEnMort`, qui fait apparaître des mobs **à la
  mort** — ici c'est **à l'apparition**.)

**Le LAPIN BLANC — rencontre SPÉCIALE rare, à 3 stades (23/07/2026).** En mine, **dès
l'étage 4** (~4 % des rencontres éligibles), on peut tomber sur le Lapin blanc. Il
apparaît **toujours seul ou entre lapins**, **jamais mêlé** à d'autres créatures (spawn
dédié dans `principal.js`, hors `composerGroupe`). Règles :

- Il commence **gentil** (stade 1) : **1 PV**, **aucune attaque**. Le tuer ne gagne PAS le
  combat — il **évolue** dans un **flash blanc** (nouveau sprite, PV pleins) et devient
  **agressif**. Le champ `evolution` sur la def pointe le stade suivant ; la transformation
  est gérée par `evoluerEnnemis()` dans `systems/combat.js` (au lieu de mourir), et l'UI
  détecte le changement de stade pour rejouer le flash + changer d'illustration.
- **Stade 2** (*Feral Hare*) : vif (vitesse 20), **frappe 2×**. **Stade 3** (*Bloodfang
  Horror*) : encore plus rapide (26), coriace (150 PV) — un vrai mur.
- On peut **fuir**, mais la difficulté dépend du **stade** : au stade 1 (gentil) la
  fuite **réussit toujours** (100 %) ; au stade 2 c'est **plus dur** (35 %) ; au stade 3
  on ne s'échappe **presque plus** (7 %). (Fuir ne donne ni or ni butin — seulement
  l'XP des lapins déjà abattus, cf. « Fuir un combat ».) Réglé dans
  `tenterFuite()` via le champ `stade` de la def du lapin.
- **Tuer le stade 3** donne un **gros pactole d'or** (butin de niveau 10) et une **chance
  infime (2 %) de lâcher le *Ring of Luck***. Le butin/XP de fin de combat est calculé sur
  les **définitions FINALES** des ennemis (transmises par `surFin`), donc sur ce qu'ils sont
  DEVENUS, pas leur stade de départ. « Attaque rapide » = grande **vitesse** d'initiative
  (ATB) + `attaqueHits`.

**Ring of Luck** (`bague`, rareté *rare*) : butin rare du Lapin blanc (stade 3). **Passif :
50 % de chance de DOUBLER le butin d'un coup de minage** dans les souterrains
(`minageDouble` sur l'item → cumulé dans `heros.minageDoubleChance` par `appliquerEquipement`,
lu par `avancerMinage`). Ses **cartes** de combat seront ajoutées plus tard.

**La TOUR DE SIÈGE GOBELINE — boss UNIQUE qui se disloque (23/07/2026).** En mine, **dès
l'étage 5** (3 % des rencontres éligibles), on peut croiser la *Goblin Siege Tower* (niv 8,
**grand**, 220 PV). Elle apparaît **TOUJOURS seule** — jamais en groupe, **même dans
l'arène de test** (drapeau `soloUniquement` : `composerGroupe` la renvoie seule dès qu'elle
mène le groupe ; l'arène l'empêche de se combiner). Elle est aussi **×2 plus grande** que sa
taille de base (`tailleRel: 2`) : un engin imposant à l'écran. Le sel du monstre est **sa mort** :

- Au lieu de finir le combat, la tour se **DISLOQUE** et libère, **de gauche à droite**,
  son **équipage** (5 gobelins). Mécanisme générique `splitEnMort` (liste d'ids sur la def)
  → `resoudreSplits()` dans `systems/combat.js` REMPLACE la tour morte par son équipage dans
  la file et incrémente un **pouls** `combat.splitPulse` que l'UI détecte pour **reconstruire
  la scène** (explosion + apparition des gobelins). Le combat continue tant qu'il reste un
  vivant (comme l'évolution du Lapin).
- **1 Goblin Kaboom** (niv 6) — celui écrasé sous le canon : il **n'attaque pas**, sa **mèche
  brûle** pendant un délai télégraphié (`delaiExplosion` = 2 de ses tours, compte à rebours
  affiché), puis il **EXPLOSE pour 100 de dégâts** au héros **et meurt** avec le canon
  (`explose` = dégâts ; l'intention `explosion` est gérée dans `agirEnnemi`).
- **3 Siege Goblins** (niv 3) — juste leur épée : rapides (vitesse 9) mais fragiles (24 PV).
- **1 Siege Standard-Bearer** (niv 6, 55 PV, le plus à droite) — à chaque tour il **buffe ses
  alliés vivants** : **+Hâte** (vitesse d'attaque) **ET +dégâts** (`bonusDegats`), **cumulable**
  tour après tour (intention `buff-allie` ; `buffDegats` = +dégâts par buff, en code).
- **Les 4 types de gobelins liés à la tour** (`gobelin-kaboom`, `gobelin-de-siege` ×3,
  `gobelin-de-siege-etandart`) portent le drapeau **`spawnOnly`** : ils **ne peuvent apparaître
  QU'à la mort de la tour**, jamais autrement en jeu (`composerGroupe` les exclut, l'arène de
  test aussi). Leurs chiffres vivent dans l'onglet Excel *Monstres* (section « Tour de siège ») ;
  l'art/tech (dislocation, mèche, buff dégâts) reste en code.

**LE GOBELIN BLINDÉ — mini-tour de siège à BOUCLIER (23/07/2026).** Version « miniature » de
la Tour de siège : deux gobelins empilés dans une armure. C'est un **grand** monstre (2 places,
niv 6) qui apparaît dans les **groupes gobelins** normaux (pas solo). Particularités :

- **Il commence avec un BOUCLIER** (comme la Pierre du héros) : **50 points** qui **absorbent
  les dégâts avant les PV** — et sous l'armure il n'a que **10 PV**. Nouveau mécanisme ennemi
  générique `bouclier` (champ `bouclierDepart` sur la def) : `blesser()` retire d'abord le
  bouclier, le reste entame les PV. À l'écran, le bouclier s'affiche comme **le bouclier bleu du
  héros** (`barreVieAuSol` reçoit `e.bouclier`), et se vide sous les coups.
- **À sa mort, l'armure se brise** (même mécanisme de dislocation `splitEnMort` que la Tour) et
  libère ses **deux occupants** sur ses 2 places : le **DÉFENSEUR (bouclier) à GAUCHE**, l'**ATTAQUANT
  (masse) à DROITE**. Tous deux `spawnOnly` (ne pop QUE de sa mort).
- **Synergie tank + dégâts.** L'**attaquant** (*Mace Goblin*) frappe fort (14) mais n'a aucune
  défense. Le **défenseur** (*Shield Goblin*) frappe peu (4) mais a sa **propre garde** (15 de
  bouclier) et, **chaque tour, DONNE du bouclier à ses alliés** (`bouclier-allie` : +8 à l'attaquant).
  → il faut **tuer le défenseur d'abord** pour cesser de renflouer le bouclier de l'attaquant.
- Chiffres dans l'Excel : *Monstres* (section « Gobelin blindé ») pour les stats, *Général*
  (section « Gobelin blindé ») pour les valeurs de bouclier. L'art/tech (bouclier, dislocation,
  don de bouclier) reste en code.

### Mise en scène du combat (validé 10/06/2026)

- **Le nain est visible**, de profil à gauche : on **réutilise son sprite de carte**
  (pose latérale) **agrandi ×3** — pas de nouveau sprite à dessiner pour démarrer.
- **L'arme** est une **couche posée par-dessus**, animée vers l'avant pendant l'attaque
  (« poussée d'arme »). Plus tard : vrai pivot/rotation + frames d'attaque & de coup reçu.
- **Ennemis** : un **skin de combat** par type (placeholder « au feutre » pour l'instant).
- Le visuel se **branche par-dessus** une logique de combat déjà jouable : on n'attend
  pas les jolis sprites pour avancer.

#### Fonds de combat : une bibliothèque par zone (décidé 16/06/2026)

- Chaque **zone de la carte** (cf. `data/zones.js`) est reliée à **2-3 fonds de
  combat** rangés dans une **bibliothèque** (`data/fonds.js`).
- Ces fonds partagent la **même dynamique** (cadre 16:9, même ligne de sol en bas)
  mais varient l'**ambiance** (éclairage, décor). À chaque combat, on en **tire un
  au hasard** → moins de répétition visuelle, **sans toucher au gameplay** ni au
  placement des sprites.
- **Deux calques** : le PNG de fond est posé **sous** le canvas (`#fond-combat`,
  z-index 0) ; l'interface du joueur (cartes, jauges, compteurs) reste **par-dessus**.
  La ligne de séparation (`SOL_FOND` dans `ui/combat.js`) marque la frontière
  basse du décor / haut de l'interface — elle n'est PAS calée sur les pieds des
  sprites (les barres de vie peuvent descendre en dessous).
- Le PNG est **calé sur la scène** (le cadre 16:9, pas la fenêtre) et son **bas
  s'arrête EXACTEMENT sur la ligne** `SOL_FOND` : l'image remplit la largeur de la
  scène, ancrée en bas (`cover`), le haut étant rogné si l'image est plus haute
  que la zone. → dessiner les fonds avec **le décor important vers le bas**.
- **État actuel** : une seule zone de combat, **Eastern Under-tunnels** (porte est de
  Brütàl, repaire des 3 gobelins). Sa bibliothèque démarre avec 1 fond provisoire ;
  on en ajoutera 2 autres pour la variété.

> **Affichage 16:9 « letterbox » (décidé 29/06/2026)** : TOUT le jeu (exploration ET
> combat) se dessine dans une scène **16:9 à résolution logique fixe (960×540)** —
> ce nombre règle le champ de vision en exploration, sans changer la taille du combat —, puis
> agrandie **uniformément** et **centrée** à l'écran. Sur un écran qui n'est pas 16:9
> (ultrawide 21:9, 16:10 façon Steam Deck…), des **bandes noires** apparaissent sur les
> côtés (ou en haut/bas) — **jamais de déformation**, et le décor / les ennemis restent
> toujours **alignés sur le fond et le HUD** (eux aussi 16:9). C'est le standard des
> jeux pixel et ça couvre **tous** les écrans automatiquement → pas besoin de
> « préréglages de résolution ». Réglé dans `ajusterEchelle` (`principal.js`).

#### Musiques de combat : une playlist commune (révisé 29/06/2026)

- **Une seule playlist, commune à TOUS les combats** (`data/musiques.js` →
  `MUSIQUES_COMBAT_DEFAUT`), rangée dans `sons/combat/commun/`. **Plus de lien avec
  la zone** d'exploration : on évite d'avoir à composer une playlist par lieu. Une
  zone précise (boss, lieu spécial) peut toutefois **surcharger** cette playlist via
  `MUSIQUES_COMBAT_ZONE` (vide pour l'instant).
- La musique **démarre au flash de rencontre** (juste avant l'écran de combat) :
  on en **tire une au hasard** dans la playlist. Elle tourne pendant la baston,
  puis le jeu **revient à l'ambiance d'exploration** de la zone (silence si la zone
  n'en a pas) à la fin du combat (victoire, fuite comme défaite).
- Pour **éviter le délai** au premier combat (un .mp3 pèse quelques Mo), la playlist
  est **préchargée à l'entrée** de zone ; chaque fichier n'est téléchargé **qu'une
  fois** pour toute la partie.
- **État actuel** : **7 musiques** dans la playlist commune
  (`sons/combat/commun/1.mp3` … `7.mp3`).

#### Rendu visuel des cartes : cadre + calques (décidé 23/06/2026)

- Chaque carte est rendue par **empilement de calques** (cf. `jeu/ui/carte.js`),
  de l'arrière vers l'avant :
  1. l'**illustration** (dans la fenêtre du cadre) — optionnelle ;
  2. le **cadre** (`images/cartes/cadre-*.png`), choisi selon le **type** :
     attaque = **rouge**, defense = **bleu**, buff = **vert** ;
  3. le **nom** + le **texte** d'effet, sur le parchemin du bas ;
  4. le **coût** (un chiffre), dans le médaillon en haut à gauche.
- Les cadres sont des **gabarits** découpés d'une planche source
  (`images/sources/cadres-cartes-source.png`, script `outils/decouper-cadres-cartes.py`).
  Leur extérieur et leur fenêtre sont **transparents** → l'illustration se voit
  dans la fenêtre, le reste est encadré. Ratio de carte aligné sur le cadre : **500×725**.
- **Illustrations** : un PNG par carte dans `images/cartes/illustrations/`, nommé
  d'après le **titre** de la carte normalisé (minuscules, tirets) — ex. *Lucky Draw*
  → `lucky-draw.png`. Absente → la fenêtre reste un **aplat sombre** (aucune erreur).
  Le sujet doit être cadré pour la **fenêtre** (haut de la carte), pas toute la carte.

### Modèle de deck — VERROUILLÉ (décision d'architecture majeure)

**Le deck est le miroir de l'équipement.**

- Un **deck de suppléance** : des cartes **faibles** (souvent 0 Chaleur),
  présentes **tant qu'un SLOT d'équipement est VIDE** (filet de sécurité :
  toujours quelque chose à jouer). Couvre **les deux mains** ET **les trois
  pièces d'armure** (torse, gants, bottes) : un emplacement nu = des cartes
  « bouche-trou » qui polluent le deck → **incitation à équiper CHAQUE slot**
  (cf. *« Pourquoi remplir tous les slots »* plus bas). → **on démarre sans
  arme, sans gants et sans bottes** (seul le torse a des habits de base) : le
  deck de suppléance est presque complet au lancement.
  - ***Tap*** (5×, 3 dégâts) : tant que la **main principale** (arme1) est libre.
    Équiper une arme principale → **Tap disparaît**.
  - ***Brace*** (3×, 3 Pierre) : tant que la **main secondaire** est libre.
    Équiper l'off-hand (bouclier, livre, 2e arme) **ou** une **arme à deux mains**
    (elle occupe les deux mains) → **Brace disparaît**.
  - ***Exposed*** (4×, 2 Pierre, 0 Chaleur) : tant que le **torse** est nu.
  - ***Bare Hands*** (2×, 0 Chaleur) : **défausse 1 carte au hasard, repioche 1**
    — tant que les **gants** sont vides (échange sec, aucune pioche gratuite si la
    main est vide).
  - ***Bare Foot*** (2×, 1 Chaleur) : **+2 Hâte** — tant que les **bottes** sont vides.
  - **Retour automatique, MÊME EN COMBAT** : si on déséquipe / perd une pièce
    (future mécanique), les cartes de suppléance du slot libéré **reviennent
    aussitôt** dans le deck en cours (`majCartesDeBase`).
  - Les cartes **fortes coûtent de la Chaleur** et viennent du **stuff**.
    → sans équipement on « bricole », bien équipé on frappe fort.
- Chaque **arme / armure / rune / gemme équipée injecte ses propres cartes**,
  et les **retire au déséquipement**.
- Changer d'arme = gagner ses cartes, perdre celles de l'ancienne
  (sauf si on la rééquipe).
- **But** : éviter la collection de 1000 cartes (trop = lassant).
- **Collier à gemmes** : chaque gemme sertie offre une **carte spécifique**
  (souvent rare) → optimisation de stratégie. Retirer la gemme = perdre la carte.
- **Cartes qui manipulent la pioche** : certaines cartes n'infligent pas d'effet
  mais agissent sur le **deck en cours** — p. ex. *Master's Hand* (gants de mineur)
  **pioche 2 cartes** (tempo / fluidité). La pioche se recompose depuis la défausse
  si elle se vide, comme en début de tour.
- **Main plafonnée à 8 cartes** : on ne peut pas tenir plus de **8 cartes** en main.
  Toute carte piochée au-delà est bien **tirée** de la pioche, mais part **directement
  à la défausse** (surplus perdu) → les cartes de grosse pioche (*Master's Hand*,
  *Outnumbered*…) ne s'accumulent pas indéfiniment.

→ Optimiser son équipement = optimiser son deck. Le sertissage de gemmes nourrit
directement la **collecte** et le **marché**.

#### Pourquoi remplir TOUS les slots (cartes de suppléance, décidé juin 2026)

**Problème** : dans un deck-builder, un **petit deck** est souvent meilleur (on
revoit plus souvent ses meilleures cartes). Risque pour BRUTAL : le joueur équipe
**une seule arme** et laisse les autres slots vides pour garder un deck minuscule
et ultra-cohérent.

**Réponse (option retenue)** : on **étend la logique Tap/Brace aux pièces
d'armure**. Un slot **torse / gants / bottes** laissé vide injecte des cartes
**faibles** (Exposed / Bare Hands / Bare Foot) qui **diluent** le deck — exactement
ce qu'un petit-deck cherche à éviter. Résultat : **chaque emplacement rempli
améliore le deck** (on remplace une carte nulle par une carte d'item), sans jamais
imposer un build précis. C'est cohérent avec « deck = miroir de l'équipement » : un
nain torse/mains/pieds nus se bat mal, point.

Ces cartes restent **volontairement plus faibles** que n'importe quelle pièce
d'armure, même commune → on a toujours intérêt à équiper quelque chose. Elles sont
**exclues de la Maîtrise** (comme Tap/Brace) pour qu'on ne puisse pas en faire un
build. *(À enrichir plus tard : des **synergies cross-slots** arme + armure +
bague, pour récompenser le joueur qui combine au mieux — option « C » gardée en
réserve.)*

### Infinity Gauntlet

Bonus de combat déclenché quand les **cinq slots de bague** sont tous équipés.
N'est **pas** un set d'armure (pas de pièces nommées) : c'est un bonus transversal
qui récompense n'importe quelle combinaison de cinq bagues.

Effets actuels :
- **+1 carte piochée par tour**
- **+4 Force permanente** (bonus de dégâts fixe tout le combat)
- **+5 Agilité** (vitesse ATB)

Affiché en jeu par un badge doré « ♾ Infinity Gauntlet » en haut à gauche du
combat (avec tooltip).

### Twist nain (l'identité du combat)

- **Moteur principal : « Chaleur de Forge » avec SURCHAUFFE — implémenté.**
  Jauge qui **persiste** entre les tours et **se recharge** (+1/tour de
  base). Le combat **démarre forge froide (chaleur 1)** : la puissance vient du
  temps et de l'équipement, et on ne se brûle pas dès le 1er tour.
  Seuil de base **3** ; on peut le dépasser jusqu'à un plafond (**8**),
  mais au-dessus du seuil on **surchauffe** : on subit chaque tour
  **(chaleur − seuil)²** dégâts directs (ex. à 4 → 1, à 5 → 4, à 6 → 9). Tous ces
  réglages (énergie de départ, recharge, seuil, plafond) sont **modifiés par
  l'arbre de talents** — ex. *Stoked Coals* monte le seuil, *Deep Reserves* le
  plafond, *Ready Forge* l'énergie de départ. Monter en chaleur = jouer plus fort, mais
  brûler. La jauge est une
  **barre horizontale** posée à gauche du deck ; elle rougeoie et **pulse** en
  surchauffe (un **cadre en image fixe** viendra l'habiller plus tard).
- Gardés en réserve comme **archétypes de cartes** (pas la ressource générale) :
  **Runes-à-charger** et **Élan-de-l'Enclume**.
- **Régénération d'énergie (effet `chaleur`) — implémenté** : des cartes rendent
  de la Chaleur (énergie). 1re carte : *Sapphire Surge* (du *Sapphire Amulet*,
  collier), +2 Chaleur à 0 coût. Tension de design : pousser au-dessus du seuil
  donne de l'énergie tout de suite mais **fait surchauffer** au tour suivant.
- **Défense « Pierre » — CONFIRMÉ et implémenté** : la Pierre **persiste entre
  les tours** (≠ Blocage qui disparaît chaque tour). Les nains sont coriaces →
  le jeu défensif/tank devient une vraie stratégie.
- **Pierre permanente par tour — passif d'armure lourde (implémenté)** : certaines
  pièces très défensives **régénèrent de la Pierre au début de chaque tour**, tant
  qu'elles sont équipées. Ce n'est **pas** une carte à jouer : c'est un **passif
  gratuit et permanent**, exactement comme la **Force permanente** (`💪`). Affiché
  par une **icône d'armure DORÉE `🛡 +N`** en haut à gauche de l'écran (à côté du
  `💪`), plus un **flottant doré** sur le héros au début de chaque tour. Items
  concernés : **Siege Maul** (+2), **Blood Plate** (+4), **Forgemaster's Mail**
  (+5), **Crusader Plate** (+6), **Onyx Guard Plate** (+10). Renforce le jeu
  **tank** : l'armure se reconstitue d'elle-même. Technique : champ `pierreParTour`
  sur l'item (data/items.js), appliqué au début du tour du héros (systems/combat.js).
- **Trempe (« Quench ») — passerelle Chaleur → Pierre** :
  carte **gratuite** qui **vide toute la Chaleur** et la **fige en Pierre (×10 par
  point)**, puis la forge **refroidit (chaleur → 0)**. Récompense de jouer en
  **surchauffe** (plus on a chauffé, plus le bouclier est gros) et **fait retomber
  la surchauffe** d'un coup → mécanique qui **relie** les deux ressources naines
  (Chaleur ↔ Pierre). Apportée par la **Forgemaster's Mail** : 3× *Mail Armor*
  (7 Pierre × nb d'ennemis vivants, pour 1 Chaleur) + 1× *Quench* + 2× *Heavy
  Armor* (20 Pierre pour 2 Chaleur). La maille **donne 22 Pierre de départ** au
  combat.
- **Embrasement (« Dragon's Blaze ») — détonateur de feu** :
  carte qui **consomme TOUT le Feu** en cours sur les ennemis et le **convertit en
  dégâts instantanés (×2 par point de Feu)**, sur **tous les ennemis** (AOE). Ouvre
  un **combo « brûlure »** : on **empile le Feu**, puis on le **fait exploser d'un
  coup** au lieu d'attendre qu'il s'égrène tour par tour. Apportée par l'**Onyx
  Guard Plate** (build « dragon ») : 3× *Onyx Armor* (30 Pierre pour 2 Chaleur),
  1× *Dragon's Blaze* (4 Chaleur), 2× *Onyx Breath* (20 Feu sur tous, 3 Chaleur),
  1× *All Should Be Fire* (convert tous les statuts ennemis en Feu ×2). La plaque
  **donne 30 Pierre de départ** au combat.
- **Statuts (1er jet)** : effets qui durent dans le temps, affichés **sous la
  barre de vie**, apportés par des **cartes** (que l'équipement ajoute au deck).
  Implémentés :
  - **Poison** : ronge la cible en début de son tour, baisse de 1/tour, ignore la
    Pierre (ex. *Croc de basilic* → carte *Venom Stab*).
  - **Enflammé (feu) — propagation simplifiée (révisée 18/06/2026)** : ronge la
    cible chaque tour comme le poison (baisse de 1/tour, ignore la Pierre). **À la
    fin du tour du héros où une CARTE a posé du Feu**, chaque ennemi ainsi enflammé
    **répand la MOITIÉ de son Feu (arrondie au supérieur) à chacun de ses voisins
    vivants**, en **une seule vague simultanée** : le Feu reçu par un voisin ne se
    propage pas à son tour → **jamais de réaction en chaîne**. La propagation n'a
    lieu **qu'une fois, le tour où la carte est jouée** (pas à chaque tour tant qu'il
    reste du Feu, et un ennemi déjà mort ne répand rien). Ex. : 3 ennemis 1-2-3,
    *Lava Hammer* (Feu 4) sur le centre → fin de tour : **+2 sur le 1 et +2 sur le
    3**. *Onyx Breath* (Feu 8 sur les 3) → fin de tour : **12 / 16 / 12** (chacun
    garde ses 8 et reçoit 4 par voisin vivant). Ex. d'arme : *Magma Hammer* →
    carte *Lava Hammer*.
  - **Saignement (sang)** : applique des **ticks** à l'ennemi. Chaque tour
    l'ennemi prend **1 dégât plat** et perd 1 tick. La vraie puissance vient du
    **combo** : frapper un ennemi qui saigne avec une carte qui a elle-même un
    effet sang → les ticks actuels font des **dégâts bonus immédiats** (autant
    de dégâts que de ticks restants), et les ticks **restent** et **s'empilent**
    avec les nouveaux. Un ennemi en vie ne vaut rien — une carte pure dégâts ne
    déclenche pas ce bonus. Ex. : ennemi à 5 ticks, attaque « 2 dégâts + 3
    saignement » → 2 + 5 (bonus) = 7 dégâts, sang passe à 8.
    **Le saignement ne soigne plus le héros** — SAUF via le **set de Sang**
    (vampirisme + cartes de soin, cf. plus bas) : c'est l'« item spécifique » prévu.
    **Ordre** : poison, puis feu, puis saignement. Si l'ennemi meurt du poison
    ou du feu avant, il ne saigne plus ce tour-là.
  - **Étourdissement (stun) — implémenté** : l'ennemi **saute ses tours** (n'attaque
    pas, **aucune animation d'attaque**) tant que son compteur de stun > 0 ; il
    baisse de 1 à chaque tour sauté. **Cumulable** (les ticks s'additionnent →
    plusieurs tours). Affiché en badge `💫 N` sous l'ennemi (N = tours restants), et
    son intention d'attaque est masquée. Ex. *Tower Shield* (bouclier) → carte
    *Shield Bash* (10 dégâts + stun 3).
  - **Confusion (éblouissement) — implémenté** : l'ennemi **ébloui** voit son action
    partir **AU HASARD** à la résolution — **quelle que soit** son type d'action :
    - une **attaque** frappe le héros, un autre ennemi ou lui-même ;
    - un **soin** atterrit sur un allié au hasard **ou sur le HÉROS** (le caster soigne
      son adversaire par erreur) ;
    - un **buff de Hâte** (normalement tout le groupe) ne va plus qu'à **UN seul**
      bénéficiaire au hasard — un allié **ou le héros** (il accélère son ennemi !).

    La puissance ne change pas, seul le **destinataire** devient aléatoire → redoutable
    à plusieurs ennemis (ils se soignent/tapent/accélèrent au mauvais endroit).
    **Animation de bascule (16/07/2026)** : pour un ennemi **à distance** (chaman…),
    le **fil** de son sort part d'abord vers la cible **affichée** (le trait vert
    habituel), puis **dévie** nettement vers la cible **réelle** avant que l'effet ne
    s'applique — on voit donc clairement qui est finalement touché. Compteur en
    **tours**, baisse de 1 par tour de l'ennemi, **cumulable**. Badge `✨ N` sous
    l'ennemi. Vient des cartes de **lumière** du set *Chevalier Croisé* et de son bonus
    de panoplie.
- **Actions au RALENTI** : chaque action (ennemi qui attaque, etc.) se joue **une
  à la fois**, avec une petite pause, pilotée par l'**initiative** (voir la section
  *Initiative / vitesse* plus haut) — on comprend ce qui arrive.

### Courbe rareté ↔ énergie : des cartes de plus en plus chères et fortes (principe, 25/06/2026)

Principe de balance qui guide **tout le contenu à venir** : **plus la rareté d'un
équipement monte, plus ses cartes coûtent cher ET frappent fort**. Ça va de pair
avec la montée de la **Chaleur** (l'énergie par tour) au fil de la partie : un
joueur qui progresse a **plus d'énergie à dépenser**, il lui faut donc des cartes
à la hauteur — sinon il « gaspille » son énergie en petits coups.

- **Barème indicatif** : on vise ≈ **12 dégâts par point de Chaleur** pour une carte
  de **dégâts purs**. Une carte à **4 Chaleur** « vaut » donc ≈ **48 dégâts**.
- **Les statuts paient une partie de la note** : une carte peut rendre **moins de
  dégâts bruts** si elle ajoute du **contrôle** (étourdissement, gel, poison…).
  Ex. **Seismic Slam** (arme 2 mains rare, *Siege Maul*) : **4 Chaleur → 40 dégâts
  + 2 étourdissement**. Les 8 dégâts « manquants » (48 → 40) sont payés par les
  **2 tours de stun**, et une arme **à deux mains** a le droit de taper plus fort
  (elle occupe les **deux** emplacements de main).
- **Conséquence pour le design** : on **réserve les grosses cartes chères aux
  raretés élevées**, et on garde les cartes **bon marché / faibles** pour le début
  et le **deck de suppléance**. La montée en difficulté n'est pas « plus de petits
  coups » mais « **des coups plus gros à placer au bon moment** ».

### Fuir un combat (option de repli, 26/06/2026)

Sous le bouton **End Turn**, un petit bouton **Flee** (son tiers droit) permet de
**quitter un combat**. Clic (ou touche **F**) → **confirmation** (action sans
retour). Si on valide :
- **Condition** : la fuite n'est possible que si on **n'a joué AUCUNE carte ce
  tour-ci**. Dès qu'une carte est jouée, le bouton **se grise** jusqu'au tour
  suivant (on s'est engagé dans l'action — on ne peut plus se défiler).
- La **chance de réussite dépend du nombre de monstres VIVANTS** : 1 → **1/2**,
  2 → **1/3**, 3 → **1/4**, 4 → **1/4**, 5 → **1/5** (le % est affiché dans la
  confirmation). Plus il y a d'ennemis, plus c'est dur.
- En cas d'**échec**, un message le signale et on **passe simplement son tour**
  (les ennemis jouent).
- En cas de **réussite** : on **sort du combat sans or ni butin** — on a détalé
  sans fouiller les corps. Mais **l'XP des ennemis qu'on a ABATTUS avant de
  fuir est acquise** (09/12/2026) : ces monstres-là sont bien morts de notre
  main, le travail est fait. Elle s'affiche dans la **même fenêtre que la
  victoire** (barre d'XP animée), titrée **« Repli »** au lieu de « Victoire ! ».
  Si on n'a tué personne, rien ne s'affiche. Une **période de grâce** évite de
  retomber aussitôt dans un combat (comme en passant une porte).

Intérêt : une **soupape** face à un groupe trop dur, au prix du butin — un choix
**risqué** (l'échec coûte un tour) plutôt qu'une sortie garantie. Et garder l'XP
des tués rend le repli **tactique** plutôt que punitif : abattre les deux
premiers d'un groupe de cinq puis filer devient une vraie option, au lieu de
« tout ou rien ».

### Cartes en main : agrandies puis rangées (02/07/2026)

Survoler une carte (souris) ou la sélectionner (clavier) l'**agrandit** — elle passe
même **devant les monstres** pour que le texte soit bien lisible. Elle se **range**
dès qu'on la quitte :
- à la **souris** : en sortant le pointeur de la main (avant, elle restait en grand) ;
- au **clavier** : **Échap** une fois **range** la carte et pose le curseur sur
  **End Turn** (sans l'activer) → on **revoit toute la scène** (pratique pour lire une
  info sur un monstre). Une **2ᵉ** pression d'Échap ouvre le **menu pause**.

### Cartes « combo » (récompensent une mise en place)

Plusieurs cartes ont un effet RENFORCÉ selon l'état de la cible ou du héros :

- **Weakness Exploitation** (Basilisk Fang) : 16 dégâts, **DOUBLÉS** si la cible
  porte au moins un malus (poison, feu, saignement, étourdissement, gel). Remplace
  l'ancienne carte *Wound Opening*. `degats-execution`.
- **Poison Dance** (Basilisk Fang, AOE) : **3 frappes** de 3 dégâts sur tous,
  + poison à chaque frappe — **1** normalement, **2** si l'ennemi était **déjà
  empoisonné** au début de la carte. `danse-poison`.
- **Explosion Of Poison** (Basilisk Fang) — **détonateur de poison répétable** :
  inflige des dégâts **égaux aux doses de poison de la cible**, à la **cible ET ses
  voisins directs**, puis **+2 poison** à chacun. Le poison **n'est PAS consommé** →
  on peut **rejouer la carte** chaque tour (≠ l'Embrasement du feu, qui vide tout).
  Combo Croc de basilic : empiler le poison (6× *Venom Stab*) puis le faire exploser
  en boucle. `explosion-poison`.
- **Armor Forging** (Magma Hammer, AOE) : **10 brûlure** à tous ; un ennemi **déjà
  en feu** en reçoit le **double**, puis **toute sa brûlure est consommée et forgée
  en Pierre** pour le héros (1 brûlure = 1 Pierre). `forgeage`.
- **All Should Be Fire** (Onyx Guard Plate, AOE) : **convertit TOUS les statuts**
  de chaque ennemi (poison, feu, sang, stun, gel, hâte) en Feu × 2. Un ennemi
  avec 3 stun + 5 poison → 16 de brûlure. `tout-en-feu`.
- **Stacking Shield** (Tower Shield) : **double la Pierre actuelle** du héros.
  Juste après une longue série de Shield Wall, c'est un multiplicateur massif. `doublerPierre`.
- **Mail Armor** (Forgemaster's Mail) : **7 Pierre × nombre d'ennemis vivants**
  (scalait avec la menace). 3 ennemis → 21 Pierre. `pierre-par-ennemi`.
- **Pickaxe Jab** (Miner's Pick) : 3+3 dégâts ; si la cible **meurt**, un 3e coup
  de 3 part sur un **autre ennemi au hasard**. `coup-de-grace`.
- **Rusty Cleave** (Rusty Axe) : 6 à la cible + **4 à chacun des deux voisins**
  directs. `cleave-adjacent`.
- **Splash Strike** (Forge Hammer) : 15 à la cible ; chaque voisin a **50 %** de
  prendre 5 brûlure. `brulure-adjacent`.
- **Frost Cascade** (Perfect Frost Ring) : 8 dégâts + 3 Gel ; si la cible était
  **déjà gelée**, le coup **rebondit** sur l'ennemi suivant, et ainsi de suite tant
  que chaque cible touchée était déjà gelée (chaîne de gel). `gel-cascade`.

### Cartes de tempo / conversion (gèrent l'énergie et la main)

Un sous-ensemble de cartes ne fait ni dégât ni Pierre : elles **manipulent les
ressources** (énergie, main, vitesse). Elles donnent de la profondeur aux builds
sans surcharger le combat de dégâts.

- **Outnumbered** (Mail Glove) : pioche **1 carte par ennemi vivant**. `piocher-par-ennemi`.
- **Forge from Ashes** (Onyx Glove) : défausse la main et **repioche autant** de
  cartes (relance propre, sans brûler). `refaire-main`.
- **Mail Advantage** (Mail Glove/Boots) : **8 Pierre + 2 tours de Hâte** (liant tank/tempo).
- **Second Wind** (Swift Boots) : échange **5 tours de Hâte → 3 Chaleur**
  (rien sous 5 Hâte). `celerite-vers-energie`.
- **Fire Boost** (Onyx Boots) : transforme **4 ticks de Feu du héros → 2 Chaleur**
  (rien sous 4 Feu). `feu-vers-energie`.
- **Boost** (Onyx/Mail Boots) : +3 Chaleur gratuite.

### Set Chevalier Croisé : lumière & Confusion

Set **rare** à 3 pièces (Crusader Plate / Gauntlets / Greaves) : **contrôle par
Confusion** (cf. statut *Confusion* plus haut) **+ soutien lumineux** (soin,
purification, Pierre). Peu de dégâts bruts, beaucoup d'utilité. Cartes :
- **Armor of light** (torse) : 6 Pierre + éblouit l'ennemi **le plus proche** (2 Confusion).
- **Blinding Flash** (torse, AOE, coût 5) : 2 Confusion à **tous** les ennemis.
- **Holy light** (torse) : **soigne 30 PV** (le pan « soutien »).
- **Halo Burst** (gants, AOE) : **+1 Confusion** à chaque ennemi **déjà confus**
  (amplifie la mise en place). `confusion-si-confus`.
- **Lay on Hands** (gants) : retire **1 malus du héros** au hasard. `purifier-hero`.
- **Kick of light** (bottes) : 6 dégâts + 1 Confusion.

**Combo** : éblouir en masse (*Blinding Flash* / *Armor of light*), puis **amplifier**
avec *Halo Burst* sur tous les confus. Le **bonus de panoplie** : tout attaquant de
mêlée a **50 % de chance** d'être ébloui (1 Confusion). La Crusader Plate donne
**+30 Pierre de départ** (skin provisoire = nain de base, à dessiner).

### Set de Sang : sacrifice & vampirisme (rare)

Set **rare** à 3 pièces, à coupler à une **arme à saignement** (War Axe, Blood
Ring…). On **paie en sang** (PV **directs** — la Pierre ne protège PAS de son propre
sacrifice) pour empiler du saignement de masse, puis on le **convertit** en soin /
Pierre / énergie / contrôle. Très gros **sustain**. Cartes (combo inter-pièces) :
- **Sanguine Guard** (torse, coût 1) : par point de saignement TOTAL, **+3 Pierre
  ET +2 PV de soin**. `pierre-par-sang` + `soin-par-sang`.
- **Bloodbath** (torse, AOE) : le héros **perd 10 PV** (directs), puis 5 saignement à tous. `auto-degats`.
- **Drink blood** (torse, AOE) : sacrifice **20 PV** → 10 dégâts + 1 saignement à
  tous ; **+20 PV par ennemi tué** par ce coup (cumulable). `boire-le-sang`.
- **Open Veins** (gants) : le héros **perd 10 PV** (directs), 4 saignement à la cible.
- **Contagion** (gants) : les **deux voisins ÉGALISENT** leur saignement sur celui
  de la cible (montée comme descente). `contagion`.
- **Blood Absorption** (gants) : soigne **5 PV par saignement TOTAL**, puis **efface
  tout** le saignement ennemi. `absorption-sang`.
- **Blood Slide** (bottes, AOE) : **étourdit 2 tours** tous les ennemis qui saignent. `stun-si-sang`.
- **Blood Rush** (bottes) : **1 Chaleur par 5 points** de saignement total. `chaleur-par-sang`.

**Boucle type** : *Bloodbath*/*Drink blood* posent du saignement partout (en payant
des PV) → *Contagion* égalise → *Sanguine Guard* rend Pierre+soin, *Blood Slide*
verrouille, *Blood Absorption* encaisse le tout en gros soin. Le **bonus de
panoplie** (vampirisme) soigne en plus à chaque combo de saignement. La **Blood
Plate** donne **+20 Pierre de départ** (skin provisoire = nain de base, à dessiner).

### Items génériques & métas d'archétype (commons / uncommons)

Au-delà des sets rares/épiques, un **large socle d'items communs et uncommon**
(armes, armures, bottes, gants, **bagues**, colliers, et **main seconde / off-hand** :
boucliers, grimoires, sceptres, torches) alimente des **archétypes** qu'on assemble
en combinant des objets — façon *Slay the Spire* / *Monster Train*. La **main seconde**
(slot « Off », catégorie `bouclier`) penche défense / utilité / caster pour compléter
l'arme principale ; signatures off-hand : *Fireball* (feu AOE), *Rally* (Force+pioche),
*Aegis* (Pierre+régén), *Arcane Surge* (dégâts AOE+énergie).
Principe (validé 19/06/2026) :
- Les **commons** donnent surtout des **cartes de base PARTAGÉES** (réutilisées par
  beaucoup d'items) : *Strike, Slash, Heavy Blow, Guard, Iron Wall, Poison Dart,
  Ice Shard, Ember, Gash, Spark, Nimble Hands, Flex, Stone Fist, Regenerate*…
- Chaque **uncommon** porte **1-2 cartes « signature »** qui définissent son
  identité (parfois partagées entre 2-3 objets du même archétype) ; un **common**
  en a de temps en temps.
- Les archétypes **alimentent les sets rares** : poison → *Basilisk Fang*, feu →
  *Onyx*, saignement → *Blood*, gel → *Frost*, énergie → *Sapphire*, bloc → *Mail*.

**Nouvelles métas (mécaniques moteur ajoutées)** :
- **Force** (`force`) — buff qui ajoute **+N à chaque coup de MÊLÉE** du héros pour
  tout le combat (affiché 💪). ⚠ N'affecte **pas** les sorts ni les attaques à
  distance (`portee: "range"` sur la carte — ex. *Poison Dart, Ice Shard, Fireball,
  Arcane Bolt, Drain…*). Énorme avec le **multi-hit de mêlée** (*Double Strike*,
  *Flurry* : +Force par coup). Sources : *Flex, Power Strike, Empower, Bloodrage*.

  **La carte le DIT (28/07/2026)** : un écusson en bas à GAUCHE annonce la portée —
  **`cac`** (rouge, la Force s'ajoute) ou **`dist`** (bleu, elle ne s'applique pas).
  Il ne s'affiche que sur les cartes qui infligent des **dégâts directs** : sur un
  bouclier, un soin ou un poison pur, la Force n'a rien à dire. En face, en bas à
  DROITE, l'écusson **`tous`** signale une carte qui frappe tout le monde (AOE).
  L'écusson lit la **même fonction** que le moteur (`porteeCarte` / `carteFrappe`
  dans `systems/combat.js`) : il ne peut donc pas mentir. La portée d'une carte se
  règle dans l'Excel, onglet `Cartes`, colonne **Portée**.

  ⚠ **Corrigé au passage** : *Poison Dance* (Croc de basilic) et *Drink Blood*
  (Plate de sang) sont des attaques de MÊLÉE mais calculaient leurs dégâts sans la
  Force — deux exceptions muettes. Elles la prennent maintenant comme les autres.
  À surveiller : *Poison Dance* frappe **3 fois tous les ennemis**, donc la Force
  y compte **9 fois** (convention du moteur : +Force **par coup**, comme *Double
  Strike*). C'est cohérent, mais ça en fait la carte qui profite le plus d'un
  build Force — un chiffre à relire dans l'onglet `Cartes`.
- **Stone Fist** (`pierre-vers-degats`) — inflige des **dégâts = ta Pierre actuelle**
  (sans la consommer) : transforme un build bloc (*Mail*, armures) en attaque
  (« Body Slam »). Sources : *Stone Fist, Earthshatter, Stonetread/Stone Hammer*.
- **Régénération** (`regen`) — fonctionne comme le **poison à l'envers** : au début
  de chaque tour, soigne **N PV** puis perd **1 stack** (8 regen → soin 8 ce tour,
  soin 7 le suivant, etc.). Affiché ❤N. Sources : *Regenerate, Aegis*. À venir :
  une **Regen permanente** (ne décroît pas) affichée en haut à gauche, comme
  la Force permanente.
- **Shatter** (`degats-si-gel`) — dégâts **+bonus si la cible est gelée** (paie le gel).
- **Execute** (`degats-si-faible`) — dégâts **doublés sous 50 % de PV** (achève).
- **Épines** (passif `frappeMelee` de dégâts) — l'attaquant **se blesse** en frappant
  (ex. *Spiked Armor* : 2 dégâts de rétorsion).

**Révision Excel (juin 2026) — reworks & nouvelles mécaniques** :
- **Drain** (Vampiric Pendant) — **consomme tout le Saignement** de la cible, **soigne
  d'autant** de PV, et **+1 Chaleur** (`drain-sang`). Carte combo avec *Gash*.
- **Bonus ennemis (statuts positifs)** — système **générique** (`CLES_BONUS_ENNEMI`,
  aujourd'hui juste la **Hâte alliée**). Deux usages :
  - **Dissiper** (`supprimer-bonus`) — retire un bonus au hasard ; si réussi, **+4 Regen**
    au héros. Sources : *Lay on Hands* (réécrite), *Glory Strike*.
  - **Voler** (`voler-bonus`) — le héros **prend** le bonus (la Hâte alliée → sa propre
    célérité). Source : *Gimme That*.
- **Nimble Hands** (réécrite) — pioche 1 carte **et gagne en Pierre le double de son coût**
  (`piocher-pierre`).
- **Riposte** (`riposte`, statut héros) — renvoie à l'attaquant les **dégâts de MÊLÉE**
  reçus (pas les attaques à distance), **−1 tick par renvoi**. Source : *Rebound*.
- **Hâte permanente** (`hatePerm`) — Hâte qui **ne s'écoule pas**. *Long Run* en ajoute
  **+1/tour tout le combat** (cumulable) : la vitesse **monte** progressivement.
- **Tour bonus** (`toursBonus`) — le héros **enchaîne un tour de plus** sans laisser
  agir les ennemis (jauge d'initiative remplie en fin de tour). Source : *Unstoppable*.
- **Set Stone Age** — compteur `cartesPierre` (cartes pierre jouées : *Stone* = 1,
  *Many Stone* = 3). Les combos lisent ce total : *Stone Coagulation* (Pierre = compteur),
  *Pebble Sale* (pioche = compteur/6, borné 1–6), *Melt Stones* (énergie = compteur/8, borné 1–6).
- **Énergie aléatoire** (`chaleur-aleatoire`) — *Roll 1 Dice* (0–3), *Roll 2 Dice* (1–5).
- **Pioche filtrée** (`pioche-filtre`) — *Lucky Draw* : pioche 3, garde les cartes **< 3 Chaleur**.
- **Soin par cible** (`degats-soin-cible`) — *Healing Cleave* : dégâts AOE + soin par ennemi touché.
- **Anti-feu héros** (`retirer-feu-hero`) — *Fresh Wind* : retire des ticks de brûlure au héros.

**Armes à DEUX MAINS (nouvelles)** — pas d'off-hand → plus de cartes (7-8) et
valeurs **~1.5×** les armes à une main, chacune avec son **combo** :
- **Claymore** (Uncommon) — Force qui monte + multi-coups. *Decisive Strike*
  (`degats-si-force`) : dégâts **doublés si Force ≥ 6**.
- **Halberd** (Uncommon) — allonge (transperce cible + ennemi derrière) + contrôle (gel).
- **Siege Maul** (Rare) — tank Pierre. *Tremor* (`stun-si-pierre`) : étourdit toute la
  rangée **si la Pierre ≥ 20** ; *Stonestrike* convertit la Pierre en dégâts.
- **Great Scythe** (Epic) — saignement + exécution + récolte. *Harvest*
  (`soin-par-ennemi-saignant`) : soigne **par ennemi qui saigne** ; *Soul Reap*
  (`recompense-mort`) : si la cible meurt, **+Force et soin** (récolte d'âme).

> **Revue dans l'Excel** : tout nouvel item/carte porte un champ `nouveau: true`
> dans le code ; le générateur du catalogue **surligne ces lignes en jaune** pour
> que Brioche les relise facilement. (À retirer une fois validés.)

## Items, butin & inventaire (1er jet implémenté)

- **Butin par monstre** : chaque ennemi a une table (`butin`) — de l'**or** + des
  **objets**, chacun avec une **rareté de drop** (probabilité). Le gobelin lâche
  2–3 or et de l'**XP**, parfois sa pioche, rarement une bague. Le loot s'affiche
  dans une **fenêtre de butin** en fin de combat (clic / Espace pour récupérer).
  À l'ouverture, la **barre d'XP du héros se remplit** (montée animée du gain) et
  **« explose » en doré** à chaque palier de niveau — animation zappable (clic /
  touche) ; un son de level up se jouera dès que le fichier sera fourni.
- **Inventaire façon Diablo** (touche **B**) : un **sac** en cases ; chaque objet
  a une **empreinte** (l×h) et prend de la place. Le sac est **petit au départ**
  et s'**agrandira** avec des sacs (loot/craft). Rangement automatique pour l'instant.
  Lignée de sacs (rangées ajoutées) : Leather Pouch **+1**, Big **+2**, Huge **+3**,
  Backpack **+4**, Bottomless Bag **+6** (épique), Master Miner's Bag **+10** (légendaire).
- **Poupée d'équipement** (« sur soi ») : **arme1 + arme2** (2 mains, ou 1 main +
  bouclier), **armure** (= skin), **gants**, **bottes**, **collier**, **5 bagues**,
  **sac à dos**. Catalogue dans `jeu/data/items.js`.
- **L'équipement = des CARTES** (décision du 13/06/2026) : il définit le **skin**
  (armure) et les **cartes** injectées dans le deck (deck = miroir de l'équipement).
  Il ne donne **pas de stats chiffrées** — les CHIFFRES viennent de l'**arbre de
  talents** (voir section *Progression*). La bulle d'un objet montre **ses cartes**.
  On part avec un stuff de base ; on s'équipe ensuite **via le sac** (plus de touches R/E).
- **Armure de départ** : certains items donnent de la **Pierre** dès le début du
  combat (champ `armureDepart`). Cette Pierre persiste comme les autres. Exemples :
  *Traveler's Garb* (+8), *Blood Plate* (+20), *Forgemaster's Mail* (+22),
  *Crusader Plate* (+30), *Onyx Guard Plate* (+36). C'est le remplacement des stats
  de défense statiques — la différence de niveau se lit directement sur la barre
  Pierre dès le premier tour.
- **Bottes : deux stats distinctes (refonte juin)** — à ne pas confondre :
  - **Agilité** (`agilite`, plat) = **vitesse d'ATTAQUE** en combat (base **10**,
    cumulée avec l'agilité des talents). Les bottes en donnent un montant fixe
    (*Worn* +1 … *Onyx* +18) ; passe par `stats.agilite` au lancement du combat.
  - **Vitesse de déplacement** (`vitesseDeplPct`, **%**) = bonus de **déplacement en
    EXPLORATION** (base **160**), appliqué en pourcentage (*Worn* +5 % … *Onyx* +50 %).
    Recalculé dans `appliquerEquipement` (`heros.vitesseEquipPct`) ; le déplacement
    devient `heros.vitesse × (1 + pct/100)`. Talents/items pourront aussi pousser la base.
- **Combo de dagues** (`comboArme` sur l'arme principale, +Force au début du combat) :
  - **Twin Daggers** : +3 Force permanente si la **même** Twin Dagger est en off-hand
    (type `memeArme`, nécessite Ambidextrie).
  - **Basilisk Fang** : +5 Force permanente si **une autre dague** est en off-hand
    (type `dagueOffhand` ; les dagues portent `sousType: "dague"`).
  Affiché dans la bulle de l'arme comme un bonus de set. Helper `comboArmeActif`.
- **Passifs individuels d'items** : en plus des sets, un item peut avoir son propre
  **passif déclencheur**. Ex. *Tower Shield* — quand le héros est frappé en mêlée,
  il gagne **+2 Pierre** (s'empile avec le passif du set Onyx si les deux sont actifs).
  Déclaré dans `passifPropre` sur l'item, collecté et passé à `combat.passifs` au
  lancement du combat.
- **Sets d'armure (bonus de panoplie)** : porter **toutes les pièces d'armure d'un
  set** (torse + gants + bottes — **l'arme ne compte PAS**) débloque un **bonus
  passif** déclenché par un **événement de combat**. Données dans `SETS`
  (`jeu/data/items.js`), appliquées via `combat.passifs`. Cinq sets aujourd'hui,
  chacun avec sa **thématique** :
  - **Onyx** (feu) — déclencheur *frappeMelee* : quand le héros est frappé en
    mêlée, l'attaquant prend **3 brûlure** (sans propagation).
  - **Mail** (tank) — déclencheur *debutCombat* : au tout début du combat, le héros
    gagne **10 Pierre par ennemi** rencontré (s'empile sur l'armure de départ de la
    Forgemaster's Mail → on entre d'autant plus blindé qu'on est en surnombre).
  - **Chevalier Croisé** (lumière) — déclencheur *frappeMelee* : quand le héros est
    frappé en mêlée, l'attaquant a **50 % de chance** d'être **ébloui (1 Confusion)**
    → il risque de frapper ses propres alliés. Complète les cartes de Confusion du set.
  - **Sang** (saignement) — déclencheur *saignementCombo* : chaque fois qu'un
    **combo de saignement** inflige des dégâts bonus (frapper un ennemi qui saigne
    déjà avec une carte de saignement), le héros est **soigné d'autant**
    (**vampirisme**). C'est la **réintroduction du soin par saignement**, réservée
    par le concept à un « item spécifique » — ici, gated derrière le set complet.
  - **Stone Age** (pierre) — déclencheur *paliersPierre* : à chaque **palier de 10
    cartes « pierre »** jouées dans le combat (compteur `cartesPierre`, *Stone* = 1,
    *Many Stone* = 3), **tous les ennemis sont étourdis 1 tour**. Récompense d'empiler
    les cartes pierre (set Stone Armor + Stone Glove + Stone Boots).
- **Bulle d'info** : au survol d'un objet (sac OU marchand), on voit le **visuel
  des cartes** qu'il ajoute au deck (mini-cartes, même rendu que le deck) → on sait
  ce qu'on récupère / achète. **Au survol d'un SLOT d'équipement VIDE** (main, off,
  torse, gants, bottes), la même bulle montre les **cartes de suppléance** que ce
  slot nu injecte dans le deck (Tap, Brace, Exposed, Bare Hands, Bare Foot) → on
  comprend d'où viennent ces cartes faibles et qu'équiper le slot les remplace.
- **Vente au marchand** : on peut revendre les objets du sac contre de l'**or**
  (prix selon la rareté : commun 2, uncommon 4, rare 6, épique 15, légendaire 40). Trois façons
  de vendre : via la liste **« Sell items »** ; ou en **glissant un objet du sac
  sur la fenêtre du marchand** (vente directe). Un choix **« Sell all… »** (dès
  2 objets) vend tout le sac d'un coup, **après une confirmation** dont le défaut
  est « Non ». Pour les objets **rare et au-dessus**, chaque vente demande une
  **confirmation** (évite de vendre un bon objet par mégarde) — désactivable dans
  l'onglet **Interface** du menu pause.
- **Navigation des menus marchand** : **Échap** dans un **sous-menu** (une
  catégorie d'achat, la liste de vente, une confirmation) **revient au menu
  parent** au lieu de quitter la boutique ; il ne **ferme la boutique** qu'au
  **menu racine** (comme « Leave »). Convention générique du système de dialogue
  (`surEchap`) : un sous-menu déclare son menu de retour. Le **curseur retrouve sa
  place** : revenir d'une confirmation (ou y revenir après un achat/une vente)
  **resélectionne l'objet** où on était, et remonter d'un cran resélectionne la
  catégorie / l'entrée d'où l'on venait (l'index de la ligne est mémorisé et
  rejoué au `selInitial` du dialogue).
- **Glisser-déposer dans le sac (façon Windows)** : on **appuie** sur un objet, on le
  **déplace en gardant le bouton enfoncé** (l'objet suit la souris), et on **relâche**
  pour le déposer — sur une case (réorganisation), un slot (équiper), la fenêtre du
  marchand (vendre) ou **dans le vide** hors de toute fenêtre (jeter, confirmation pour
  les objets rares). Lâché ailleurs = l'objet **revient à sa place**. **Échap** annule.
  Au **clavier** : flèches/WASD pour le curseur, **Entrée** pour soulever/poser.
- **Vignettes d'objets** : un objet s'affiche par un **carré de couleur** bouche-trou
  tant qu'il n'a pas de dessin, et par sa **vraie vignette** dès qu'il en a une — et
  ce **partout d'un coup** (sac, emplacements équipés, marchand, coffre, butin, forge,
  livre d'artisanat, parchemins, hôtel des ventes) : il suffit de renseigner le champ
  `image` de l'objet dans `jeu/data/items.js`. Les **ressources** (minerais, bois,
  cuirs) ont les leurs depuis longtemps ; les **armes et armures** arrivent une par
  une, à mesure que Brioche les dessine. Le dessin source est du pixel art de 32×32 :
  il passe par **`outils/vignette_item.py`**, qui l'agrandit d'un **facteur entier**
  (un pixel devient un carré net — un agrandissement « à la virgule » le rendrait
  flou) et le centre sur une vignette au format des autres. Les sources restent dans
  `images/items/sources/`. ⚠ L'image est toujours affichée **entière** (`contain`) :
  c'est la **forme du dessin** qui décide de la place qu'il prend, pas celle du
  fichier. Une hache dessinée **en diagonale** restera donc petite dans une case
  haute du sac, quelle que soit la taille du PNG — pour remplir la case, il faut la
  dessiner **debout**, manche vertical. *(Première : la Hache rouillée, 09/12/2026.)*
- *À venir* : navigation clavier complète, vignettes pour le reste de l'équipement,
  agrandissement du sac, prix d'**achat** (le marchand de test est encore gratuit).

## LE FOU DU ROI — rencontre-énigme (27/07/2026)

Ce n'est pas un combat, c'est un **pari**. Il surgit à **n'importe quelle
profondeur** (0,1 % par rencontre de mine — tirage dédié dans `declencherRencontre`,
il n'est dans le pool d'aucune zone) et **propose un marché** avant toute chose.

**Mise en scène.** Le **combat démarre d'abord**, comme n'importe quelle rencontre :
on voit contre qui on se bat. Il reste **gelé une seconde** (aucune action possible,
ni souris ni clavier), puis le Fou coupe la bagarre et son marché s'affiche
**par-dessus le combat**. Tant qu'on n'a pas répondu, rien ne bouge.

**Niveau 10 · 100 PV.** Tant qu'il marchande, **il ne frappe jamais** (attaque 0) —
et pour cause : il s'enfuit avant même d'en avoir l'occasion. Le danger n'est pas
ses coups, c'est ce qu'il vous coûte. **Une seule exception, la RANCUNE** (voir
plus bas) : là il reste, et il frappe à **60 par attaque**.

- **Accepter** (et avoir la somme) → l'or part vraiment, il s'en va en riant, et
  le combat se conclut sans un coup échangé (résultat `"depart-monstre"`).
- **Accepter sans avoir la somme** → il n'attend pas : c'est **exactement comme un
  refus**, le combat reprend.
- **Refuser** → combat, mais **UN SEUL tour** pour l'abattre (`fuiteApresToursHeros`) :
  100 PV à sortir d'un coup. Ensuite il s'échappe.
  - touché sans être tué → il **vole 200 🪙** en partant ;
  - pas touché du tout → il s'éclipse sans rien prendre ;
  - **abattu** → il ne revient **plus jamais** de la partie, et lâche un butin
    **garanti** : 5 000 🪙 + 10 rubis + 10 émeraudes + 10 saphirs + 10 diamants
    + 1 onyx + 1 sunstone.

**Le marché monte à chaque fois qu'on cède** : 500 🪙, puis 2 000, puis 10 000.
Au **3e paiement seulement**, il récompense enfin la crédulité — 50 000 XP,
10 onyx, 10 sunstone, 20 bois enchantés, 20 cuirs étranges — puis prévient :
« notre prochaine rencontre sera moins plaisante ».

Ce cadeau passe par la **fenêtre de butin**, exactement comme après une victoire :
il n'y a pas eu un seul coup échangé, mais on doit VOIR ce qu'on empoche. C'est à ça
que sert `ouvrirButin({ or, xp, items })`, la fenêtre de butin avec un contenu déjà
connu — réutilisable pour tout gain hors combat.

### La fenêtre de butin : des TAS, et un rangement partiel (27/07/2026)

- **Un tas par objet.** Les exemplaires identiques sont regroupés en UNE ligne avec
  sa quantité (« Onyx ×10 »), ramassée d'un seul geste. Avant, le cadeau du Fou
  faisait 60 lignes à cliquer une par une.
- **Le rangement suit la taille de pile du sac**, pilotée par le talent *Ore Hauler*
  (base 5, +5 par rang jusqu'à 30) : 10 onyx font 2 piles de 5 sans le talent, une
  seule pile de 10 avec.
- **Si le sac ne peut pas tout prendre**, il prend le MAXIMUM possible et **le reste
  attend dans la fenêtre** (la ligne affiche ce qui reste). On peut alors faire de la
  place dans l'inventaire — ouvert juste à côté — et reprendre, ou abandonner le reste
  en fermant. Rien n'est perdu en silence.
- **« Tout prendre » PRÉVIENT avant de faire perdre quoi que ce soit** : s'il reste
  des objets faute de place, une confirmation dit combien ne rentrent pas. *Faire de
  la place* (choix par défaut) laisse la fenêtre ouverte ; *Tant pis, on part* ferme
  et le reste est perdu. On ne quitte donc jamais un butin par accident.
- Côté code : `rangerObjets(inv, id, n)` (`systems/inventaire.js`) range jusqu'à `n`
  exemplaires et renvoie **combien sont entrés**. `ajouterObjet` reste la version
  tout-ou-rien pour le reste du jeu.

**LA RANCUNE** — la rencontre d'après. Il ne marchande plus, **et il ne fuit plus** :
c'est le seul vrai combat de toute son histoire, et il cogne à **60 par attaque**
(`ATTAQUE_RANCUNE`). Son butin garanti reste le même s'il tombe.

- **État** (survit à la sauvegarde) : `jeu/systems/fou.js` — nombre de paiements,
  cadeau déjà donné, tué ou non. Chiffres réglables en tête du fichier.
- **Fiche du monstre** : `jeu/data/ennemis.js` (+ onglet `Monstres` de l'Excel).
  Son butin garanti passe par `butinFixe`, qui court-circuite tout tirage.
- **Déroulé** (dialogues, paiements, vol, récompense) : `principal.js`,
  section « LE FOU DU ROI ».
- **Mécaniques réutilisables** (utiles à toute future rencontre scénarisée) :
  - `fuiteApresToursHeros` sur un monstre → il s'échappe après N tours du héros,
    et le combat se termine sur le résultat `"fuite-monstre"` (ni butin ni XP).
    `surFin` reçoit un 3e argument avec les PV finaux de chaque ennemi, pour
    savoir si on l'avait entamé.
  - `combat.setPause(true/false)` → **gèle / relance** un combat en cours. Rien ne
    bouge et aucune entrée ne passe (clavier, cartes, boutons) : c'est ce qui permet
    de jouer un dialogue par-dessus. Le voile du dialogue (z-index 20) recouvre
    l'écran de combat (z-index 12), donc la souris lui revient naturellement.
  - `combat.conclure(resultat)` → **termine** un combat de l'extérieur, sans qu'il
    soit allé à son terme (ici `"depart-monstre"` : le monstre s'en va, pas de
    butin, pas d'écran de défaite).
- **Tester** : `outils/test-fou.html` (29 vérifications automatiques sur les règles),
  `outils/test-fou-marche.html` (la **mise en scène** : combat gelé → marché →
  reprise ou départ), ou le Maître d'arène, qui rejoue la vraie rencontre.

## Planches d'ARMURE en combat (set complet) — 27/07/2026

Porter **toutes les pièces d'un set** change l'**illustration de combat** du nain :
il apparaît vêtu de l'armure (et sa tête dans le dérouleur de tours suit).
**Les SEPT sets du jeu ont leur planche** : mailles, croisé, onyx, sang, barbare,
béni par Dunïr et âge de pierre. Table : `PLANCHES_SET` (`jeu/ui/combat.js`).
⚠ Tout NOUVEAU set devra y être ajouté : sans entrée, son porteur retombe sur la
planche par défaut — sans erreur, mais sans armure à l'écran.

### ET SUR LA CARTE AUSSI (16/12/2026)

L'armure ne se voyait qu'en combat : sur la carte, le nain gardait la même tête
qu'on l'habille d'une tenue de voyageur ou d'une plate de sang. C'était dommage
— **l'équipement est une récompense, il doit se porter là où on le regarde le
plus**, c'est-à-dire en explorant.

Une armure peut donc déclarer ses **deux planches de carte** (`plancheCarte`,
`plancheCourse` sur la pièce de **torse**, comme le skin de combat) : la pose
debout dans les quatre sens, et le cycle de course. Sans ces champs, elle
retombe sur le nain de base — rien à faire pour les autres.
*(Faits — **tous les sets du jeu** : plate de sang, plate bénie de Dunïr, plate
d'onyx, armure de l'âge de pierre, harnais barbare, maille de forge, plate du
croisé. Montées par `outils/importer_skin_carte.py`.)*

⚠ **Un cycle peut faire MOINS de huit images.** Quand une direction arrive
incomplète (le générateur en perd une, ou on en jette une qui était ratée), on
ne tient pas la dernière pose : l'armure déclare `imagesCourse: { bas: 7 }` et
le jeu **boucle sur ce qu'il a**. Sept poses à la même cadence, c'est un pas
12 % plus court — invisible, là où un temps d'arrêt se voit à chaque foulée.
Les deux appuis de pied (la poussière) suivent le quart et les trois quarts du
cycle, pas les images n° 2 et 6.

⚠ **Le nom de fichier est `carte-<set>.png`, jamais `nain-<set>.png`** : les
planches de **combat** des sets s'appellent déjà `nain-onyx.png`,
`nain-forge.png`. Avec le même préfixe, monter le skin de carte d'un de ces
deux sets aurait écrasé sa planche de combat **en silence**. L'importeur refuse
maintenant d'écrire sur un `nain-*`.
Même raison pour le choix du **suffixe** : le skin de carte du set de mailles
s'appelle `carte-mailles`, pas `carte-forge`. Le préfixe suffirait à éviter
l'écrasement, mais `carte-forge.png` et `nain-forge.png` côte à côte dans le
même dossier ne se distinguent qu'à la lecture attentive — et « forge » désigne
en plus un lieu de la ville.

⚠ **Le calage est la seule difficulté, et il n'est pas négociable** : on change
d'armure EN JEU, sur place. Si le nouveau skin n'est pas au pixel près sur
l'ancien, le nain **saute** au moment où l'on s'équipe. L'importeur pose donc
les pieds sur la même ligne de sol et le corps au même endroit
horizontalement, direction par direction — et avec **un seul décalage par
direction** : recadrer image par image supprimerait le rebond du pas, et le
nain glisserait tout raide.

⚠ **L'échelle se mesure sur la pose DEBOUT, pas sur la course.** L'importeur
refuse un export rendu à une autre taille que le nain de base (rééchelonner du
pixel art l'abîme). Mais la hauteur d'un cycle de COURSE dépend de la
**coiffe** : le nain de base a une tignasse ébouriffée qui monte 4 px plus haut
qu'un heaume lisse. Le contrôle strict ne vaut donc que pour les quatre
rotations debout — qui ont exactement la pose de la référence, et où un vrai
changement d'échelle sauterait aux yeux. Mesuré sur la course, il faisait
refuser le set du **Croisé**, pourtant parfaitement calé, avec un message qui
réclamait une image à refaire alors qu'il n'y avait rien à refaire (16/12).

### LE JUGEMENT (⚖) — mécanique du set béni par Dunïr (27/07/2026)

Le seul statut du jeu qui ne s'écoule **jamais** et qui n'inflige **aucun dégât** par
lui-même : il rend chaque blessure subie par l'ennemi plus lourde de 1 par pile
(toute source confondue). Posé par les cartes du set (`jugement`, `jugement-tous`),
lu dans `blesser()` (`systems/combat.js`).

Ce qui le rend intéressant, c'est la **dispersion** : à la mort d'un ennemi jugé, son
Jugement **se répartit AU HASARD entre les survivants** (déclencheur `ennemiTue`, effet
`reporter-jugement`). Le **total est conservé**, le partage est tiré point par point :
7 Jugement sur deux survivants donnent le plus souvent 4/3, parfois 5/2, rarement 6/1
ou 7/0. On sait donc que la sentence retombera — jamais sur qui.

**L'ordre dans lequel on tue devient une décision** : achever le plus condamné remet le
plus gros verdict en circulation. Mais contrairement à un poison qu'on répartit soi-même,
ici c'est Dunïr qui choisit : on prépare le terrain, on ne contrôle pas le verdict.
(Décision Brioche 27/07/2026 — la première version donnait le jugement ENTIER à chaque
survivant, ce qui était bien plus fort et sans surprise.)

Deux planches par set — pose **1 main** (`…-1.webp`) et pose **2 mains**
(`…-2.webp`) — exactement comme les planches par défaut `nain-combat*.png`.

**⚠ Le CALAGE des planches n'est pas optionnel.** `ui/combat.js` dessine le héros
dans un **gabarit** de taille fixe (140×210 à une main, 170×210 à deux) : le nain
est centré dessus, le BAS du gabarit est la ligne de SOL, et le skin d'arme pose
la prise à une **fraction (fx, fy) du gabarit**. Une planche mal calée met donc
l'arme à côté de la main. D'où trois règles :
1. **même gabarit** que la planche par défaut de la pose ;
2. **pieds au bas** du gabarit ;
3. **poing à la même fraction** du gabarit.

C'est ce que fait `outils/caler_planche_heros.py` (détourage du fond vert +
calage + export .webp ≈50 Ko). Les trois règles donnent trois équations pour
trois inconnues → le calage est entièrement déterminé ; appliqué à une planche
par défaut il la reproduit à l'identique, ce que vérifie `--verifier`.
Les originaux fond vert restent dans `images/heros/sources-armures/`.

**Pour voir le résultat sans jouer** : `outils/test-armures.html` lance un combat
directement avec l'armure et l'arme choisies dans deux menus déroulants.

**Une illustration n'est JAMAIS rognée** (27/07/2026). Une armure peut déborder du
gabarit — un sac à dos plus large, un heaume plus haut. Dans ce cas l'image est
plus GRANDE que le gabarit, et la planche déclare de combien via `marge`
(`{ g, d, h }`, en px de gabarit ; jamais de marge en bas, le bas EST le sol).
Le jeu dessine alors l'image entière AUTOUR du gabarit : le personnage ne bouge
pas d'un pixel et l'arme tombe toujours dans le poing. Le script calcule ces
marges et imprime la ligne à recopier dans `PLANCHES_SET` — il n'y a rien à
mesurer à la main. (Avant ça, le croisé 1 main perdait ~12 px de sac à gauche.)

**Note technique** : l'échelle de l'arme se rapporte à `H_REF_PLANCHE_HEROS`
(210 px, la hauteur des planches par défaut) et **non** à la hauteur native de la
planche affichée — sinon une planche mieux définie (les armures sont en 420 px)
rapetisserait l'arme d'autant.

## Le coffre de ville (rangement partagé) — 1er jet (17/07/2026)

Un **coffre** posé sur le dallage de la cité (près du centre) sert de **rangement
persistant** : on y stocke objets, équipement et **ressources** pour libérer le sac
entre deux descentes. On l'ouvre en marchant dessus + **Action** (`Space`) ou au clic
(halo doré + invite « Open » à portée). Contenu **sauvegardé** dans la sauvegarde du
joueur (`localStorage`) — écrit tout de suite à la fermeture pour ne rien perdre.

- **Écran** : le **sac** du héros à gauche, le **coffre** à droite (grille 10×8 =
  80 cases). Réutilise le moteur de grille de l'inventaire (mêmes empreintes,
  empilement des ressources).
- **Transfert** : **glisser-déposer** un objet d'une grille à l'autre (appuyer, déplacer,
  relâcher — case précise si libre, sinon rangé auto) ; ou **clic** simple → il part dans
  l'autre contenant (auto-rangé) ; au **clavier**, `←↑→↓` + `Tab` déplacent le curseur et
  `Entrée`/`Espace` envoie l'objet sous le curseur. `Échap` ferme. (Souris **OU** clavier.)
- **Sûreté** : si le contenant d'arrivée est plein, rien ne bouge (message + rollback).
- Glisser-déposer inter-grilles OK. *À venir* (si besoin) : agrandissement du coffre,
  onglets/tri, vraie illustration du coffre.

## Talent « Lucky Delver » — cavernes de chance (22/07/2026)

Talent de la **branche forge** (col 0, sous *Miner's Sight*, 2 points). Une fois pris,
**à partir de la profondeur 3**, chaque descente a **~22 % de chance** de tomber sur
une **caverne de chance** : un étage **bourré de minerais** (~3× plus de veines) et
**quasiment sans monstres** (taux de rencontre 0,3 → 0,05). Réutilise les leviers de
génération existants (`bonusMineraisPct`, `tauxRencontre`) via `genererMine`. Un message
annonce l'étage. C'est un vrai coup de bol de farm, sans casser la boucle des étages.

## La mort & les caches de butin perdu (23/07/2026)

Tomber au combat ne tue **pas** vraiment : le héros se **réveille en ville, près du
Fanatique**, qui le **soigne** (PV pleins — provisoire, en attendant un vrai rituel).
Mais la Mort prélève son **tribut** :

- **½ de la barre d'XP en cours** (jamais un niveau — on ne redescend pas de rang) ;
- **½ des objets du SAC, au hasard** (l'**équipement porté** est épargné ; un objet
  empilable part avec toute sa pile) ;
- **30 % de l'or**.

Ce butin **n'est pas détruit** : il tombe dans les profondeurs sous forme de **cache**.
Chaque mort crée **une** cache qui **s'accumule** aux précédentes (mémoire persistante,
sauvegardée). Ensuite, en explorant les mines, **chaque étage** a **1 % de chance PAR
cache** de la faire **resurgir** — tirage **indépendant** : si on est mort 2×, on peut
tomber sur les **deux** caches sur un même étage (séparément). Une cache apparaît comme
un **petit sac de butin** posé au sol (halo doré) ; on la ramasse à l'**Action**
(`[Space] Take`). Le butin est rendu (XP, or, objets) et la cache est **effacée de la
mémoire pour toujours** (si le sac est plein, l'or/l'XP sont rendus mais les objets
restants attendent — on peut revenir après avoir fait de la place).

Côté code : `systems/mort.js` (état des caches + `appliquerMort` + tirage + ramassage),
persisté dans la sauvegarde (`etatMort`/`chargerMort`). Câblage dans `principal.js`
(handler de défaite, spawn à l'entrée d'un étage, ramassage, dessin de la cache).

## La banque de Brütàl (pilier économie) — 1er jet (22/07/2026)

Un **banquier** (Grimbrück) en ville ouvre un écran plein écran pour gérer son or.
Accès libre (aucun titre requis). Deux produits :

- **Coffre-fort** : dépôt d'or **sûr**, rendement composé **+0,2 %/jour de jeu**.
  Retrait à tout moment. Aucun risque.
- **Investissements** : 4 **sociétés** thématiques, chacune avec son couple
  **rendement/risque** (affiché en ◆) : *Fonderies de Ferrok* (prudent ◆◇◇),
  *Société minière de Brumgal* (équilibré ◆◆◇), *Comptoir des gemmes d'Onyx*
  (spéculatif ◆◆◆) et **DeepX** (*Forage abyssal*, EXTRÊME ◆◆◆◆ rouge) : rendement
  énorme mais ≈ 30 % de tout perdre sur 30 jours — le gros pari. Chaque **jour de jeu**, le capital investi subit un tirage
  aléatoire (rendement moyen ± volatilité) + une petite proba de **krach** (perte
  partielle) ou de **faillite** (perte totale). Espérance positive qui monte avec
  le risque, mais variance et faillites réelles (≈ 1,7 % / 4,4 % / 11,9 % de
  faillite sur 30 jours). Retrait de la valeur courante à tout moment.

Résolution **paresseuse** : à l'ouverture de la banque, on rattrape tous les jours
de jeu écoulés depuis la dernière visite et on **résume** au joueur ce qui s'est
passé (gains, krachs, faillites). Rien ne tourne image par image.

- **Talent « Investor's Secret »** (branche commerce, offshoot col 5, **3 points**,
  requiert *Citizenship*) : les sociétés rapportent **+50 % de rendement moyen** et
  risquent **nettement moins** (krachs/faillites/volatilité réduits). Ne touche pas
  au coffre-fort sûr.
- Or, coffre-fort et investissements **persistés** dans la sauvegarde (écrits à la
  fermeture de la banque).
- Fichiers : `jeu/data/banque.js` (sociétés + réglages), `jeu/systems/banque.js`
  (état, simulation, opérations), `jeu/ui/banque.js` (écran), PNJ `BANQUIER`.
- *À venir* (si besoin) : historique/graphe des cours, dividendes, plus de sociétés,
  vrai portage des risques sur le long terme.

## La Forge (pilier craft) — 1er jet (01/07/2026, crafting le 03/07/2026)

L'**entrée du pilier** est en place, et le **crafting est jouable** (1er jet). Détail
complet dans **`docs/craft.md`** ; résumé :

- **Ferran le forgeron** : PNJ stationnaire en ville. *(Déplacé en rangée 19,
  colonne 24 le 09/12/2026 : il était collé au banquier sur la rangée des
  marchands, et les deux se chevauchaient à l'écran.)* Dialogue
  de bienvenue, puis choix « ⚒ Forger » qui ouvre **la Forge**.
- **La Forge = écran plein écran dédié** (comme le combat). On assemble des
  **ressources** sur une **table 5×5** selon un **motif** (façon Minecraft) ; le bon
  motif fait apparaître l'objet à créer. **Recettes cachées** (le joueur les découvre).
- **Livre d'artisanat** (bouton 📖 / touche `L`) : une **bibliothèque des recettes
  APPRISES**, qui s'alimente toute seule. Une recette n'y entre **que** si on l'a
  découverte — soit en **lisant un parchemin**, soit en **forgeant l'objet par
  hasard** (motif trouvé à la main). Rangée par catégorie, consultable à tout
  moment, sauvegardée. Depuis la forge, on peut ouvrir le livre et **choisir une
  recette-modèle** affichée en petit pour la **recopier** sur la table.
  **Les ingrédients sont NOMMÉS** (09/12/2026) : la légende sous chaque motif écrit
  « ×4 Fer · ×1 Bois » au lieu de pastilles muettes, et **survoler n'importe quelle
  pastille** — dans le livre, sur un parchemin ou sur la recette-modèle de la forge —
  ouvre la bulle de l'objet. À 18 px, fer, argent et titane se ressemblent beaucoup :
  sans ça, on devait deviner ce qu'une recette demandait.
- **Mini-jeu de forge** : jauge orange + curseur ; on frappe sur un **marqueur** à 3
  bandes (Artisan/Master/Exceptional), la zone orange = Normal, les **zones rouges** aux
  bouts = ratage **extrême** (composants perdus). Le **bonus de Force dépend de la RARETÉ**
  de l'objet (uncommon +1/+2/+3 → rare +2/+3/+5 → épique +5/+8/+10 → légendaire +10/+15/+20)
  et la **barre va plus vite** sur le stuff rare (donc plus dur). Le talent **Master
  Craftsman** (3 rangs, branche forge) ralentit la barre. Détail dans `docs/craft.md`.
- **Bois** = nouvelle ressource (lâchée par les monstres pour l'instant). Onglet
  **Resources** gratuit chez Renaud pour tester.
- **PNJ de ville** : les trois (Luc, Renaud, Ferran) ont maintenant de vrais sprites
  avec une **animation passive occasionnelle** (jouée UNE fois toutes les 3-10 s :
  pièce lancée, coups de marteau) — pas de boucle permanente, la place respire.
- **Les PNJ de métier, un par un** (décembre) : ils partageaient tous la même
  planche de nain marchand (avant, c'était un seul sprite **teinté** en bleu /
  pourpre / vert / violet — abandonné). Depuis, chacun reçoit la sienne à mesure
  que Brioche les dessine : **Magnar** le commissaire-priseur (robe verte à galons
  d'or, barbe nouée, registre sous le bras), le **maître d'arène** (pantalon rayé, lézard sur l'épaule),
  **Grimbrück** le banquier (manteau grenat à galons d'or, sacoches à
  parchemins), le **clochard** (assis, loques et balluchon). Restent sur la
  planche commune : **Renaud** le marchand et **Baldrik** le courtier. Toutes suivent le même format — un tour sur soi-même
  de 4 orientations en GIF 64×64, monté par `outils/importer_pnj.py`. ⚠ **Ce
  qu'on y perd en attendant** : le nom d'un PNJ ne s'affiche qu'**à portée de
  parole**, donc on ne distingue pas encore Renaud de Baldrik d'un bout de la
  place — il faut aller voir. Et aucun des nouveaux n'a d'**animation d'attente**
  (l'ancienne planche avait un lancer de pièce) : ils sont parfaitement immobiles
  tant qu'un GIF d'attente n'est pas fourni.
- **Les gardes de la porte** (décembre) : deux sentinelles en cotte de mailles,
  heaume, hache et écu aux marteaux croisés, plantées de part et d'autre de la
  **sortie est** de la ville — une au-dessus, une en dessous, la rangée du
  passage laissée libre — **deux rangées d'écart**, pour que l'encadrement de la
  porte se voie entièrement entre leurs deux corps (collées de part et d'autre
  elles mordaient dessus : 59 px de haut pour des tuiles de 32). Au repos elles
  regardent **vers la place**, pas vers le mur : un garde surveille sa ville. Elles tournent la tête quand on se colle à
  elles et on ne les traverse pas, comme tout PNJ. Elles donnent une **porte
  gardée** plutôt qu'un trou dans un mur — la ville a l'air tenue.
  Elles s'appellent simplement **« Garde de Brütàl »** — un corps, pas des
  individus.
  **Ce qu'elles disent** : quatre répliques tirées au hasard, les deux gardes
  puisant dans le même sac (même consigne, même ennui — rien ne les distingue), et
  jamais deux fois la même d'affilée. À la **onzième** conversation, celui qu'on
  embête craque et sort une tirade : il a compté, il n'est pas payé pour tenir
  conversation, son collègue n'a pas ouvert la bouche depuis le printemps et
  personne ne vient l'embêter, LUI. Le compteur est **commun aux deux** et vit le
  temps de la partie (il n'est pas sauvegardé : la blague se remérite).
- **LE CLOCHARD** (décembre) : un vieux mendiant **assis** dans le coin
  nord-ouest, le dos au mur. Il mendie **trois fois**, de plus en plus cher, et
  chaque demande n'arrive qu'après des **jours de jeu** :
  **10 pièces** tout de suite → **100** trois jours après le premier don →
  **1 000** cinq jours après le deuxième, et là seulement il rend quelque chose :
  un **parchemin de recette RARE** (la hache de guerre pour l'instant).
  Refuser ne ferme rien : il ronchonne, la demande reste posée, on peut revenir
  payer. Entre deux demandes il sort une de ses **quatre répliques** ordinaires —
  et si le joueur le **harcèle** (six d'affilée), il craque et dit enfin
  « ZogZog ». *(Réglages : onglet « Général » de l'Excel.)*
  **Pourquoi ce n'est pas une arnaque** : au total le joueur donne 1 110 pièces et
  repart avec une recette rare, qui en vaut largement plus une fois forgée. Le
  **Fou du roi** punit la crédulité, le **clochard récompense la constance** : les
  deux racontent l'histoire inverse avec la même mécanique, et c'est voulu.
  ⚠ **Deux exceptions à la règle des PNJ**, toutes deux assumées : il ne **pivote
  jamais** vers le héros (`regardFixe` — un bonhomme assis en tailleur ne fait pas
  volte-face), et il regarde **vers le bas**. Essayé de profil d'abord, adossé au
  mur ouest : jambes tendues sur le côté et rien sous lui, il avait l'air de
  **flotter**. De face, assis en tailleur, la pose se lit tout de suite.
- **Le nom qui flotte au-dessus de la tête est TRADUIT** (`systems/i18n_donnees.js`,
  clé `pnj.<id>`). La plupart des PNJ portent un **nom propre** (Renaud,
  Grimbrück, Ferran…) qui n'a besoin d'aucune clé. Mais un « Garde » ou un
  « Maître d'arène » sont des noms **communs** : sans clé, ils restaient en
  anglais au-dessus de la tête en pleine partie française.
- **PNJ réactifs et solides** (règle absolue) : un PNJ **se tourne vers le héros**
  dans les 4 sens (face/dos/profils, selon d'où on vient) **dès qu'on se colle à
  lui**, sans attendre qu'on lui parle — et bien sûr pendant tout le dialogue.
  La portée est exactement celle de l'invite « parler » : si le « [Space] Talk »
  s'affiche, le bonhomme te regarde. Il te suit des yeux encore une demi-seconde
  après que tu t'es écarté, puis reprend ses occupations. *(Jusqu'en décembre il ne
  se tournait qu'à l'ouverture du dialogue ; des PNJ qui ignorent un héros collé à
  eux faisaient décor, pas ville.)* Une **animation d'attente en cours va au bout**
  avant qu'il lève les yeux : couper un geste de 2 s à la milliseconde où le héros
  arrive fait plus automate que vivant — et on ne verrait jamais ces animations
  en entier.
  Et on ne les **traverse plus** : chaque PNJ — ainsi que la **fontaine** — est un
  obstacle à hauteur des pieds.

## Valeur des objets (ajout du 09/07/2026, refonte le même jour)

Chaque objet a **UNE valeur de référence** (≈ ce qu'il coûterait à l'achat /
sa valeur « trouvé chez un marchand »). Tout le reste en découle.

**La valeur est une DONNÉE éditable** : elle vit dans le classeur Excel
(`docs/BRUTAL-items-et-cartes.xlsx`, onglet **« Valeurs »**), régénérée dans
`jeu/data/valeurs.js` par `outils/importer_valeurs.py` (même principe que les
recettes). Brioche peut donc **ajuster le prix d'un objet précis à la main**.
Les valeurs ont été **semées** autour d'une cible par rareté, avec ± 20 % de
variation pour que deux objets ne vaillent jamais pile pareil :

| Rareté | Valeur cible (± 20 % semé) |
|---|---|
| Commun | 400 🪙 |
| Uncommon | 2 000 🪙 |
| Rare | 10 000 🪙 |
| Épique | 80 000 🪙 |
| Légendaire | 250 000 🪙 |

**Vendre coûte toujours** (la maison prend sa marge) — le prix de vente est
**toujours en dessous de la valeur**, partout :

| Où | Ce qu'on récupère en vendant | Vitesse |
|---|---|---|
| **Marchand** | valeur **− 25 %** | immédiat |
| **Hôtel des ventes** | valeur **− 20 % à − 10 %** (patient = un peu plus) | on attend |
| **Enchères** | *règle à part* : c'est la **Luck** qui décide (départ à 70 % de la valeur, puis la salle enchérit) | le soir |

Donc : le marchand = liquidité immédiate mais la pire reprise ; l'HV = un peu
mieux si on patiente ; l'enchère = le pari (on peut faire une affaire en
achetant, ou vendre au-dessus de la valeur si la salle s'emballe). Un objet
peut fixer sa valeur **à la main** (`valeurVente` dans `items.js`) hors table —
utilisé par les **arnaques d'enchère** (cf. Trésors).

### Butin de combat & audit économie (09/07/2026)

En passant les objets à la nouvelle échelle (× ~15-100), il a fallu **remettre
toutes les sources/puits d'or au diapason**. Deux tables pilotent désormais le
butin (`jeu/data/butin.js`), pour équilibrer **sans toucher chaque mob** :

- **Or par NIVEAU** (`OR_PAR_NIVEAU`) : tout monstre lâche des pièces selon son
  `niveau`, pas au cas par cas. Croissance géométrique (~×1,4/niveau) : niv 1 ≈
  **15-25 🪙**, niv 5 ≈ 60-90, niv 10 ≈ 340-530, niv 15 ≈ ~2 500, niv 20 ≈
  ~14 000. Au début, l'or est un **appoint** — l'essentiel du gain vient de la
  **revente du loot**. Éditable ligne par ligne.
- **Objets par FAMILLE** (`BUTIN_FAMILLE`) : chaque TYPE de mob a sa table de
  ressources — `gobelin` → **bois**, `animal` → **cuir** (gabarit prêt). En
  plus, un mob peut garder des drops **spécifiques** (une bague rare) dans son
  `butin.objets`. Le bois n'est donc plus « universel » : il vient de la famille.

Reste de l'audit (calé sur : commun ~250-360 · rare ~6-9 k · épique ~48-72 k à
la revente) :

| Poste | Avant | Après | Raison |
|---|---|---|---|
| Scierie (achat) | 1 200 | **12 000** | ~2 objets rares, un vrai investissement |
| Scierie (revenu/h) | 120 | **1 200** | remboursée en ~10 h (ratio inchangé) |
| Scierie (plafond) | 480 | **4 800** | 4 versements, passage forcé (inchangé) |
| Ticket d'enchère | 50 | **500** | droit d'entrée qui pèse un peu |
| **Minerais** (marché) | — | **inchangés** (mais éditables) | échelle géométrique déjà cohérente (rang 12 ≈ 1 900) qui alimente le craft. Désormais dans une **table éditable** (onglet « Ressources » du classeur → `VALEUR_RESSOURCE`), semée aux valeurs actuelles → aucun changement, mais Brioche peut les ajuster une par une |

## Trésors (objets de pure valeur marchande) — ajout du 07/07/2026

Une nouvelle catégorie d'objets `tresor` : **rares, NON utilisables**, ils ne
s'équipent pas et ne font rien — leur seul intérêt est d'être **revendus**
(marchand ou Hôtel des ventes). Butin de coffres / monstres à venir ; pour
l'instant on les récupère via l'onglet **« Valuables »** du marchand de test.

- Trois premiers : **Gilded Idol**, **Crystal Chalice**, **Ancient Signet** —
  rareté « rare », donc valeur ~10 000 🪙 (± semé, cf. table de valeurs),
  revendus comme tout objet (−20 à −30 %).
- Techniquement : catégorie hors `SLOT_PAR_CATEGORIE` → `equiper()` les refuse,
  et l'inventaire ne propose que **Sell / Discard** (pas d'« Equip »).

**Arnaques d'enchère (ajout du 09/07/2026, refonte le même jour)** : deux
trésors « rare » de plus, mais truqués — **Floating Pebble** et **Elixir of
Youth**, `camelote: true`. L'écran d'enchère n'affiche **aucun prix de
référence** : le seul indice, c'est le NOM — qui voudrait d'un vulgaire caillou
flottant ou d'un élixir de jouvence miracle ? Ça pue l'arnaque. Leur prix est
ancré sur la valeur d'un VRAI rare (10 000 🪙) mais totalement truqué :
1. **Lot de la maison** : présenté comme un rare un peu « bon marché »
   (~9 000 🪙 de valeur affichée à la salle) → tentant, et la salle enchérit
   dessus comme sur un vrai rare (on paie plusieurs milliers).
2. **Revente au marchand/HV** : **1 000 🪙** (10 % d'un vrai rare) — on s'est
   fait avoir.
3. **Re-refourgue en dépôt** par le joueur : ~4 000 🪙 (40 % d'un rare) — la
   salle a un doute, ça part moins cher, mais on récupère plus qu'au marchand.
   On repasse l'arnaque au suivant. 🤷

## L'Hôtel des ventes (pilier économie) — 1er jet (03/07/2026)

Le **marché** est jouable (détail complet dans **`docs/marche.md`**) ; résumé :

- **Baldrik le courtier** : nouveau PNJ en ville (place du marché). Lui parler
  ouvre le **Deep-Market Exchange** (écran plein écran, comme la Forge).
  *Sprite provisoire : le marchand teinté en bleu, en attendant sa planche.*
- **Ressources = prix VIVANTS** : vendre fait baisser, acheter fait monter (même
  taux, anti-exploit garanti), contrecoup sur d'autres ressources, dérive douce
  vers la zone normale, **tableau d'historique** des prix.
- **Événements rares** : **pénurie** (prix ×~3, le moment de vendre) ou **surplus**
  (prix ×~0,4, le moment d'acheter), 5-10 min — le bandeau l'affiche et **Baldrik
  glisse l'indice** dans son dialogue d'accueil.
- **Objets = annonces à prix libre** : prix conseillé (valeur +10 %) vendu en
  ~10-15 min de jeu ; plus on est gourmand, plus c'est long (exponentiel, +30 % ≈
  1-3 h). L'or tombe **pendant qu'on joue** (« investissement passif »). Toujours
  plus rentable que le marchand, jamais instantané.
- **L'horloge du marché tourne en permanence** — seul le menu pause (Échap) la fige.

### Pistes de gameplay proposées (en attente de décision)

1. **Forger les CARTES** : les minerais servent de réactifs pour retravailler les
   cartes du deck (Fer = +1 dégât, minerai de feu = ajoute Brûlure…). La forge
   devient le cœur du build deck-builder. *(La plus dans l'ADN du jeu.)*
2. **Mini-jeu de trempe** : chauffer, puis frapper au bon moment (timing) ; la
   qualité des coups décide de la rareté de l'objet. Risque/récompense, addictif.
3. **Découverte de recettes** : combinaisons de minerais à expérimenter, carnet de
   recettes à collectionner ; les minerais profonds débloquent les recettes rares.

Ces pistes se combinent (ex. 1 + une touche de 2). Décision Brioche attendue.

## Les bâtiments à acheter (pilier économie) — 1er jet (07/07/2026)

Deuxième jambe du pilier économie après l'HV : **investir dans la pierre**
(détail complet dans **`docs/batiments.md`**) ; résumé :

- Certains bâtiments de la ville sont **à vendre**. Un **panneau** planté devant
  ouvre l'**écran bâtiment** (*[Space] Read*) : une fiche claire (prix, revenu,
  plafond, jauges vivantes). **Le temps continue de s'écouler sur cet écran**
  (comme partout hors menu pause) — on y regarde sa production avancer en
  direct, sans abus possible (plafond).
- **Achat une fois, revenu passif ensuite** : le bâtiment verse de l'or dans sa
  **trésorerie** à chaque **heure de temps de jeu** (même horloge que le
  marché — elle tourne en permanence, seul le menu pause la fige ; pas d'abus
  d'AFK car la trésorerie est plafonnée).
- **La trésorerie a un PLAFOND** : pleine, la **production S'ARRÊTE** (rendement
  perdu). Il faut revenir **à pied** au panneau pour **récolter** — même
  philosophie que les annonces de l'HV : l'investissement est passif, la
  récompense se va chercher.
- **Bonus spécial par bâtiment** : chaque bâtiment produit aussi un petit
  quelque chose **en nature**, récolté avec le bénéfice.
- **Deux bâtiments (test) : la SCIERIE et la TANNERIE.** Mêmes réglages :
  12 000 🪙 à l'achat, 1 200 🪙 + 2 ressources par heure de jeu, trésorerie
  plafonnée à 4 800 🪙 (≈ 4 h) → remboursée en ~10 h. Le panneau affiche une
  **pastille dorée** quand il y a de l'or à récolter (rouge clignotante si la
  caisse est pleine).
  **Chacun a son vrai bâtiment, dans le quartier qui lui va (15/12/2026)** :
  la SCIERIE est **l'entrepôt des Forges** (le bois se stocke là où on le
  travaille), la TANNERIE est **l'atelier des Bas-Fonds** (un métier qui pue ne
  s'installe pas sous les fenêtres des notables). Avant, c'étaient deux cabanes
  de 2 × 2 cases dessinées à la main au milieu de la place, « en attendant le
  vrai visuel ». Conséquence voulue : les deux commerces sont dans **deux
  quartiers différents**, ce qui donne une raison de les traverser.
- **Drops en nature à plusieurs paliers** (`bonus` = liste, `stock` = map) :
  chaque versement donne le matériau de base **+ une CHANCE d'un palier plus
  rare** (Brioche 09/07/2026). La SCIERIE : Wood (toujours) · **10 % Dark Wood** ·
  **1 % Enchanted Wood**. La TANNERIE : Leather · **10 % Thick Leather** ·
  **1 % Strange Leather**. On récolte tout à pied au panneau.
- **Talent légendaire « Tax Collector » (Commerce, 09/07/2026)** : une fois
  débloqué, l'**OR** des bâtiments est **encaissé automatiquement** dès que le
  coffre est plein (plus de tournée à pied, la production ne gèle jamais). Les
  **ressources en nature** (bois…), elles, continuent de s'accumuler mais
  **plafonnées à 3 stacks de 10 = 30** et **restent à récolter à pied**. Réservé
  aux gros investisseurs (légendaire, coût 3, bout de la branche Commerce).

## La vente aux enchères du soir (pilier économie) — 1er jet (07/07/2026)

Troisième volet du pilier économie (après l'HV et les bâtiments) : un
**rendez-vous** (détail + équilibrage dans **`docs/encheres.md`**). Résumé :

- **Nouveau socle : cycle jour/nuit** (`systems/temps.js`) sur l'horloge de jeu
  actif — **journée = 1 h, nuit = 30 min** → une vente **toutes les 1 h 30**,
  à la tombée du soir. Une **barre jour/nuit** (HUD, haut-droite) montre
  l'avancée du cycle : une bande jaune (jour) / bleu nuit qui DÉFILE derrière un
  repère fixe au centre = « maintenant » (on voit toujours une part de jour et
  de nuit pour l'échelle), avec ☀/🌙 + « Day N · … » au-dessus. *(Pas d'effet
  d'éclairage : on est sous terre.)*
- **Magnar le commissaire-priseur** : nouveau PNJ. Contenu **tardif** — il faut
  le talent **« Title of Nobility »** (branche économie de l'arbre) pour entrer,
  plus un **ticket** acheté un peu avant la cloche (raté = prochaine vente).
- **Écran d'enchères en temps réel** : 3-4 lots (équipement rare+, gros paquets
  de minerai), mise à prix basse, **rivaux PNJ à budget secret** (frileux ou
  obstinés — **plus l'objet est rare, plus la salle monte haut**). Bonnes
  affaires possibles, mais on peut se **faire piéger** : savoir s'arrêter.
- **Dépôt de ses objets d'exception** : vendus le soir, souvent au-dessus de la
  valeur HV, **rarement à perte** (jamais sous le prix marchand). Vente ratée =
  adjugée hors écran, l'or attend chez Magnar.
- **Trois façons de vendre** désormais, chacune son profil : marchand
  (instantané, faible), HV (lent, sûr), **enchères (rapide, joueur)**.

## Progression : niveaux & arbre de talents (décision du 13/06/2026)

**Séparation nette pour « ne pas tout mélanger »** :
- **L'équipement définit les CARTES** (le deck) — au survol d'un objet, on voit
  les cartes qu'il débloque, pas des stats.
- **L'arbre de talents définit les CHIFFRES** — vie, vitesse, ingéniosité (pioche),
  réglages de Chaleur (seuil, plafond, énergie de départ, recharge)…

On gagne de l'**XP en combat** (chaque ennemi en donne) ; un palier d'XP fait
**monter de niveau**, donne **1 point de talent** et **restaure tous les PV**
du héros (soins complets automatiques au passage de niveau). On dépense ces points dans
l'**arbre** (écran touche **T**) : des nœuds reliés en arborescence, débloqués
selon leurs prérequis. La montée d'XP est **rejouée en animation** sur la fenêtre
de fin de combat (barre qui se remplit, halo doré + éclats au passage de niveau).

**Trois branches distinctes (09/07/2026)** — l'arbre est organisé en colonnes
thématiques depuis un **tronc commun** (*Dwarf's Resolve*, en haut) :
- **⚒ Forge** (gauche) : la **maîtrise d'artisan** (*Master Craftsman*, qualité au
  craft). Branche courte pour l'instant (d'autres talents de forge à venir).
- **⚔ Combat** (centre) : la **Chaleur de Forge** (énergie de combat), PV
  (*Thick Hide*/*Ironheart*), vitesse & agilité, pioche, et les **légendaires**
  d'armes (*Giant's Grip*, *Ambidexterity*, *Ancestral Mastery*).
- **🪙 Commerce** (droite) : sac (*Extra Pouch*), exploration efficace (*Tunnel
  Sense*), l'accès aux **enchères** (*Title of Nobility*), la **licence de
  consignation** (*Consignment License*, 2 rangs : +1 objet déposable à l'enchère
  par rang) et le **légendaire *Tax Collector*** (collecte auto de l'or des
  bâtiments).
Données dans `data/talents.js` (`branche` + `BRANCHES`) ; l'écran teinte chaque
colonne et l'intitule. *(1er jet : XP/niveau/points sauvegardés, rangs multiples
supportés — cf. Master Craftsman ×3. À venir : plus de nœuds Forge/Commerce.)*

**Compteur de rangs TOUJOURS visible (10/12/2026)** : un talent à paliers porte en
bas à droite de son icône un petit compteur — **gris `0/3`** tant qu'on n'a rien
pris, **doré `1/3`** en cours, **vert `3/3`** une fois au max. Il s'affiche même
sur un talent encore hors de portée : savoir qu'un nœud se prend **cinq fois**
change la façon de dépenser ses points, et c'est une information qu'il faut avoir
**avant** d'arriver dessus, pas après le premier achat.

**Courbe de progression (validée 17/06/2026)** : les 3 premiers niveaux sont
rapides (récompense dès les premiers combats) ; à partir du niveau 4, la courbe
devient exponentielle — chaque level up est un vrai événement.

| Passage | XP requis | Combats* |
|---|---|---|
| 1 → 2 | 35 | ~2-3 |
| 2 → 3 | 80 | ~5-6 |
| 3 → 4 | 160 | ~11 |
| 4 → 5 | **500** | **~33 ← chute drastique** |
| 5 → 6 | 1 100 | ~73 |
| 6 → 7 | 2 200 | ~147 |
| 7 → 8 | 4 400 | ~293 |
| 8+ | ×2 par niveau | |

*\*Calibré sur ~15 XP/combat (Eastern Under-tunnels).*

### Talents légendaires (coût 3, prérequis cumulés)

| ID | Nom | Prérequis | Effet |
|---|---|---|---|
| `ambidextrie` | **Ambidexterity** | corps3 (*Light Step*) | Équiper **deux armes à 1 main** simultanément (main + main off) ; les cartes des deux armes s'ajoutent au deck |
| `deuxMains` | **Giant's Grip** | ambidextrie | Équiper les **armes à deux mains** (haches/épées massives) ; sans ce talent elles sont **trop lourdes** pour être portées |
| `maitrise1` | **Ancestral Mastery** | forge4 + ambidextrie | Jouer une carte 200 fois = la maîtriser ; **3 emplacements** pour ajouter des maîtrisées au deck |
| `maitrise2` | **Ancestral Legacy** | maitrise1 | **+2 emplacements** de Maîtrise (5 au total) ; coût 2 |

> **L'Ambidextrie ouvre la fourche des armes avancées** (révisé 28/07/2026).
> C'est elle qui suit *Light Step*, et tout le reste de la branche part d'elle —
> **Giant's Grip**, la **Maîtrise**, et aussi *Fleet Strikes*.
>
> *Fleet Strikes* (`agile1`, +50 d'agilité, coût 1) était **avant** le petit nœud
> d'entrée qui menait aux légendaires : 4 points suffisaient à l'avoir. Il est
> maintenant **derrière** l'Ambidextrie, donc à **7 points** dont un légendaire.
> Raison : l'agilité décide de l'ordre des tours — c'est la stat qui, poussée
> trop tôt, fait enchaîner les tours et casse le combat. Elle se mérite.

### Règles de la Maîtrise des Ancêtres

- **Maîtrisables : seulement les cartes d'ÉQUIPEMENT.** On compte les usages
  d'une carte (une fois le talent débloqué) ; à 200 elle devient maîtrisable.
- **Exclues du comptage** :
  - les cartes du **deck de base** (*Tap*, *Brace* — cartes de secours, sans intérêt à maîtriser) ;
  - les cartes **« unique »** (`unique: true`) : les cartes **très puissantes**
    (à venir) sont marquées ainsi pour qu'on **ne puisse pas** les rendre
    permanentes via la maîtrise — sinon le jeu deviendrait déséquilibré.
- **Bibliothèque rangée par TYPE de carte** (Attack / Defense / **Buff**) : on
  retrouve vite ses cartes, et les couleurs regroupent les familles. Le type
  **« buff »** (vert) regroupe les cartes qui ne font ni dégât ni bouclier
  (ex. *Sapphire Surge*, *Quicken*).
- **Cartes déjà maîtrisées** : entourées d'une **lueur dorée** ; au survol (ou au
  curseur clavier), la carte se soulève et montre sa progression dessous. Les
  cartes **non maîtrisées** portent un **cadenas** (visuel provisoire).
- **Emplacements** : `maitrise1` en débloque **3**, `maitrise2` **+2** (5 au
  total). Les emplacements non encore débloqués s'affichent **verrouillés
  (cadenas)** dans le menu.
- **Modification en ville uniquement** : on ne peut changer sa sélection qu'à
  Brütàl. Hors ville, tenter d'ajouter/retirer une carte affiche un **message
  flottant** au centre de l'écran (au lieu d'un texte permanent dans le menu).
- **Navigation clavier** : flèches pour déplacer le curseur, **Espace/Entrée**
  pour ajouter/retirer, **Tab** pour changer d'onglet.

### Règles d'Ambidextrie

- **Slot arme2** : normalement réservé aux **boucliers**. Avec le talent, une
  **arme à 1 main** peut y être posée.
- **Comportement automatique** : si arme1 porte déjà une arme 1M et qu'arme2
  est libre, équiper une 2e arme la pose directement en arme2.
- **Arme à 2 mains** : nécessite le talent **Giant's Grip** pour être équipée
  (sinon « trop lourde »). Une fois portée, elle bloque arme2 comme d'habitude
  (l'équiper renvoie l'arme off-hand au sac).
- **Deck** : les cartes des deux armes s'empilent normalement dans la composition
  du deck (`cartesEquipees` lit tous les slots sans distinction).

> **Outils de TEST (à retirer avant l'export Steam)** : une **fontaine** au centre
> de la ville donne **+1 niveau** quand on lui parle ; et l'arbre de talents porte
> deux nœuds de test gratuits en bas de la colonne de gauche —
> **No Encounters** (toggle : annule toutes les rencontres) et **God Mode** (action :
> s'équipe du kit croisé complet + 1 000 000 🪙 + niveau 30 avec 30 points de talent).

## La grande boucle (le moteur d'addiction)

```
   FORGE (Rune-Awakener)   →  fabrique l'équipement qui DONNE des cartes
            ↓
   ÉQUIPEMENT (armes/sets) →  définit ton deck de base + tes skins
            ↓
   COMBAT (Onyx-Guardians) →  tu joues le deck, le loot fait tomber des cartes
            ↓
   DEEP-MARKET             →  tu achètes / revends / spécules sur les cartes rares
            ↑___________________________________________|  (on réinvestit dans la forge)
```

La **bourse** est le meilleur hameçon : la boucle « miner → forger → spéculer →
réinvestir » est ce qui accroche le joueur sur la durée.

## Ordre de construction (méthode : tranches verticales)

On construit un socle + **UN** pilier complet et fun à la fois, on teste, on valide
que c'est addictif, **puis** on empile le suivant.

0. **Socle commun** *(fait)* : héros 64×64 qui se déplace + équipement avec
   skins + sauvegarde (3 emplacements manuels + **1 slot « auto »** séparé, écrit
   tout seul à chaque entrée/sortie de la cité — filet de sécurité ; menu Échap,
   écran de démarrage).
0bis. **Monde / exploration** *(en cours)* : zone de test explorable (caméra
   qui suit, collisions, point d'intérêt, rencontres-flash), puis transitions
   entre zones, décor montagne, et zone de minage procédurale.
1. **Combat** (deck-builder) — *premier jet jouable fait* : écran de combat
   (nain de profil agrandi + ennemis), main de cartes piochée, **Chaleur de
   Forge** comme énergie, défense **Pierre** persistante, statuts (poison, feu),
   intentions télégraphées, victoire/défaite. Chaque arme injecte sa carte
   signature. **Combat à plusieurs ennemis** : 1 à 5 monstres (composés par zone,
   cf. *Rencontres par zone*), les cartes
   d'attaque visent une **cible** — au **clavier** (on arme la carte puis on
   choisit la cible aux flèches, une flèche rouge la pointe) ou à la **souris**
   (un réticule rouge suit le pointeur ; le monstre visé s'illumine en jaune et sa
   barre de vie clignote — on lâche dessus pour jouer la carte).
   *À enrichir* : pioche/deck plus riche, variété d'ennemis, sons.
2. **Craft / Forge** — second. *(1er jet jouable : table 5×5 + mini-jeu → `docs/craft.md`)*
3. **Économie / bourse** — en dernier. *(1er jet jouable : Hôtel des ventes → `docs/marche.md`)*

## Langues — FR / EN (i18n, 1er jet 23/07/2026)

Le jeu est **bilingue français / anglais**, choisi sur un **menu de langue à l'écran
de titre** (avant de lancer), et re-modifiable dans le **menu pause** (onglet Interface).
Le choix est **mémorisé** en localStorage : au retour, le jeu s'ouvre dans la bonne langue.

- **Moteur** : `jeu/systems/langue.js` (`t(cle)`, `tr(cle, defaut)`, `getLangue`/`definirLangue`,
  `appliquerTextesDOM`, `installerSelecteurLangue`). **Dictionnaires** : `jeu/data/textes.js`
  (textes d'interface) + `jeu/data/textes_donnees.js` (données : noms/descriptions d'objets,
  cartes, talents, monstres…), fusionnés. Chaque clé porte ses deux versions `{ fr, en }`.
  Marqueurs `{nom}` remplaçables (`t(cle, { nom })`).
- **Côté HTML** : attribut `data-i18n="cle"` sur l'élément (variantes `-title`, `-html`,
  `-ph`) ; `appliquerTextesDOM()` remplit au chargement **et** à chaque changement de langue.
- **Côté JS (interface)** : `t("cle")` aux points d'affichage.
- **Côté DONNÉES (astuce clé)** : `jeu/systems/i18n_donnees.js` **réécrit sur place** les champs
  `.nom` / `.description` / `.texte` (+ `comboArme.texte`, `passifPropre.texte`, `lore`) des
  objets de données depuis le dictionnaire, au démarrage **et** à chaque changement de langue.
  → aucune des centaines de lectures de `.nom` n'a eu à changer. L'anglais d'origine est mémorisé
  (`_nomEn`…) et sert de repli. Les noms de parchemins (« Recette : X ») et leur lore sont
  **reconstruits** depuis l'objet produit (pas d'entrée par recette). N'écrire QUE le français
  dans `textes_donnees.js` : l'anglais des data sert de repli via `tr()`.
- **Repli** : une clé absente retombe sur l'anglais → traduction **progressive** possible
  (rien ne casse tant qu'on traduit par lots). Défaut = anglais.
- **⚠ PIÈGE (corrigé 27/07/2026) — un ASSET ne se cherche JAMAIS par un nom traduit.**
  Les illustrations de cartes (`images/cartes/illustrations/`) sont nommées d'après le nom
  **anglais** (« Bare Hands » → `bare-hands.webp`) et l'id ne convient pas (les ids sont des
  slugs français : `mains-nues`). Comme l'overlay réécrit `.nom`, passer en français faisait
  disparaître les 150 illustrations. → `cheminsIllustration()` (`jeu/ui/carte.js`) part
  désormais de **`_nomEn`**. Règle générale : tout chemin de fichier déduit d'une donnée doit
  partir de l'`id` ou de `_nomEn`, jamais de `.nom`.
- **État : COMPLET (25/07/2026).** Tout le jeu est bilingue : menu de langue, titre, menu pause
  (sauvegardes, réglages), HUD, combat (boutons, bulles de permanents, jauge de forge), écran de
  démarrage, marchand, inventaire/personnage, infobulles d'objets, forge, deck, talents, butin,
  level-up, dialogues de PNJ (Fanatique, Ferran, Baldrik, fontaine, Magnar, Grimbrück), HUD de
  mine (biomes, minerais, faveurs des profondeurs), caches, minage, messages économie/jour-nuit,
  hôtel des ventes, banque (secteurs), enchères, coffre, bâtiments, parchemins (lore), noms de
  zones, simulateur de combat. **Données** : objets, cartes, talents, monstres, raretés, branches,
  qualités, bâtiments, combos/passifs d'objets.
- **Pour ajouter du texte** : poser une clé `{ fr, en }` dans `textes.js` (interface) ou juste
  `{ fr }` dans `textes_donnees.js` (données), puis un `data-i18n`/`t()` au point d'affichage.

## Contraintes techniques

- **100 % côté client, zéro serveur** (solo, local). → le même code tourne en ligne
  (GitHub Pages) **et** s'empaquette plus tard en **.exe** sans réécriture.
- Empaqueteur visé : **Tauri** (binaire léger ~5 Mo) plutôt qu'Electron (~150 Mo).
- Sauvegardes du joueur en **localStorage** (navigateur).
- GitHub Pages sert un **arbre de fichiers normal** (dossiers + plusieurs fichiers JS)
  → la structure modulaire est possible **nativement, sans outil à installer**.

## Son / audio (prévu)

- Format **mp3** (fichiers fournis par Brioche), rangés dans `sons/`.
- **Catalogue centralisé** prévu (`jeu/core/son.js`) : on déclare un son une fois,
  puis n'importe quelle phase appelle `jouer("…")` / `musique("…")`. Ajouter un son = une ligne.
- Détail technique **déjà couvert** : les navigateurs coupent le son tant que le joueur
  n'a pas cliqué → le bouton **Play** du titre débloque l'audio pour toute la partie.
  Marchera à l'identique une fois empaqueté en `.exe`.
- **En place** : ambiance de fond par zone (`jouerMusique` par nom logique) **et**
  musiques de **combat tirées au hasard dans une playlist commune** (`jouerMusiqueFichier`
  par chemin, bibliothèque `data/musiques.js`, fichiers dans `sons/combat/commun/`). Volumes
  réglables dans le menu Pause (curseurs Musique / Combat / Bruitages) et persistés.
  Le **menu Pause est accessible AUSSI en plein combat** (Échap) : il fige le combat
  et permet de régler le son sans quitter la baston. En combat, les emplacements
  **Save/Load sont masqués** (l'état du combat n'est pas sérialisé) — on n'y garde
  que *Resume* + les curseurs de son.
- **Ambiance en PLAYLIST** (décidé 17/06/2026) : une zone peut enchaîner plusieurs
  morceaux au lieu d'une boucle unique. Deux formes (déclarées dans `PLAYLISTS`,
  `jeu/core/sons.js`, fichiers dans `sons/ambiance/<zone>/`, tous préchargés →
  enchaînements sans silence) :
  - **intro + boucle** : un **intro** joué une seule fois à l'arrivée, puis une
    **boucle** sans fin (sans jamais rejouer l'intro). La **ville** l'utilise :
    `1-2.mp3` = intro d'arrivée, puis `3-4-5` en boucle.
  - **pool aléatoire** (décidé 18/06/2026) : pas d'intro, on **tire un morceau au
    hasard** à chaque fois (sans répéter deux fois de suite). Les **zones
    d'exploration** l'utilisent : un morceau aléatoire à l'**entrée** de la zone,
    un autre à chaque **fin de morceau**, et un nouveau **à chaque retour de
    combat** (l'ambiance reprend fraîche). Les **Eastern Under-tunnels** piochent
    parmi leurs 5 morceaux, **distincts** de la musique de combat (playlist
    commune `sons/combat/commun/`, elle aussi tirée au hasard).

## Luc l'hérétique — le premier PNJ VIVANT (03/12/2026)

Les PNJ de la ville étaient des statues qui jouaient un geste de temps en temps.
Luc (le moine, ex-« fanatique ») est le premier à avoir une **vraie vie de place
publique**, et il sert de **modèle pour tous les suivants** : la mécanique est
générique (`jeu/entities/pnj.js`), seules les images et les bornes changent.

- **Il marche, dans les 4 directions**, avec de vrais cycles de pas dessinés
  (plus le rebond de secours du moteur pour un PNJ qui n'aurait pas de cycle).
  Sa planche (`images/pnj/moine.png`, 75 cases de 72×64) est montée à partir de
  GIF par `outils/importer_moine.py` — qui **aligne tout le monde sur la même
  ligne de sol**, sinon le personnage flotte d'une animation à l'autre.
- **Il flâne dans une zone bornée**, près de la sortie de la ville : une jambe de
  marche au hasard (32 à 160 px), un souffle, une autre. Il ne traverse ni les
  murs ni les autres obstacles.
- **Il guette la porte** : une fois sur cinq environ, au lieu d'une jambe au
  hasard, il va se poster **à côté** de la sortie et y attend 4 à 9 secondes.
  (« À côté », pas « devant » : mesuré, un poste sur la colonne de la porte
  bloquait le joueur jusqu'à 11 s — c'est une erreur déjà payée.)
- **Il nous laisse passer** : si le héros est sur son chemin, il ne pousse pas et
  ne traverse pas — il **s'arrête et attend qu'on bouge**, puis repart.
- **Il nous fait face quand on lui parle**, et **se fige** le temps du dialogue
  (règle absolue des PNJ).
- **Deux animations d'attente, tirées au hasard** : il baisse la tête, ou il lève
  et joint les mains. Toutes les 6 à 16 secondes, à l'arrêt seulement, jouées une
  fois (jamais en boucle). Le tirage évite le tic : on ne le voit pas refaire
  éternellement le même geste. En ajouter une troisième = une ligne dans
  `jeu/data/pnj.js` (`passif.anims`) et une dans l'importeur.
- **Le soin est mis en scène** : quand on lui demande de nous soigner, le
  dialogue se ferme, **il fait sa bénédiction** (bras écartés), puis le héros
  reçoit une **aure de lumière verte** avec ses étincelles et un **texte flottant
  « PV au max »** qui monte et s'efface. Les effets dessinés *dans le monde*
  (ils suivent la caméra, se figent en pause) vivent dans
  `jeu/ui/effets_carte.js` — c'est là que vont les prochains.

## Les minerais rares BRILLENT dans le noir (03/12/2026)

Une mine est sombre : à dix pas, on ne distingue plus une veine de pierre
taillée d'un filon d'or. Le joueur avançait donc au hasard, et tombait sur un
diamant sans l'avoir cherché. Désormais **les minerais émettent de la lumière**,
et cette lumière DIT deux choses d'un seul coup d'œil :

- **Combien ça vaut** — la lueur grandit avec la rareté :
  rien du tout pour les **communs** (pierre taillée, charbon, cuivre, fer), un
  halo discret pour les **uncommon** (argent, or), un halo net pour les **rares**
  (gemmes, titane), un halo large **avec un cœur blanc** pour les **épiques**
  (saphir, diamant, mithril, onyx, pierre solaire). Les communs ne brillent pas
  **volontairement** : si tout brillait, une lumière ne voudrait plus rien dire.
- **De quoi il s'agit** — la lueur prend la **couleur du minerai** : l'or est
  doré, le rubis rouge, l'émeraude verte, le saphir bleu. On reconnaît son filon
  **avant** de l'atteindre, donc on décide où creuser.

Et par-dessus le halo, des **éclats** : de petites étoiles blanches à 4 branches
qui « pop » sur une facette et s'éteignent aussitôt, à un endroit différent à
chaque fois. Le halo dit « il y a quelque chose », l'éclat dit « et c'est
**taillé** » — c'est ce qui distingue une gemme d'une lampe posée par terre. Un
minerai commun n'en a pas non plus.

Le brouillard de la mine assombrit de moitié ce qui est loin : une lueur repérée
au bout d'un tunnel reste visible, **en sourdine**. Et rien ne traverse
l'inexploré (une veine n'est dessinée que si sa case a été vue) : la lueur
récompense l'exploration, elle ne la remplace pas.

**Côté technique** : `jeu/core/lueur.js` (de la lumière ADDITIVE, pas de la
peinture) et `jeu/world/veines.js` (le barème par rareté). Deux pièges déjà
payés, écrits ici pour ne pas être repayés :
- une **couleur de pierre n'est pas une couleur de lumière**. L'onyx (#1a1a22)
  ajouté à du noir reste noir : il ne brillait pas. Et le titane, le mithril et
  l'argent — des gris à peine teintés — donnaient un halo **gris**, qu'on prend
  pour une saleté de brouillard. `couleurLueur()` garde la **teinte** du minerai
  mais lui impose d'être claire et franchement colorée ; l'onyx brille donc d'un
  violet pâle, ce qui est juste : la pierre est noire, son reflet ne l'est pas.
- un éclat n'est **pas un objet qu'on crée et qu'on fait vivre** : c'est une
  fonction du temps. On calcule dans quel cycle on se trouve, et le numéro du
  cycle sert de graine au tirage — l'éclat tombe donc ailleurs à chaque fois,
  sans rien à mémoriser ni à nettoyer. Zéro allocation par image : une mine
  pleine de gemmes ne coûte pas plus cher qu'une seule.
- les lueurs **respirent**, mais toutes sur la **même horloge**
  (`avancerLueurs(dt)`, figée en pause) avec un décalage tiré de la **position**
  de chaque veine. Sans ce décalage, un filon entier clignote à l'unisson : ça
  fait guirlande de Noël, pas caverne.

**Comment juger sans jouer** : `outils/test-lueurs.html` aligne les 17 minerais
avec le vrai code de dessin, et son menu « Brouillard » simule la distance.

## Le héros de la carte change de dessin (09/12/2026)

Le nain qu'on déplace en ville et en mine était le sprite le plus pauvre de
l'écran : 42×59 px en aplats, un gros casque gris en blocs, à côté de PNJ
dessinés avec du volume. Il porte maintenant une planche de Brioche (PixelLab,
tour sur soi-même de 8 orientations, montée par `outils/importer_heros.py`), à
la même hauteur qu'avant (59 px) et dans le style du reste de la ville.

**Et il marche vraiment** : quatre cycles de 6 images (un par direction), plus
une pose DEBOUT à part — sans elle, le héros à l'arrêt resterait figé sur une
image du cycle, donc une jambe en l'air. La planche fait donc **7 colonnes ×
4 lignes** : colonne 0 = debout, colonnes 1 à 6 = la marche.

- Le **rebond d'un pixel** ajouté par le moteur a été RETIRÉ : le cycle dessiné
  a son propre balancement, et superposer les deux faisait battre deux cadences
  l'une contre l'autre. Même piège que pour le moine, déjà payé une fois.
- La **cadence** reste proportionnelle à la vitesse réelle (bottes, talents) :
  sinon, avec un bonus de vitesse, le héros glisse — les jambes battent la même
  mesure pendant que le décor défile plus vite.

### LE HÉROS COURT (09/12/2026)

Sur la carte, le héros ne marche plus : il **court**. Huit images par direction,
dans une planche à part — `images/heros/nain-course.png`, montée par
`outils/importer_course.py` depuis quatre GIF de Brioche.

- **Le cycle de marche n'est pas jeté.** Il dort dans `images/heros/nain.png`,
  qui fournit toujours la pose **debout** (colonne 0) et garde ses six images de
  marche (colonnes 1 à 6), prêtes à resservir : une scène, un état « épuisé », un
  PNJ joueur… Le code ne lit plus que la colonne 0 sur la carte.
- **Une case plus grande : 80 au lieu de 64.** En courant, le nain se détend et
  atteint **65 px** du pied au sommet du crâne — une case de 64 lui couperait le
  haut du crâne sur les images du rebond, un défaut invisible sur une planche de
  contact et criant en mouvement. Même besoin et même réponse que la planche de
  minage : case plus grande, dessinée avec une marge.
- **Les pieds tombent au même pixel** que la pose debout, et le corps au même
  endroit horizontalement : l'importeur cale chaque direction sur la pose debout
  correspondante. Sans ça le nain décolle, s'enfonce ou fait un écart de côté à
  chaque départ et à chaque arrêt.
- La **poussière des pas** se sème aux images **2 et 6** — mesurées, pas
  devinées : l'importeur cherche les **creux** de la courbe du pied (il descend,
  il se pose, il remonte) sur les vues de face et de dos. De profil, le pied
  arrière traîne au sol d'un bout à l'autre du cycle et aucun creux ne se dégage ;
  s'y fier donnerait de la poussière à chaque image.
- **La cadence et la vitesse de base vont ENSEMBLE.** 12 images/s pour un cycle
  de 8 = 1,5 cycle par seconde, soit 3 appuis de pied par seconde ; la **foulée**
  qui en découle vaut la vitesse de base divisée par 3, et elle doit rester de
  l'ordre de la **taille du nain** (58 px) — c'est ce qui fait une vraie course.
  Toucher `IMAGES_PAR_SECONDE` (`jeu/entities/heros.js`) sans toucher
  `vitesseMarche` (Excel, onglet « Héros ») casse le pas : il patine ou il court
  sur place.
- **La vitesse de base est passée de 160 à 180 px/s** avec la course (09/12/2026).
  Il ne marche plus, il court : le pas devait suivre. À 180, la foulée fait 60 px
  pour un nain de 58 — une vraie course. ⚠ Ce que ça change VRAIMENT dans
  l'équilibrage : **rien côté rencontres**, qui se tirent à chaque nouvelle tuile
  dangereuse et pas au chronomètre (`systems/rencontres.js`) ; en revanche
  l'**horloge du jour** tourne pendant ce temps, donc le joueur explore ~12 % de
  terrain en plus avant la tombée de la nuit. C'est un petit coup de pouce
  assumé — le chiffre est dans l'Excel si tu veux revenir dessus.

**PAS DE SKIN D'ARMURE SUR LA CARTE** (décision de Brioche, décembre). Le héros
garde ce dessin quelle que soit l'armure portée. Avant, chaque armure pouvait
imposer sa planche : comme seules deux d'entre elles en ont une (`nain-onyx.png`,
`nain-forge.png`) et qu'elles sont restées sur l'ANCIEN dessin, le héros aurait
changé de style — et de qualité — en plein milieu d'une partie. La planche d'arme
n'est plus posée par-dessus non plus : c'était un bloc gris qui ne suivait pas le
corps, et il suivrait encore moins un cycle de marche. **Le COMBAT, lui, continue
d'afficher l'équipement** : c'est là qu'il doit se voir.

## Un PNJ peut avoir son propre REGARD AU REPOS (09/12/2026)

Par défaut un PNJ immobile est **de face** — le bon réflexe quand on l'aborde
par en bas, c'est-à-dire presque toujours. Mais un alignement de bonshommes qui
fixent tous le joueur fait vitrine, pas ville.

Un modèle peut donc déclarer `regardRepos` (`jeu/data/pnj.js`) : la direction
qu'il regarde **quand il ne se passe rien**. Ferran le forgeron, planté tout en
bas de la place, est ainsi **vu de dos** — il a l'air de vaquer à ses affaires.
Il se retourne vers le héros dès qu'on se colle à lui, comme tout le monde : la
règle absolue des PNJ n'est pas entamée.

C'est sur le MODÈLE et pas sur le sprite, parce que les six PNJ de métier
partagent un seul bloc `sprite` : c'est une question de mise en scène, pas de
géométrie. Un `regardRepos` qui ne correspond à rien dans `sprite.regard` est
signalé dans la console au démarrage.

## La flânerie d'un PNJ ne bute plus sur les bords (09/12/2026)

Le moine clignotait : arrivé dans un coin de son rectangle de promenade, il
« marchait » une image sans bouger d'un pixel, puis s'arrêtait. Une image de
cycle de marche suivie d'une pose debout, c'est un flash — et ça se répétait
parce qu'il restait coincé là.

Deux causes, deux correctifs (`majErrance`, `jeu/entities/pnj.js`) :

- **Le cap était tiré à l'aveugle parmi les quatre directions.** Dans un coin,
  une fois sur deux il pointait DEHORS. On ne tire plus que parmi les
  directions où il reste de la place, et la longueur de la portion est
  plafonnée à la distance jusqu'au bord : il s'arrête AVANT de pousser contre,
  au lieu de buter puis de renoncer.
- **L'animation de marche partait avant de savoir si le pas passait.** Quand
  rien n'a bougé — bord, mur, autre PNJ — le PNJ passe à « arrêt » pour cette
  image. Plus jamais de pas joué sur place.

Mesuré sur 45 secondes, héros éloigné pour le laisser flâner : **2 images de
marche immobile → 0**, et il parcourt **758 px au lieu de 463** en explorant
cinq fois plus large (il tournait en rond dans 32 px d'un rectangle qui en fait
384). Le défaut était donc aussi un défaut de COMPORTEMENT, pas seulement
d'affichage.

C'est générique : tout PNJ à qui l'on donnera une `errance` en profite.

### DEUX PNJ NE SONT JAMAIS AU MÊME ENDROIT (09/12/2026)

Les PNJ se bloquent les uns les autres **en mouvement** depuis toujours : leur
boîte de pieds est dans la liste des obstacles. Mais rien ne vérifiait les
positions de **départ** — et c'est là que ça casse. Le jour où les deux gardes
se sont plantés devant la porte, l'un d'eux s'est retrouvé sur la case où Luc
**commence** sa flânerie : le moine a démarré dans le corps du garde, plus aucune
direction ne lui était libre, et il est resté planté là, superposé, **sans la
moindre erreur nulle part**.

Deux réponses, et la deuxième compte plus que la première :

1. La zone d'errance de Luc **s'arrête en colonne 39** (elle allait jusqu'à 42).
   Il garde la sortie à l'œil depuis sa halte, de loin — il ne vient plus se
   frotter aux gardes ni boucher le passage.
2. `verifierPlacements()` (`jeu/entities/pnj.js`) compare **toutes les paires**
   de PNJ au démarrage et **crie en console** si deux boîtes se recouvrent, avec
   les deux noms et de combien. Il ne déplace personne d'office : ça cacherait le
   problème au lieu de le montrer. Troisième garde-fou de la même famille que
   `verifierPlanche` — on ne cherche plus à l'aveugle une erreur qui ne lève rien.

La boîte de blocage a aussi **une seule définition** désormais (`boitePnj`),
partagée par les obstacles de la ville et par ce contrôle : avant, elle était
recopiée aux deux endroits et les deux pouvaient diverger en silence.

## QUATRE DIRECTIONS, jamais l'oblique (09/12/2026)

**Décision de Brioche, définitive** : les personnages n'ont pas de dessin de
trois-quarts et n'en auront pas. Le jeu est donc en **4 directions**, et le
déplacement du héros aussi.

Avant, tenir deux touches faisait avancer le héros **en biais** pendant que son
sprite montrait un profil : le corps allait dans une direction, les pieds dans
une autre. C'était d'autant plus visible depuis qu'il a une vraie marche.

**La règle retenue : la dernière touche enfoncée gagne.** On court vers la
droite, on appuie sur haut → on part vers le haut ; on relâche haut → on repart
à droite, puisque droite est toujours tenue. (`clavier.axe()` dans
`jeu/core/clavier.js` retient l'ordre des touches pour ça.) Trancher par un axe
fixe — « l'horizontale gagne toujours » — donnerait un héros qui refuse de
monter tant qu'on n'a pas lâché la touche de côté : injouable.

⚠ **Ce qu'on y perd** : on ne glisse plus le long d'un mur. Avant, courir en
diagonale contre une paroi faisait longer la paroi ; maintenant on s'arrête et
il faut appuyer sur l'autre touche. C'est le prix d'un jeu en 4 directions, et
c'est ce que font les jeux du genre.

Les PNJ, eux, n'ont jamais bougé en oblique : leur flânerie corrige **un axe à
la fois** (`majErrance`, `jeu/entities/pnj.js`), et leur regard choisit toujours
parmi les quatre (`regarderHeros`). Rien à changer de leur côté — moine compris.

## Le vocabulaire des ANIMATIONS (09/12/2026)

C'était un patchwork : `repos` chez les PNJ, `idle` chez les ennemis, plus
`passive`, `recueillement`, `mainsJointes`, `benediction`… On ne pouvait pas
deviner, en lisant le code, laquelle le moteur déclenchait tout seul et laquelle
le jeu appelait à la main. **Un seul vocabulaire désormais, pour tout le monde**
— héros, PNJ, ennemis :

| Nom | Quand elle passe |
|---|---|
| **`debout`** | immobile. **Tout le monde en a une** : c'est le repli quand rien d'autre ne s'applique. |
| **`marcheBas` / `marcheHaut` / `marcheGauche` / `marcheDroite`** | un cycle de marche par direction. |
| **`attente…`** | de temps en temps **à l'arrêt**, une fois, pour que le personnage respire. Plusieurs variantes possibles, d'où le suffixe : `attenteTete`, `attenteMains`. Réglée par le bloc `attente: { anims, min, max }` du modèle. |
| **`soin`, `attaque`, `touche`…** | **à la demande** du jeu. |

La règle qui tient le tout : **une animation porte le RÔLE qu'elle joue, jamais
le geste qu'elle montre.** Le moine « soigne » ; qu'il le fasse en bénissant est
un détail de dessin, pas une information utile au code. On lit le code pour
savoir *quand* une animation passe, pas à quoi elle ressemble.

`attente.anims` est **toujours une liste**, même à un seul élément : ça évite
d'avoir deux écritures à gérer, et un PNJ qui en a plusieurs en tire une au
hasard à chaque passe.

Les fichiers sources suivent les mêmes noms (`marche-bas.gif`, `minage-haut.gif`,
`attente-tete.gif`, `soin.gif`), pour qu'on retrouve un GIF depuis le code sans
chercher.

## Le coup de pioche : l'image mène, le son suit (09/12/2026)

Miner déclenchait jusqu'ici une **volée sonore de trois coups** lancée en
aveugle au début de l'action (130 ms d'écart, décision du 29/07/2026) pendant
que le héros restait planté, immobile. Le bruit et l'image ne se rencontraient
jamais.

Maintenant le héros **frappe vraiment**, et c'est l'animation qui déclenche le
son, à l'image près :

- **Sa propre planche, sa propre case** (`images/heros/nain-minage.png`,
  cases de 96 px) : la pioche passe au-dessus de la tête et les éclats giclent
  sous les pieds — jusqu'à 75 px de haut, impossible dans la case de 64 du
  héros. L'importeur cale la 1re image de chaque cycle sur la pose DEBOUT du
  héros : recouvrement **100 %**, donc il ne bouge pas d'un pixel au moment où
  il commence à miner.
- **Le son part sur l'IMAGE DU CHOC**, trouvée en comptant les éclats qui
  jaillissent sous les pieds. Plus de volée à l'aveugle.
- **DEUX frappes, toujours.** Une première version en calculait le nombre
  d'après la durée (2 à 4 selon la dureté) : joli sur le papier, mais à l'écran
  ça martelait nerveusement et enchaînait autant de bruits de pioche coup sur
  coup. Deux frappes bien détachées se lisent et s'entendent mieux.
- **La durée d'un coup a été DOUBLÉE** (0,55 → 1,10 s à la vitesse de
  référence). Avec une vraie animation, une demi-seconde ne laissait pas le
  temps de *voir* le geste : le nain donnait un coup de nerf. C'est un réglage
  d'**équilibrage** : le temps passé sur une veine double lui aussi, une veine
  ordinaire (2 à 5 coups) passant de 1-3 s à **2-6 s**.
- **Un méga-gisement n'est RIEN D'AUTRE qu'une veine à beaucoup de coups**
  (8 à 12). Sa durée par coup ne regarde jamais `v.mega` : c'est la même
  animation, relancée à chaque pression, exactement comme sur une veine
  ordinaire. Décision de Brioche (09/12/2026) : on garde ça tel quel.

  **Et contrairement à ce qu'on pourrait croire, ça ne s'allonge pas en
  profondeur**, parce que le **verrou de rareté** oblige à avoir une pioche au
  niveau du minerai. Mesuré, pour 10 coups :

  | Minerai | Pioche la plus faible autorisée | 1 coup | Méga |
  |---|---|---|---|
  | commun | vieille pioche | 1,38 s | 14 s |
  | uncommon | vieille pioche | 1,72 s | 17 s |
  | rare | pioche de fer renforcée | 1,36 s | 14 s |
  | épique | pioche de titane | 1,35 s | 13 s |

  Un méga coûte donc **13 à 17 s quelle que soit la profondeur** : la pioche
  progresse au même rythme que la dureté. *(Une note précédente annonçait 25 s
  pour un méga d'épique — elle était fausse : elle supposait qu'on minait de
  l'épique avec une pioche de référence, ce que le verrou de rareté interdit.)*
- L'animation est étalée sur toute la durée du coup : **plus le minerai est
  dur, plus les deux frappes sont espacées.** Mesuré en jeu sur du cuivre :
  324 ms et 729 ms, soit 405 ms entre les deux sons (c'était ~130 ms avant).
- La deuxième frappe ne rejoue que **la fin de l'élan** : il relève la pioche et
  refrappe, au lieu de repartir de l'immobilité.
- **Le héros se tourne vers la veine** qu'il attaque. Frapper une paroi en
  regardant ailleurs se voyait immédiatement.

Réglages dans l'onglet **Général** de l'Excel ; le détail vit dans
`jeu/entities/heros.js` (`CADENCE_COUP`, `COUPS_MIN/MAX`, `REPRISE`).
Pour revoir l'animation sans jouer — elle dure moins d'une seconde en jeu :
`python3.13 outils/importer_minage.py --apercu /tmp/x` sort un GIF par direction
qui rejoue exactement la séquence du jeu, à sa vitesse.

## CE QUI SE VOIT ARRIVE AU MOMENT DU COUP (09/12/2026)

Une règle d'affichage, née de deux défauts signalés par Brioche le même jour, et
qui ont la même cause : **le moteur résout une action instantanément, l'animation
dure une demi-seconde**. Tout ce que le joueur lit doit attendre le **CONTACT**.

- **La vie et l'armure du héros** descendaient dès qu'un monstre avait *décidé* de
  frapper, donc **avant son bond**. Avec plusieurs monstres à la suite, on ne
  savait plus qui avait fait quoi : la barre tombait, puis la bête sautait. Le
  chiffre rouge et la secousse, eux, étaient déjà calés sur le contact — c'est la
  jauge qui mentait. Elle attend maintenant, comme le reste.
- **La RIPOSTE ne se voyait pas du tout.** Le moteur renvoyait les dégâts à
  l'attaquant depuis toujours, mais rien ne le montrait : la barre du monstre
  descendait toute seule, sans chiffre, décalée de la frappe qui l'avait causée.
  Elle a maintenant son chiffre et son bruit, **au même instant** que le coup.

**Comment c'est fait** : les jauges affichées (`aff.pvHeros`, `aff.pierre`,
`u.affPv`) glissent vers une **cible**, et cette cible ne suit le modèle que
lorsque aucun coup n'est « en vol ». Un compteur `coupsEnVol` est incrémenté
quand la frappe est programmée, décrémenté à son impact. ⚠ **Filet de sécurité
obligatoire** : si un coup se perd (monstre tué entre-temps, combat interrompu),
les jauges resteraient figées — elles sont donc **relâchées au début de chaque
tour du héros**. Vérifié sur un combat entier : la vie descend bien jusqu'au
bout, aucune jauge ne se bloque.

## L'ANIMATION DE MINAGE PASSE DEVANT LE FILON (09/12/2026)

Sur la carte, tout est trié par **profondeur** : ce qui est plus bas à l'écran est
plus près, donc devant. C'est la bonne règle pour se promener — mais en minant un
filon situé **sous** le héros, elle dessinait le caillou **par-dessus** le coup de
pioche : le rocher recouvrait l'élan, les éclats et la pioche.

Or l'animation **EST** l'action du moment : c'est elle qu'on regarde. Le temps du
coup, le héros reçoit donc une profondeur infinie et passe devant tout.

## LES ICÔNES D'INTERFACE SONT DESSINÉES (09/12/2026)

Les boutons et les menus portaient des **emoji** (🎒 🌟 🃏 📖 ⚔ 🛡 💍 ⛏ 💎 📜).
Ils sont remplacés par des **icônes au trait**, style médiéval, rassemblées dans
`jeu/ui/icones.js`. Trois raisons, dans l'ordre :

1. **Le style.** Un 🎒 est un dessin Apple ou Google : couleurs vives, bords
   ronds, style « application ». Posé sur un cadre doré et du pixel art, il casse
   l'ambiance à chaque regard.
2. **Le rendu n'est pas le même partout.** Un emoji est dessiné par le SYSTÈME :
   il change de forme entre Windows, Mac et Linux, et certains manquent. On ne
   maîtrise ni la taille, ni la couleur, ni l'alignement — et le jour de l'export
   Steam, c'est la machine du joueur qui décide, donc personne.
3. **La couleur.** Ces icônes sont tracées en `currentColor` : elles prennent la
   couleur du texte autour. Bouton survolé, onglet actif, ligne grisée — l'icône
   suit, sans une ligne de CSS en plus.

**Comment s'en servir** : en HTML `<span data-icone="sac"></span>` (rempli au
démarrage par `installerIcones()`) ; en JS `icone("sac")`. Une option de dialogue
déclare son icône par le champ `ico` — **jamais** en collant un caractère devant
son texte.

**Comment en ajouter une** : une entrée dans `TRACES` (viewBox 24×24, trait de
1,6, bouts arrondis), puis on la juge dans **`outils/test-icones.html`**.

⚠ **Une icône se juge à 16 et 22 px.** Deux dessins y sont passés avant d'être
corrigés, et les deux paraissaient très bien agrandis : le **sac** ressemblait à
un **cadenas**, et le **minerai** à un deuxième **diamant** — indiscernable de
« trésors » dans la même liste. Un dessin illisible en petit est trop détaillé :
le simplifier, pas l'agrandir.

**La conversion est COMPLÈTE** (décembre) : barre du bas, marchand, messages,
hôtel des ventes, banque, enchères, bâtiments, coffre, horloge du HUD, **arbre de
talents** et **combat** — intentions des monstres, nombres flottants, pastilles
d'état. Plus un seul caractère dessiné par le système là où le joueur regarde.

Deux mécanismes, une seule bibliothèque de dessins :
- en **HTML**, `poserTexte` / `poserHtml` convertissent les marqueurs ;
- au **CANVAS**, `dessinerTexteIcone` retrace les mêmes chemins avec `Path2D` et
  aligne le bloc (icône + chiffres) comme un seul texte.

**Ce qui reste volontairement** : les signes **typographiques** (`⚠ ✓ ✗ ✦ ♾ ← →
▶ ·`), qui viennent de la police du texte et pas d'une table d'emoji en couleur —
ils sont stables partout et font partie du look ; et les `⛔` des messages de
console, qui s'adressent au développeur.

**Sept textes écrits EN DUR ont été trouvés pendant cette passe**, et corrigés :
la barre jour/nuit du HUD et « Bag is full » / « Chest is full » du coffre
(×2 endroits) étaient en **anglais** ; « Recette apprise », les deux messages de
la forge, les deux du sac et le bouton « Rien à encaisser » étaient dans **une
seule langue**. Une icône mal rangée est un détail ; un écran qui ne se traduit
pas, non.

## L'ÉCHELLE DES PERSONNAGES — une règle, en pixels (09/12/2026)

Tous les sprites du jeu sont dessinés **1 pixel = 1 pixel**. Donc la hauteur
d'un personnage **en pixels EST sa taille à l'écran** : il n'y a pas de réglage
de zoom qui rattrape après coup. Et on ne peut pas la corriger plus tard —
réduire du pixel art d'un facteur qui n'est pas entier (83 → 59, c'est ×0,71)
casse les traits d'un pixel et salit tous les contours. **Ça se décide à la
génération, pas à l'import.**

| Catégorie | Hauteur visée | Exemples |
|---|---|---|
| **Nain** | **~59 px** | le héros, le moine, les marchands |
| **Humain adulte** | ~70 px | PNJ élancés à venir |
| **Grande créature** | 90-110 px | boss de ville, créatures |

État réel mesuré (décembre 2026), après régénération de tous les personnages
de la ville : héros **58**, moine **59**, forgeron **57**, maître d'arène
**58**, commissaire-priseur **58**, les PNJ de commerce **61**. **Tout le monde
est à la même échelle** — c'est fait.

Les planches propres arrivent une par une : il reste **trois PNJ** à partager
celle du marchand (marchand, courtier, banquier), reconnaissables seulement à
leur nom. Magnar le commissaire-priseur, lui, a la sienne depuis décembre —
robe pourpre, col d'hermine, chaîne d'or : on voit au premier coup d'œil que
c'est le notable de la place.

**Comment obtenir la bonne hauteur dans PixelLab** (découvert le 09/12/2026, à
ne pas repayer) :

- **La taille de la TOILE n'est pas la taille du personnage.** Mesuré : une
  toile de 128×128 a donné un nain de 84 px (66 % de la toile) et un prêtre
  nettement plus petit. La toile est un plafond, pas une consigne.
- **Le vrai levier est `Template Padding`**, dans l'écran de génération : deux
  curseurs, *Horizontal* (20→200 %) et *Vertical* (20→100 %), qui règlent la
  marge vide autour du personnage. L'aide de l'outil dit : *« Lower values crop
  tighter to the character »* — **plus bas = personnage plus gros**. Le vertical
  commande la hauteur ; attention au horizontal, qui peut rapetisser un
  personnage large (sac à dos, arme écartée) en le bridant par la largeur.
- Options d'appoint : `Scale` (pourcentage de la taille par défaut) et
  `Character type` (gabarit *semi-chibi* / *realistic*, qui change les
  proportions tête/corps).
- **Toile carrée de 64 ou 128** si l'on veut garder l'outil `Rotate` utilisable
  pour réparer une direction ratée : il n'accepte que 16/32/64/128.
- **Méthode** : générer une fois, MESURER la hauteur réelle du sujet, corriger
  le padding, regénérer. Deux passes suffisent, et le réglage trouvé se
  réutilise pour tous les personnages du même type.

## Questions ouvertes (à trancher plus tard, non bloquantes)

- **Unité de temps de la bourse** : tours ? jours ? actions ? (le combat fige le
  temps, mais la bourse évolue avec le temps).
- Détail de l'**arbre de talents** (et des talents transverses entre factions).
- **Nom définitif** de la cité (Brütàl est provisoire).

## Rangement prévu (cohérent avec `CLAUDE.md`)

```
Brutal/
├── index.html        ← porte d'entrée (publiée par GitHub Pages)
├── jeu/              ← le code, en modules
│   ├── core/         ← moteur : boucle, rendu pixel, scènes, input, save/load
│   ├── entities/     ← héros (+ rendu équipement), PNJ, ennemis
│   ├── data/         ← contenu pur : armes, sets, items, recettes, ennemis, talents, factions
│   ├── systems/      ← un dossier par pilier : combat/ forge/ economy/ collection/ progression/
│   ├── ui/           ← HUD, menus, dialogues (+ i18n en/ fr/)
│   └── world/        ← ville Brütàl, zones, navigation
├── images/           ← sprites 64×64
├── sons/             ← bruitages, musiques
└── docs/             ← ce document + notes de conception
```
