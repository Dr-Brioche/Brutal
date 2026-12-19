# Dossier `images/tuiles/` — le décor du jeu

Ici vivent les **planches d'autotuilage** : les images à partir desquelles le jeu
dessine les sols, les murs, les chemins. Une matière = **un fichier**.

```
images/tuiles/
  MODELE.png        ← canevas vide au bon format, à ouvrir et peindre par-dessus
  GUIDE.png         ← le même, ANNOTÉ : ce qui va dans chaque case (à regarder d'abord)
  sol-ville.png     ← le dallage de la cité
  sol-caverne.png   ← le sol des souterrains
```

## LA BORDURE DE PIERRE : un ourlet qui prend le sol d'à côté (17/12/2026)

Un petit ourlet posé **à plat** sur le sol : on le suit le long d'une allée, ou
on le tend à la **jonction de deux textures** pour que la couture cesse d'être
une ligne nue. Ce n'est ni un mur (on marche dessus) ni un muret (celui-là se
voit de face). Techniquement, c'est un **chemin** au sens du moteur — il se
découpe selon ses quatre voisins — branché sur le caractère `o`.

```bash
python3.13 outils/importer_bordures.py             # la planche → bande de 16
python3.13 outils/importer_bordures.py --verifier  # relit, cherche les fentes
```

⚠ **LA PLANCHE N'EST PAS UNE GRILLE DE CASES**, contrairement à ce qu'attend
`importer_route.py` : ce sont seize **morceaux assemblés**, posés librement,
chacun long de plusieurs pierres. L'importeur les retrouve, devine à quel cas
chacun correspond, et n'en découpe **que la case du nœud**.

**Comment il devine le cas, sans table écrite à la main** : il lit l'épaisseur
de matière sur les quatre bords de la boîte de chaque morceau.

