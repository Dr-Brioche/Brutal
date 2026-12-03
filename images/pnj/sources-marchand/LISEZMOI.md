# Sources de la planche du marchand

`rotation.gif` — le GIF d'origine déposé par Brioche (décembre) : **8 orientations
à 45°**, un tour sur soi-même, 128×128. Ce n'est PAS un cycle de marche : les PNJ
de métier sont stationnaires. Ce qu'on en tire, c'est la règle absolue des PNJ —
ils se tournent vers le héros quand on leur parle.

Pour refaire `images/pnj/marchand.png` à partir de ce GIF :

```bash
python3.13 outils/importer_marchand.py --verifier
```

L'importeur ne redimensionne rien (réduire du pixel art d'un facteur non entier
casse les traits d'un pixel), garde le calage interne du GIF, et pose les pieds
sur la même ligne que l'ancienne planche — sinon tous les PNJ de la ville
sauteraient de quelques pixels et leurs boîtes d'obstacle seraient à refaire.

`ancien-marchand.png` — la planche d'avant (un nain qui fait tourner une pièce,
10 cases). Gardée parce qu'elle contient une **animation d'attente** de 7 images
que la nouvelle n'a pas. Si on veut un jour redonner vie aux marchands sans
attendre un nouveau GIF, c'est là qu'il faut regarder.
