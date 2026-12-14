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

⚠ **Le bloc CAMERA est calé sur la FORGE du 14/12**, le premier bâtiment
réussi. Ne le change pas : c'est lui qui garantit que tous les bâtiments de la
ville seront vus du même œil. Si un jour tu veux changer d'angle, il faudra
tout refaire.

```
Pixel-art building asset for a top-down RPG, to be cut out and placed on a game map.

SUBJECT: <a dwarven stone forge with a chimney and a glowing furnace door>

CAMERA — do not change this, every building in the game must match it:
- Straight-on FRONT ELEVATION, eye level, like a building seen from the street.
- The facade faces the viewer squarely. We see the gable end of the roof above
  it, and the roof slopes away left and right from a central ridge.
- ORTHOGRAPHIC: no vanishing point, no perspective convergence. Vertical edges
  stay perfectly vertical and parallel, horizontal ones perfectly horizontal.
- No ground plane, no floor seen from above, no isometric tilt.

SCALE — one single rule, and everything else follows:
- THE DOORWAY IS AS WIDE AS THE HERO IS TALL, and clearly taller than him.
  Imagine a stocky dwarf standing in the doorway: his head must stay well below
  the arch, and his shoulders must not touch the sides.
- The whole building is about <5> doorways wide.
- Windows, steps and railings all follow that same yardstick.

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

**Ce qu'il faut changer d'une image à l'autre** : la ligne `SUBJECT`, et le
nombre de portes de large (`about <5> doorways wide`) — 3 pour une échoppe,
5 pour une forge, 8 pour une halle. **Tout le reste ne bouge jamais.**

**Pour enchaîner plusieurs bâtiments** : reste dans la MÊME conversation
ChatGPT et ajoute « same style, same camera angle and same palette as the
forge » au prompt. Le style dérive beaucoup moins.

**Quelques SUBJECT pour la ville** (il manque surtout ça) :

- `a dwarven stone merchant shop with an awning and crates of goods outside`
- `a dwarven stone tavern with a hanging sign and lit windows`
- `a dwarven stone bank with a heavy vault door and columns`
- `a dwarven stone guild hall with a balcony and banners`
- `a small poor dwarven house of rough stone with a patched wooden roof`
- `a dwarven stone warehouse with wide double doors and a loading platform`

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
3. **Le sol est dessiné avec.** Un bout de pavé ou une ombre portée collés sous
   le bâtiment feront une tache rectangulaire sur la rue. L'ombre, c'est le jeu
   qui la dessine.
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

## 6. Ce que j'en fais ensuite

Tu m'envoies le PNG (en **.zip** si tu en as plusieurs — les images collées
directement dans la conversation ne me parviennent pas toujours). Je m'occupe
de : réduire au bon facteur entier, découper le fond, trouver la ligne de base
du bâtiment, le poser dans la ville, et le déclarer dans le tri par profondeur
pour que le héros passe derrière.