| ce qu'il lit sur un bord | ce que ça veut dire |
|---|---|
| ~49 px (l'épaisseur du ruban) | le ruban **sort** par là → une branche |
| 55-58 px | un **bout arrondi** (cul-de-sac) |
| toute la longueur du côté | le ruban **longe** ce bord, il n'en sort pas |

Les seize morceaux donnent les seize masques sans trou ni doublon, et le script
refuse d'écrire sinon.

⚠ **UN CUL-DE-SAC SE CENTRE SUR SON BOUT, PAS SUR LE BORD DE SA BOÎTE.** Au
premier essai, la case était prise à une demi-case du bord : le bout arrondi
touchait le bord de la case et le cul-de-sac avait l'air de **continuer** dans
la case suivante. Le bout est plus large que le ruban (66 px contre 49) : on
relève donc les tranches qui dépassent l'épaisseur du ruban, et on se centre
sur elles.

⚠ **L'ÉPAISSEUR SE RÈGLE PAR `--case`** : plus on prend large dans la source,
plus le ruban est fin une fois ramené à 32 px (77 px → 20 px de ruban, 100 →
16, **120 → 14, le défaut**). La première version était à 77, calée sur une
mesure — le pan droit fait 307 px pour quatre pierres, donc une pierre tombait
pile sur une case. **Brioche l'a trouvée trop grosse** (18/12), et à raison : à
20 px sur 32, ce n'était plus un ourlet mais un muret écrasé qui mangeait les
deux tiers de la case.

⚠ **LE RUBAN TOMBE SUR LA JONCTION, PAS AU MILIEU DE LA CASE.** Une rue pavée
occupe sa case ; une bordure marque la LIMITE entre deux cases. Peinte au
centre, elle coupait une case en deux au lieu de border quoi que ce soit, et la
couture qu'elle devait souligner passait à côté. Le drapeau `surJonction` la
décale d'une demi-case vers le haut et vers la gauche : le ruban tombe alors
pile sur le coin de la case. Le sol, lui, n'est pas décalé.
> Deux conséquences dans le moteur (`jeu/world/carte.js`) : le décalage est
> appliqué au dessin seul — la bande reste découpée centrée, comme tous les
> chemins — et la zone redessinée gagne **une case à droite et en bas**, sinon
> la bordure de la case juste hors écran manquerait sur ses seize premiers
> pixels et on la verrait apparaître d'un coup en avançant.

⚠ **CE N'EST PAS UN SOL : C'EST UN CALQUE** (19/12/2026, signalé par Brioche :
« ça applique le même pavé des deux côtés ? Ça sert à rien pour faire des
délimitations entre deux textures »). Il avait raison, et le défaut venait de
sa nature même : tant que la bordure était une tuile du plan, elle PRENAIT la
case — or une case doit montrer quelque chose, donc on lui peignait dessous la
matière la plus fréquente de son voisinage (`dessous: "auto"`). Posée entre
deux pavages, elle recouvrait donc sa case avec L'UN DES DEUX et effaçait la
couture qu'elle devait souligner.

Elle ne vit plus dans le plan. Une zone porte la liste de ses bordures :

```js
bordures: [
  [14, 4], [14, 5], [14, 6],
],
```

et le moteur les pose **après tous les sols** (`dessinerCalques()`,
`jeu/world/carte.js`). Les deux pavages restent intacts, chacun chez lui, et le
ruban passe par-dessus la limite — ce qui est exactement son métier. Le dessin
n'a pas changé : même planche de 16 cases, même découpe selon les quatre
voisins, même décalage d'une demi-case.

Côté éditeur, le geste ne change pas non plus : la bordure reste dans la
palette de sols, mais elle écrit dans sa propre couche (`S.calque`) au lieu de
remplacer le sol. Le drapeau qui dit tout ça est `calque: true`, dans la tuile
`o` (`jeu/data/tuiles.js`). Une carte enregistrée avant le 19/12, où la
bordure était un sol, est **migrée au chargement** : la case retrouve son
pavage et gagne la bordure en calque.

⚠ **Sa bande fait 16 cases, pas 17** : une bordure ne forme jamais une nappe,
donc la dix-septième case (« entièrement pavée », posée quand les huit voisins
sont du chemin) n'a pas de sens pour elle. Le moteur le gère déjà — il ne
cherche la case pleine que si la bande en a dix-sept.

---

## LES TEXTURES CONTINUES : choisir leur TAILLE (17/12/2026)

Une **texture continue** (`texture:` dans `jeu/data/tuiles.js`) est une image
carrée et raccordable dans laquelle le jeu découpe chaque case **à la position
de cette case dans le monde**. Deux cases voisines prennent deux morceaux
voisins : la roche court d'une case à l'autre, et le motif ne revient que tous
les `côté ÷ 32` pas. C'est ce qu'il faut pour une étendue **sans bord** qu'on
parcourt longtemps — une planche d'autotuilage recompose chaque case à partir
des mêmes six carrés, et l'œil repère le motif au bout de dix cases.

```bash
python3.13 outils/importer_texture_sol.py <source.webp> <nom> [--cases=12]
python3.13 outils/importer_texture_sol.py --verifier   # relit celles montées
```

⚠ **LA TAILLE N'EST PAS UNE FORMALITÉ : elle règle DEUX choses à la fois.**

- **tous les combien le motif revient** — à 4 cases (128 px) le sol *bat*, on
  voit la répétition en marchant ; à 12 cases (384 px) on ne la lit plus ;
- **la taille du grain** — réduire une source de 1254 px à 128, c'est diviser
  par dix : les plaques de roche tombent à 5 px et le sol vire à l'aplat.

Mesuré sur les deux roches de Brioche : leur motif se décorrèle au bout de 50 à
130 px, soit dix à vingt motifs par côté. À **384 px (12 cases)**, un motif fait
de 15 à 40 px — entre un demi et une case. C'est le défaut de l'outil.

⚠ **L'OUTIL NE REND PAS UNE IMAGE RACCORDABLE, IL VÉRIFIE QU'ELLE L'EST.**
Recoller les bords soi-même (miroir, fondu) laisse une bande molle au milieu du
dessin, bien plus visible qu'une petite marche. Si la source ne boucle pas, il
refuse et il faut redemander le dessin, ou le passer dans un outil fait pour ça
(texturize.app/tools/make-seamless).

**Comment on juge un raccord** : pas dans l'absolu — une texture bruitée a de
gros écarts partout — mais en comparant l'écart **au raccord** à l'écart entre
deux colonnes **voisines**. En dessous de 2, la couture est noyée dans le
grain ; au-delà de 3, elle dessine une grille. Les deux roches sont à 1,1–1,4
une fois réduites, et le rendu moteur le confirme : saut de 2,6 à 3,3 aux
raccords pour un grain de 2,5.

---

## ⚠ LES SOLS DALLÉS SONT DES TILESETS, PAS DES DESSINS (17/12/2026)

`sol-dallage-lisse`, `sol-dallage-liseres` et `sol-dalles-usees` ne sont pas
« une image de sol » : ce sont des **grilles de 4 × 4 dalles carrées**, chacune
dessinée pour être posée seule sur une case du jeu.

Je les avais importées en réduisant la planche entière de 1254 px à 128 px.
Faux d'une poignée de pixels, et ça se voyait : le dessin a une marge sur ses
bords, donc 1254 / 4 ne tombe pas sur les joints. Chaque case du jeu montrait
un bout de dalle PLUS un bout de sa voisine, le joint traversant la case au
lieu d'en border le pourtour.

```bash
python3.13 outils/importer_tileset_sol.py            # recoupe sur les joints
python3.13 outils/importer_tileset_sol.py --verifier # remesure, n'écrit rien
```

Le script **relève les joints** — les lignes sombres qui séparent les dalles —
et découpe chaque dalle entre deux joints, avant de la ramener à 32 px pile.
Mesuré : les dalles font de 310 à 316 px dans la source, soit 2 % de
dispersion. ⚠ Il ne cherche pas les joints n'importe où : il part des positions
théoriques et glisse chacune vers la ligne la plus sombre de son voisinage.
Une fissure dessinée sur une dalle est sombre elle aussi, mais sur quelques
pixels seulement — la moyenne de la ligne ne bouge pas.

---

## L'idée en une phrase

**Tu dessines une flaque de sol posée toute seule au milieu du vide. Le jeu la
découpe en petits morceaux, et recolle ces morceaux pour faire n'importe quelle
forme.**

C'est tout. Le reste de cette page ne fait que détailler ça.

> `GUIDE.png` raconte la même chose en trois images : ce que tu dessines,
> comment le jeu le découpe, ce qu'il en fait. **Regarde-le en premier.**

## Pourquoi on ne peut pas juste dessiner un carré de sol

Un carré de sol tout seul ne sait pas qu'il est **au bord** d'un chemin. Le
décor reste plat : pas de bordure, pas d'ombre au pied des murs, pas de recoin.

La méthode classique — celle que tu as vue sur internet — consiste à dessiner à
la main les **47 cas** possibles : bord du haut, bord du haut + bord de gauche,
angle, cul-de-sac, îlot isolé… C'est énorme, et c'est ce qui fait peur.

Le jeu utilise la version courte : **on découpe chaque case en quatre quarts**
(haut-gauche, haut-droite, bas-gauche, bas-droite). Un quart ne regarde que
**trois voisins** : celui d'à côté, celui du dessus (ou du dessous), et celui en
diagonale. Du coup un quart n'a que **cinq têtes possibles** :

| le quart… | s'appelle | on le voit |
|---|---|---|
| a de la matière partout autour | **remplissage** | au milieu d'une grande salle |
| a le vide d'un seul côté | **bord** | le long d'un mur droit |
| a le vide sur deux côtés | **coin sortant** | à l'angle d'un pilier |
| n'a le vide qu'en diagonale | **coin rentrant** | dans le creux d'un recoin |
| (variante du remplissage) | **variante** | facultatif, pour varier |

Ces cinq têtes, dans leurs quatre orientations, tiennent dans **six carrés
dessinés**. Le code recompose les 47 cas tout seul.

**Tu dessines 6 carrés, le jeu en fabrique 47.**

## Le format

Une image de **2 tuiles de large × 3 de haut**, soit **128 × 192 px**
(64 px par tuile — le jeu affiche à cette taille, donc c'est net).

```
┌──────────────┬──────────────┐
│  LES 4 COINS │ REMPLISSAGE  │   ← la rangée du haut : 2 petites cases
│  RENTRANTS   │  VARIANTE    │
├──────────────┴──────────────┤
│                             │
│         L'ÎLOT              │   ← les 2 rangées du bas : la flaque de sol
│   la flaque de sol posée    │      (2 tuiles × 2 tuiles)
│   toute seule dans le vide  │
│                             │
└─────────────────────────────┘
```

**L'ÎLOT** fait presque tout le travail. Dessine-le comme ce qu'il est : un bloc
de matière posé au milieu de rien, avec sa bordure tout autour. Le jeu le coupe
ensuite en 16 petits carrés, et chaque carré sert à quelque chose selon sa
place :

- ses **4 angles** → les coins sortants ;
- ses **4 milieux de côté** → les bords (haut, bas, gauche, droite) ;
- son **centre** → le remplissage.

**LES 4 COINS RENTRANTS** (en haut à gauche) : le seul cas que l'îlot ne
contient pas. C'est l'angle **en creux**, celui qu'on voit dans un recoin.
Range-les comme les quatre quarts d'une tuile — le coin rentrant « haut-gauche »
en haut à gauche, etc.

**REMPLISSAGE VARIANTE** (en haut à droite) : facultatif. Une deuxième version
du centre, tirée au hasard sur environ une case sur cinq, pour qu'un grand sol
ne se répète pas. Si tu n'en veux pas, recopie simplement le remplissage.

## ⭐ LA FAÇON LA PLUS SIMPLE : tu dessines UN carré, le script fait le reste

**Tu n'as pas besoin de dessiner la planche.** Dessine juste **une tuile**, un
carré qui se répète sans couture — c'est tout ce que le jeu demande de toi :

```bash
python3 outils/planche_depuis_carre.py sol-ville images/tuiles/sources/mon-carre.png
# avec une variante :
python3 outils/planche_depuis_carre.py sol-ville images/tuiles/sources/carre-1.png images/tuiles/sources/carre-2.png
```

Le script monte l'îlot, calcule les ombres de bordure, fabrique les quatre coins
rentrants, et écrit `images/tuiles/<nom>.png`. Les carrés d'origine restent dans
`images/tuiles/sources/` (le jeu ne les lit pas).

Par cette voie, **il n'y a AUCUNE contrainte de motif** : ton dessin peut occuper
la case entière. Le script place chaque morceau à la place pour laquelle il a été
dessiné, donc rien ne « saute ». La seule chose qui compte : **ton carré doit
boucler sur lui-même** (le bord droit doit continuer le bord gauche, idem haut et
bas). Des sites comme [texturize.app](https://texturize.app/tools/make-seamless)
font ça en un clic sur n'importe quelle image.

## Si un jour tu dessines une planche ENTIÈRE à la main

Là, et seulement là, une contrainte apparaît : un même quart de la planche sert à
plusieurs endroits d'une case, donc **le motif de fond doit se répéter tous les
32 px** (un quart) — sinon il « saute » d'un quart à l'autre.

- une dalle de **32 px** (ou 16, ou 8) : ✅
- une dalle de 64 px, ou une grande fresque qui traverse la tuile : ❌
- **un détail rare** (fissure, flaque, veine de minerai) posé dans le fond : ❌ —
  il réapparaîtrait tous les 32 px et dessinerait une grille. Les détails rares
  vont dans la case « remplissage variante ».

C'est pour ça que la voie « un carré » est presque toujours la bonne.

## Quelle taille dessiner ?

Une case du jeu fait **32 px de large à l'écran**, mais le jeu est rendu en
double résolution : les personnages, eux, sont dessinés à **64 px par case**.

- carré de **32×32** : simple à dessiner, mais tes pixels seront **deux fois plus
  gros** que ceux des nains. C'est un choix de style valable (décor plus rustique
  que les personnages), pas une erreur.
- carré de **64×64** : même finesse que le reste du jeu.

Le script accepte les deux et te prévient du rapport.

## Comment brancher une matière

1. Fabriquer la planche (ci-dessus), ou peindre `MODELE.png` à la main.
2. Dans `jeu/data/tuiles.js`, sur la tuile concernée :
   `planche: "images/tuiles/chemin-terre.png"` (et `variantes: true` seulement si
   la case du haut à droite contient un VRAI second remplissage).
3. Vérifier dans `outils/test-tuiles.html` — la page montre tous les cas de
   figure d'un coup, et permet de comparer avec l'ancien rendu peint au code.

**Rien à recâbler.** Si le fichier manque ou n'a pas le bon format, le jeu
repeint la case comme avant : on peut remplacer les matières **une par une**,
sans jamais rien casser.

## Ce qui est encore fabriqué par script

`sol-caverne.png` est **fabriquée par `outils/generer_tuiles.py`**, en attendant
un dessin. Elle est faite pour être écrasée. Tant qu'elle est là, on règle ses
couleurs en changeant les chiffres **dans le script**, puis en le relançant :

```bash
python3 outils/generer_tuiles.py              # tout (modèle + guide + planches)
python3 outils/generer_tuiles.py sol-caverne  # une seule
```

⚠ Ne pas retoucher ce PNG à la main : le prochain passage du script l'écraserait.
Dès qu'une matière passe au dessin, on la **retire de la table `MATIERES`** du
script — c'est ce qui a été fait pour `sol-ville`, qui vient maintenant de
`sources/City_floor_1.png`.

## Les murs, eux, sont encore peints par le code

`#` (roche brute) et `H` (pierre taillée) n'ont volontairement **pas** de
planche : leur rendu actuel est calculé en coordonnées du monde, donc il ne se
répète jamais, ce qu'une planche ne sait pas faire. Le jour où tu dessines une
vraie paroi, il suffira d'ajouter la ligne `planche:` dans `jeu/data/tuiles.js`.

---

# Les CHEMINS (routes, passerelles) — un autre format

Une rue n'est pas une matière de sol : c'est un **ruban** posé **par-dessus** le
sol, qui continue dessous. Et ce qui compte, pour une case de rue, n'est pas « de
quelle matière sont mes 8 voisins » mais « vers lesquels de mes **4 côtés**
est-ce que je continue » — un cul-de-sac finit en rond, un T s'évase. Le
découpage en quarts ne sait pas faire ça : les 16 cas sont donc **dessinés à la
main**.

## Ce que la planche d'origine doit contenir

Une grille de tuiles carrées (avec ou sans gouttière d'un pixel), dans
**n'importe quel ordre**, qui couvre :

- les **4 culs-de-sac** (nord, est, sud, ouest),
- les **2 droits** (horizontal, vertical),
- les **4 coudes**,
- les **4 « T »**,
- la **croisée**,

plus, en bonus :

- une ou deux cases **sans chemin du tout** → c'est le sol sur lequel l'artiste
  a dessiné ; il est rangé dans `sources/` mais **le jeu ne s'en sert pas** ;
- une case **entièrement pavée** → posée quand les **8** voisins sont du chemin
  (au milieu d'une place, la croisée garderait ses 4 coins de pierre, ce qui
  ferait un damier).

## L'importer

```bash
python3.13 outils/importer_route.py <source.png> <nom>
python3.13 outils/importer_route.py <source.png> <nom> --verifier   # ne rien écrire
```

### Les options, et quand il faut s'en servir

| option | à quoi ça sert |
|---|---|
| `--sol=0,1` | quelles cases de la planche sont le SOL SEUL (défaut : les deux premières). C'est d'elles qu'on déduit les teintes à découper. |
| `--opaque` | **ne rien découper** : le chemin garde le sol de sa planche. À utiliser quand le chemin et son sol partagent leur palette — alors aucun tri par couleur ne marche. |
| `--etirer` | le dessin d'une case fait 32 × 24 (bande transparente en haut et en bas, le générateur visait une vue 3/4) : on l'étire sur toute la hauteur. Indispensable avec `--opaque`, sinon chaque joint est un trou. |
| `--masques=1,8,4,…` | **l'ordre des pièces, déclaré à la main**, quand la reconnaissance automatique se trompe. La liste commence à la première case qui n'est pas un sol, et la DERNIÈRE case de la planche est la « pleine ». |

⚠ **L'ordre des pièces n'est PAS fixe d'une planche à l'autre**, même sorties du
même générateur : la rue pavée a son cul-de-sac EST en 4ᵉ case, les vieilles
planches ont leur cul-de-sac OUEST au même endroit. Quand la reconnaissance
marche (chemin et sol de teintes distinctes), elle **regarde** et ne se trompe
pas. Quand elle ne peut pas (`--opaque`), on déclare avec `--masques`, après
avoir regardé la planche case par case.

Les deux chemins du jeu aujourd'hui :

```bash
python3.13 outils/importer_route.py images/tuiles/sources/route-source.png route
python3.13 outils/importer_route.py images/tuiles/sources/planches-source.png planches \
    --opaque --etirer --masques=1,8,4,2,10,5,6,12,3,9,14,13,11,7,15
```

Il **regarde** chaque tuile (par quels bords le chemin sort) et en déduit sa
place : aucun ordre imposé. Il produit `images/tuiles/<nom>.png`, une **bande de
17 cases** indexée par le masque (1 = nord, 2 = est, 4 = sud, 8 = ouest), la
17ᵉ étant la case pleine. L'index EST le masque : rien à maintenir côté code.

⚠ **Le sol d'origine est découpé.** La planche dessine le chemin sur sa propre
pierre ; le jeu le pose sur le sol de la ville. L'importer efface donc tout ce
qui est « froid » (gris/bleu) et garde ce qui est « chaud » (le pavé et son
liseré sombre). Les deux familles de couleurs ne se touchent pas dans la
palette, donc la découpe est nette.

## Le brancher

Dans `jeu/data/tuiles.js`, une entrée avec `route:` (la bande), `dessous:` (le
caractère du sol qu'elle recouvre) et `groupe:` (celui de ce sol, pour que
l'autotuilage du sol passe dessous sans couture) :

```js
"=": {
  id: "route", nom: "Paved road", solide: false,
  route: "images/tuiles/route.png", dessous: ".", groupe: "sol-ville",
  style: "sol", couleurs: { damier: ["#211c18", "#1d1916"] },  // filet de sécurité
},
```

Puis on pose le caractère dans le plan d'une zone (`jeu/data/zones.js`).
**À vérifier dans `outils/test-routes.html`** : la page montre les 17 cases
étiquetées et un quartier d'épreuve qui contient tous les cas.

Deux chemins de planches **différentes** ne se raccordent pas : chacun s'arrête
proprement en cul-de-sac. C'est voulu — une rue pavée qui se greffe sur des
vieilles planches ferait un dessin impossible.

---

# Les MURS HAUTS (bâtiments vus en 3/4) — un troisième format

Un mur peint à plat, c'est un dessus de pierre : la ville ressemble à un plan.
Un vrai bâtiment a une **hauteur** — on voit sa **façade**, pas son toit. Le
dessin d'une case de mur **déborde donc largement au-dessus de sa case** (et un
peu sur les côtés, pour les contreforts d'angle).

## Ce que montre une case

Pas ses voisins pleins, mais ses côtés **OUVERTS** (ceux qui donnent sur le
vide) :

- ouverte au **sud** → sa **façade**, celle qu'on voit depuis la rue ;
- ouverte au **nord et à l'ouest** → un **angle** ;
- fermée des **4** côtés → elle est au cœur du bloc : rien que de la pierre.

Soit 16 cas, rangés dans l'ordre du masque **1 nord · 2 est · 4 sud · 8 ouest**,
plus une **17ᵉ case de remplissage** posée SOUS chaque pièce. Sans elle, les
pièces d'angle laissent voir le sol par les trous que le kit réserve au plancher
des salles — ça faisait des fentes claires en travers des bâtiments.

## Monter un kit

Les kits du commerce (ou générés) arrivent en dossier `map_tiles/` de pièces
**nommées** (`01_wall_N.png`, `10_outer_corner_SE.png`…) + un `kit.json`. On le
dépose dans `images/tuiles/sources/<nom>-kit/` et :

```bash
python3.13 outils/importer_mur.py images/tuiles/sources/<nom>-kit <nom>
```

Il produit `images/tuiles/<nom>.png`, une bande de 17 cases **recadrées** pour
que le bas de l'empreinte au sol touche le bas de l'image — le code n'a plus
qu'à poser ce bas sur le bas de la tuile, et le mur monte tout seul.

⚠ **Choisir la bonne famille de pièces.** Un kit de donjon contient souvent
DEUX familles d'angles : les `corner_*` sont les angles **intérieurs** d'une
salle (ils s'ouvrent vers le dedans), les `outer_corner_*` sont les angles
**saillants** d'un bloc. Pour des bâtiments vus de l'extérieur, c'est la
seconde. Avec la première, un îlot 2×2 se dessine en quatre « U » qui ne se
touchent pas — l'erreur est spectaculaire, et elle m'a coûté trois essais. La
table est en tête de `outils/importer_mur.py`, commentée case par case.

## Le brancher

Dans `jeu/data/tuiles.js`, `mur:` (la bande) et `dessous:` (le caractère du sol
qui passe sous la façade — une façade ne remplit pas sa case, elle monte) :

```js
"H": {
  id: "mur-taille", nom: "Cut stone wall", solide: true,
  mur: "images/tuiles/mur-ville.png", dessous: ".",
  groupe: "roche",
  style: "pierre-taillee", couleurs: { … },   // filet de sécurité
},
```

**À vérifier dans `outils/test-murs.html`** : les 17 cases étiquetées + un
quartier d'épreuve (bloc isolé, mur d'une case, angles, L, T, cour fermée).


---

# Les TEXTURES CONTINUES (sol de mine) — un quatrième format

Une planche d'autotuilage recompose chaque case à partir de six carrés : c'est
parfait pour une matière qui a des **bords** (un sol qui s'arrête contre la
roche), mais ça **se répète** — l'œil a repéré le motif au bout de dix cases.

Pour le sol d'une mine, ce qu'on veut est l'inverse : une étendue **sans bord**,
qu'on parcourt longtemps. On prend donc une image **carrée et raccordable**
(ses bords gauche/droit et haut/bas se collent) et on y découpe la case à la
position de la case **dans le monde** : deux cases voisines prennent deux
morceaux voisins de l'image. La roche court d'une case à l'autre, et le motif
ne revient que tous les `image ÷ 32` pas.

Rien à importer : on dépose l'image telle quelle dans `images/tuiles/` et on
l'annonce dans `jeu/data/tuiles.js` :

```js
",": {
  id: "sol-caverne", nom: "Cavern floor", solide: false, rencontre: true,
  texture: "images/tuiles/sol-mine.png",
  style: "sol", couleurs: { … },   // filet de sécurité
},
```

Contraintes : l'image doit être **carrée** et sa taille un **multiple de 32**
(sinon le garde-fou la refuse et crie dans la console). Plus elle est grande,
plus la répétition est lointaine — 128 × 128 donne un motif tous les 4 pas,
256 × 256 tous les 8.
