# Comment TESTER Brütàl (mémo pour Claude)

> **À lire avant tout test visuel.** Ce fichier existe parce qu'une session s'est
> perdue ~20 tours à faire marcher le héros dans la ville à l'aveugle pour
> atteindre un PNJ. **Ne refais pas ça** : il y a des pages de test dédiées.

---

## 1. Règle d'or : ne PAS traverser le jeu pour voir un visuel

Pour vérifier un rendu (armure, arme, monstre, effet), on ne joue **pas** la
partie. On ouvre une page de test qui appelle directement le module concerné.

| Ce que tu veux voir | Utilise |
|---|---|
| Le héros en combat (armure de set, skin d'arme) | `outils/test-armures.html` |
| Plusieurs monstres à l'écran (barres qui se chevauchent) | `outils/test-armures.html`, menu « Monstres » |
| **La TOURNÉE d'un PNJ** (trajet, pauses, animation) | **`outils/test-trajet.html`** |
| Les règles du Fou du roi (marché, butin, fuite) | `outils/test-fou.html` |
| La mise en scène du Fou (combat gelé → marché → reprise) | `outils/test-fou-marche.html` |
| La fiche de personnage (stats et leur détail) | `outils/test-fiche.html` |
| L'inventaire avec un SAC PLEIN (mise en page) | `outils/test-inventaire.html` |
| Le rendu d'une carte (écussons, texte, illustration) | `outils/apercu-cartes.py` |
| Les lueurs des minerais (couleur, intensité, distance) | `outils/test-lueurs.html` |
| Les chemins pavés (raccords, coudes, culs-de-sac) | `outils/test-routes.html` |
| Les murs hauts des bâtiments (angles, L, T, cour) | `outils/test-murs.html` |
| Poser un bâtiment illustré (empreinte, profondeur) | `outils/test-batiments.html` |
| **Dessiner un quartier entier (plan, bâtiments, portes)** | **`outils/editeur-carte.html`** |
| Le sol continu des mines (répétition du motif) | `outils/test-tuiles.html` |
| La forge (glisser-déposer des ressources) | `outils/test-forge.html` |
| Le livre d'artisanat / un parchemin de recette | `outils/test-livre.html` |
| Les 3 paiements du Fou et son cadeau | le Maître d'arène + God Mode (§3) |
| Que le jeu démarre sans erreur | la sonde de démarrage (§3) |

`outils/test-armures.html` : deux menus déroulants (armure / arme) + un bouton,
et le combat démarre. Elle appelle le **vrai** `demarrerCombat()` — donc ce
qu'elle montre est ce que le jeu montre. Elle expose `window.__lancerTest()`
pour être pilotée depuis un script Playwright.

`outils/apercu-cartes.py` : capture des cartes du VRAI catalogue, avec le vrai
CSS. Sans argument, il sort un échantillon qui couvre tous les cas d'écusson.

```bash
python3 outils/apercu-cartes.py /tmp/cartes.png --langue fr
python3 outils/apercu-cartes.py /tmp/cartes.png --langue en frappe,boule-de-feu
```

`outils/test-forge.html` : ouvre la forge avec un sac plein de ressources, sans
traverser la ville pour trouver Grimbrück. Sert à vérifier la manipulation :
glisser depuis la palette, tas qui suit le curseur, quantité qui fond.

`outils/test-livre.html` : ouvre le LIVRE D'ARTISANAT avec **toutes les recettes
apprises** (en partie neuve il est VIDE : on ne voit rien de sa mise en page sans
ce raccourci), ou un **parchemin de recette** choisi dans une liste. Menus :
langue, nombre de recettes connues, parchemin. Expose `window.__ouvrirLivre()` et
`window.__lireParchemin()`.
⚠ Le livre (z-index 42) passe AU-DESSUS du parchemin (41) : pour tester le
parchemin depuis cette page, **fermer le livre d'abord** (Échap).

`outils/test-forge.html` ouvre maintenant la forge avec une **bibliothèque
complète**, sinon le bouton « Livre d'artisanat » reste caché et on ne peut pas
voir la recette-modèle affichée en référence.

`outils/test-murs.html` : les MURS HAUTS (bâtiments vus en 3/4). En haut, les
**17 cases de la bande étiquetées** par leur masque d'OUVERTURE (1 N · 2 E ·
4 S · 8 O, plus le remplissage) ; en dessous, un quartier d'épreuve dessiné par
le VRAI moteur de carte : bloc isolé, mur d'une case d'épaisseur, angles, L, T,
cour fermée. Expose `window.__dessinerMurs()`.
⚠ Un mur haut DÉBORDE de sa case (vers le haut surtout). `dessinerCarte` élargit
pour ça la zone qu'elle redessine (cf. `debordMur`) : sans ça, un bâtiment juste
sous le bas de l'écran ne peindrait pas la part de sa façade qui, elle, est à
l'écran — et le mur apparaîtrait d'un coup en avançant.
⚠ Deux familles d'angles dans un kit : `corner_*` (angles INTÉRIEURS d'une
salle) et `outer_corner_*` (angles SAILLANTS d'un bloc). Pour des bâtiments, la
seconde ; avec la première un îlot 2×2 se dessine en quatre « U » disjoints.

`outils/editeur-carte.html` : **L'ÉDITEUR DE CARTE**, pour dessiner un quartier
à la souris au lieu d'écrire des lignes de caractères à la main. Il travaille
avec les vrais dessins et le vrai moteur de rendu : ce qu'on voit dans
l'éditeur est ce qu'on aura en jeu.

Son principe (décision de Brioche, 16/12) : **on travaille en visuel, et UN
PINCEAU dit ce qui bloque.** Les deux choses sont séparées exprès, parce que
dans ce jeu elles ne coïncident jamais — un toit déborde, on marche sous un
auvent, derrière un pilier, dans une cour. Chaque case porte donc deux couches :
le **sol** (ce qu'on voit) et le **blocage** (ce qui arrête le héros, peint
en **rouge hachuré** par-dessus tout).

⚠ **DEUX BLOCAGES, DEUX COULEURS** (19/12/2026, demande de Brioche). Le
**rouge hachuré** est le blocage de la CARTE — celui qui arrête vraiment le
héros. Le **magenta** est la SILHOUETTE d'un bâtiment, qu'on dessine au
pinceau fin : elle n'arrête personne, elle sert de modèle au bouton
« Détourer un décor ». Les deux étaient magenta, et on ne savait plus ce qu'on
regardait.
Le rouge porte des **hachures sombres** et un liseré : un aplat rouge
disparaît sur un toit de tuiles rouges, qui est la moitié des bâtiments du jeu
(mesuré : 10,2 de changement de couleur avec l'aplat seul, 17,4 avec les
hachures, et surtout 168 d'écart entre un trait et l'espace d'à côté — c'est
le motif qu'on reconnaît, pas la teinte). Traits fins exprès : à 7 px ils
couvraient le bâtiment, or on règle un blocage en regardant le dessin. Le caractère du plan (`.`, `B`, `#`, `H`, `=`…) est
recalculé à partir des deux au moment d'exporter — on ne le manipule jamais.

- **Partir de** : une carte vierge, ou n'importe quelle zone existante.
  ⚠ Choisir un quartier dans « Copier depuis » range la copie dans une
  **carte NEUVE** de la bibliothèque (« … (copie) ») et bascule dessus : le
  chantier qu'on avait ouvert reste intact. Jusqu'au 16/12 il était ÉCRASÉ —
  un coup d'œil à un quartier existant effaçait le travail en cours.
  ⚠ L'aller-retour est **vérifié sans perte** : ouvrir une zone et la
  réexporter rend un plan au caractère près, bâtiments, portails **et
  habitants** compris (y compris l'`errance`, qui ne s'édite pourtant pas ici).
  C'est ce qui permet de retoucher une carte en service sans risque.
- **TROIS DALLAGES DE TEXTURE** (16/12) : `d` lisse, `l` à liserés, `u` usé.
  ⚠ Ce ne sont **pas** des autotuiles : ce sont des carrés de 4×4 cases dessinés
  pour se répéter sans couture, pavés en prenant la sous-case
  (colonne % 4, rangée % 4) — c'est le champ `texture`, celui du sol des mines.
  Aucune bordure à raccorder, donc aucune planche de 6 cases à produire.
- **Les DALLES ORNÉES sont un CALQUE DE SOL** (19/12/2026, demande de
  Brioche), plus un décor. Elles se posent à l'unité avec l'**outil Sol**, en
  bas de la palette, et vivent dans `jeu/data/dalles.js` ; une zone les porte
  en liste (`dalles: [[c, l, "dalle-03"], …]`). L'ordre de dessin est le
  point : **pavage → dalles → bordure**, donc l'ourlet de pierre passe par-
  dessus une dalle, ce qu'un décor en couche −2 interdisait. Une carte qui les
  porte encore comme décors est migrée au chargement. Cf.
  `images/dalles/LISEZMOI.md`.
- **LA BORDURE DE PIERRE EST UN CALQUE, pas un sol** (19/12/2026, signalé par
  Brioche). Elle se peint depuis la palette de sols, mais elle écrit dans sa
  propre couche (`S.calque` dans l'éditeur, `bordures: [[c, l], …]` dans la
  zone) et le moteur la pose **après tous les sols**. C'est ce qui lui permet
  de border la jonction de deux pavages sans en effacer un — tant qu'elle
  était une tuile du plan, elle prenait la case et la remplissait d'une des
  deux matières, ce qui supprimait exactement la couture qu'elle devait
  souligner. Pour vérifier : deux pavages différents côte à côte, une bordure
  sur la colonne de jonction, et contrôler que `S.sol` de la case n'a pas
  changé. Une carte d'avant (bordure écrite comme sol) est migrée au
  chargement.
- **UNE PORTE NE CHANGE PLUS LA TEXTURE DU SOL** (19/12/2026, signalé par
  Brioche). Elle la changeait : sa tuile portait `dessous: "."`, donc une
  porte posée dans une paroi de roche y collait une tache de dallage de ville.
  Une porte occupe forcément une case du plan — c'est son caractère qui
  déclenche le passage, elle ne peut pas être un simple calque comme la
  bordure — mais rien ne l'oblige à imposer SA matière : elle prend maintenant
  celle de son voisinage (`dessous: "auto"`, fonction `solDessous` dans
  `jeu/world/carte.js`, qui compte les huit voisins et garde le plus
  fréquent).
  ⚠ Pour le vérifier dans l'éditeur, **décocher « Blocage »** d'abord : les
  portes y sont voilées de cyan, et une mesure de couleur prise avec le voile
  conclut à un bug qui n'existe pas (écart 85 avec, 22 sans).
- **LES CINQ QUARTIERS DU JEU SE REPRENNENT TOUT SEULS DÈS QU'ON Y TOUCHE**
  (19/12/2026). Ils vivent dans le CODE (`jeu/data/zones.js`), pas dans le
  navigateur, donc l'éditeur ne peut pas les modifier là où ils sont. Mais
  toute action qui le demande — **Ouvrir**, **Dupliquer**, **relier une
  porte** — en fait d'abord une copie dans la bibliothèque, sans rien
  demander ; la copie garde son `origine` et **masque l'original** sur le plan.
  ⚠ **C'était bloquant, pas cosmétique** (signalé par Brioche) : un quartier
  neuf n'est joignable que si une porte d'un quartier EXISTANT pointe vers
  lui. Tant que les cartes du jeu étaient intouchables, on pouvait dessiner
  une ville entière sans jamais pouvoir y entrer.
  ⚠ **UNE CARTE REPRISE PORTE DEUX NOMS**, et c'est un piège à l'export : son
  id de bibliothèque (« brutal-the-city », déduit du titre) et son id de zone
  (« city », celui qu'attend le jeu). Une porte doit sortir le SECOND, sinon
  le bloc collé pointe vers une zone inexistante et le passage ne mène nulle
  part, sans message. C'est le rôle de `idDeZone()`.
  **Supprimer** une carte du jeu la retire du plan seulement — le fichier,
  lui, ne change pas, et la confirmation le dit. Une case **« Cartes du jeu »**
  les enlève toutes quand on refait la ville de zéro ; le choix est retenu.
  ⚠ **PILOTER LE PLAN D'ENSEMBLE DEPUIS UN SCRIPT** : viser une case sur une
  vignette de quelques pixels se trompe d'une rangée pour un rien, et un test
  qui clique à côté conclut à un bug qui n'existe pas (payé le 19/12). Deux
  crochets pour ça : `window.__plan()` donne la position et les portes de
  chaque carte, `window.__relier(a, b)` relie deux portes sans passer par la
  souris.
- **DES CASES DE PORTE COLLÉES = UNE SEULE PORTE** (19/12/2026, demande de
  Brioche). Une arche, un pont-levis, une brèche font trois ou quatre cases :
  l'éditeur les regroupe (voisines haut/bas/gauche/droite, même type) et n'en
  montre **qu'une ligne** dans le tableau, nommée « 12 / 7 +3 ». Ce qu'on y
  règle s'écrit sur **toutes** les cases du groupe, et une case posée contre
  une porte existante **hérite** de sa destination — donc on élargit un
  passage sans rien re-régler, et le nom d'une mine n'est demandé qu'une fois.
  ⚠ **L'export reste par case**, et c'est voulu : le moteur teste la case sous
  les pieds du héros. Comme elles portent toutes la même destination, c'est
  une porte unique pour le joueur, simplement plus large — rien à changer dans
  le jeu. Vérifié sur les cinq quartiers déjà écrits : ils ont **déjà** des
  portes de plusieurs cases (7 cases → 3 portes à la cité), et aucune n'a de
  destinations mélangées. Le regroupement dit donc exactement ce qui était
  écrit à la main.
- **L'ENTRÉE DE MINE SE POSE AVEC L'OUTIL « PORTE »**, pas avec la palette de
  sols (18/12/2026). C'est un PASSAGE : il a une destination, et c'est elle
  qu'il faut nommer. Poser une entrée demande quelle mine elle ouvre (champ
  LIBRE, pas une liste — on pose les entrées avant d'écrire les donjons) ; le
  tableau des portes signale en rouge un nom absent de `jeu/data/mines.js`,
  sans le refuser. Une entrée qui ne nomme rien ouvre la mine par défaut, donc
  les cartes d'avant se comportent comme avant. Le `>` (descente d'un étage)
  n'est pas proposé : il n'existe que dans une mine fabriquée.
  ⚠ **Chaque mine a un NUMÉRO à deux chiffres** (`numero` dans
  `jeu/data/mines.js`), et il sert à l'œil : l'éditeur le peint sur la case —
  une case fait 32 px, « Mine des Profondeurs Oubliées » n'y tient pas, et
  sans rien deux entrées voisines sont indiscernables. Le nom complet vient
  dans la **bulle**, après deux secondes d'arrêt sur la case (même délai que
  les outils : on explique à qui cherche, pas à qui passe). Un `??` orange
  signale un nom absent du catalogue. Le numéro est écrit à la main, pas
  déduit de l'ordre du tableau : réordonner le catalogue ne doit pas
  renuméroter les mines déjà posées.
  ⚠ Ordre des réglages à la descente, dans `entrerEnMine()` : la ZONE propose
  ses monstres, la MINE décide (son profil l'emporte), et l'endroit d'où l'on
  descend IMPOSE le retour, les fonds et la musique.
- **« REPRENDRE LES CARTES DU JEU »** (18/12/2026) range les cinq quartiers
  dans la bibliothèque **sous leur vrai nom**, avec leur `origine` — donc
  prêts à ressortir sous leur propre identifiant, pas en doublon. À ne pas
  confondre avec « Copier depuis », qui range UNE copie nommée « X (copie) »
  pour regarder un quartier sans risquer celui qu'on dessine. Le bouton
  demande confirmation quartier par quartier si la carte est déjà là : un
  second clic effacerait ce qu'on y a retouché.
- **L'ÉDITEUR OUVRE SES TIROIRS POUR LES TESTS** (18/12/2026) : `window.__S`
  (tout l'état — `sol`, `bloque`, `manuel`, `porte`, `batiments`, `pnjs`),
  `window.__refaireEmpreintes(ancienneBoite)` et `window.__rafraichir()`.
  C'est un outil de chantier, pas le jeu : vérifier qu'un blocage survit à un
  déplacement en pilotant tout au clic obligeait à retrouver des coordonnées
  de canvas à chaque essai — le genre de mesure qui fait croire à un bug qui
  n'existe pas. ⚠ Le canvas s'appelle **`#vue`** (`#plan` est le plan
  d'ensemble), et il est rendu à une échelle : prendre son `boundingBox()` et
  diviser par `canvas.width / rect.width` avant de viser une case.
- **BLOQUER UNE CASE NE CHANGE PLUS SA TEXTURE** (18/12/2026). Un plan n'a
  qu'UN caractère par case, et il doit dire deux choses : la matière ET le
  passage. Faute d'un caractère « roche bloquée », tout sol bloqué retombait
  sur `B` — qui n'est pas un blocage générique mais du **dallage de ville**
  bloqué. Chaque sol a maintenant son JUMEAU : `d`→`D`, `l`→`L`, `u`→`U`,
  `t`→`T`, `r`→`R`, `w`→`W`, en plus de `.`→`B` et `,`→`#`. Ils sont
  fabriqués par une boucle en bas de `jeu/data/tuiles.js` et portent
  `empreinteDe` (l'id du sol d'origine) : c'est ce champ qui les tient hors
  de la palette de l'éditeur et qui lui permet de les relire.
  ⚠ Les CHEMINS (`=`, `o`, `c`) retombent encore sur `B` : ce sont des rubans
  posés sur un sol, les bloquer veut dire peu de chose. Une ligne dans
  `JUMEAUX` suffira le jour où le cas se présente.
- **LE BLOCAGE A DEUX COUCHES, et c'est ce qui le rend sûr.** `S.bloque` est
  recalculé de zéro dès qu'un décor bouge (les murs du sol, puis l'empreinte
  de chaque bâtiment) ; `S.manuel` retient ce que l'utilisateur a réglé —
  `0` laisse faire le calcul, `1` force le blocage, `2` force le passage — et
  il est réappliqué **en dernier**. Un test de non-régression tient en quatre
  lignes : creuser un trou dans une empreinte, déplacer le décor, vérifier que
  le trou est encore là.
- **La palette de sols n'est pas écrite dans l'éditeur** : elle sort des
  **tuiles du jeu** (`jeu/data/tuiles.js`), avec leur vraie vignette — rendue
  par le moteur sur une mini-carte 3×3, donc exactement ce qu'on aura en jeu.
  Une tuile ajoutée là apparaît toute seule dans l'outil, sans rien toucher
  ici. (Son champ `bloquant` dit quel caractère écrire quand ce sol doit
  bloquer ; `B` par défaut.)
- **La palette de bâtiments est RANGÉE PAR FAMILLE** (Commerces, Habiter,
  Portes de quartier, Muraille…), chaque titre se repliant d'un clic — et
  l'éditeur se souvient de ce qui est replié. L'ordre et les familles sortent
  de `FAMILLES` dans `jeu/data/batiments.js` : un bâtiment ajouté sans être
  rangé tombe dans **« Divers »**, qui ne doit normalement jamais apparaître.
- **L'EAU QUI BOUGE SE JUGE DANS `outils/test-fontaine.html`**, pas en ville.
  La page montre le bâtiment à taille réelle ET en ×3, avec un curseur de
  **vitesse du temps** (pour voir en deux secondes ce qui en prend dix) et
  l'affichage du **masque d'eau** : rouge = le jet (fin et haut, il tombe),
  vert = la nappe (large, elle ondule). Elle suit le catalogue — tout bâtiment
  qui déclare `eau: true` y apparaît tout seul.
  ⚠ **Une capture ne prouve rien toute seule** : l'horloge des lueurs
  (`avancerLueurs`) n'avance QUE dans la boucle du jeu. Une page de test qui ne
  l'appelle pas montre une eau parfaitement immobile, et on croit à un bug du
  moteur. La page expose `__avancer(secondes)` exprès, pour capturer plusieurs
  images d'affilée sans attendre.
- **LE « PLAN D'ENSEMBLE » (ex-« Plan de la cité ») RELIE LES PORTES EN DEUX
  CLICS** (17/12/2026). On clique une porte, puis l'autre : le passage se fait
  **dans les deux sens** d'un coup. Avant, le second clic désignait n'importe
  quelle CASE de l'autre carte — on pouvait relier une porte à un mur, et le
  lien ne marchait que dans un sens, il fallait refaire le geste à l'envers
  pour pouvoir revenir.
  - **Une porte sans lien est ROUGE et cerclée**, et la barre du haut en donne
    le compte : c'est la liste de ce qui reste à faire, lisible d'un coup d'œil.
  - **« Délier la porte »** coupe les DEUX bouts — sinon on laisse un passage à
    sens unique qui mène dans le vide.
  - **Une carte se choisit d'un clic** (cadre doré) : Ouvrir, Dupliquer,
    Supprimer. **Suppr** marche aussi. Supprimer une carte **coupe les liens
    qui y mènent**, sinon on traverse une porte vers rien.
  - **Double-clic sur une carte = on entre dedans.** De quoi passer d'une carte
    à l'autre pour les ajuster, puis tout sauvegarder d'un coup.
  - ⚠ **« Sauvegarder TOUT (.json) » enregistre TOUTE la bibliothèque** — les
    cartes, leur place sur le plan, les découpes, les blocages fins et les
    peintures. Ce n'est pas la carte courante : c'est tout.
  ⚠ **PIÈGE DE TEST** : la barre d'aide du plan grandit quand son texte
  s'allonge, et **pousse le canvas vers le bas**. Un test Playwright qui garde
  la position du canvas d'un clic sur l'autre vise 16 px trop haut. Relire la
  boîte avant chaque clic. (Même piège que la barre d'état de l'éditeur.)
- **« REDIMENSIONNER » (ex-« Appliquer ») NE VIDE PLUS LA CARTE.** Il remettait
  la carte à zéro et ne recopiait que le sol, le blocage et les portes :
  redimensionner effaçait donc tous les décors et tous les habitants, en
  laissant le sol — d'où l'impression d'un bouton qui « supprime tout sauf le
  sol ». Il redimensionne, point.
- **LES RACCOURCIS D'OUTILS ONT BOUGÉ** (17/12/2026) : deux outils ont été
  retirés, donc les chiffres se sont décalés. 1 Sol · 2 Bâtiment · **3 Blocage**
  (un seul outil : le clic droit fait l'inverse du sens choisi à gauche) ·
  4 Porte · 5 Régler · **6 Pinceau** · 7 Habitants · 8 Tournée · S Sélection.
  « Ôter blocage » et « Ôter bâtiment » n'existent plus — clic droit pour le
  premier, Sélection + **Suppr** pour le second.
- **ÉCHAP REVIENT À LA SÉLECTION**, pas à « aucun outil ».
- **UNE CARTE NEUVE N'A PLUS DE MUR AUTOMATIQUE** autour. Il fallait l'effacer
  avant de dessiner, et il empêchait de poser un décor à cheval sur le bord.
- **LE BLOCAGE NE TOUCHE PLUS À LA TEXTURE DU SOL.** Libérer une case de mur la
  repeignait en dallage : on croyait ne régler que le passage et on voyait son
  sol changer. Les deux couches sont séparées, elles le restent.
- **UN DÉCOR PEUT SORTIR DE LA CARTE à la souris**, comme il le pouvait déjà
  aux flèches (le jeu le rogne au bord, cf. `bornerALaCarte`). Un HABITANT,
  lui, reste borné : il vit sur une case du plan.
- **CTRL+Z RATTRAPE AUSSI LE PINCEAU**, et **CTRL+Y refait**. ⚠ Les deux sortes
  d'annulation ne se gardent pas pareil : le plan tient dans un petit JSON (on
  en garde soixante états), un calque de pinceau est une IMAGE — on ne retient
  que l'état d'avant le trait, une fois par trait.
- **UN SEUL OUTIL PINCEAU, TROIS MODES** (17/12/2026). Il y avait deux outils
  distincts dans la barre — « Découpe » et « Blocage bât. » — qui font pourtant
  le même geste : prendre un bâtiment en main et peindre dessus. Brioche
  n'avait même pas trouvé le second. Ils sont maintenant trois **modes** d'un
  même outil (touche **8**), choisis dans la colonne de gauche :
  **Découpe** (la pièce qui passe devant le héros), **Blocage** (la forme fine
  qui l'arrête) et **Peinture** (des couleurs, directement sur le dessin).
  ⚠ **La peinture ne vit QUE dans l'éditeur.** Le jeu ne lit que les fichiers
  PNG du dépôt : pour qu'une retouche compte, il faut « Télécharger le .png »
  et le ranger dans `images/batiments/` (voir le point suivant — depuis le
  18/12, peindre crée une **variante**, donc un fichier EN PLUS, pas un
  remplacement). Même couture que la Découpe — le navigateur ne peut pas
  écrire dans le dépôt.
  ⚠ **Le PNG n'est encodé qu'au RELÂCHÉ du bouton**, pas à chaque coup de
  pinceau. `toDataURL` réencode toute l'image : à soixante traits par seconde
  sur un dessin de 450 × 440, l'éditeur se traînait.
- **PEINDRE CRÉE UNE VARIANTE, pas une retouche du modèle** (18/12/2026,
  demande de Brioche : « quand on peint sur quelque chose ça devrait être
  unique »). Avant, la peinture était rangée sous le nom du MODÈLE : salir une
  taverne salissait **les douze tavernes** de la ville. Maintenant, le premier
  coup de pinceau **demande un nom** et fabrique une copie unique
  (`BIB.variantes`, id dérivé du nom), qui apparaît en tête de la palette sous
  **« Mes variantes »** — elle se repose, se déplace et se copie comme
  n'importe quel décor. Clic droit dessus pour la supprimer : les poses
  retombent alors sur le modèle.
  ⚠ **Le moteur ne connaît pas les variantes.** C'est le vrai moteur du jeu qui
  dessine dans l'éditeur, et il ne lit que `jeu/data/batiments.js` : on lui
  passe donc le MODÈLE (`baseDe`) et l'éditeur pose la peinture par-dessus.
  Sans ça, « ⛔ bâtiment inconnu » à chaque image.
  ⚠ **L'export sort le modèle, pas la variante** — sinon la carte collée dans
  `zones.js` crierait pareil. Chaque ligne concernée est marquée
  `// ⚠ variante « … »`, et le panneau d'intégration explique comment la rendre
  réelle (télécharger le .png, le ranger dans `images/batiments/`, l'ajouter au
  catalogue, remettre le vrai id). Tant que ce n'est pas fait, la carte se joue
  **avec le modèle propre**.
- **PLUS AUCUN BLOCAGE AUTOMATIQUE** (19/12/2026, décision de Brioche après
  trois bugs en trois jours : « les carrés de base, on les enlève tous »).
  Un décor posé **ne bloque rien** — ni dans l'éditeur, ni dans le jeu. Le
  blocage est une couche de la CARTE, peinte à l'outil **Blocage** (touche 3,
  affichage touche **B**), et **rien ne la recalcule jamais** : c'est ce
  recalcul, et lui seul, qui écrasait le travail fait à la main.
  ⚠ **AUCUN AUTOMATISME, MÊME PAS UN SEUL** (deuxième passe du 19/12). La
  première version posait la silhouette du décor **au premier coup de pinceau
  dessus**. Sur le papier c'était un gain de temps ; à l'usage, intenable — un
  trait de pinceau qui traverse une rue touche plusieurs décors, et toutes
  leurs silhouettes tombaient d'un coup par-dessus un travail qu'on venait de
  nettoyer. Brioche : « je viens de passer mon temps à détourer au pinceau et
  nettoyer, puis bam le blocage de tuile se remet sur tout ». Le pinceau ne
  peint plus QUE la case visée.
  La silhouette se **demande** : bouton **« Détourer un décor »** dans la
  colonne de gauche (il s'allume), puis on clique le décor ; le mode se
  désarme aussitôt. Un Ctrl+Z la défait comme un trait.
  ⚠ **IL Y A DEUX BLOCAGES, ET LES DEUX BLOQUENT.** Ils ne font pas le même
  métier, d'où deux outils, deux couleurs et deux noms :
  · l'outil **Blocage** (touche 3, **rouge hachuré**) peint des **cases**, qui
    appartiennent à la CARTE — du gros œuvre au grain de 32 px ;
  · le pinceau **Blocage fin** (dans l'outil Pinceau, **magenta**) dessine au
    **pixel** la forme d'un bâtiment. Elle est attachée au BÂTIMENT : réglée
    une fois, elle vaut pour toutes ses poses dans tous les quartiers, et
    c'est elle qui permet de bloquer précisément une partie d'un dessin.
  Les deux s'additionnent. ⚠ **Le blocage fin ne rejoint le jeu que collé à la
  main** : le panneau donne la ligne pour `COLLISIONS_RETOUCHEES`
  (`jeu/data/collisions.js`), le navigateur ne peut pas écrire dans le dépôt.
  Pour vérifier, quatre mesures (script type : poser, compter `S.bloque`) :
  1. poser un bâtiment → **0** case bloquée ;
  2. un trait de pinceau qui traverse plusieurs décors → **autant de cases que
     le trait**, pas une de plus ; puis bouton « Détourer un décor » + clic sur
     la taverne → ses 174 cases d'un coup ;
  3. tout libérer, puis **ajouter** un autre décor → toujours **0** (c'était LE
     bug : l'ajout faisait revenir les carrés) ;
  4. **déplacer** ce décor → toujours **0**, et le blocage peint survit au
     rechargement de la page.
  ⚠ **La touche de l'outil Blocage est 3, pas 7** (7 = Habitants). Une version
  de ce test a mesuré « 0 case bloquée » et conclu à un bug alors qu'elle
  n'avait simplement pas pris le bon outil.
  ⚠ Côté jeu, seul le masque `neutralise` de `jeu/world/carte.js` a disparu :
  une case `B` n'est plus ignorée là où un bâtiment porte sa forme. C'était
  juste tant que les cases étaient peintes automatiquement, donc
  approximatives ; maintenant qu'elles sont peintes à la main, les ignorer
  reviendrait à défaire le travail de Brioche.
- **L'AIDE DE L'ÉDITEUR EST DANS LES BULLES, pas dans la colonne** (17/12/2026).
  Le pavé de texte qui tenait le bas de la colonne de gauche a disparu : son
  contenu est redécoupé en explications **par outil**, qui apparaissent sous la
  souris après **2 secondes** de survol du bouton. Un outil nouveau = une entrée
  dans `AIDES` (`outils/editeur-carte.html`), sinon il n'explique rien.
  Les deux secondes sont voulues : la souris traverse la barre d'outils à chaque
  aller-retour vers le canvas, et une bulle qui saute au premier survol cache
  précisément ce qu'on vise.
- **LA COLONNE DE GAUCHE EST DÉCRITE OUTIL PAR OUTIL** (table `PALETTE`), pas
  par familles. Les familles étaient trop larges d'un cran : « Bloquer »
  affichait la palette des matières de sol alors qu'il ne pose aucune matière.
  Un outil qui n'y figure pas ne montre **rien** — c'est voulu pour ceux qui
  travaillent sur un élément déjà posé, dont le panneau dit tout.
- **UN HABITANT SE TOURNE** (`regard` dans le plan, 17/12/2026) : aux **flèches
  du clavier** juste après l'avoir posé (outil Habitants), ou par les quatre
  boutons du panneau de sélection. Il l'emporte sur la déduction du garde
  (`sortie`), qui reste le bon réglage pour une porte : « la porte est au nord »
  se vérifie sur le plan, « il regarde en bas » demande de se rappeler qu'un
  garde tourne le dos à ce qu'il garde.
  ⚠ **L'éditeur dessine les habitants AU REPOS** (`mode = "arret"`), parce que
  la pose de repos n'est lue que par la boucle du jeu, que l'éditeur ne fait pas
  tourner. Sans ça tout le monde restait figé sur une image de marche et le sens
  du regard ne se voyait pas du tout.
- **UNE TOURNÉE SE REFERME EN CLIQUANT L'ÉTAPE `D`** (un autre clic la rouvre).
  Le PNJ dont on tient la tournée porte un **anneau doré au sol** dès la prise
  en main, avant même la première étape. ⚠ Le clic sur `D` passe **avant** la
  prise en main d'un PNJ : un bonhomme qui n'a pas bougé est assis sur sa case
  de départ, les deux gestes visent donc le même pixel.
- **La MURAILLE est un kit** : deux pans courants à répéter, quatre bouts à
  tour, quatre angles. Les pièces se **chevauchent d'une dizaine de pixels** au
  raccord (bord à bord, elles laissent un fil de jour), et les pans courants
  font un nombre entier de cases exprès pour qu'on puisse les enchaîner.
  `python3.13 outils/importer_muraille.py --verifier` remesure les raccords.
- **LE BLOCAGE D'UN BÂTIMENT SE PEINT AU PINCEAU** (outil « Blocage d'un
  bâtiment »). Le héros se déplace au pixel ; le `B` du plan bloque par cases de
  32. Chaque bâtiment porte donc sa propre forme (`jeu/data/collisions.js`),
  **calculée depuis son dessin** par `python3.13 outils/calculer_collisions.py`
  — le but est de limiter la retouche, pas de la remplacer.
  On clique un bâtiment pour le prendre en main, puis on peint : clic gauche
  bloque, clic droit libère, le glissé trace. Le pinceau travaille par
  **sous-cases de 8 px** (quatre fois plus fin que la case) : le résultat tient
  en quelques rectangles au lieu de centaines, et le moteur les teste à chaque
  image. « Revenir au calcul » jette la retouche.
  ⚠ **La forme appartient au BÂTIMENT, pas à la pose** : la corriger une fois
  vaut pour toutes ses poses, dans tous les quartiers.
  ⚠ **La couture** : le navigateur ne peut pas écrire dans le dépôt. L'outil
  donne la ligne à coller dans `COLLISIONS_RETOUCHEES` (`jeu/data/collisions.js`)
  — c'est là que ça devient définitif, et le recalcul automatique n'y touche
  plus jamais. Même principe que l'outil Découpe.
- **LES BÂTIMENTS SONT CENTRÉS sur les cases qu'ils occupent** (16/12/2026).
  Les dessins sont rognés au plus juste et leur largeur n'est presque jamais un
  multiple de 32 : une maison de 374 px fait **11,69 cases**. Posée par son
  bord gauche, elle portait tout l'écart d'un seul côté et son mur droit
  coupait une case en deux — d'où l'impression de bâtiments mal calés sur le
  quadrillage. Le reste est maintenant réparti des deux côtés.
  Pour ajuster à la main : outil **Régler**, un clic sur le bâtiment, puis les
  **flèches** (1 px, 8 px avec Maj). Le décalage s'écrit dans la pose
  (`decalage: { x, y }`), part dans l'export, et un bâtiment non décalé n'écrit
  rien — on voit donc d'un coup d'œil ce qui a été repris à la main.
  ⚠ Le calcul vit dans **`centrageX` (`jeu/world/batiments.js`)** et l'éditeur
  l'IMPORTE au lieu de le recopier : deux formules finiraient par diverger d'un
  pixel, et on dessinerait une ville différente de celle qu'on joue.
- **Blocage** : un bâtiment posé **ne bloque rien** (19/12). C'est le pinceau
  de blocage qui décide, et son premier coup pose la silhouette du décor — à
  creuser ensuite (le passage derrière lui, les cours). ⚠ Une muraille
  n'arrête donc personne tant qu'on ne l'a pas détourée.
- **Taille** : de **10 à 300 %** (19/12 : le curseur s'arrêtait à 100, on ne
  savait que rétrécir). Elle s'applique à la pose, pas au modèle, et se règle
  aussi après coup dans le panneau de sélection. ⚠ Au-delà de 100 %, on étire
  un dessin déjà réduit : les pixels grossissent. C'est net (le monde est rendu
  sans lissage) mais plus grossier que l'original.
- **Couche**, de **−5 à +5** (19/12 : c'était −2 à +2). Le héros est en 0 : un
  élément en négatif passe toujours derrière lui, en positif toujours devant,
  au lieu d'être trié à la profondeur. Pour des éléments **plats** (feuillage,
  voiles, parapets, fond de paroi) — sur un bâtiment, ça supprime justement ce
  qui lui donne du volume. Les boutons ne portent que le chiffre : onze
  libellés « −2 · derrière » remplissaient la colonne à eux seuls, et le sens
  est rappelé une fois sous la rangée. Le moteur n'a rien demandé : il trie par
  la valeur de la couche, n'importe quel entier marchait déjà.
- **Le ZOOM de la vue monte à 500 %** (19/12 : il s'arrêtait à 150). Neuf
  crans, de 25 à 500 %, au menu du haut ou à **Ctrl + molette**. C'est ce qui
  rend le **blocage fin** réglable : il se peint au pixel du dessin, et à
  100 % un pixel du jeu fait un pixel d'écran — on vise à l'aveugle. Le canvas
  est en `image-rendering: pixelated`, donc agrandir montre les vrais pixels
  au lieu de les flouter, et ça ne coûte rien au rendu (c'est le navigateur
  qui agrandit l'image finie). ⚠ Vérifié que le clic vise toujours juste : les
  coordonnées sont divisées par le zoom (`caseSous`), à la case comme au
  pinceau fin.
- ⚠ **TAILLE ET COUCHE SONT ÉPINGLÉES EN HAUT DE LA COLONNE** (19/12, demande
  de Brioche). La liste des décors fait plus de deux cents vignettes :
  descendre jusqu'à « Caserne de biais » faisait sortir les deux réglages de
  l'écran, et il fallait remonter tout en haut entre deux poses. Elles sont
  dans un bandeau `position: sticky` (`#epingle`), qui se referme avec les
  outils qui ne s'en servent pas. Pour vérifier : outil Bâtiment, défiler la
  colonne jusqu'en bas, contrôler que `#p-taille` et `#couches` sont toujours
  dans le cadre de `#gauche`.
  ⚠ Pour une taille qu'on **garde**, mieux vaut réimporter depuis la source
  avec `outils/importer_batiment.py` : changer l'échelle à l'affichage
  rééchantillonne un dessin déjà réduit une fois.
- L'outil **Régler** applique couche et taille à un élément déjà posé.
- L'outil **Découpe** répond à : « sur ce dessin on marche, mais ce tonneau
  devrait passer DEVANT moi quand je suis derrière ». On clique le bâtiment, on
  **peint la pièce au pinceau** (rond ou carré, épaisseur réglable — il
  travaille en pixels du DESSIN, donc le résultat est net quels que soient le
  zoom et l'échelle de la pose), puis on règle sa **ligne de base** (bouton
  « Au bas » pour la poser sous la zone peinte). Le nain à la souris sert à
  juger : au-dessus de la ligne il passe derrière la pièce, en dessous devant.
  C'est le mécanisme `couches` du catalogue, peint au lieu d'être découpé à la
  main.
  **La couture à connaître** : le navigateur ne peut pas écrire dans le dépôt.
  L'outil donne donc le **.png à déposer** dans `images/batiments/` et la ligne
  à coller dans `jeu/data/batiments.js` — elle est affichée toute faite sous le
  pinceau. Le .png garde la taille du dessin entier, transparent ailleurs :
  c'est la convention du jeu, une couche se superpose sans calage à refaire.
- **Taille de la carte** : les deux champs en haut, puis « Appliquer ».
  Agrandir ne détruit rien — ce qui est dessiné est conservé.
- **Portes** : marquer la case, puis remplir sa destination dans le tableau de
  droite (zone + case d'arrivée). L'export les écrit en `portails`.
- **LES HABITANTS (outil 9)** : poser un PNJ sur une case, clic droit pour
  l'ôter. Ils sont dessinés par le **vrai code du jeu** (`dessinerPnj`, ombre
  comprise) et triés à la profondeur avec les bâtiments — si un auvent doit
  passer devant un marchand, ça se voit ici. La palette sort de `PNJ_TOUS`
  (`jeu/data/pnj.js`) : un PNJ ajouté au jeu y apparaît tout seul. Elle affiche
  le nom **et l'id**, parce que c'est l'id qu'on écrit dans le plan et que les
  noms sont stockés en anglais (ils ne sont traduits qu'au démarrage du jeu).
  Pour un **garde**, on dit vers quel bord mène la porte qu'il surveille
  (`sortie`) et il lui tourne le dos tout seul.
  ⚠ **On ne peint PAS le blocage d'un PNJ.** Il est solide, mais le jeu calcule
  son obstacle à partir de sa position (`obstaclesVille`) : le peindre à la
  main ferait une seconde source de vérité, qui mentirait dès qu'on le
  déplace d'une case.
  ⚠ Le **rectangle de flânerie** (`errance`) se règle encore à la main dans
  `jeu/data/zones.js`. Il n'est **pas perdu** par un aller-retour (vérifié), mais
  il ne se dessine pas à la souris.
- Le **viseur doré** montre la case de départ ; le **cyan** les portes.
- **L'OUTIL SÉLECTION (`S`)** : cliquer un bâtiment ou un habitant l'attrape,
  et on le glisse où l'on veut. Il cherche **l'habitant d'abord**, le décor
  ensuite — un bonhomme est petit et se tient devant son échoppe ; en cherchant
  le décor en premier, on ne pourrait jamais saisir un marchand.
  Il mémorise **par où on l'a pris** : sans ça, l'élément saute pour se centrer
  sous le curseur au premier pixel de glissé, et on croit l'avoir déplacé alors
  qu'on l'a recentré.
  Une fois en main : les **flèches** ajustent (un **pixel** pour un décor, 8
  avec Maj ; une **case** pour un habitant, qui n'existe qu'en cases dans le
  plan), **Suppr** l'enlève, **Échap** le lâche.
  ⚠ Le clic vise par `posePx`, comme le dessin : avant, `batimentSous` calculait
  la position à part et ratait jusqu'à seize pixels depuis que les bâtiments
  sont centrés sur leurs cases.
- **LES OUTILS SONT DANS LA BARRE DU HAUT** (icône + nom, 17/12/2026), et la
  colonne de gauche montre **la palette de l'outil choisi** — les sols pour les
  outils qui peignent des cases, les bâtiments pour ceux qui posent un décor,
  les habitants pour les PNJ. Avant, tout s'empilait en permanence dans la
  colonne : choisir « Bâtiment » laissait la palette de sols en haut et les
  bâtiments sous la ligne de flottaison.
  Les vignettes montrent **2×2 cases** et non une seule : les dallages sont des
  textures de 4×4, dont le motif ne se lit qu'avec plusieurs cases côte à côte.
  ⚠ Les icônes de la barre sont des **dessins au trait définis dans l'éditeur**
  (`TRACES_OUTILS`), pas des emoji et pas `jeu/ui/icones.js` : ce sont des
  icônes d'outil, elles n'ont rien à faire dans le catalogue que l'export Steam
  embarque. Même convention : viewBox 24×24, trait 1,6, `currentColor`.
  ⚠ Piège de TEST, payé deux fois : viser un bouton de palette par son rôle et
  son nom (`getByRole`) ne marche plus depuis que les boutons portent une
  vignette — le nom accessible n'est plus le libellé. On croit à une régression
  de l'éditeur alors que c'est le script qui clique à côté. Viser par le texte
  exact depuis le DOM.
  ⚠ Piège payé : masquer une palette avec l'attribut `hidden` ne faisait RIEN,
  parce que `.choix { display: flex }` l'emporte sur la feuille du navigateur.
  D'où le `[hidden] { display: none !important }` en tête de la page.
- Raccourcis : `1`-`9` outils · **`Échap` lâcher l'outil** · `G` grille ·
  `B` blocage · `Ctrl+Z` annuler · `Maj`+glisser = rectangle ·
  clic droit = effacer.
  **`Échap`** défait une épaisseur à la fois, du plus précis au plus large : le
  rectangle en cours, puis la pièce sélectionnée pour la Découpe, puis l'outil
  lui-même. Sans outil, la souris ne modifie plus rien — c'est l'état où l'on
  lit la carte sans risquer de peindre par mégarde.
- **La bibliothèque** : plusieurs cartes, gardées entre deux visites (Nouvelle,
  Dupliquer, Supprimer dans la barre du haut).
  **Sauvegarder (.json)** écrit tout sur le disque — à faire régulièrement : le
  navigateur peut être vidé par mégarde, un fichier non. **Charger** FUSIONNE
  au lieu de remplacer.
- **Onglet « Plan de la cité »** : toutes les cartes côte à côte, à petite
  échelle — les tiennes et celles du jeu. On les **glisse** pour les placer, et
  on **relie les portes** : clic sur une porte (point cyan) = point 1, clic sur
  la case d'arrivée de l'autre carte = point 2. Ça remplit le `vers` et
  l'`entree` du portail, qu'on saisissait à la main. On peut envoyer une porte
  vers une carte du jeu ; changer les portes DU jeu se fait dans
  `jeu/data/zones.js`.
- **POUR FINIR — trois étapes, pas une.** Le panneau de droite les écrit
  maintenant toutes, avec leur texte prêt, et coche celles qui sont déjà faites :
  1. **Copier** (ou **Télécharger .js**) et coller le bloc dans
     `jeu/data/zones.js`. Il porte **le bon nom de constante**, déduit du nom de
     la carte (« Le Vieux Port » → `LE_VIEUX_PORT`) — ou de la zone d'origine
     quand la carte a été copiée depuis le jeu, pour qu'une retouche de la Haute
     Ville ressorte bien en `HAUTE_VILLE` et remplace l'original au lieu d'en
     créer un double.
  2. **L'inscrire au registre `ZONES`**, tout en bas du fichier.
  3. **Qu'une porte d'un quartier existant pointe vers elle.** Sans ça la zone
     est dans le jeu mais **injoignable**, et rien ne le signale : l'éditeur le
     dit désormais en clair tant qu'aucun portail ne mène à elle.
  4. **S'il y a des variantes peintes posées dessus**, le panneau ajoute une
     étape ③ qui les liste : tant que leur `.png` n'est pas dans le dépôt et
     déclaré dans `jeu/data/batiments.js`, la carte se joue avec le modèle
     propre (cf. « PEINDRE CRÉE UNE VARIANTE » plus haut).
  ⚠ Le navigateur ne peut pas écrire dans le dépôt : le collage est manuel.
  C'est une règle de sécurité du web, pas un manque de l'outil.

⚠ **PILOTER L'ÉDITEUR DEPUIS UN SCRIPT : réveiller la barre d'état d'abord.**
Tant qu'aucune souris n'a survolé le canvas, la barre du haut est courte ; dès
qu'elle affiche « colonne 11 · rangée 5 — 40 × 34 cases », elle passe sur deux
lignes et **tout le canvas descend d'une rangée**. Le PREMIER clic d'un script
tombe donc une case trop haut, et seulement le premier — le genre de faux bug
qui coûte une demi-heure. Un `hover` sur le canvas avant de cliquer suffit. Et
viser avec `locator.click({ position })`, jamais des coordonnées d'écran
calculées une fois pour toutes.

⚠ **LE FORMAT DE SAUVEGARDE DOIT SURVIVRE AUX VERSIONS DE L'ÉDITEUR.** L'outil
va bouger, et les cartes déjà dessinées ne doivent pas se casser pour autant.
Trois règles, à tenir chaque fois qu'on touche à son stockage :

1. **Le document porte son numéro de format.** On ne lit jamais un document
   sans l'avoir fait passer par `migrer()`.
2. **On n'enlève ni ne renomme un champ.** On en ajoute, et on écrit la
   migration qui remplit le nouveau depuis l'ancien. Les champs inconnus sont
   recopiés tels quels — une version plus ancienne ne doit pas détruire ce
   qu'une plus récente a écrit, et un document venu du futur s'ouvre en
   gardant SON numéro.
3. **Le sol est rangé en caractères** (`.`, `=`, `#`…), pas en identifiants de
   tuiles : les caractères sont le format du jeu lui-même, ils ne bougeront
   pas. Un caractère inconnu retombe sur le dallage au lieu de faire planter.

Une sauvegarde illisible n'est jamais jetée : elle est mise de côté sous
`brutal-editeur-carte-casse-<date>` avant que l'éditeur reparte à neuf.
Les trois cas (vieux format, format du futur, sauvegarde abîmée) sont
**vérifiés** par `outils/verifier-editeur-migration.cjs` (`node` + un serveur
local) — à relancer après toute modification du stockage.

`outils/test-batiments.html` : POSER un bâtiment illustré. Un menu déroulant,
et le bâtiment est dessiné par le vrai moteur (`jeu/world/batiments.js`) sur un
sol de ville, avec la grille des cases. Elle répond aux deux seules questions
que pose une pose :
- **l'empreinte** (ce qui bloque) : la page la propose en mesurant, case par
  case, la part du dessin qui la couvre (curseur « couverture »), l'affiche en
  rouge et écrit le bloc de `B` prêt à coller dans `jeu/data/zones.js` ;
- **la profondeur** : un nain suit la souris. Plus bas que la ligne de base
  (pointillé jaune), il passe devant ; plus haut, derrière. Sur un bâtiment à
  deux couches, entrer dans la cour doit lui couper les jambes.
La page **ANIME** feux et fumée (case « Animer ») : sur une image fixe, un feu
et une fumée ne se jugent pas. Elle avance pour ça la même horloge que le jeu
(`avancerLueurs`, core/lueur.js) — sans elle, l'horloge ne tourne pas hors du
jeu et tout paraît figé.
Expose `window.__poserBatiment()` et `window.__poserNain(x, y)` — ce dernier
pose le nain aux coordonnées MONDE sans passer par la souris. **Pour une
capture, utiliser `__poserNain`** : `locator.screenshot()` fait défiler la page
avant de capturer, ce qui envoie un `pointerleave` au canevas et fait
disparaître le nain.
⚠ L'empreinte proposée **bloque toujours trop** : un toit déborde, une cour est
jouable. C'est un point de départ qu'on rogne à la main, pas un résultat.
⚠ Son calcul tient compte du **centrage** du dessin (cf. `centrageX`) : sans ça
la découpe en cases serait décalée d'une quinzaine de pixels par rapport à
celle du jeu, et l'empreinte tomberait parfois une colonne à côté.

`outils/test-inventaire.html` : ouvre la fiche avec un sac **rempli** et de
l'équipement porté (menus : langue, sac vide / à moitié / plein). Un sac vide ne
dit rien du rendu, et traverser la ville pour acheter dix objets chez le marchand
coûte une dizaine de tours à chaque essai. Expose `window.__ouvrirInventaire()`.
⚠ La fiche a DEUX dispositions : large quand elle est ouverte seule (touche B),
et empilée quand elle partage l'écran (marchand, butin). Tester les deux — mettre
`document.body.className = "en-boutique"` suffit à basculer.

`outils/test-tuiles.html` : dessine une carte d'épreuve qui contient exprès TOUS
les cas d'autotuilage du décor (bords, coins sortants, coins **rentrants**,
diagonale en escalier, piliers isolés, couloir d'une case, cul-de-sac). Trois
menus : la matière, le **rendu** (planche d'images / peinture au code — c'est la
comparaison qui compte) et le zoom. Une planche mal découpée se voit ici en une
seconde ; la chercher en jeu coûte dix fois plus. Expose `window.__dessinerTuiles()`.
⚠ Les planches se chargent en asynchrone : attendre `attendreTuiles()`
(`jeu/world/tileset.js`) avant toute capture, sinon on photographie l'ancien
rendu peint au code. Pour refaire une planche à partir d'un carré dessiné :
`python3 outils/planche_depuis_carre.py <matière> <carré.png> [variante.png]` ;
pour les matières encore fabriquées au code : `python3 outils/generer_tuiles.py`.

`outils/test-routes.html` : les CHEMINS (rues pavées, passerelles). En haut, les
**17 cases de la bande étiquetées par leur masque** (1 nord · 2 est · 4 sud ·
8 ouest, plus la case pleine) ; en dessous, un quartier d'épreuve dessiné par le
VRAI moteur de carte, qui contient exprès croisée, place, les 4 « T », les
coudes, les culs-de-sac et un tronçon isolé. Expose `window.__dessinerRoutes()`.
⚠ **Les fentes entre les cases.** Les planches de chemin dessinent un liseré
d'un pixel autour de chaque case ; une fois le sol découpé il devient
transparent, et la rue se retrouve hachurée de fentes claires tous les 32 px.
L'importer pousse maintenant le chemin jusqu'au bord **du côté où il continue**.
Si une nouvelle planche refait des fentes, c'est là qu'il faut regarder.
⚠ **LE CIRCUIT DE CONDUITS** (`c`) est un chemin lui aussi, mais sa bande est
**peinte par `outils/generer_circuit.py`**, pas découpée d'un dessin. Le dessin
fourni est une illustration d'ensemble : ses conduits sont espacés de 144, 253,
415 px — ils ne tombent sur aucune grille — et son ruban ferait 1,6 px de large
à l'échelle du jeu. Le script reprend son motif (double ruban, sillon central,
liseré, ombre) et ses couleurs relevées au pixel, et peint les 17 cas.
⚠ Son piège, payé : le ruban se trace par **distance au squelette** du chemin,
pas en empilant une bande par branche — sinon chaque coude gagne un
décrochement là où la seconde bande réécrit la première. Et le profil s'indexe
par la **distance entière au centre** : le centre d'une case de 32 px tombant
entre deux pixels, un `round()` sautait une couche sur deux et le ruban sortait
uni, sans son sillon.

⚠ Un chemin n'est PAS une planche d'autotuilage : c'est une **bande** de 17
cases carrées (`chargerPlanche(chemin, "bande")`). Une bande passée au garde-fou
des autotuiles serait refusée — et le chemin disparaîtrait sans message visible
autre qu'un `console.warn`. Monter la bande :
`python3.13 outils/importer_route.py <source.png> <nom>` (cf.
`images/tuiles/LISEZMOI.md`, section « Les CHEMINS »).

`outils/test-lueurs.html` : aligne les **17 minerais** sur un fond de caverne et
les dessine avec le VRAI code (`jeu/world/veines.js`). Le menu **Brouillard**
simule l'éloignement (le jeu assombrit de 50 % au maximum ce qui est vu mais
loin) — c'est LE test qui compte : une lueur doit encore se repérer au bout du
tunnel. Expose `window.__dessinerLueurs()`.
⚠ Les lueurs **battent** : une capture prise à deux instants différents n'est pas
comparable (± 18 % d'intensité). Comparer des **mesures de pixels**, pas des
impressions. Et juger à l'échelle 1 du jeu : vue en image réduite, une lueur
correcte paraît toujours trop faible — l'erreur m'a coûté un aller-retour.

`outils/test-icones.html` : montre **toutes les icônes d'interface**
(`jeu/ui/icones.js`) d'un coup, aux tailles où le jeu s'en sert (16 et 22 px), en
clair, en grisé et en doré, plus la barre du bas reproduite à l'identique. La
liste est lue dans le module : une icône ajoutée apparaît toute seule.
⚠ **Une icône se juge à 16 et 22 px, pas en gros plan.** Deux dessins y sont
passés avant d'être corrigés, et les deux paraissaient très bien agrandis : le
**sac** ressemblait à un **cadenas** (un rabat en travers + une boucle au centre),
et le **minerai** à un deuxième **diamant**, impossible à distinguer de « trésors »
dans la même liste. La colonne 64 px ne sert qu'à vérifier le tracé.

Monter la planche d'un PNJ (orientations + cycles de marche) :
`python3.13 outils/importer_pnj.py <nom> --verifier`. Il imprime les lignes
d'`anims` à recopier dans `jeu/data/pnj.js` — **ne jamais les écrire à la
main**, les numéros de cases bougent dès qu'on ajoute une direction. Les GIF
de marche (`marche-bas/haut/gauche/droite.gif`) sont facultatifs : sans eux le
PNJ reste stationnaire. `--verifier` relit la planche et crie si les pieds ne
sont pas tous sur la même ligne.
⚠ Un PNJ qui gagne un cycle de marche doit avoir SON PROPRE bloc `sprite` :
`SPRITE_TOUR_4` est partagé par cinq PNJ qui n'ont que 4 cases, et un numéro
de case hors planche ne dessine RIEN sans lever d'erreur.

`outils/test-trajet.html` : fait faire SA TOURNÉE à un PNJ sur une grille
vide, avec le VRAI moteur (`mettreAJourPnj`). Un trajet (cf. `trajet` dans
`jeu/data/zones.js`) se règle en secondes : une pause de 2 s ou de 6 s, ça ne
se juge pas en lisant un tableau de chiffres, ça se regarde. Trois tournées
d'exemple (aller-retour, boucle à quatre coins, halte avec animation), un
champ pour coller la sienne, et un journal qui dit l'état seconde par seconde —
l'œil ne compte pas les secondes. Expose `window.__jouer(secondes)`.
⚠ Cette page a déjà payé : au premier essai, un PNJ qui revenait en diagonale
changeait d'axe à CHAQUE IMAGE et clignotait entre deux poses de marche. Sur le
papier, le trajet avait l'air juste. Un trajet se fait donc en **L** — toute
l'horizontale, puis toute la verticale.

`outils/test-pnj.html` : montre un PNJ **dans ses quatre regards d'un coup** (de
face, les deux profils, de dos), fabriqué par le VRAI `creerPnj()` et dessiné par
le VRAI `dessinerPnj()`, ombre comprise. Un menu pour choisir le bonhomme, un pour
le zoom, une case pour voir aussi sa **pose de repos** (`regardRepos`). La barre du
haut annonce la planche, son nombre de cases, et **crie en orange** si un `regard`
demande une case qui n'existe pas. Expose `window.__dessinerPnj()`.
⚠ **C'est la page à ouvrir dès qu'on monte une planche de PNJ** — pas la ville. En
jeu, un PNJ ne se tourne que quand on est **collé** à lui, et il choisit sa
direction selon le plus grand écart : se placer *exactement* à sa gauche pour juger
son profil gauche demande une dizaine d'essais de marche, et on se retrouve
systématiquement en biais (donc il reste de face, ce qui ressemble à un bug sans en
être un). Trois sessions s'y sont usées avant que cette page existe.
Monter la planche : `python3.13 outils/importer_pnj.py <nom> --verifier` (le GIF du
tour sur soi-même va dans `images/pnj/sources-<nom>/rotation.gif`).

`outils/test-fiche.html` : ouvre la fiche de personnage avec les bottes et les
talents choisis dans deux menus, plus un sélecteur de langue. Elle affiche à
droite le compte ATTENDU, calculé à part du code de la fiche : si les deux
divergent, c'est la fiche qui ment. Expose `window.__ouvrirFiche()`.

`outils/test-fou-marche.html` : rejoue la rencontre du Fou (combat gelé une
seconde, puis son marché par-dessus). Deux menus : l'or du héros (pour tester le
cas « pas assez ») et l'étape du marché (1re offre / 2e / 3e / rancune). Elle
expose `window.__rejouer()` et `window.__phase()` — cette dernière rend lisible
depuis un script ce qui, en jeu, ne se voit qu'à l'absence de réaction.

**Ajouter une page de test** pour un autre écran suit le même patron (voir §5) :
c'est presque toujours plus rapide que de naviguer.

### Le BLOCAGE se mesure, il ne se devine pas

⚠ **UN SCRIPT QUI DIT « ✔ écrit » N'A PAS FORCÉMENT ÉCRIT.**
`outils/calculer_collisions.py` réécrit un bloc balisé ; les balises manquaient
du modèle, `re.sub` ne trouvait donc rien, le fichier était réenregistré à
l'identique — et le script annonçait quand même sa réussite. Le jour où la
banque a changé de dessin, le jeu a gardé le contour de l'ANCIENNE pendant
qu'on lisait « 33 rectangles » à l'écran. Il **relit** maintenant ce qu'il a
écrit et refuse de mentir. Réflexe général : un outil qui régénère un fichier
doit vérifier son propre résultat, pas son intention.
⚠ **`sansPassage`** (dans `jeu/data/batiments.js`) coupe la bande praticable
que le calcul creuse derrière un bâtiment vu de trois quarts. À sortir pour un
bâtiment **adossé**, dont la façade monte d'un seul tenant : sur la banque, la
bande tombait en plein milieu du mur et on traversait la façade.

Ce qui arrête le héros ne se juge pas en marchant au hasard : on le **peint**.
Un script Playwright qui balaie la carte au pas de 4 px en appelant la VRAIE
fonction du jeu (`piedsLibres` + les obstacles en pixels), et qui colorie en
magenta tout ce qui bloque par-dessus le rendu du quartier, montre d'un coup
d'œil si le blocage colle au dessin — et surtout s'il ne s'est pas ouvert un
trou au milieu d'un bâtiment. C'est comme ça qu'a été validée la collision fine
des bâtiments (16/12).
Deux mesures valent mieux qu'une impression : **la surface bloquée** avant /
après, et un **parcours depuis la case de départ** (remplissage par diffusion)
qui vérifie qu'aucune région atteignable ne l'est plus. Une poignée de
positions perdues, ce sont des recoins ; une région entière, c'est un passage
qu'on vient de murer.

### Les CHIFFRES se testent sans navigateur

Pour l'équilibrage, pas besoin d'ouvrir le jeu :

```bash
python3 outils/auditer_excel.py     # doit finir sur « 0 erreur »
```

Idem pour les BRUITAGES que Brioche dépose dans `sons/interface/` : on ne les
juge pas à l'oreille, on les mesure.

```bash
python3 outils/preparer_bruitage.py --tous --verifier  # mesure, ne modifie rien
python3 outils/preparer_bruitage.py --tous             # nettoie (coupe/normalise/fondu)
```

Il attrape le défaut n°1 (du silence au début du fichier → le son arrive en
retard sur l'image) et les écarts de niveau entre prises. **À lancer à chaque
fois que Brioche pousse des sons.** Les originaux sont gardés dans
`sons/interface/sources/`.

Il relit les 13 onglets du classeur et les compare au **contenu réel du jeu**
(node importe `jeu/data/*.js`, donc c'est la vraie donnée, pas une regex).
Il attrape ce que l'œil ne voit pas : un nom changé d'un seul côté, un objet
sans prix, une carte présente dans le code mais absente du classeur, une
colonne `AOE` qui ment, une fusion vide qui traîne 11 colonnes fantômes.

Il ne modifie rien. Après avoir corrigé, relancer les `outils/importer_*.py`
concernés puis l'audit : **c'est le contrôle de fin de tâche dès qu'un chiffre
d'équilibrage bouge.**

---

## 2. Serveur + navigateur

Le jeu est en modules ES : il faut un serveur (pas d'ouverture `file://`).

```bash
cd /home/user/Brutal && python3 -m http.server 8900 &
# … puis un script Playwright sur http://localhost:8900/…
pkill -f "http.server 8900"
```

Chromium est déjà installé : `executablePath: "/opt/pw-browsers/chromium"`.
**Ne jamais lancer `playwright install`.**

> Le `pkill` fait sortir le shell en code **144** : c'est normal, ce n'est pas un échec.

---

## 3. Démarrer la partie — par SÉLECTEUR, jamais par coordonnées

**⚠ Le piège le plus coûteux.** Cliquer « Play » à des coordonnées en dur
(`page.mouse.click(640, 603)`) ne marche que pour une taille de fenêtre précise :
change la hauteur du `viewport` et le clic tombe à côté. Le jeu **ne démarre
pas**, mais rien ne le signale — les touches suivantes ne font rien et on croit à
un bug de navigation. Toujours viser les boutons :

```js
await page.locator("#bouton-jouer").click({ timeout: 15000 });   // écran-titre
await page.waitForTimeout(700);
await page.locator("#demarrage-nouvelle").click({ timeout: 15000 }); // Nouvelle partie
await page.waitForTimeout(2500);
```
(Ne pas grouper les deux en `"#a, #b"` + `.first()` : `.first()` prend le premier
dans l'ORDRE DU DOM, donc le bouton déjà cliqué — le second clic est perdu.)

Sonde de non-régression, à faire à chaque tâche :
```js
const js = []; page.on("pageerror", e => js.push(e.message));
// … démarrage comme ci-dessus …
console.log("PROBE_ERRORS=", JSON.stringify(js));
```
`PROBE_ERRORS= []` → propre.

**Pour vérifier que la partie a bien démarré** : `#ecran-titre` doit être masqué.
Au moindre doute, faire une capture — l'écran-titre saute aux yeux.

---

## 4. Pièges vérifiés (ils coûtent chacun plusieurs tours)

**Le canvas est `hidden` dans index.html.** C'est le démarrage du jeu qui le
révèle. Une page de test qui court-circuite le démarrage doit faire elle-même
`document.getElementById("jeu").hidden = false` (idem `cadre-jeu`) — sinon
l'écran reste noir alors que le dessin a bien lieu.

**Une page dans `outils/` doit poser `<base href="../">.** Le jeu construit ses
chemins d'images en relatif depuis la racine (`images/…`) ; sans ça tout part
chercher `outils/images/…`. Et avec cette base, les imports de modules doivent
s'écrire `"./jeu/…"` — un spécificateur nu (`"jeu/…"`) est refusé par le
navigateur.

**Le canvas ne contient QUE les sprites.** Le fond de combat est un `<div>`
derrière. Donc lire l'alpha du canvas isole parfaitement héros et monstres :
c'est LE moyen fiable de mesurer une position (bien plus sûr que l'œil).
Attention à **restreindre la fenêtre de mesure** : l'interface dessinée sur le
canvas (barres de vie, dérouleur) noie la silhouette sinon.

**Le fond de combat est tiré au hasard.** Deux captures ne sont comparables que
si on passe un `fond` FIXE.

**Le héros bouge pendant les animations** (bond d'attaque, recul, respiration).
Deux captures prises à des instants différents ne sont **pas** comparables :
comparer des mesures, pas des impressions d'écran.

**Un PNJ invisible : deux causes, toutes deux muettes.** 1) Sa planche n'a pas
été préchargée — il faut qu'il soit dans `PNJ_TOUS` (`jeu/data/pnj.js`), sinon
`planches.get()` rend `undefined` et RIEN n'est dessiné, pas même son ombre.
2) Une case hors planche (ci-dessous) — là, l'ombre et le nom restent, seul le
corps manque. **C'est l'ombre qui distingue les deux.** `creerPnj` crie
maintenant dans la console dans les deux cas.

**Un sprite qui DISPARAÎT sans message, c'est une case hors planche.** Demander
à `drawImage` une case située au-delà de la largeur de l'image ne dessine rien
et ne lève AUCUNE erreur : le personnage s'efface en ne laissant que son ombre
et son nom. Ça s'est produit le 09/12/2026 quand la planche des marchands est
passée de 8 vues à 4 sans que leur `regard` suive. `creerPnj` le vérifie
maintenant au démarrage et crie dans la console — mais le réflexe reste : un
personnage invisible, on compte d'abord les cases de sa planche
(`largeur ÷ caseL`) et on les compare à ce que le modèle demande.

**Une capture d'écran dépend de la mise en page de la page de test.** Si une
barre d'outils change de hauteur (texte d'état plus long), tout se décale et on
croit à un bug du jeu. Capturer **le canvas seul** : `page.locator("#jeu").screenshot()`.

**Une boucle `requestAnimationFrame` par combat lancé.** Relancer sans arrêter
la précédente fait peindre plusieurs combats sur le même canvas. Toujours
invalider l'ancienne boucle (cf. `boucleId` dans `test-armures.html`).

**MESURER LE SENS D'UN SCINTILLEMENT : il faut d'abord ENLEVER LE DESSIN FIXE.**
(17/12/2026 — trois faux négatifs de suite, une demi-douzaine de tours perdus.)
Pour savoir dans quel sens coule l'eau d'une fontaine, le réflexe est de
superposer deux images décalées de `k` pixels et de garder le `k` qui colle le
mieux. **Ça répond toujours `k = 0`**, même quand l'eau court visiblement : le
fluide est *ajouté* par-dessus un bâtiment immobile, et décaler l'image
désaligne TOUT le bâtiment — ce que ça coûte écrase largement ce que
l'alignement du fluide fait gagner.
→ La recette qui marche : capturer **une douzaine d'images** en avançant le
temps d'un pas constant (`window.__avancer(0.04)` dans `test-fontaine.html`),
calculer `image − moyenne des images` — il ne reste plus que ce qui bouge — et
corréler CES résidus-là. Le sens sort net et chiffré (eau +50 px/s vers le bas,
lave +25 px/s vers la droite).
→ Et **capturer le canvas par son élément** (`(await page.$('#gros')).screenshot()`),
jamais un rectangle en dur : une page de test qui se taille à son bâtiment
change de géométrie d'un essai à l'autre, et on finit par mesurer du pavé.

---

## 5. Si tu dois VRAIMENT jouer (dernier recours)

Raccourcis utiles :
- **GOD MODE** : `window.__godmode()` dans la console → kit Croisé complet
  (set + épée sacrée), 1 000 000 🪙, niveau 30. Sert à tester l'équipement rare.
  (Il était dans l'arbre des talents jusqu'au 29/07/2026 ; il en a été **retiré**
  avec « No Encounters » — un joueur n'a rien à y faire, et le nœud 😇
  chevauchait un vrai talent de la branche Forge au point de lui voler le survol.)
- **Couper les rencontres** : `window.__sansRencontre(true)` / `(false)`.
- **SE TÉLÉPORTER — à faire AVANT de marcher** : `window.__allerZone(id, colonne, ligne)`.
  C'est le raccourci qui évite de retraverser la ville à l'aveugle. La position
  du héros se relit dans `window.__heros` (`.x`, `.y` ; colonne ≈ `(x+16)/32`,
  rangée ≈ `(y+38)/32`).
- **Où est qui, depuis que chaque PNJ est devant sa boutique (15/12/2026)** —
  se téléporter À CÔTÉ, puis un ou deux pas suffisent :

  ⚠ **On se téléporte SUR la case du PNJ**, pas à côté : le héros est repoussé
  juste devant lui et l'invite s'affiche aussitôt. Une case plus loin, elle ne
  s'affiche PAS — la portée de parole verticale ne fait que 40 px pour des
  cases de 32. Les douze lignes ci-dessous ont été vérifiées une par une.

  | PNJ / objet | zone | `__allerZone` | ce qu'il ouvre |
  |---|---|---|---|
  | **Renaud** (marchand) | `city` | 17 / 30 | boutique, **tout est gratuit** en test |
  | le clochard | `city` | 5 / 16 | dialogue *(il a glissé : son coin est devenu la porte des Forges)* |
  | la fontaine · le coffre | `city` | 36 / 21 · 39 / 22 | soin · coffre perso |
  | **Ferran** (forgeron) | `forges` | 16 / 28 | la Forge |
  | panneau **SCIERIE** | `forges` | 29 / 32 | achat / récolte |
  | le fanatique | `haute-ville` | 11 / 17 | soin *(il flâne : viser le parvis)* |
  | **Baldrik** (portier de l'HV) | `haute-ville` | 8 / 35 | hôtel des ventes |
  | **Magnar** (commissaire) | `haute-ville` | 8 / 31 | enchères *(il est sur l'estrade ; on y monte par l'escalier central, colonnes 6-10)* |
  | **Grimbrück** (banquier) | `haute-ville` | 26 / 43 | banque |
  | **Maître d'arène** | `bas-fonds` | 21 / 14 | simulateur de combat |
  | panneau **TANNERIE** | `bas-fonds` | 36 / 15 | achat / récolte |

  Le simulateur du maître d'arène permet aussi de tester **le Fou du roi** : le
  choisir dans la liste rejoue sa vraie rencontre (marché → dialogue → combat
  d'un tour). **Clic droit** sur un objet chez un marchand = acheter ET
  équiper d'un coup.
- **Les dialogues s'affichent PAGE PAR PAGE** : les choix n'apparaissent qu'après
  la dernière ligne de texte. Lire `#dialogue-choix` trop tôt renvoie une liste
  vide — ce n'est pas un bug. Appuyer sur Espace jusqu'à ce que les choix soient là.

**Portée de dialogue** (`jeu/entities/pnj.js`) : `|dx| < 50` **et `|dy| < 40`**.
C'est le `dy` qui piège : collé au mur du haut, le héros est ~45 px trop haut
pour parler au Maître d'arène — d'où le « ↓ un cran ».

Détection de la proximité côté script :
```js
const el = document.getElementById("invite");
const proche = el && !el.hidden ? el.textContent.trim() : null;
```

---

## 6b. Monter un SKIN DE CARTE (l'armure se voit en exploration)

Depuis le 16/12/2026, l'armure portée change aussi le nain qu'on voit **sur la
carte**, et plus seulement en combat. Brioche fournit l'export du générateur
(un zip : 4 rotations 64×64 + 8 images de course par direction).

```bash
python3.13 outils/importer_skin_carte.py <dossier-décompressé> <set>
python3.13 outils/importer_skin_carte.py --verifier   # calage de TOUS les skins
```

Puis déclarer les deux planches sur la pièce de **TORSE** du set, dans
`jeu/data/items.js` (`plancheCarte` et `plancheCourse`) — c'est le torse qui
décide, comme pour le skin de combat. Une armure sans ces champs retombe sur le
nain de base : rien à faire pour les autres.

⚠ **TOUT EST DANS LE CALAGE.** On change d'armure EN JEU, sur place : si le
nouveau skin n'est pas au pixel près sur l'ancien, le nain **saute** au moment
où on s'équipe. L'importeur pose donc les pieds sur la même ligne de sol et le
corps au même endroit horizontalement, direction par direction, avec **un seul
décalage par direction** (recadrer image par image supprimerait le rebond du
pas). `--verifier` le contrôle sur tous les skins déjà montés — à relancer
après chaque ajout.

Il **ne redimensionne pas** : le générateur rend le personnage à la taille du
nain de base (58-59 px du pied au crâne) et le script refuse de travailler
au-delà de 2 px d'écart. Rééchelonner du pixel art l'abîmerait ; mieux vaut
redemander l'image.

Pour regarder un skin sans jouer : `window.__equiper("armure", "plate-sang")`.

⚠ **Pour CAPTURER le skin, se téléporter d'abord sur une place dégagée** —
`__allerZone("city", 30, 21)`. Au point de départ de la partie, le nain est
**derrière la façade d'une boutique** : le dessin a bien lieu, mais le bâtiment
passe devant et la capture paraît vide (une session l'a cru raté). Sur une place
dégagée, la caméra n'est pas bridée par les bords de la carte et le héros est
pile au **centre de la vue** : le centre de la capture EST le nain, on peut
recadrer dessus sans rien calculer. Pour les 8 vues (4 sens × debout/course) :
une pression brève sur la flèche tourne la tête, la touche maintenue 260 ms
donne la foulée.

## 6. Préparer une nouvelle planche d'armure

```bash
python3 outils/caler_planche_heros.py source-fond-vert.png 1 -o images/heros/mon-set-1.webp
python3 outils/caler_planche_heros.py --verifier   # non-régression du calage
```
Puis déclarer la paire dans `PLANCHES_SET` (`jeu/ui/combat.js`).
Détails et raisons du calage : `docs/concept.md`, section « Planches d'ARMURE ».
