# Les BÂTIMENTS illustrés

Des dessins entiers, posés sur la carte, par-dessus le sol — par opposition
aux murs en tuiles (`images/tuiles/mur-ville.png`), qui se recomposent case
par case.

- `sources/` : les dessins d'origine, tels que Brioche les a générés. **On n'y
  touche pas** : c'est la matière première, on peut toujours re-caler autrement.
  (`sources/arene.webp` n'a pas de version de jeu : c'est l'amphithéâtre vu de
  face du 14/12, abandonné au profit de la **porte** de l'arène. On le garde au
  cas où.)
- la racine : les versions **à la taille du jeu**, prêtes à poser.

Monter un bâtiment :

```bash
python3.13 outils/importer_batiment.py images/batiments/sources/<nom>.webp <nom> <L>x<H>
```

Et quand le générateur a dessiné **un bout de rue sous le bâtiment** (ça
arrive, la consigne du prompt n'y suffit pas toujours), on ajoute `--sol=<y>` :
il jette tout ce qui est sous cette ligne de la source. Laissée là, la bande de
pavés dessinée ferait une tache rectangulaire au milieu des vraies tuiles du
jeu. On coupe à l'endroit où les murs touchent le sol — juste **sous** les
tonneaux et les caisses posés au pied, pas au ras du mur.

`<L>x<H>` est la taille voulue **en cases de 32 px**. On ne la devine pas : on
mesure un détail dont on connaît la taille (la porte, ou les tonneaux quand la
porte ment). Le relevé de tous les bâtiments déjà calés, avec la méthode, est
dans `docs/prompts-images.md`.

| fichier | cases | calé sur |
|---|---|---|
| `forge.png` | 6,9 × 7,5 | sa porte (265 px) |
| `maison-commerce.png` | 11,7 × 10,8 | sa porte (169 px) |
| `echoppe-auvent.png` | 7 × 11 | sa porte, **puis tassée de 14 %** — dessinée trop élancée |
| `comptoir-tour.png` | 12,4 × 12,2 | sa porte (156 px) |
| `marche-couvert.png` | 16 × 6,4 | ses tonneaux — pas de porte, c'est une halle ouverte |
| `drapier.png` | 9,2 × 9,1 | sa porte (214 px) |
| `entrepot.png` | 10 × 9,6 | ses tonneaux — sa porte de chargement est surdimensionnée |
| `magasin-general.png` | 9,9 × 5 | sa porte (266 px) |
| `guilde.png` | 16,4 × 10,9 | sa porte (149 px), recoupé sur les tonneaux |
| `forge-cour.png` + `-enclume` + `-devant` | 22 × 14,67 | sa porte — **comparée au nain à 18 et à 22 cases** : à 18, la porte de la maison était une porte de nain de jardin |
| `porte-arene.png` + `porte-arene-devant.png` | 13,35 × 12,25 | ses tonneaux (67 px) — son arche est un portail, pas une porte |
| `porte-royale.png` | 13 × 12,45 | **ses deux gardes** (172 px du casque aux pieds) — pas de porte d'homme |
| `banque.png` | 15,8 × 7,7 | son tonneau (128 px) ; **sol dessiné coupé à `y` 833** |
| `hotel-ventes.png` | 12,5 × 13,7 | son tonneau (115 px), recoupé sur sa double porte |
| `temple.png` | 19,65 × 13,7 | sa double porte (240 px = 2 portes d'homme) |
| `poste-garde*.png` (4 angles) | ~8,8 × 13,34 | **leur hauteur commune** — voir ci-dessous |
| `taverne.png` (+ `-comptoir`, `-devant`, `-fumee`) | 18,6 × 14,4 | sa porte (120 px) |
| `scierie.png` (+ `-devant`) | 14 × 9,5 | sa porte, recoupée pour tenir dans sa parcelle |
| `tannerie.png` (+ `-devant`) | 14,5 × 9,5 | sa porte |
| `hotel-ventes.png` (+ `-pupitre`, `-devant`) | 12,9 × 13,7 | sa porte |
| `maison-terrasse.png` | 8,75 × 13,5 | sa porte |
| `maison-longue.png` | 12,7 × 11,5 | sa porte (+ `--fumee`) |
| `maison-fleurie.png` | 6,85 × 12 | sa porte (+ `--fumee`) |
| `place-arbre.png` + `-arbre` + `-devant` | 18 × 17,91 | **ses DALLES** — à 18 cases elles font 36 px, soit la taille de celles du reste du jeu (32 px). À 14 l'allée ne laissait pas passer le nain, à 22 les dalles juraient avec le sol de ville |
| `statue-marteau-geant.png` | 4,66 × 6 | **comparée à `statue-roi` à 4, 5, 6 et 7 cases** — un monument de place, volontairement plus petit que le roi, qui doit rester le plus grand de la cité |
| `statue-roi.png` | 9 × 12,6 | **le pas de ses marches** (36 px) comparé à celui de la porte royale (38 px) — un monument n'a ni porte ni tonneau |
| `fontaine.png` | 6 × 6,07 | **mise à trois échelles à côté du nain** — ni porte ni tonneau |

**MESURER UN MONUMENT** (ni porte, ni tonneau, ni bonhomme à l'échelle) : on
compare le **pas de son escalier** à celui d'un bâtiment déjà calé. C'est un
objet dont la taille réelle ne varie pas, et le générateur le dessine du même
coup d'œil partout. Pour la statue du roi : 36 px de pas, contre 38 px sur la
porte royale calée à `k = 0,332` → `k = 0,350`, donc 9 × 14 cases. **Ramenée à
9 × 12,6 à dessein** : à 14 de haut, la statue dépassait la porte royale
qu'elle est censée honorer. 12,6, c'est sa hauteur exacte — elle lui répond au
lieu de l'écraser.

⚠ **La ligne de base d'un bâtiment est le BAS de son image** : l'endroit où les
murs touchent le sol. C'est elle qui donnera sa profondeur au tri d'affichage —
le héros passe devant si ses pieds sont plus bas, derrière sinon. D'où la
consigne de cadrage côté dessin : rien ne doit être coupé par le bord bas.


---

## Les bâtiments à PLUSIEURS COUCHES

Un bâtiment avec une cour se découpe en **deux images** :

- `<nom>.png` : tout le bâtiment, dessiné **derrière** le héros ;
- `<nom>-devant.png` : la part qui doit passer **par-dessus** lui — le muret de
  devant et ses piliers. Même taille, même calage : on les superpose.

Le jeu dessine alors : la couche du fond, puis les personnages (triés par la
hauteur de leurs pieds), puis la couche de devant. Résultat : on entre dans la
cour par l'ouverture du muret, et quand on longe le muret par l'intérieur, il
nous cache les jambes.

Côté code, ça se déclare `devant: true` dans `jeu/data/batiments.js`.

### Trois couches, ou plus : quand un MEUBLE est au milieu

Deux ne suffisent plus dès qu'un personnage doit se tenir **derrière un
meuble** qui est lui-même **devant le mur**. Le cas d'école est le pupitre de
l'hôtel des ventes : le commissaire se poste derrière, on vient lui parler
devant. Il faut alors une couche **entre les deux personnages** :

```
le fond (le bâtiment et son estrade)   ← tout au fond
le COMMISSAIRE
le pupitre                              ← il lui cache les jambes
LE HÉROS, venu lui parler
le garde-corps de l'estrade             ← il cache les jambes du héros
```

On déclare donc une **liste** `couches` au lieu du drapeau `devant` :

```js
"hotel-ventes": {
  fichier: "images/batiments/hotel-ventes.png",
  couches: [
    { fichier: "…-pupitre.png", base: 335 },   // se trie à cette ligne
    { fichier: "…-devant.png" },               // pas de `base` = le bas du dessin
  ],
},
```

**`base` est une ligne EN PIXELS DE L'IMAGE DU BÂTIMENT**, comptée depuis son
haut. C'est la hauteur à laquelle la couche « pose les pieds ». On ne la devine
pas, on la choisit entre deux valeurs connues : **plus bas que les pieds du PNJ
qu'elle doit cacher, plus haut que ceux du joueur qui vient devant.** Pour le
pupitre : le commissaire a les pieds à 320, le joueur à 342 → 335 convient.
`outils/test-batiments.html` sert à vérifier : on promène le nain et on regarde
à partir d'où il passe devant.

⚠ Une couche se découpe **au rectangle**, pas au contour : elle emporte donc un
bout du plancher autour du meuble. Ce n'est pas un défaut — ces pixels sont
identiques à ceux du fond, on ne les voit pas, et ils servent d'écran à ce qui
se tient derrière.

**La forge (14/12)**, découpée ainsi dans le dessin d'origine (coordonnées de
`sources/forge-cour.webp`, image 1536 × 1024) :

- la bande du **muret** : lignes `y` 840 → 948 ;
- **moins l'ouverture** : colonnes `x` 940 → 1133 (le passage entre les deux
  braseros, par où l'on entre) ;
- **plus les deux piliers à brasero**, qui montent plus haut : colonnes
  `x` 865 → 940 et 1133 → 1218, à partir de la ligne `y` 745.

La terre battue sous le muret (`y` > 948) reste dans la couche du FOND : on
marche dessus, donc elle doit passer derrière le héros.

**La porte de l'arène (14/12)**, découpée de même (coordonnées de
`sources/porte-arene.webp`, image 1254 × 1254). Ici le muret n'est pas droit :
il descend en biais aux deux coins et deux piliers à chapiteau d'or le
dépassent. La ligne de coupe suit donc son arête, colonne par colonne :

| colonnes `x` | ligne `y` de coupe | quoi |
|---|---|---|
| 0 → 88 | 1060 → 1095 (en biais) | chanfrein de gauche |
| 88 → 158 | 1070 | pilier gauche (il dépasse) |
| 158 → 402 | 1110 | muret |
| **402 → 858** | *rien* | **l'escalier : on entre par là** |
| 858 → 1095 | 1110 | muret |
| 1095 → 1160 | 1070 | pilier droit |
| 1160 → 1254 | 1095 → 1060 (en biais) | chanfrein de droite |

L'escalier et le parvis pavé restent dans la couche du FOND : on marche dessus.

---

## Un bâtiment sous PLUSIEURS ANGLES

Le **poste de garde** (14/12) est le premier : la même tour, dessinée de face,
de dos, et des deux profils. Ce ne sont pas des variantes à tirer au hasard —
c'est une **rotation**. On pose l'angle qui correspond à l'endroit : contre le
bord nord de la carte on voit sa face, contre le bord sud son dos, sur un côté
son profil.

| fichier | ce qu'on voit |
|---|---|
| `poste-garde.png` | la FACE : grand porche à auvent, râtelier à gauche, brasero à droite |
| `poste-garde-dos.png` | le DOS : une porte simple, des caisses, pas d'auvent |
| `poste-garde-droite.png` | un PROFIL, l'appentis (auvent + râtelier + brasero) à DROITE |
| `poste-garde-gauche.png` | l'autre PROFIL, l'appentis à GAUCHE |

⚠ **On les cale sur leur HAUTEUR, pas sur leur largeur.** Les quatre dessins
n'ont pas exactement la même largeur de tour (un générateur ne fait pas deux
fois le même bâtiment au pixel près) ; les caler sur un tonneau donnait quatre
tours de hauteurs différentes, ce qui se voit tout de suite. Une tour, l'œil la
mesure en hauteur d'abord : on fixe donc la même hauteur en jeu pour les quatre
(ici 13,34 cases = 427 px) et on laisse les largeurs varier de quelques pixels.

