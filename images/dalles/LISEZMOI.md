# Les DALLES ORNÉES

Des dalles de sol gravées — entrelacs, rosaces, blasons au marteau — qu'on pose
**à l'unité** pour marquer un seuil, le centre d'une place, le sol d'une
guilde. Chacune fait exactement **une case de 32 px**, et c'est ce qui permet
tout ce qui suit.

## Ce sont des CALQUES DE SOL (19/12/2026)

Elles se posent avec l'**outil Sol** de l'éditeur, en bas de la palette, après
les matières. Elles vivent dans `jeu/data/dalles.js`, et une zone les porte en
liste, comme les bordures :

```js
dalles: [
  [12, 7, "dalle-03"], [13, 7, "dalle-03"],
],
```

L'ordre de dessin est tout l'intérêt de cette couche :

> le **pavage** (le plan) · puis les **dalles** · puis la **bordure de pierre**

Un pavage continue donc sous une dalle, et l'ourlet de pierre passe **par-dessus
elle** — on peut border un seuil, ce qui est exactement ce qu'on veut en faire.

⚠ **Elles étaient rangées parmi les DÉCORS jusqu'au 19/12**, avec
`coucheDefaut: -2` pour passer derrière le héros. Ça marchait, mais c'était
faux de deux façons, et Brioche a signalé les deux : on les cherchait dans la
palette des bâtiments alors qu'une dalle de sol est du sol ; et surtout un
décor se dessine **après** la carte, donc une dalle recouvrait la bordure.
Une carte enregistrée avant, qui les porte encore comme décors, est **migrée au
chargement** de l'éditeur : chaque dalle rejoint sa couche, à la case où elle
était.

⚠ **Elles n'arrêtent personne.** Une dalle est faite pour qu'on marche dessus.
Elles n'ont donc aucun contour de collision — et depuis le 19/12 plus rien
n'est calculé automatiquement de toute façon : le blocage se peint à la main.

## Les refaire

La planche d'origine est dans `sources/planche-dalles-ornees.png` : un carré de
4×4 dalles. Le découpage se refait avec le même calcul que le jour de l'import
(`image.width / 4` par case, réduction en LANCZOS vers 32×32) ; chaque case
devient `dalle-NN.png`, numérotée de gauche à droite puis de haut en bas.
