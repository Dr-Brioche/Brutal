# Prompts pour fabriquer les images de Brütàl

> Mémo pour Brioche. Chaque section donne un prompt à **copier-coller tel quel**
> dans ChatGPT, en remplaçant seulement ce qui est entre `<crochets>`.
> Les prompts sont en anglais : les générateurs d'images y sont nettement
> meilleurs, même quand on leur parle français à côté.

---

## Les chiffres du jeu (à ne jamais perdre de vue)

| | valeur | pourquoi ça compte |
|---|---|---|
| une case | **32 px** | tout le jeu est accroché à cette grille |
| le nain | **~60 px de haut**, soit **2 cases** | c'est lui l'étalon : tout se mesure par rapport à lui |
| une porte | **48 px de large × 64 de haut** (1,5 × 2 cases) | si le nain ne passe pas la porte, l'image est ratée |
| une maison simple | **4 cases de large × 3 de profondeur** | soit 128 px de large au sol |

**L'erreur n°1**, celle de la carte que tu avais faite : elle est dessinée comme
une *carte*, pas comme un *lieu où l'on marche*. Les portes y faisaient 40 px
dans une image de 5000 — le nain aurait été deux fois plus grand qu'elles.
Avant de lancer une génération, pose-toi la question : **est-ce que mon nain de
deux cases passerait là-dedans ?**

---

## 1. Un BÂTIMENT découpé (le plus utile)

C'est ce qu'il me faut pour que le héros passe derrière. Un bâtiment par image,
seul, fond transparent.

⚠ **Le bloc CAMERA est calé sur la MAISON DE COMMERCE (2ᵉ version) et le
COMPTOIR À TOUR**, les deux meilleurs du 14/12 : façade de face, mais toit vu
légèrement d'en haut, ce qui donne du relief sans casser l'alignement. Ne le
change plus — c'est lui qui garantit que toute la ville sera vue du même œil.