**L'hôtel des ventes (14/12)**, découpé en TROIS couches (coordonnées de
`sources/hotel-ventes.webp`, image 1199 × 1312) :

- le **pupitre** : colonnes `x` 422 → 800, lignes `y` **862** → 1035. On part
  de son PLATEAU (862), pas plus haut : sinon il cacherait aussi la tête du
  commissaire, et tout l'intérêt tombe. Sa `base` en jeu vaut 335.
- le **garde-corps** et tout ce qui est devant (balustrade, tentures,
  soubassement de bois) : tout ce qui est sous la ligne `y` 1050, **moins
  l'escalier central**, colonnes `x` 508 → 698, par où l'on monte sur l'estrade.

---

## Les PORTES DE QUARTIER (14/12)

Le petit corps de garde qu'on traverse pour passer d'un quartier à l'autre. Il
en existe un par quartier, reconnaissable à son emblème : la **balance** pour
la Grand-Rue, le **marteau et l'enclume** pour les Forges, la **couronne** pour
la Haute Ville, la **chope** pour les Bas-Fonds. Tous découpés d'une seule
planche, `sources/portes-quartiers.webp` (4 quartiers × 4 vues).

| fichier | cases | ce que c'est |
|---|---|---|
| `porte-<quartier>.png` | 8,25 × 6 | la PORTE, vue de face : l'arche, les lanternes, l'emblème |
| `porte-<quartier>-flanc-g.png` | 4,2 × 5,3 | le corps de garde vu de son côté gauche |
| `porte-<quartier>-flanc-d.png` | 4,25 × 5,4 | … et de son côté droit |
| `porte-<quartier>-dos.png` | 8 × 5,7 | vu de dos : le toit et la muraille, pas d'arche |

⚠ **SEULE LA VUE DE FACE EST UNE PORTE.** Les trois autres ne montrent aucune
ouverture : de côté, le passage s'enfonce dans l'écran ; de dos, on voit le
toit. Un joueur ne devinerait jamais qu'on peut y entrer. Elles servent de
**décor de muraille** — on les pose À CÔTÉ de la porte pour habiller le mur.
Ce n'est pas une perte : en élévation stricte, toutes les façades regardent la
caméra, donc la vue de face convient à n'importe quel bord de carte.

⚠ **Une porte n'a pas besoin d'être dans la muraille du bord.** C'est un
bâtiment comme un autre, posé où l'on veut dans le quartier ; ce qui fait
passer, c'est la tuile `P` du plan, placée sous son arche. Aux Forges, l'arche
couvre les colonnes 22-24 de la rangée 15, et les trois `P` sont là.
L'échelle est calée sur l'ARCHE : 80 px de large (2,5 cases), de quoi
franchir à l'aise — le héros en fait 42.


**La taverne (14/12, 2ᵉ dessin)**, en TROIS couches + sa fumée (coordonnées de
`sources/taverne.webp`, image 1448 × 1086) :

