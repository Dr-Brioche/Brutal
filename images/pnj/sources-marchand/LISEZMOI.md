# Sources de la planche du marchand

`rotation.gif` — le GIF déposé par Brioche : un tour sur soi-même en **4 vues
cardinales** (face, profil droit, dos, profil gauche), 64×64, sujet de **62 px**
— l'échelle du jeu (le héros en fait 58). Il remplace une première version en
8 vues de 128×128, gardée sous `ancien-rotation-8-vues.gif`, dont le nain
faisait 83 px et écrasait le héros. Ce n'est PAS un cycle de marche : les PNJ
de métier sont stationnaires. Ce qu'on en tire, c'est la règle absolue des PNJ —
ils se tournent vers le héros quand on leur parle.

Pour refaire `images/pnj/marchand.png` à partir de ce GIF :

```bash
python3.13 outils/importer_pnj.py marchand --verifier
```

L'importeur ne redimensionne rien (réduire du pixel art d'un facteur non entier
casse les traits d'un pixel), garde le calage interne du GIF, et pose les pieds
sur la même ligne que l'ancienne planche.

⚠ **La case reste de 104×88** alors que le nain n'en occupe que 62 : c'est
voulu. Garder la case d'avant, c'est garder la position et la boîte d'obstacle
des cinq PNJ, réglées à la main dans `principal.js` — ils ont donc rétréci sans
bouger d'un pixel. Le vide autour ne coûte rien.

`ancien-marchand.png` — la planche d'avant (un nain qui fait tourner une pièce,
10 cases). Gardée parce qu'elle contient une **animation d'attente** de 7 images
que la nouvelle n'a pas. Si on veut un jour redonner vie aux marchands sans
attendre un nouveau GIF, c'est là qu'il faut regarder.