*(La toute première forge est en façade STRICTE, sans toit vu d'en haut : c'est
la plus plate des quatre. Elle passe encore, mais si un jour il faut en
refaire une, c'est elle.)*

```
Pixel-art building asset for a top-down RPG, to be cut out and placed on a game map.

SUBJECT: <a dwarven stone forge with a chimney and a glowing furnace door>

CAMERA — do not change this, every building in the game must match it:
- The facade faces the viewer squarely, as if seen from the street — but the
  camera is slightly ABOVE, so the roof is seen a little from above: we read
  its slope and its tiles as a surface, not just as an edge.
- Same camera for every building, always. Never tilt it further than that:
  no isometric view, no side wall of the building visible.
- ORTHOGRAPHIC: no vanishing point, no perspective convergence. Vertical edges
  stay perfectly vertical and parallel, horizontal ones perfectly horizontal.
- No ground plane, no floor seen from above, no isometric tilt.

SHAPE — give this building its own silhouette:
<a wide two-storey hall whose upper floor juts out over the street, carried by
carved stone corbels; a low arcade of three arches runs along the ground floor>

SCALE — one single rule, and everything else follows:
- THE DOORWAY IS AS WIDE AS THE HERO IS TALL, and clearly taller than him.
  Imagine a stocky dwarf standing in the doorway: his head must stay well below
  the arch, and his shoulders must not touch the sides.
- The whole building is about <5> doorways wide.
- Windows, steps and railings all follow that same yardstick.

PROPORTIONS — check these before drawing, they drift easily:
- The ROOF takes AT MOST ONE THIRD of the total height of the building.
- From the ground up to the eaves, the walls are exactly <2> storeys, and each
  storey is about twice the height of the doorway.
- The doorway must stay BIG: a stranger looking at the picture should be able
  to tell the building's size just by looking at its door.

FRAMING:
- ONE building only, centred, nothing else in the image.
- The WHOLE building must fit inside the frame, with an empty margin on all
  four sides. Nothing may be cut off by the edges — the bottom of the door and
  the line where the walls meet the ground must both be clearly visible,
  with empty space below them.
- Fully TRANSPARENT background (PNG with alpha). No ground, no cobblestones,
  no grass, no dirt, no cast shadow on the ground, no scenery, no border,
  no frame, no text, no watermark.

STYLE — match the dwarven forge already made:
- Chunky pixel art, hard square pixels, crisp outlines. No blur, no airbrush,
  no soft gradients, no fine sub-pixel detail. 16-bit era look.
- Dark grey cut stone with heavy lintels and iron brackets, deep red tiled
  roof, gold-coloured ornaments, knotwork carvings, warm orange lamplight
  glowing out of the windows.
- Light comes from the UPPER LEFT. Shadows fall to the lower right.

OUTPUT: square image, 1024 x 1024.
```

**Ce qu'il faut changer d'une image à l'autre** : la ligne `SUBJECT`, le bloc
`SHAPE`, le nombre d'étages dans `PROPORTIONS`, et le nombre de portes de large (`about <5> doorways wide`) — 3 pour
une échoppe, 5 pour une forge, 8 pour une halle. **Tout le reste ne bouge
jamais.**

⚠ **Sans le bloc SHAPE, le générateur refait toujours la même boîte à pignon.**
C'est la seule chose qui fait varier la silhouette. Et c'est la silhouette qui
fait qu'une ville a l'air d'une ville : vue de loin, on ne distingue pas les
détails d'une façade, on ne voit que des formes. Trois maisons de la même forme
avec des enseignes différentes, ça reste trois fois la même maison.

**Pour enchaîner plusieurs bâtiments** : reste dans la MÊME conversation
ChatGPT et ajoute « same style, same camera angle and same palette as the
forge » au prompt. Le style dérive beaucoup moins.

### Huit maisons de COMMERCE, huit silhouettes

*(Les huit sont faites — 14/12. Elles sont dans `images/batiments/`. Ce qui
manque maintenant à la ville n'est plus du commerce : une taverne, deux ou
trois maisons d'habitation à répéter, un poste de garde, un temple, et la
forge à cour.)*

Le quartier marchand en a besoin de plusieurs, et c'est là que la variété se
voit le plus. Chaque ligne donne le `SUBJECT` puis le `SHAPE` à coller.

**1. La halle à encorbellement** — *5 portes*
`SUBJECT: a dwarven stone trading house, its arcade filled with barrels, bolts of cloth and scales`
`SHAPE: a wide two-storey hall whose upper floor juts out over the street, carried by carved stone corbels; a low arcade of three arches runs along the ground floor`

**2. L'échoppe étroite à pignon en escalier** — *2 portes*
`SUBJECT: a narrow dwarven spice and ore trader, sacks and small crates by the door`
`SHAPE: a tall narrow house, much higher than it is wide, crowned by a corbelled step-gable that climbs in five stone steps to a finial`

**3. Le comptoir à tour d'angle** — *6 portes*
`SUBJECT: a dwarven merchant counting house with barred windows and a strongbox visible inside`
`SHAPE: a low wide block with a round stone tower rising at its right corner, one storey taller than the rest, capped by a conical tiled roof`

**4. Le marché couvert** — *8 portes*
`SUBJECT: a dwarven covered market, open stalls under the roof, hanging lanterns and goods`
`SHAPE: a very wide, low open hall: no front wall, just a row of six squat stone pillars carrying a long flat roof with a shallow parapet`

**5. La maison à auvent et estrade** — *4 portes*
`SUBJECT: a dwarven cloth and leather merchant, rolls of fabric stacked outside`
`SHAPE: a square house fronted by a broad wooden awning on two posts, and a raised stone platform with three steps running the full width of the facade`

**6. L'entrepôt à poulie** — *6 portes*
`SUBJECT: a dwarven goods warehouse, crates and iron-bound chests stacked by the doors`
`SHAPE: a tall rectangular block with no gable at all: a flat crenellated roofline, a loading hatch high up in the wall, and a wooden hoist beam with a pulley jutting out over the street`

**7. La maison basse à toit en croupe** — *4 portes*
`SUBJECT: a modest dwarven general store, a hanging sign shaped like a coin`
`SHAPE: a squat one-storey house, wider than tall, with a hipped roof sloping down on all four sides instead of a gable; a single squat chimney on the left`

**8. La guilde à double corps** — *7 portes*
`SUBJECT: a dwarven merchants guild hall, banners of the trade hanging between the windows`
`SHAPE: two unequal bodies joined side by side — a tall three-storey wing on the left with a steep roof, and a lower two-storey wing on the right with a balcony; the join between them is clearly visible`

---

### Les bâtiments qu'il reste à faire

Pas des bâtiments « en général » : ceux que le jeu réclame. La ville a déjà ses
PNJ, et chacun travaille quelque part — le maître d'arène n'a pas d'arène, le
banquier pas de banque, le moine pas de temple. C'est ça qui manque.

**A. LA PORTE DE L'ARÈNE** — *10 portes* — pour le maître d'arène

⚠ **Ne PAS dessiner l'arène elle-même.** Une arène est ronde : en élévation
stricte — la règle du projet — on ne peut pas montrer sa rondeur sans point de
fuite, et avec un point de fuite elle jure avec tous les autres bâtiments. Le
premier essai (14/12) était correct mais faisait 26 cases de large pour un
bâtiment où l'on n'entre jamais vraiment.

La bonne idée est de n'en montrer que **l'entrée** : un portail monumental
taillé dans la roche, collé contre le bord de la carte, qui descend vers une
arène **enterrée**. On s'en approche, on entre, l'écran change. Il a son prompt
à lui, sans toit ni bâtiment :

```
Pixel-art monumental gateway carved into rock, for a top-down RPG,
to be cut out and placed against the edge of a game map.

SUBJECT: the entrance to a dwarven fighting arena dug UNDER the mountain.
A huge arched portal cut into the rock face. Through the arch, a broad
stairway descends into darkness, lit by torches that get smaller and dimmer
as they go down. Carved into the stone above the arch: crossed hammers and a
row of helmeted dwarf faces. Weapon racks, a notice board of challengers, a
pair of burning braziers and some barrels stand on the landing in front.

THIS IS NOT A BUILDING — IT IS A WALL:
- No roof, no tiles, no chimney, no building behind it. Nothing sticks up
  above the top edge: the stone simply continues upward and is cut off square
  by the top of the image, as if the mountain went on.
- The whole thing is a flat upright face of rock and cut stone. The ONLY depth
  in the picture is inside the arch, where the stairway goes down.
- Flat straight top edge and flat straight sides, so it can be butted against
  a wall.

LAYOUT:
- The arch is in the middle, about THREE doorways wide and four tall, its
  opening pitch black at the bottom of the steps.
- A massive carved stone surround frames it: square jambs, a heavy lintel,
  and a pair of tall dwarf statues standing in niches on either side.
- At the bottom, in front of the arch, a PAVED LANDING a couple of steps
  below the gate — the flat ground the hero stands on. It runs the full
  width and its bottom edge is straight.

CAMERA — do not change this, every building in the game must match it:
- Straight-on elevation, the rock face square to the viewer, camera very
  slightly above. ORTHOGRAPHIC: no vanishing point, no perspective
  convergence, no isometric tilt. Vertical edges stay vertical and parallel.
- The ONLY converging lines in the whole picture are the steps and walls
  inside the arch, which narrow as they descend.

SCALE:
- The ARCH is three doorways wide — a doorway being as wide as the hero is
  tall. The statues are three heroes tall. The braziers reach his chest.
- The whole gateway is about 10 doorways wide.

FRAMING:
- Nothing but the gateway and its landing, centred, with an empty margin on
  the LEFT, RIGHT and BOTTOM. Nothing cut off by those three edges.
- The TOP edge is the exception: there the stone is cut off square on purpose.
- Fully TRANSPARENT background outside the rock face. No sky, no street, no
  cast shadow on the ground outside, no scenery, no border, no text.

STYLE — match the dwarven buildings already made:
- Chunky pixel art, hard square pixels, crisp outlines. No blur, no airbrush,
  no soft gradients. 16-bit era look.
- Dark grey cut stone against rough brown rock, heavy lintels, gold-coloured
  ornaments, knotwork carvings, red banners, warm orange torchlight.
- Light comes from the UPPER LEFT. Shadows fall to the lower right.

OUTPUT: square image, 1024 x 1024.
```

**Le même patron resservira** pour toute entrée qui mène ailleurs : l'entrée de
la mine, la descente vers les souterrains, la crypte du temple.

✔ **Prompt validé le 14/12.** Le dessin obtenu est en jeu
(`images/batiments/porte-arene.png`, 13,35 × 12,25 cases). Deux remarques pour
les prochains portails de cette famille :

- le générateur a ajouté de lui-même un **muret bas avec un escalier central**
  devant le parvis. C'est une bonne surprise : ça donne la **deuxième couche**
  (on entre par l'escalier, et quand on longe le muret il nous cache les
  jambes). À redemander explicitement pour la citadelle ;
- il a bien respecté « pas de toit » : la roche est coupée net en haut, donc la
  porte se colle au bord de la carte sans rien qui dépasse.

---

**A bis. LA PORTE DE LA CITADELLE ROYALE** — *12 portes*

Même famille que la porte de l'arène — une façade plaquée contre un mur, pas un
bâtiment — mais **construite à l'exact opposé**, et c'est voulu : on doit
reconnaître laquelle est laquelle d'un seul coup d'œil, de loin.

| | arène | citadelle |
|---|---|---|
| on va | **en bas**, dans le noir | **en haut**, vers la lumière |
| la porte est | **ouverte** (un tunnel) | **fermée** (deux battants) |
| on y voit | un escalier qui s'enfonce | rien, c'est clos |
| la matière | roche brute taillée | pierre d'appareil, or, bronze |
| l'impression | on descend se battre | on demande audience |

```
Pixel-art monumental royal gateway, for a top-down RPG,
to be cut out and placed against the edge of a game map.

SUBJECT: the sealed gate of the royal dwarven citadel. A broad flight of
stone steps rises to a pair of huge CLOSED double doors of dark wood bound in
bronze, studded and barred. Above them, a raised portcullis of black iron and
a carved crown held by two griffins. On either side of the steps, colossal
seated statues of crowned dwarven kings, their hands resting on hammers.
Gold-threaded banners, lit braziers on pedestals, and a small guard niche cut
into the stone on each side.

THIS IS NOT A BUILDING — IT IS A WALL:
- No roof, no tiles, no chimney, no building behind it. Nothing sticks up
  above the top edge: the masonry simply continues upward and is cut off
  square by the top of the image, as if the fortress went on.
- The whole thing is a flat upright face of dressed stone. There is NO depth
  anywhere: the doors are shut, nothing is seen through them.
- Flat straight top edge and flat straight sides, so it can be butted against
  a wall.

LAYOUT:
- The doors are in the middle, about THREE doorways wide and five tall,
  CLOSED, with a heavy central seam, iron bands and two great ring handles.
- A deep carved surround frames them: fluted jambs, a massive lintel, the
  portcullis slot above.
- A flight of wide steps runs the full width, rising from the bottom of the
  image up to the doors. It is the only thing between the viewer and the gate.
- The two king statues sit on plinths at the top of the steps, flanking the
  doors, dwarfing anyone standing there.

CAMERA — do not change this, every building in the game must match it:
- Straight-on elevation, the wall square to the viewer, camera very slightly
  above. ORTHOGRAPHIC: no vanishing point, no perspective convergence, no
  isometric tilt. Vertical edges stay vertical and parallel.
- The steps are seen slightly from above, each tread a flat horizontal band.

SCALE:
- A doorway is as wide as the hero is tall. The closed doors are THREE
  doorways wide. The seated kings are four heroes tall. The braziers reach
  his chest. There are about eight steps.
- The whole gateway is about 12 doorways wide.

FRAMING:
- Nothing but the gateway and its steps, centred, with an empty margin on the
  LEFT, RIGHT and BOTTOM. Nothing cut off by those three edges.
- The TOP edge is the exception: there the masonry is cut off square.
- Fully TRANSPARENT background outside the stone face. No sky, no street, no
  cast shadow on the ground outside, no scenery, no border, no text.

STYLE — match the dwarven buildings already made, but RICHER:
- Chunky pixel art, hard square pixels, crisp outlines. No blur, no airbrush,
  no soft gradients. 16-bit era look.
- Pale dressed stone instead of rough rock, deep red and gold banners, bronze
  and gold fittings, knotwork carvings everywhere, warm torchlight.
- Light comes from the UPPER LEFT. Shadows fall to the lower right.

OUTPUT: square image, 1024 x 1024.
```

✔ **Prompt validé le 14/12.** Le dessin est en jeu
(`images/batiments/porte-royale.png`, 13 × 12,45 cases). Le contraste avec
l'arène fonctionne : l'une s'enfonce dans le noir, l'autre est close et dorée.

Et il a donné **un étalon bien meilleur que la porte** : les deux petits
**gardes dans leurs niches**. Un personnage dessiné, c'est la mesure directe —
pas besoin de passer par un objet. Continue d'en mettre un ou deux au pied des
gros bâtiments, c'est ce qui me cale le plus vite et le plus sûrement.

---

**A ter. LA PORTE DE QUARTIER** — *4 portes* — le passage d'un quartier à l'autre

Celle-là n'est pas monumentale : c'est une **petite porte de rue**, et il en
faudra plusieurs. La ville est découpée en quartiers ; on s'approche d'une de
ces portes, l'écran fond au noir, on arrive dans le quartier d'à côté. Le jeu
sait déjà faire ça (c'est le mécanisme qui mène aux souterrains) — il ne manque
que le dessin.

Trois choses comptent, et c'est tout :

1. **On doit voir qu'on PASSE À TRAVERS.** Un porche, pas une façade : sous
   l'arche, le tunnel est sombre, et tout au fond on devine un bout de rue
   éclairée. C'est ce qui fait qu'on a envie d'y aller.
2. **Elle doit s'encastrer dans un mur.** Un bout de muraille de chaque côté,
   coupé net au bord de l'image, pour que je puisse la poser au milieu d'une
   rangée de murs sans raccord visible.
3. **Petite.** L'ouverture fait deux nains de large ; l'ensemble en fait
   quatre. Si elle sort grande comme la porte de l'arène, elle ne rentrera dans
   aucune rue.

```
Pixel-art city gate, for a top-down RPG,
to be cut out and set into a wall on a game map.

SUBJECT: a small stone gateway through the wall between two districts of a
dwarven city. A single round arch cut through a thick wall, wide enough for
two people. The passage under the arch is a short dark TUNNEL, and at the far
end of it a sliver of lit street is visible — you can see straight through to
the other side. An iron lantern hangs on a bracket on each side of the arch,
and a small carved stone panel with crossed hammers sits above the keystone.

IT IS A PIECE OF WALL, NOT A BUILDING:
- No roof, no building behind it, nothing sticking up except the low
  battlement along the top of the wall.
- A straight run of plain city wall continues on BOTH sides of the arch and is
  cut off square by the left and right edges of the image, so the piece can be
  butted against more wall.
- The top edge is flat and straight.

LAYOUT:
- The arch is centred, its opening about TWO doorways wide and two and a half
  tall, a doorway being as wide as the hero is tall.
- The whole piece is about FOUR doorways wide and four tall. It is SMALL —
  this is a side street, not a monument.
- At the bottom, in front of the arch, a strip of flat ground a couple of
  pixels deep, so the base line is clear. Nothing cut off by the bottom edge.

CAMERA — do not change this, every building in the game must match it:
- Straight-on elevation, the wall square to the viewer, camera very slightly
  above. ORTHOGRAPHIC: no vanishing point, no perspective convergence, no
  isometric tilt. Vertical edges stay vertical and parallel.
- The ONLY converging lines in the picture are the walls inside the tunnel.

STYLE — match the dwarven buildings already made:
- Chunky pixel art, hard square pixels, crisp outlines. No blur, no airbrush,
  no soft gradients. 16-bit era look.
- Grey dressed stone, gold-coloured corner blocks, knotwork carvings, warm
  lantern light. Light comes from the UPPER LEFT, shadows to the lower right.

FRAMING:
- Fully TRANSPARENT background above and below the wall. No sky, no street
  outside, no cast shadow on the ground, no scenery, no border, no text.

OUTPUT: square image, 1024 x 1024.
```

**Il en faut plusieurs, et il faut les reconnaître.** Le jeu annonce déjà le nom
du quartier en arrivant, donc pas besoin de l'écrire sur la porte — mais c'est
plus agréable si chacune a sa couleur. Refais le même prompt en changeant la
dernière ligne de `STYLE` :

| quartier | à mettre à la place de « crossed hammers » et du gris | 
|✔ **Prompt validé le 14/12**, et les quatre quartiers sont en jeu. Deux
remarques pour la suite :

- le générateur a livré **quatre vues** de chaque porte (face, deux flancs,
  dos). **Seule la face sert de porte** : de côté le passage s'enfonce dans
  l'écran, de dos on voit le toit — aucun joueur ne devinerait qu'on peut y
  entrer. Les trois autres font un très bon décor de muraille, mais ne les
  redemande pas pour une porte : en élévation stricte, toutes les façades
  regardent la caméra, donc la vue de face va sur n'importe quel bord de carte.
- l'**arche est l'étalon** de ce dessin-là, pas la porte d'homme : on la cale à
  80 px de large (2,5 cases), de quoi passer à l'aise — le héros en fait 42.

---|---|
| la Grand-Rue | *a merchant's scales* — pierre claire, bannières rouges |
| le quartier des Forges | *a hammer and anvil* — pierre noircie de suie, cuivre |
| la Haute Ville | *a crown* — pierre blanche, or, bannières bleues |
| les Bas-Fonds | *a cracked tankard* — pierre sale, bois, fer rouillé |

---

**B. LA BANQUE** — *6 portes* — pour le banquier
`SUBJECT: a dwarven bank, an iron-bound vault door behind the entrance, gold scales and a ledger desk`
`SHAPE: a narrow, severe block with no decoration on the ground floor, four heavy stone columns across the front carrying a plain triangular pediment, and a single row of small barred windows very high up`

**C. L'HÔTEL DES VENTES** — *8 portes* — pour le commissaire-priseur et le courtier
`SUBJECT: a dwarven auction house, a rostrum visible through the open doors, lots on display behind a rope`
`SHAPE: a broad hall whose whole front is one enormous arch, twice the height of a door, closed by tall double doors; a railed stone gallery runs above the arch, and a bell hangs under a small open belfry on the ridge`

**D. LE TEMPLE** — *7 portes* — pour le moine
`SUBJECT: a dwarven temple carved from the living rock, braziers burning on either side of the steps`
`SHAPE: a building that looks CARVED rather than built: no visible roof tiles, just a wall of rough rock face with a smooth decorated portal cut into it; a broad flight of steps runs the full width up to the portal, and two standing stone figures flank it`

**E. LA TAVERNE** — *6 portes* — le lieu social qui manque le plus
`SUBJECT: a dwarven tavern, a hanging sign with a foaming tankard, benches and a long table outside, barrels stacked by the door`
`SHAPE: a crooked two-storey house that leans slightly, its upper floor jettied out over the street on wooden posts, with a squat chimney at one end and a dormer window poking out of a sagging roof`

**F. LE POSTE DE GARDE** — *4 portes* — pour les deux gardes de la porte
`SHAPE: a compact square tower of massive stone, taller than it is wide, with a crenellated flat top, arrow slits instead of windows, and a short covered porch over the door`
`SUBJECT: a dwarven guard post, a rack of halberds by the porch and a brazier burning`

**G. LA MASURE** — *3 portes* — pour le clochard, dans la ruelle de planches
`SUBJECT: a poor dwarven hovel, patched and leaning, a washing line and a dented cooking pot outside`
`SHAPE: a small crooked shack of rough unmatched stones, its roof a patchwork of mismatched tiles and wooden boards held down by stones, one shutter hanging loose, no ornament of any kind`

**H, I, J. TROIS MAISONS D'HABITATION** — *4 à 5 portes* — **les plus rentables**

Ce sont elles qui remplissent les quartiers : trois suffisent, on les répète.
Garde-les SOBRES — pas d'enseigne, pas d'étal : ce sont des arrière-plans, et
tout ornement se remarquera à la dixième répétition.

`SUBJECT: a plain dwarven dwelling house, shutters closed, a flower box under a window`
`SHAPE: a simple two-storey house with a steep gable facing the street and a single chimney`

`SUBJECT: a plain dwarven dwelling house, firewood stacked against the wall`
`SHAPE: a low one-storey house, wider than tall, with a lean-to shed attached on its right side under a single-slope roof`

`SUBJECT: a plain dwarven dwelling house, a lantern beside the upper door`
`SHAPE: a two-storey house whose only entrance is at the TOP of an outside stone staircase running up the left side of the facade, the ground floor having just one small barred window`

---

**Les leviers qui changent vraiment une silhouette**, si tu veux en inventer
d'autres : la **forme du toit** (pignon droit, croupe, pignon en escalier, toit
plat à créneaux, coupole, toit en appentis), le **nombre d'étages**, un
**étage en surplomb**, une **tour accolée**, une **arcade** au rez-de-chaussée,
un **escalier extérieur**, une **aile plus basse** collée sur un côté. Une
asymétrie vaut dix détails de façade.

---

## 1 bis. Un bâtiment AVEC SA COUR (la forge)

Un atelier où l'artisan travaille dehors : une cour fermée d'un muret, les
outils du métier posés dedans, et le bâtiment au fond. **C'est le plus beau cas
pour le jeu** — le héros entre vraiment dans la cour, passe entre l'enclume et
l'abreuvoir, et le muret de devant lui arrive à la taille.

Deux contraintes de jeu en plus du prompt habituel, et elles comptent :

- **le milieu de la cour doit rester VIDE** — c'est là que le héros marche ;
  les outils vont sur les côtés et au fond ;
- **le muret de devant doit être une bande horizontale nette, en bas de
  l'image, que rien ne chevauche.** C'est lui que je découpe pour le dessiner
  PAR-DESSUS le héros : sans ça, pas de « derrière le muret ».

```
Pixel-art building asset with its working yard, for a top-down RPG,
to be cut out and placed on a game map.

SUBJECT: a dwarven stone forge with its open working yard, as if the smith
works outside. In the yard: an anvil on a block, a stone grindstone wheel, a
water quenching trough, a rack of hammers and tongs, a pile of coal, an open
barrel, a stack of iron bars. The forge building stands at the back, its
furnace door glowing orange.

LAYOUT — read this as a stage seen from the street:
- FRONT (bottom of the image): a LOW stone wall, knee-high, running straight
  across the full width, with a wide GAP in the middle as the entrance.
  Draw it as a clean horizontal band that nothing overlaps or hides.
- MIDDLE: the yard floor, packed earth and flagstones, seen flat FROM ABOVE.
  Its CENTRE MUST STAY EMPTY — a clear path from the gap in the front wall to
  the forge door. All the tools are pushed to the LEFT and RIGHT sides.
- BACK (top of the image): the forge building itself, seen as a facade with
  its roof slightly from above, chimney smoking.
- Low stone walls close the yard on the left and right too.

CAMERA — do not change this, every building in the game must match it:
- The facade faces the viewer squarely, as if seen from the street — but the
  camera is slightly ABOVE, so the roof is seen a little from above.
- The yard floor is seen flat from above. Nothing isometric, no tilt, no
  vanishing point. Vertical edges stay vertical and parallel.

SCALE:
- THE DOORWAY OF THE FORGE IS AS WIDE AS THE HERO IS TALL.
- The anvil comes up to the hero's waist. The front wall is knee-high — a
  stocky dwarf standing behind it is visible from the waist up.
- The whole thing is about 8 doorways wide and 5 doorways deep.

PROPORTIONS:
- The forge building takes the TOP THIRD of the image, the yard the rest.
- Its roof takes at most one third of the building's own height.

FRAMING:
- Nothing but the forge and its yard, centred, with an empty margin on all
  four sides. Nothing cut off by the edges.
- Fully TRANSPARENT background outside the yard walls. No street, no
  cobblestones around it, no cast shadow on the ground outside, no scenery,
  no border, no frame, no text, no watermark.

STYLE — match the dwarven buildings already made:
- Chunky pixel art, hard square pixels, crisp outlines. No blur, no airbrush,
  no soft gradients. 16-bit era look.
- Dark grey cut stone, heavy lintels, iron brackets, deep red tiled roof,
  gold-coloured ornaments, knotwork carvings, warm orange furnace light.
- Light comes from the UPPER LEFT. Shadows fall to the lower right.

OUTPUT: wide image, 1536 x 1024.
```

**Le même patron marche pour d'autres métiers** — il suffit de changer la
cour : un tanneur et ses cuves, un charpentier et ses rondins, un brasseur et
ses tonneaux, un tailleur de pierre et ses blocs à moitié taillés.

---

## 2. Si le fond transparent ne marche pas

ChatGPT rate souvent la transparence. Dans ce cas, remplace le bloc
« FRAMING » par :

```
- Flat uniform MAGENTA background, pure #FF00FF, perfectly even, no texture,
  no gradient, no shadow on it. The magenta must not appear anywhere in the
  building itself.
```

Je découpe le magenta à l'import, c'est propre et net.

---

## 3. Un SOL raccordable (texture de mine, de terre, de pavé)

```
Seamless tileable pixel-art texture for a top-down RPG floor.

SUBJECT: <damp dark cavern rock with faint mineral veins>

- Perfectly SEAMLESS and TILEABLE: the left edge continues into the right edge,
  the top edge into the bottom edge, with no visible seam.
- Flat top-down view, straight from above. No perspective, no 3D relief,
  no drop shadows, no lighting direction — it must look the same whichever
  way it is tiled.
- Pixel art, hard square pixels, no anti-aliasing, no blur.
- The artwork must read as a true 128 x 128 pixel grid, scaled up 8x.
- Limited palette, around 16 colours, low contrast: this is a background that
  characters walk on, it must never fight with them for attention.
- No focal point, no large distinctive shape, no text, no border. Any detail
  big enough to be recognised will be spotted repeating every few steps.

OUTPUT: square image, 1024 x 1024.
```

C'est exactement le format que j'ai branché pour le sol des mines.

---

## 4. Les trois raisons pour lesquelles je refuserai une image

1. **La perspective fuit.** Si les murs convergent vers un point de fuite, deux
   bâtiments côte à côte ne pourront jamais s'accorder. Il faut le même angle
   partout, sans fuite.
2. **Les pixels sont mous.** Dégradés doux, bords flous, détails plus fins que
   le pixel : à la réduction tout devient de la bouillie grise. Il faut des
   carrés francs.
3. **Une OMBRE PORTÉE dessinée sous le bâtiment.** Elle fera une tache sombre
   sur la rue, toujours du même côté, même quand le bâtiment sera entouré
   d'autres choses. L'ombre, c'est le jeu qui la dessine.
   *(Le sol pavé, lui, ne me gêne plus : voir ci-dessous.)*
4. **Le bâtiment touche le bord de l'image.** Il me faut sa ligne de base —
   l'endroit où les murs rencontrent le sol — pour savoir à quelle profondeur
   le poser. Si le bas est coupé, le bâtiment aura l'air enfoncé dans la rue.
   *(C'est MA faute sur la première version de ce mémo : je demandais « base
   must touch the bottom edge », et le générateur a coupé la porte. Corrigé.)*

---

## 4 bis. Ce qui n'est PAS un problème

- **Une vue de face plutôt qu'une vue 3/4.** Le premier essai du 14/12 est une
  élévation de face (on voit la façade et le pignon, pas le toit vu d'en haut).
  Posé sur les pavés, ça marche très bien — c'est la convention de beaucoup de
  jeux vus de dessus. **Ce qui compte, c'est que TOUS les bâtiments soient vus
  pareil.** Choisis une fois, puis ne change plus.
- **Une perspective qui paraît « trop de face » À 100 % DE ZOOM.** L'arène du
  14/12 semblait plate quand on la regardait en grand ; réduite à sa taille de
  jeu, sa courbe se lit très bien et on voit un amphithéâtre. C'est exactement
  pourquoi le test à 12 % existe (§5) : **on ne juge pas un asset à la taille
  où on le dessine.**
- **Un bout de rue pavée dessiné sous le bâtiment.** La banque du 14/12 en a
  une bande sur toute sa largeur, alors que le prompt dit « no street ». Ce
  n'est plus un refus : l'importeur a maintenant `--sol=<y>`, je coupe la bande
  et la ligne de base retombe pile où les murs touchent le sol. **Mais** garde
  la consigne dans le prompt — plus il y a de sol dessiné, plus le risque est
  grand qu'il mange le bas des murs et que je ne puisse plus couper proprement.
- **Le dessin n'est pas sur une vraie grille de pixels.** ChatGPT sort des
  bords adoucis et 90 000 couleurs là où on en demandait 24. Comme l'image fait
  dix fois la taille d'arrivée, la réduction écrase tout ça proprement : le
  résultat est net. Inutile de se battre avec lui là-dessus.

## 5. Le test avant de me l'envoyer

Ouvre l'image, réduis-la à **12 %** (c'est à peu près sa taille en jeu) et
regarde-la :

- est-ce qu'on reconnaît encore ce que c'est ?
- est-ce que la porte fait bien la moitié de la hauteur d'un nain ?
- est-ce qu'on distingue le bâtiment du fond sombre de la ville ?

Si les trois répondent oui, c'est bon. Sinon ça ne sert à rien de l'intégrer :
le défaut ne se verra qu'une fois en jeu, et on aura perdu l'aller-retour.

---

## 5 bis. La porte est l'étalon — garde-la identique

Je ne devine pas la taille d'un bâtiment : je **mesure sa porte** dans l'image
et je réduis tout pour que cette porte fasse la même largeur en jeu. C'est ce
qui garantit que deux bâtiments posés côte à côte sont à la même échelle, même
s'ils sont sortis de deux générations différentes.

**Et quand la porte ment ?** Deux cas où l'étalon ne vaut rien : quand il n'y a
pas de porte du tout (marché ouvert, halle, pont), et quand la porte n'est PAS
une porte d'homme — l'entrepôt a une double porte de chargement, large comme
quatre portes normales. Calé dessus, il devenait plus petit que la forge.

Dans ces deux cas je me rabats sur les **tonneaux et les caisses**. Tous tes bâtiments en ont au
pied, c'est devenu un étalon de secours très fiable — un tonneau fait la même
taille partout. Continue d'en mettre.

Pour que ça marche, **dessine toujours la même porte** : même arc, mêmes
proportions, même encadrement de pierre. Les deux premiers bâtiments (forge et
maison de commerce) l'ont, et ils s'accordent parfaitement. Le jour où un
bâtiment arrive avec une porte deux fois plus large « parce que c'est une
halle », c'est tout l'immeuble qui rapetissera pour compenser.

⚠ **Ce qui, en revanche, casse tout : une porte dessinée trop petite.** La 2ᵉ
échoppe (14/12) a une porte qui ne fait qu'un DIXIÈME de sa hauteur, là où les
autres sont à un sixième — et son toit mange 45 % du dessin. Mise à l'échelle
par sa porte, elle devient une tour de 16 cases qui écrase toute la rue. D'où
le bloc `PROPORTIONS` du prompt : le toit prend au plus un tiers de la hauteur,
et un étage vaut deux portes. Le drapier, généré avec ce bloc, est tombé pile
(5,7 portes de large pour 5,6 de haut) — la consigne marche.

Corollaire rassurant : **le nombre de portes de large n'a pas besoin d'être
respecté au pixel près.** L'échoppe « 2 portes » est sortie à 3,3 — aucune
importance, puisque c'est la porte qui fixe l'échelle, pas la largeur. La
consigne sert seulement à orienter la forme (étroite / large).

Relevé des deux premiers, pour mémoire :

| bâtiment | porte | largeur | en jeu (porte de 52 px) |
|---|---|---|---|
| forge | 265 px | 4,3 portes | 222 px = 7 cases |
| maison de commerce (2ᵉ version) | 169 px | 7,2 portes | 373 × 346 px = 12 × 11 cases |
| échoppe à pignon en escalier | 197 px | 3,3 portes | 170 × 311 px = 5 × 10 cases |
| comptoir à tour d'angle | 156 px | 7,6 portes | 397 × 392 px = 12 × 12 cases |
| échoppe à auvent (2ᵉ version) | 118 px | 5,6 portes | 291 × 529 px = 9 × **16,5** cases ⚠ |
| marché couvert | *pas de porte* | — | 512 × 205 px = 16 × 6,5 cases |
| drapier à auvent et estrade | 214 px | 5,7 portes | 294 × 291 px = 9 × 9 cases ✔ |
| entrepôt à poulie | 305 px ⚠ | 4,0 portes | **10 × 9,6 cases** (calé sur les tonneaux, pas sur la porte) |
| magasin général à toit en croupe | 266 px | 6,1 portes | 317 × 160 px = 9,9 × 5 cases ✔ |
| guilde à double corps | 149 px | 10,1 portes | 525 × 349 px = 16,4 × 10,9 cases |
| forge à cour fermée | 156 px | 9,8 portes | 509 × 323 px = 15,9 × 10,1 cases |
| porte de l'arène | *portail* | — | 427 × 392 px = 13,35 × 12,25 cases (calé sur les tonneaux, 67 px) |
| porte de la citadelle royale | *portail* | — | 416 × 398 px = 13 × 12,45 cases (calé sur **ses gardes**) |
| banque à colonnes et fronton | *double porte* | — | 506 × 246 px = 15,8 × 7,7 cases (calé sur son tonneau) |
| hôtel des ventes à estrade | *double porte* | — | 400 × 438 px = 12,5 × 13,7 cases (calé sur son tonneau) |
| temple creusé dans la roche | 240 px (double) | — | 629 × 438 px = 19,65 × 13,7 cases |
| taverne à terrasse | 140 px | — | 560 × 367 px = 17,5 × 11,47 cases |

## 5 ter. ⚠ Ces bâtiments sont GRANDS

Mis bout à bout, les **neuf** premiers font **100 cases de large**. L'intérieur de
la ville en fait 42. Autrement dit : quatre bâtiments et la ville est pleine.

Ce n'est pas un défaut des dessins — ils sont à la bonne échelle par rapport au
nain. C'est la **ville** qui a été tracée pour des îlots de 2×2 cases. Il faudra
trancher avant d'en intégrer beaucoup : agrandir la ville, la découper en
quartiers reliés par des portes, ou poser les bâtiments plus petits. Tant que
ce n'est pas décidé, inutile d'en générer trente.

## 6. Ce que j'en fais ensuite

Tu m'envoies le PNG (en **.zip** si tu en as plusieurs — les images collées
directement dans la conversation ne me parviennent pas toujours). Je m'occupe
de : réduire au bon facteur entier, découper le fond, trouver la ligne de base
du bâtiment, le poser dans la ville, et le déclarer dans le tri par profondeur
pour que le héros passe derrière.