- le **comptoir** du fond : colonnes `x` 740 → 1340, lignes `y` 420 → 612. Le
  tenancier se poste DERRIÈRE, on vient boire devant. Sa `base` en jeu vaut 262.
- le **garde-corps** et le soubassement de pierre : tout ce qui est sous la
  ligne `y` 870, **moins l'escalier central** (colonnes `x` 930 → 1080).
- la **fumée** : `--fumee=640,0,840,180` à l'import.

⚠ **Les terrasses et les estrades sont PEU PROFONDES.** En élévation, le
plancher de la taverne ne fait qu'une poignée de pixels de haut : il n'y a
qu'UNE rangée où le héros tient debout sans disparaître derrière le
garde-corps — celle dont les pieds tombent juste au-dessus de la bande du
garde-corps. Plus bas d'une rangée, on ne voit plus que son casque. Ça se
repère en deux minutes avec `outils/test-batiments.html`, et ça doit se
décider AVANT de tracer l'empreinte `B` du quartier.


---

## Quand la PORTE est dessinée trop petite

⚠ **Les deux bâtiments qui illustraient ce cas — `maison` et `taudis` — ont été
RETIRÉS le 17/12** : Brioche a jugé leurs dessins faux, et trois maisons
ordinaires les remplacent (`maison-terrasse`, `maison-longue`,
`maison-fleurie`), toutes calées sur leur porte sans difficulté. On garde la
méthode ci-dessous : elle resservira au premier dessin dont la porte ment.

Ces deux-là avaient une porte qui ne faisait qu'un dixième de leur hauteur, là
où les autres bâtiments sont à un sixième. Calés dessus, ils devenaient des
tours de 17 cases : plus hauts que le poste de garde, pour une chaumière d'une
pièce. Leur tonneau disait l'inverse — 8 cases — et c'était trop petit, le nain
dépassait la porte.

Dans ce cas-là, ni l'un ni l'autre : **on met le bâtiment à trois échelles
côte à côte avec un nain, et on regarde.** Dix minutes, et le doute est levé.
Les deux relevés ci-dessus viennent de là. C'est le seul cas où la mesure ne
tranche pas toute seule — et il n'arrive que quand le dessin lui-même est
incohérent.


---

## LE BLOCAGE : plus rien d'automatique (19/12/2026)

**Un bâtiment ne bloque RIEN par lui-même.** Posé dans l'éditeur, il se
traverse ; posé dans le jeu, il se traverse. Ce qui arrête le héros, ce sont
les cases bloquées **du plan de la carte** (le `B`), peintes à la main avec
l'outil **Blocage** de l'éditeur (touche 3, affichage à la touche B).

C'est une décision de Brioche, prise après trois bugs de blocage en trois
jours : tant que l'éditeur peignait une empreinte tout seul et la recalculait à
chaque déplacement de décor, le travail fait à la main se faisait écraser. Le
détail du pourquoi est en tête de `jeu/world/carte.js`.

**On ne peint pas tout case par case pour autant**, mais rien ne se déclenche
tout seul : le bouton **« Détourer un décor »** (colonne de gauche, outil
Blocage) pose d'un coup la **silhouette** du décor qu'on lui désigne, et le
mode se désarme aussitôt. Une première version le faisait automatiquement au
premier coup de pinceau : à l'usage, un trait qui traverse une rue faisait
tomber les silhouettes de tous les décors touchés, par-dessus le travail qu'on
venait de nettoyer. Plus aucun automatisme. Cette silhouette vient de
`jeu/data/collisions.js` — la forme fine calculée depuis le dessin par
`outils/calculer_collisions.py`, et retouchable au pinceau.

## L'AUTRE BLOCAGE : la forme fine du bâtiment

⚠ **Il y a DEUX blocages, et les deux arrêtent le héros.** Ils ne font pas le
même métier :

| | l'outil **Blocage** (touche 3) | le pinceau **Blocage fin** |
|---|---|---|
| couleur | rouge hachuré | magenta |
| grain | la case (32 px) | le pixel |
| appartient à | la **carte** | le **bâtiment** |
| portée | ce quartier | toutes ses poses, partout |

Le premier ferme une ruelle ou mure un fond de place. Le second dit quelle
partie d'un dessin arrête le héros — un comptoir, un pilier, le socle d'une
statue — et laisse passer le reste. Les deux s'additionnent.

⚠ **Le blocage fin ne rejoint le jeu que collé à la main.** Le panneau du
pinceau donne la ligne toute prête pour `COLLISIONS_RETOUCHEES`
(`jeu/data/collisions.js`) : c'est là qu'il devient définitif, et le recalcul
automatique n'y touche plus. Tant qu'elle n'est pas collée, la retouche ne vit
que dans le navigateur.

Ce qu'il faut creuser soi-même, et que l'ancienne empreinte faisait d'office :

- **le passage DERRIÈRE le bâtiment** — deux rangées au-dessus du socle, là où
  les murs touchent le sol. C'est ce qui donne de la profondeur à une ville vue
  de dessus (décision Brioche, 14/12) ; les deux bouts de la bande doivent
  déboucher sur une rue, sinon personne n'y entre ;
- **les COURS** des bâtiments à cour : leur dallage est opaque, donc la
  silhouette le bloque. Une cour se libère au pinceau, en laissant les meubles
  (enclume, pupitre, arbre) solides.

⚠ Ce blocage appartient à la **carte**, pas au bâtiment : déplacer un décor ne
déplace pas son blocage. L'éditeur réarme simplement son détourage, pour qu'un
coup de pinceau le repose à la nouvelle place.

## Où poser une PORTE

**Au BORD de la carte, jamais au milieu.** Un corps de garde planté sur une
place n'a pas de sens : on sort par le bord. Et la vue à choisir dépend du bord :

**Le sens de lecture décide de la vue** : un bâtiment EN HAUT de l'écran montre
sa FAÇADE, un bâtiment EN BAS montre son TOIT. C'est vrai de tout le décor, et
c'est vrai des portes.

| bord | vue à poser | comment ça se lit |
|---|---|---|
| NORD | la FACE (`porte-x.png`) | on voit son arche ; on monte dedans |
| SUD | le DESSUS (`-dos`) | elle SORT DU CADRE par le bas, il n'en reste que deux ou trois rangées de toiture ; **DEUX** seuils, centrés sur le dessin et posés sur sa PREMIÈRE rangée |
| EST / OUEST | un FLANC (`-flanc-g` / `-flanc-d`) | à cheval sur le bord, coupée net ; **DEUX** seuils, centrés et posés sur sa PREMIÈRE colonne visible |

⚠ **La vue de flanc est la plus faible des trois.** Elle ne montre qu'un pan de
muraille avec sa lanterne et sa bannière : rien n'y dit « passage ». Ce sont
les deux seuils, posés dessus, qui portent toute l'information. Si on veut que
ça saute aux yeux, il faudra un dessin de flanc avec une **ouverture sombre
visible de biais** — le reste (face, dessus) se lit tout seul.

⚠ **On n'entre JAMAIS par l'arrière d'une porte.** La vue « de dos » n'est pas
une porte qu'on prendrait à revers : c'est simplement ce qu'on voit d'un corps
de garde situé **en bas** de l'écran. Les seuils sont DEVANT lui, donc
au-dessus, et c'est là qu'on marche.

