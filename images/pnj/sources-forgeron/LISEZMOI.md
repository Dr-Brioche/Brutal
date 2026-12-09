# Sources de la planche du forgeron

`rotation.gif` — le GIF déposé par Brioche (décembre) : un tour sur soi-même en
**4 vues cardinales** (face, profil droit, dos, profil gauche), 64×64, sujet de
**57 px** — l'échelle du jeu (le héros en fait 58).

Pour refaire `images/pnj/forgeron.png` :

```bash
python3.13 outils/importer_pnj.py forgeron --verifier
```

C'est le MÊME outil que pour le marchand : les deux PNJ ont exactement le même
format, il n'y a qu'un script.

⚠ **La case reste de 104×88** alors que le nain n'en occupe que 57 : c'est
voulu. Garder la case d'avant, c'est garder la position et la boîte d'obstacle
du PNJ, réglées à la main dans `principal.js` — il a donc rétréci de 82 à 57 px
sans bouger d'un pixel.

⚠ **Attention au sens des vues.** Chez le marchand, compter les pixels de PEAU
suffit à séparer la face du dos (204 contre 50). **Pas chez le forgeron** : il
est bras nus, et de dos on voit encore 304 px de peau. Ici le sens a été lu à
l'œil, et confirmé par les profils qui se recouvrent à 99,5 % une fois l'un
retourné. Pour un nouveau PNJ, regarder la planche une fois — se tromper ici
fait regarder le bonhomme dans le mauvais sens.

`ancien-forgeron.png` — la planche d'avant (11 cases). Gardée parce qu'elle
contient une **animation d'attente** de 8 images (il tape au marteau, la pipe
fume) que la nouvelle n'a pas. Si l'on veut lui redonner vie sans attendre un
nouveau GIF, c'est là qu'il faut regarder.
