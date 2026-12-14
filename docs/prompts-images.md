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

```
Pixel-art building asset for a top-down RPG, to be cut out and placed on a game map.

SUBJECT: <a dwarven stone forge with a chimney and a glowing furnace door>

CAMERA — this is the most important rule:
- Fixed three-quarter top-down view, about 50 degrees above the horizon.
- ORTHOGRAPHIC projection: no vanishing point, no perspective convergence.
  Vertical edges stay perfectly vertical and parallel. The roof is seen from
  the same angle as the walls.
- We look at the building from the SOUTH: its front facade faces the viewer
  (towards the bottom of the image), and we also see part of the roof.

SCALE — the building must be built around a 32-pixel grid:
- The door is 48 pixels wide and 64 pixels tall. Everything else follows.
- A human-sized character in this game is 60 pixels tall, slightly taller than
  the door is wide. Windows, steps and railings must match that.
- Total size of the building: about <128> pixels wide at its base.

FRAMING:
- ONE building only, centred, nothing else in the image.
- Its base — where the walls meet the ground — must touch the BOTTOM EDGE of
  the image exactly. Nothing is drawn below it.
- Fully TRANSPARENT background (PNG with alpha). No ground, no cobblestones,
  no grass, no dirt, no cast shadow on the ground, no scenery, no border,
  no frame, no text, no watermark.

STYLE:
- Pixel art with HARD square pixels: no anti-aliasing, no blur, no soft
  gradients, no airbrush. Think 16-bit era, readable at 100% zoom.
- The artwork must read as a true 128 x 160 pixel grid, scaled up 8x with sharp
  square pixels.
- Limited palette, around 24 colours.
- Dwarven architecture: dark grey cut stone, heavy lintels, iron brackets,
  deep red tiled roofs, warm orange lamplight glowing from the windows.
- Light comes from the UPPER LEFT. Shadows fall to the lower right.

OUTPUT: square image, 1024 x 1024.
```

**Ce qu'il faut changer d'une image à l'autre** : la ligne `SUBJECT`, et les
deux tailles (`about <128> pixels wide`, `128 x 160 pixel grid`). Tout le reste
ne bouge jamais — c'est ce qui garantit que les bâtiments iront ensemble.

**Pour enchaîner plusieurs bâtiments** : reste dans la MÊME conversation ChatGPT
et demande « same style, same camera angle and same palette as the previous
image » en plus du prompt. Le style dérive beaucoup moins.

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

---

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
