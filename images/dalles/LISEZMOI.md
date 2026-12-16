# Les DALLES ORNÉES

Des dalles de sol gravées — entrelacs, rosaces, blasons au marteau — qu'on pose
**à l'unité** dans l'éditeur de carte (famille « Dalles ornées »), pour marquer
un seuil, le centre d'une place, le sol d'une guilde.

Ce ne sont **pas** des tuiles de sol : un sol se peint au pinceau sur de grandes
surfaces, une dalle ornée se place une par une, là où elle veut dire quelque
chose. Elles vivent donc dans le catalogue des décors (`jeu/data/batiments.js`),
avec deux réglages qui les distinguent d'un bâtiment :

- `coucheDefaut: -2` — elles sont **plates**, donc toujours derrière le héros.
  Sans ça, marcher sur une dalle ferait passer le dessin par-dessus ses pieds
  (sa ligne de base est au bas de sa case, comme pour un bâtiment).
- `sansCollision: true` — elles **n'arrêtent personne**, et le contour de
  collision n'est pas calculé pour elles. Une dalle est pleine : son contour
  automatique en aurait fait un bloc de pierre, et on aurait muré la place en
  la décorant. L'empreinte automatique de l'éditeur les saute aussi.

## Les refaire

La planche d'origine est dans `sources/planche-dalles-ornees.png` : un carré de
4×4 dalles. Le découpage se refait avec le même calcul que le jour de l'import
(`image.width / 4` par case, réduction en LANCZOS vers 32×32) ; chaque case
devient `dalle-NN.png`, numérotée de gauche à droite puis de haut en bas.