⚠ **Le repère au sol ne sert QUE quand le dessin ne montre pas l'ouverture** —
de dessus et de profil. Devant une porte vue de FACE, l'arche se voit : le
tapis n'apprend rien, et il se remarque, parce qu'il ne s'aligne jamais tout à
fait avec les pierres du passage dessiné. Deux tuiles pour ça dans le plan :
`P` (avec repère) et `p` (sans). Un indice qui répète ce que le dessin dit
déjà est du bruit.

⚠ **Les seuils font TROIS cases de large.** Une porte d'une seule case, on la
rate en marchant.


---

## La FUMÉE des cheminées

Une fumée immobile se remarque tout de suite : elle est censée monter. L'importeur
la sort donc à part — `python3.13 outils/importer_batiment.py … --fumee=x0,y0,x1,y1`
écrit un `<nom>-fumee.png`, et le catalogue le déclare en couche avec
`fumee: true`. Le jeu la dessine alors deux fois, décalées d'une demi-période,
chacune qui monte, dérive, grossit et s'efface.

Le rectangle ne sert qu'à CHERCHER au bon endroit : dedans, on ne garde que ce
qui est à la fois très **clair** et peu **saturé**, ce qui écarte la tuile rouge
du toit et la pierre de la cheminée.

⚠ **La fumée reste AUSSI dans le dessin de base, et c'est voulu.** Les bouffées
du bas chevauchent le toit : les effacer y ferait un trou. Celle qui bouge s'y
ajoute, en naissant transparente juste au-dessus du conduit — elle ne double
donc jamais la fumée peinte, elle en sort.

⚠ **Pour la juger, il faut que ça bouge.** `outils/test-batiments.html` anime
désormais feux et fumée (case « Animer ») : sur une image fixe, on ne juge rien.

---

## Une porte à CHEVAL sur le bord

Une porte latérale (ou de dos) se pose **débordant du bord de la carte**, pour
avoir l'air accrochée à la muraille plutôt que posée à côté. Sa moitié
extérieure est coupée net par le bord du monde : tous les bâtiments sont rognés
à la carte (`bornerALaCarte`, dans jeu/world/batiments.js). Sans ce rognage, on
verrait un bout de corps de garde flotter dans le noir hors de la carte.

---

## LES FLUIDES QUI BOUGENT — eau et lave (17/12/2026)

Une fontaine immobile se remarque encore plus qu'une cheminée sans fumée : de
l'eau qui tombe sans bouger, l'œil le voit tout de suite. Une coulée de lave
peinte, pareil. Même principe que les feux — **le fluide est peint dans le
dessin, on ne le repeint pas**. Ce qu'on ajoute, c'est la lumière qui court
dessus.

Ça se déclenche avec **`eau: true`** ou **`lave: true`** dans
`jeu/data/batiments.js`, et seulement là : sans ce drapeau, on irait chercher
du turquoise (ou de l'orange) dans tous les dessins du jeu, et une enseigne
bleue se mettrait à onduler. Les deux fluides partagent TOUT le mécanisme ; ils
ne diffèrent que par trois choses, réunies dans la table `FLUIDES` de
`jeu/world/batiments.js` : la couleur qu'on relève, la couleur de lumière
ajoutée, et la vitesse.

**On relève le fluide dans le dessin**, sans coordonnées écrites à la main :

- **l'eau est TURQUOISE** — son vert dépasse nettement son rouge. Mesuré sur la
  fontaine : l'eau a v−r de +30 à +41, la pierre mauve +4, l'or −49. Aucun
  recouvrement, donc aucun réglage à faire pour un nouveau bassin.
- **la lave est INCANDESCENTE**, et c'est plus retors : très claire, mais une
  fenêtre éclairée l'est aussi ; très rouge face au bleu, mais la tuile du toit
  l'est aussi — **au premier essai, TOUT LE TOIT de la forge s'est mis à
  couler**. Le relevé qui tranche, c'est **vert bien au-dessus du bleu** :
  c'est ça, une orange saturée. Mesuré sur la forge — lave v−b de +112, tuile
  rouge +7, or +26.

⚠ **UNE COULÉE EST UNE GRANDE PLAGE, PAS UN CONFETTI.** Même avec le bon
relevé, la lave attrapait encore les **six fenêtres éclairées** de la forge
(une centaine de pixels chacune) et 129 miettes de dorure — un tiers du relevé.
Une fenêtre de 13 px traversée par un motif de 26 px, ça ne coule pas : ça
clignote. Aucune couleur ne les sépare de la lave (c'est la même orange), mais
la **taille**, oui : l'aqueduc fait 1428 px, le four 672, les fenêtres 119 au
mieux. On jette donc les taches de moins de **200 px** (`EAU.tacheMin`). La
fontaine n'y perd rien : son eau est une seule tache de 7416 px.

⚠ **LE SENS DE LA COULÉE VIENT DE LA FORME, PAS DU DESSIN.** Un jet tombe
(vers le bas), une nappe file (vers la droite). C'est juste pour la fontaine et
pour l'aqueduc de la forge, qui va de la roche vers le four. Une coulée dessinée
de droite à gauche remonterait son lit : il faudrait alors ajouter un réglage de
sens. Mesuré en jeu : l'eau descend à +50 px/s (54 réglés), la lave file à
+25 px/s vers le four (20 réglés).

**Deux eaux, qui ne bougent pas pareil.** Un jet qui TOMBE et une nappe qui
ONDULE sont deux mouvements opposés : vertical et rapide d'un côté, horizontal
et lent de l'autre. Les mélanger donnerait un bassin qui a l'air de couler par
le fond. On les sépare par la **forme**, pas par la couleur (elles ont la
même) : un jet est **fin et haut**, la nappe est large.

⚠ **La houle doit SE DÉPLACER, pas respirer.** Au premier essai ses crêtes
faisaient 44 px pour un bassin de 192 : à peine quatre sur toute la largeur,
donc un dégradé si étalé que c'était tout le bassin qui s'éclaircissait et
s'assombrissait ensemble. On voyait une lampe qu'on monte et qu'on baisse, pas
de l'eau. Resserrées à 29 px, les crêtes se lisent comme des vagues qui
traversent — mesuré : l'éclat moyen du bassin ne varie plus que de 0,9 sur 255.

⚠ **Les calques sont RECADRÉS sur leur eau**, pas sur le dessin entier. Sur la
fontaine, l'eau n'occupe qu'un cinquième de l'image : garder deux calques
pleine taille, c'est repeindre quatre fois trop de pixels soixante fois par
seconde. Mesuré sur la même machine : **1,24 ms par image → 0,42 ms** (le
budget d'une image est de 16,7 ms).

⚠ **L'EAU REMONTAIT.** Pendant une journée, les jets de la fontaine coulaient
VERS LE HAUT : un signe moins de trop dans le décalage du motif. Personne ne
l'avait vu dans le code, c'est Brioche qui l'a vu à l'écran. Le réflexe à garder
est donc de **regarder le sens**, pas seulement de vérifier que ça bouge.

**Pour juger** : `outils/test-fontaine.html` montre le bâtiment à taille réelle
et en ×3, avec un curseur de vitesse du temps et l'affichage du masque de
fluide (rouge = jet, vert = nappe). La page suit le catalogue : tout bâtiment
qui déclare `eau: true` ou `lave: true` y apparaît tout seul, et elle **se
taille au bâtiment** (la forge fait trois fois la fontaine).

⚠ **`enLAir: <px>`** dit quelle hauteur du HAUT du dessin ne touche pas le sol,
et ne doit donc rien arrêter. La colonne centrale d'une fontaine se dresse au
milieu de son bassin : dans le dessin elle recouvre du sol situé bien plus au
nord, et sans ce réglage on butait sur un mur invisible en passant derrière.
La bande praticable ne règle pas ce cas — elle n'est creusée qu'à partir de
9 rangées, et une fontaine en fait six. La valeur se **mesure** sur le dessin :
la ligne où la silhouette s'élargit d'un coup, c'est le bord arrière du bassin
(44 px pour la fontaine).

---

## Les BÂTIMENTS À COUR : découper les couches (17/12/2026)

La scierie, la tannerie, l'hôtel des ventes et la forge ont une **cour** devant
eux : le héros y entre, y parle à quelqu'un, en ressort. Le dessin est donc coupé
en morceaux que le jeu trie séparément à la profondeur — c'est le rôle de
`outils/decouper_cour.py` :

| couche | ce que c'est | ligne de tri |
|---|---|---|
| le **fond** | la maison, la cour, tout ce qui est derrière | son haut |
| les **meubles** | ce derrière quoi on se tient (le pupitre) | sa `base` |
| le **devant** | la barrière de cour | le bas du dessin |

Sans le **devant**, le héros marche PAR-DESSUS la barrière : il entre dans la
cour en passant à travers, et la cour cesse d'être une cour. Sans les
**meubles**, le commissaire se tient DEVANT son pupitre au lieu d'être derrière.

⚠ **La découpe est RECTANGULAIRE, et c'est assumé.** On a essayé de détourer
les meubles par la couleur : impossible ici. Le sol de la cour et les coffres
dorés ont exactement la même teinte (mesuré : sol r162 v80 b35, coffre r173
v91 b34). Un rectangle serré autour de l'objet emporte donc un peu de plancher
— invisible, puisque ce plancher est redessiné à l'identique par-dessus le
même plancher.

⚠ **Le devant est RETIRÉ du fond, les meubles NON.** La barrière doit laisser
voir la rue derrière elle, donc on la découpe vraiment. Un meuble reste dans
le fond : la couche du dessus le redessine au même endroit, ce qui ne change
rien à l'œil mais donne au jeu une ligne de tri de plus — et évite un trou si
la couche se charge après le fond.

⚠ **Les rectangles sont en FRACTIONS du dessin**, pas en pixels : ils restent
justes si on réimporte le bâtiment à une autre taille.

⚠ **LES COURS SONT ENCORE INFRANCHISSABLES (constaté le 18/12/2026).** Le
contour automatique se déduit de l'ALPHA du dessin : pour un bâtiment à cour,
le dallage de la cour est opaque, donc il bloque. Mesuré : **59 % de la forge
et 73 % de la place de l'Arbre** sont infranchissables, et un héros téléporté
au milieu de la cour de la forge ne bouge pas d'un pixel (alors qu'en rue il
parcourt 229 px dans le même temps). Les PNJ, eux, ne s'en occupent pas —
c'est pour ça que Ferran est à sa place et que rien ne se voyait.
→ La correction est connue et pas encore faite : déclarer le rectangle de la
cour, l'effacer du contour, puis y remettre le blocage des COUCHES de meubles
(l'enclume, le pupitre, l'arbre) — on connaît exactement leurs rectangles,
donc aucune devinette. Tant que ce n'est pas fait, ces bâtiments sont du
décor qu'on longe, pas des cours où l'on entre.

⚠ **PIÈGE DÉJÀ PAYÉ — L'OUTIL SE MORDAIT LA QUEUE.** Il lisait `nom.png`, en
retirait le devant, et réécrivait `nom.png` par-dessus. Au deuxième passage il
recoupait donc un TROU : la couche `-devant` ressortait VIDE. Ajouter la forge
au tableau a suffi pour vider d'un coup celles de la scierie, de la tannerie et
de l'hôtel des ventes — trois barrières disparues, trois cours qu'on traverse,
et rien dans la sortie de l'outil pour le dire.
→ Il garde maintenant une **copie intacte** dans `sources/nom-entier.png`, et
c'est toujours d'elle qu'il repart. On peut donc le relancer autant qu'on veut
(vérifié : deuxième passage, mêmes fichiers au bit près). Si on réimporte le
bâtiment — le fond redevient plein — la copie est refaite toute seule.
**Ne pas supprimer les `sources/*-entier.png`** : sans eux, le premier passage
prendrait le fond déjà troué pour l'original.

---

## Les DÉCORS DE PLANCHE : caisses, tonneaux, pierre et roulage

De quoi meubler un entrepôt, un quai, une taverne, une cave, un chantier de
taille. Trois planches de Brioche, 44 morceaux, trois familles de l'éditeur :

| planche | famille | pièces | étalon |
|---|---|---|---|
| `caisses.webp` (17/12) | Caisses | 16 | une caisse seule = **40 px** |
| `tonneaux.webp` (18/12) | Tonneaux | 16 | un tonneau debout = **44 px** |
| `pierres-chariots.webp` (18/12) | Pierre et roulage | 12 | un chariot = **60 px** |
| `devotion.webp` (18/12) | Dévotion | 16 | une statue = **64 px** |
| `devotion-troisquarts.webp` (18/12) | Dévotion de biais | 16 | idem, 8 objets × 2 angles |
| `ville-deco.webp` (18/12) | Déco de ville | 16 | un meuble de rue = **56 px** |
| `caserne.webp` (18/12) | Caserne | **17** | idem, **56 px** |
| `caserne-troisquarts.webp` (18/12) | Caserne de biais | 16 | idem, 8 objets × 2 angles |
| `coffres.webp` (18/12) | Coffres | **18** | un coffre = **42 px** (6 matières × 3 vues) |

⚠ **UN NOM À `None` DANS LA TABLE = on détoure mais on n'écrit pas.** La
planche des coffres donne QUATRE vues par matière, mais ses colonnes 2 et 4
sont le même profil au pixel près (133 et 135 px de large, 136 et 136, 143 et
143… — c'est Brioche qui l'a vu). On détoure quand même les quatre : le
découpage repère les pièces par leur ORDRE sur la planche, et sauter celle du
milieu décalerait toutes les suivantes — on écrirait un profil sous le nom
d'une face sans que rien ne le signale.

⚠ **DIX-SEPT, pas seize, pour la caserne** : les deux carquois à flèches, posés
côte à côte sur le dessin, sont bien deux objets distincts — et c'est tant
mieux, on les pose l'un sans l'autre. C'est l'importeur qui l'a dit, en
comptant ses morceaux ; il aurait refusé d'écrire si on lui avait promis seize
noms.

```bash
python3.13 outils/importer_decors.py              # les trois planches
python3.13 outils/importer_decors.py tonneaux     # une seule
python3.13 outils/importer_decors.py --verifier   # relit ce qui a été écrit
```

⚠ **UNE SEULE ÉCHELLE POUR LES SEIZE**, comme pour les murets, et pour la même
raison : ces morceaux sont faits pour être posés les uns à côté des autres. Si
chacun était mis à sa propre taille, deux piles voisines n'auraient pas des
caisses de la même taille — et ça se verrait bien plus qu'une pile un peu trop
grande.

⚠ **TOUS LES MORCEAUX NE SONT PAS DES CAISSES SEULES.** Une pile de trois fait
trois fois la hauteur : la prendre comme référence écraserait tout le lot. La
table `PIECES` de l'importeur dit donc, pour chacun, s'il compte dans la mesure
(`seule`) — huit sur seize. On en prend la **médiane**, pas la moyenne : la
planche contient une caisse couchée (185 px) et une très élancée (283) qui
tireraient une moyenne.

⚠ **ON DILATE AVANT DE REGROUPER.** Le couvercle de `caisse-couvercle` est
appuyé contre sa caisse sans la toucher tout à fait : sans les 5 px de
dilatation, le détourage en ferait deux décors séparés. La boîte est ensuite
remesurée sur les pixels vrais, pas sur la version dilatée.

**Chaque échelle a été choisie contre le nain**, à trois valeurs, et c'est la
méthode à reprendre pour toute planche suivante :
- une **caisse** : 32 px lui arrive à mi-cuisse (un cageot), 48 px à la
  poitrine (un coffre qu'on ne porte pas), **40 px** à la ceinture ;
- un **tonneau** : **44 px**, un peu plus haut qu'une caisse — comme dans la
  vraie vie ; à 50 px le gros fût dépasse déjà une pile de caisses ;
- un **chariot** : 50 px le fait paraître jouet, 72 px dépasse le nain,
  **60 px** l'amène à son épaule.

⚠ **CERTAINES PLANCHES SE TOUCHENT D'UNE RANGÉE À L'AUTRE** — la hampe d'une
bannière effleure la croix du dessous — et un détourage par connexité en fait
un seul morceau de 617 px de haut, même sans dilatation. Quand on sait combien
de rangées la planche compte, on le dit (`rangees: 4`) : elle est alors coupée
aux lignes les plus creuses AVANT le détourage. Sans ce réglage, l'importeur
refuse d'écrire — il compte les morceaux et voit qu'il en manque.

⚠ **LES VUES DE BIAIS sont `-g` et `-d`**, c'est-à-dire la pièce de GAUCHE et
celle de DROITE sur la planche — pas une affirmation sur le côté qu'on voit.
Un nom qui prétendrait décrire la rotation serait faux une fois sur deux ; à
l'usage, on prend celle qui tombe bien.

⚠ **UNE PLANCHE N'EST PAS À L'ÉCHELLE D'UNE AUTRE, et il ne faut pas l'y
forcer.** Dans le dessin du chariot de fret, les tonneaux chargés dessus sont
minuscules : les caler sur la taille d'un vrai tonneau du jeu donnerait un
chariot de six cases de large. Chaque planche se juge pour elle-même.

⚠ **Un décor nouveau = un coup de `calculer_collisions.py`**, sinon le héros
traverse les caisses sans que rien ne le signale. L'importeur le rappelle à la
fin de son passage.

---

## Les MURETS DE RUE (six pièces)

De quoi meubler une rue là où une vraie muraille serait hors de propos :
fermer un fond de cour, border un escalier, séparer deux étals. Trois vus de
FACE (`muret-h-…`, un mur qui court d'est en ouest) et trois vus de DESSUS
(`muret-v-…`, qui court du nord au sud) — même convention que la muraille et
les portes de quartier.

```bash
python3.13 outils/importer_murets.py     # la planche → 6 pièces
```

⚠ **UNE SEULE ÉCHELLE POUR LES SIX.** Ils sont faits pour être posés les uns à
côté des autres : si chacun était mis à sa propre taille, deux murets voisins
n'auraient pas des blocs de la même taille, et ça se verrait immédiatement —
bien plus qu'un muret un peu trop long. On relève donc la taille d'un bloc sur
la planche entière (la **médiane** des six mesures, pas la moyenne : un
morceau dont le dernier bloc est rogné tirerait une moyenne) et on ramène ce
bloc à **une case** du jeu.

**Pourquoi un bloc = 32 px.** Un muret fait deux assises, soit ~40 px : les
deux tiers du nain (58 px), donc à hauteur de taille. On s'y appuie, on voit
par-dessus. À un bloc de 64 px il faudrait se hisser, et ce serait une muraille.

⚠ **On n'arrondit PAS à un nombre entier de cases**, contrairement aux pans de
muraille. Un pan de muraille se répète bout à bout et un demi-pixel d'écart
décale toute la file ; un muret se pose à l'unité, là où il manque quelque
chose, et son blocage est calculé au pixel — rien ne l'oblige à tomber sur la
grille, et l'y forcer déformerait ses blocs.

⚠ **La planche se relit par la FORME, pas par la position.** Les morceaux de
la rangée du bas ne commencent pas tous à la même hauteur (un muret de trois
blocs démarre bien plus bas qu'un de six) : séparer les deux rangées « au
milieu de la planche » faisait passer le plus long des verticaux dans la
rangée des horizontaux, et il sortait sous un nom de muret vu de face. Un
muret vu de face est plus large que haut, un muret vu de dessus plus haut que
large : ça, ça ne ment pas.

---

## La PAROI ROCHEUSE en kit (huit pièces)

⚠ **QUATRE PANS, un par côté** (`paroi-h`, `paroi-h-bas`, `paroi-v`,
`paroi-v-droite`), comme la muraille et pour la même raison — corrigée le même
jour. Ici l'enjeu est même plus grand : ce dessin **n'est pas périodique**,
donc répéter le même pan tout autour d'un enclos se voit du premier coup
d'œil. Les quatre bandes diffèrent de 42 à 44 en écart moyen (le bruit du
dessin est à 32,5) et leur épaisseur va de 179 à 196 px.
⚠ **Les quatre pans n'ont pas la même longueur** (9, 10, 9 et 8 cases) : c'est
voulu. Les forcer au même compte coûterait jusqu'à 11 % de déformation, alors
qu'on pose simplement le nombre de pans qu'il faut.

Un mur de décor **infranchissable** pour fermer un quartier sans y mettre de la
pierre taillée. Découpée dans un enclos entier, `sources/paroi-cadre.webp` :

```bash
python3.13 outils/importer_paroi.py            # les 6 pièces
python3.13 outils/importer_paroi.py --planche  # + l'enclos de contrôle
```

⚠ **CE DESSIN N'EST PAS PÉRIODIQUE**, contrairement à celui de la muraille.
Comparée à elle-même décalée, la muraille montre un creux net à 118 px (écart
6,9) : une vraie répétition. Ici la courbe est **plate** — tous les décalages
se valent (écart ~19). Le rocher est dessiné au hasard, et c'est tant mieux :
une roche régulière ne ressemblerait à rien.

**On coupe donc sur une CASSURE FRANCHE, pas sur une période.** Pour que deux
pièces s'enchaînent sans marche, il suffit que la silhouette soit continue au
raccord : à l'endroit de la coupe, le bord haut ET le bord bas de la bande
doivent être à leur hauteur **médiane**. Coupé au milieu d'un bloc qui dépasse,
le raccord fait une marche ; coupé là où la paroi est « à plat », n'importe
quelle pièce suit n'importe quelle autre. Le script mesure cet écart à chaque
coupe et refuse au-delà de 6 px (relevé : de 1 à 5 px).

| tranche de référence | valeur |
|---|---|
| épaisseur d'une bande horizontale | **128 px** (4 cases) |
| largeur d'une bande verticale | **137 px** |
| pans courants | **9 cases** dans le sens où on les répète |

**Pourquoi 4 cases d'épaisseur.** Mise à trois tailles à côté du nain : à 3,5
cases c'est un muret sur lequel on croit pouvoir monter ; à 4, la face rocheuse
fait une fois et demie sa hauteur — elle se lit comme infranchissable.

**OÙ POSER LES ANGLES.** L'éditeur pose par le bas et par la gauche, et les
pièces n'ont pas la même taille : chacune sait où passe sa paroi (son *ancre*),
et le script affiche les décalages à chaque montage.

| angle | hauteur / pan h | côté / pan v |
|---|---|---|
| `paroi-angle-no` | +126 px | −10 px |
| `paroi-angle-ne` | +179 px | +111 px |
| `paroi-angle-so` | −6 px | −6 px |
| `paroi-angle-se` | −6 px | +82 px |

`outils/paroi-controle.webp` est l'enclos remonté à partir des seules pièces
écrites : c'est la référence d'un assemblage juste.

⚠ **Pas de BOUT.** Un enclos n'a que des angles : une paroi qui s'arrête au
milieu de nulle part montre une coupe nette. On la fait buter sur un bord de
carte, ou il faudra un dessin de bout.

---

## La MURAILLE en kit (onze pièces)

Des morceaux qui se mettent bout à bout pour ceinturer un quartier : quatre
pans courants à répéter, quatre angles, quatre bouts à tour.

⚠ **UN PAN PAR CÔTÉ — quatre, pas deux.** Les quatre bandes du cadre sont des
dessins DIFFÉRENTS, et il a fallu deux rappels de Brioche pour le prendre au
sérieux :

| pièce | bande du cadre | pour le bord |
|---|---|---|
| `muraille-h` | haut | nord |
| `muraille-h-bas` | bas | sud |
| `muraille-v` | gauche | ouest |
| `muraille-v-droite` | droite | est |

La bande du bas est plus épaisse que celle du haut (186 px contre 176 dans la
source) ; le pan de droite est plus large que celui de gauche (179 contre 177)
et son parement n'est pas le même — l'écart moyen entre les deux est de 16,9,
contre 10,5 entre un pan et lui-même décalé d'une période, qui est le bruit du
dessin. Avec un seul pan par sens, ceinturer un quartier donnait deux fois le
même mur, et le mur ne raccordait pas avec les angles d'en face : il se
décalait de deux pixels sur toute la longueur.
(Horizontale corrigée le 17/12, verticale le 19/12 — « tu m'as mis que la
verticale de gauche, pas celle de droite, et elles ne sont pas identiques ».)

**Huit pièces viennent d'un SEUL dessin** (17/12/2026) :
`sources/muraille-cadre.webp` est une muraille complète — les quatre angles, et
entre eux des pans **volontairement répétitifs**. C'est tout l'intérêt de ce
dessin-là, et il règle d'un coup ce qui avait coûté le plus cher à la première
version du kit.

```bash
python3.13 outils/importer_muraille.py            # le cadre → 8 pièces
python3.13 outils/importer_muraille.py --verifier # remesure, n'écrit rien
python3.13 outils/importer_muraille.py --planche  # remonte un cadre de contrôle
python3.13 outils/importer_muraille_bouts.py      # les 4 bouts à tour
python3.13 outils/importer_muraille_portes.py     # les 4 vues de la PORTE
```

**LA PORTE DE MURAILLE (17/12/2026), quatre vues.** Le jeu avait déjà quatre
portes de quartier, mais leur pierre est GRISE alors que celle du kit est
MAUVE : posées l'une contre l'autre, elles ne se fondent pas — c'était le
défaut ouvert noté plus bas. Celle-ci est dessinée dans la pierre de la
muraille. Les grises restent : elles sont posées sur les cartes existantes, et
ce sont deux ouvrages différents.

⚠ **ON RACCORDE, ON N'UNIFORMISE PAS** — encore. Les quatre vues viennent de la
même planche, mais ne touchent pas le même pan : la face et le dos se posent
entre deux `muraille-h`, les flancs entre deux `muraille-v`. Chacune est donc
ramenée à la taille d'image du pan QU'ELLE TOUCHE (185 px de haut pour les
deux premières, 138 px de large pour les deux autres). Les facteurs qui en
sortent diffèrent de 15 %, parce que le dessin des flancs est un peu plus gros
relativement. On ne voit jamais une face et un flanc côte à côte — une carte a
un bord nord OU un bord est.

> L'échelle a d'abord été jugée à l'œil, pan + porte + pan à trois valeurs : à
> 40 % les blocs de la porte ont la taille de ceux du pan, à 45 et 50 % ils
> sont visiblement plus gros. Les deux règles ci-dessus retombent dessus
> (0,393 et 0,454). On n'a **pas** pu les caler sur un pas de blocs mesuré :
> l'autocorrélation ne prend pas sur ces pièces, qui sont des blocs pleins et
> non des silhouettes découpées (corrélations de 0,18 à 0,33, donc du bruit).

⚠ **LA VUE DE FLANC MONTRE ENFIN UNE OUVERTURE** — une fenêtre éclairée visible
de biais. C'est exactement ce qui était demandé plus bas : l'ancienne ne
montrait qu'un pan de mur avec sa lanterne, et seuls les deux seuils posés
dessus disaient « passage ».

⚠ **DEUX PIÈCES DE LA PLANCHE SE TOUCHENT** (le bas du dos et le haut du flanc
droit partagent deux lignes de pixels) : un détourage par connexité en fait un
seul morceau, même sans dilatation. L'importeur coupe donc la planche en deux à
sa ligne la plus creuse avant de détourer.

**Ce que le raccord a coûté, et pourquoi il ne coûte plus rien.** La première
version venait de TROIS planches séparées, pas dessinées à la même taille — un
bloc de créneau faisait 76 px sur l'une, 56 sur l'autre, 86 sur la troisième —
et le générateur dérivait même d'une pièce à l'autre d'une même planche. Il
fallait remettre chaque morceau « au bon raccord » en l'étirant, et deux pièces
voisines ne tombaient jamais tout à fait juste. Le cadre, lui, est dessiné d'un
seul tenant : ses pièces se raccordent parce qu'elles viennent du même trait.
On ne fait plus qu'une chose, globale — mettre le cadre entier à la taille du
jeu.

**Où on coupe.** Pas à l'œil : sur la PÉRIODE du dessin, mesurée en comparant
la planche avec elle-même décalée. Le motif se répète tous les **118 px** à
l'horizontale et tous les **65 px** à la verticale ; chaque coupure tombe sur
un multiple de cette période depuis le début du pan, sinon deux pièces mises
bout à bout décalent le motif d'un demi-bloc — et un créneau coupé en deux se
voit de loin. `--verifier` recalcule la période et refuse si elle a bougé.

| tranche de référence | valeur | ce que c'est |
|---|---|---|
| épaisseur d'un bras horizontal | **160 px** (5 cases) | la hauteur du mur vu de face |
| épaisseur d'un bras vertical | **124 px** | la largeur du chemin de ronde |
| pan courant horizontal | **11 cases** de long | `muraille-h` |
| pan courant vertical | **9 cases** de haut | `muraille-v` |

Les deux pans courants sont les SEULES pièces retaillées à part, et de moins de
2 % : arrondies à un nombre entier de cases dans le sens où on les répète,
sinon deux pans l'un derrière l'autre décalent la grille.

**Pourquoi 160 px de haut.** Mesuré contre deux repères du jeu : le nain
(52 px) et la porte de quartier (192 px). À 160, la muraille fait trois nains
et reste **plus basse que la porte** — le corps de garde doit dominer la
courtine, sinon la porte ne se lit plus comme une entrée. Essayée à 128 px :
les créneaux tombaient à la moitié des blocs de la porte, la muraille faisait
maquette.

**Les quatre bouts à tour ne sont pas dans le cadre** — un cadre n'a que des
angles, pas de mur qui s'arrête net. Ils ont donc leur propre dessin,
`sources/muraille-tours.webp`, monté par `importer_muraille_bouts.py` au MÊME
raccord (160 / 124) — vérifié à ±0,6 px sur les quatre.

> **Refaits le 17/12/2026, au trait du cadre.** Ils venaient jusque-là des deux
> anciennes planches, qui n'avaient ni le même trait ni la même échelle : un
> bloc de créneau y faisait 76 px d'un côté, 56 de l'autre, et alignés sur un
> mur droit ça se voyait. C'était noté ici comme « à demander à Brioche » ; il
> les a redessinés. `sources/muraille-horizontale.webp` et
> `muraille-verticale.webp` ne servent plus à rien et restent pour mémoire.

⚠ **MÊME AU BON TRAIT, ON NE LES MET PAS À LA MÊME ÉCHELLE MAIS AU MÊME
RACCORD.** Mesurés sur la nouvelle planche, le bras horizontal fait 213 px et
les deux bras verticaux 184 et 171 — 7 % d'écart entre eux. Chaque bras est
donc mesuré sur SA PARTIE DROITE (jamais sur une tour, jamais sur un bout qui
s'amincit) et ramené à la tranche du cadre.

⚠ **LE DRAPEAU DE `muraille-v-tour-b` DÉBORDE DE 44 px, ET IL BLOQUE.** Le
calcul des collisions ne sait pas qu'une hampe plantée sur une tour est en
hauteur : il voit de la matière, il pose un obstacle. Le héros bute donc dans
le vide à côté de cette tour, sur un peu plus d'une case. Ce n'est pas une
régression — l'ancien `muraille-v-tour-h` débordait déjà de 54 px — et aucune
muraille n'est encore posée, donc personne ne l'a rencontré. `enLAir` ne sait
couper que le HAUT d'un dessin, pas une boîte sur le côté. Le jour où une
muraille se pose vraiment, une entrée dans `COLLISIONS_RETOUCHEES` règlera le
cas sans toucher au moteur.

**OÙ POSER CHAQUE PIÈCE.** L'éditeur pose un bâtiment par sa rangée du BAS, et
les pièces n'ont pas la même hauteur : un angle descend plus bas que son bras
(il a une tour, parfois un soubassement). Posés sur la même rangée, l'angle et
le pan ne raccordent donc pas. Les écarts se calculent, ils ne se cherchent pas
à l'œil — `importer_muraille.py` les affiche à chaque montage :

| bord | pièce | décalage |
|---|---|---|
| haut | `muraille-angle-no` | **26 px plus bas** que le pan h |
| haut | `muraille-angle-ne` | **25 px plus bas** |
| bas | `muraille-angle-so` / `-se` | **48 px plus bas** |
| gauche | `muraille-angle-no` / `-so` | **70 px plus à gauche** que le pan v |
| droite | `muraille-angle-ne` / `-se` | **92 px plus à gauche** |

Dans l'éditeur, les **flèches** décalent de 1 px (8 px avec Maj), outil
**Sélection** ou **Régler**. `outils/muraille-controle.webp` est le cadre
remonté à partir des pièces écrites : c'est la référence à regarder pour voir
à quoi doit ressembler un assemblage juste.

⚠ **Les pièces se CHEVAUCHENT d'une dizaine de pixels** quand on les pose. Les
dessins s'amincissent sur leurs tout derniers pixels (le générateur arrondit
ses bords) : collées bord à bord, elles laissent un fil de jour.

⚠ **Toutes portent `sansPassage: true`.** Sans ça, le calcul automatique des
collisions leur creuse la bande praticable qu'on laisse derrière un bâtiment
pour pouvoir en faire le tour — et on marcherait DANS le mur, deux rangées
au-dessus de son socle. Une muraille est le seul décor qui doive bloquer sur
toute sa hauteur : c'est sa seule raison d'être. (Défaut présent depuis le
premier kit, invisible parce qu'aucun quartier n'en posait encore.)

⚠ **La pierre de ce kit est MAUVE, celle des portes de quartier est GRISE.**
Les deux ne se fondent pas l'une dans l'autre : une porte posée au milieu d'un
pan de muraille se voit comme une pièce rapportée. Soit on l'assume (une porte
d'un autre âge, en pierre plus noble), soit il faudra redemander l'une des deux
dans la teinte de l'autre. **Toujours pas tranché** — le nouveau dessin est
mauve lui aussi.

## Les VARIANTES PEINTES de l'éditeur (18/12/2026)

L'éditeur de carte sait **peindre sur un bâtiment** (outil pinceau, mode
Peinture). Depuis le 18/12, un coup de pinceau ne modifie plus le modèle : il
demande un nom et crée une **variante**, une copie unique rangée dans la palette
sous « Mes variantes ».

⚠ **Une variante n'est PAS un bâtiment du jeu.** Elle vit dans le navigateur
(`localStorage`), et le jeu ne lit que les `.png` de ce dossier plus les entrées
de `jeu/data/batiments.js`. Une carte exportée sort donc sous le nom du
**modèle** — elle se joue, simplement sans la peinture.

Pour qu'une variante devienne un vrai décor, quatre gestes (le panneau
d'intégration de l'éditeur les rappelle, avec la liste des variantes posées) :

1. la sélectionner, onglet **Peinture** → **Télécharger .png**. Le fichier
   contient le dessin ENTIER, peinture fondue dedans, à la taille d'origine —
   pas la peinture seule ;
2. le ranger ici, dans `images/batiments/` ;
3. ajouter son entrée dans `jeu/data/batiments.js` : copier celle du modèle,
   changer `id` et `image`. Le reste (couches, `sansCollision`, échelle…) se
   garde tel quel — c'est le même dessin ;
4. remettre le vrai `id` sur les lignes marquées `// ⚠ variante « … »` dans le
   bloc collé dans `jeu/data/zones.js`.

Et, comme pour tout bâtiment ajouté, relancer
`python3.13 outils/calculer_collisions.py` pour lui donner son contour.
