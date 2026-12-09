SOURCES DU NAIN DE LA CARTE — aucune n'est chargée par le jeu.

# La planche ACTUELLE (décembre 2026)

`rotation.gif` — le GIF déposé par Brioche : un TOUR SUR SOI-MÊME de 8
orientations à 45°, en 64×64. C'est lui qui fabrique `images/heros/nain.png` :

    python3.13 outils/importer_heros.py --verifier

⚠ LA GRILLE EST IMPOSÉE, on ne la change pas : 4 colonnes = les 4 poses de
marche, 4 lignes = bas / gauche / droite / haut (constante LIGNE de
jeu/entities/heros.js). TOUTES les planches d'armure (nain-onyx, nain-forge) et
d'arme (images/armes/*.png) se superposent case pour case : décaler la grille ou
la ligne de sol décalerait tout le reste.

⚠ IL N'Y A PAS ENCORE DE CYCLE DE MARCHE. Le GIF est un tour sur soi-même, pas
une marche : les 4 poses d'une ligne sont donc la même image. Le héros ne remue
pas les jambes (il garde le rebond d'un pixel et la poussière des pas). Dès que
Brioche fournit les marches — PixelLab, « Add Animation » → `walk`, qui sort les
8 directions d'un coup — il suffira de remplir les colonnes 1 et 3 avec les
vraies poses d'appui.

`ancien-nain.png` — la planche d'avant, gardée parce qu'elle a, elle, un VRAI
cycle de marche (poses 1 et 3 avec les jambes écartées). À regarder si l'on
veut comparer le mouvement.

# La planche d'AVANT (juillet → décembre 2026)

`nain-plat.png` est la planche d'origine, en aplats (40 couleurs, aucun volume).
`ancien-nain.png` en est la version RÉÉCLAIRÉE :

    python3 outils/relief_sprite.py images/heros/sources-nain/nain-plat.png \
        -o images/heros/nain.png

L'outil garde la silhouette au pixel près et ne refait que la lumière (cf. son
en-tête). Pour régler le rendu : les constantes RAYON, SOCLE et POIDS_ORIGINE en
tête de l'outil, et les rampes de couleur dans outils/dessiner_nain.py.

⚠ `nain-onyx.png` et `nain-forge.png` n'ont PAS été traités : le classement
automatique des couleurs se trompe sur elles (l'armure d'onyx, très sombre, est
prise pour du contour ; la tête de la planche forge est prise pour de la peau).
Il faudra affiner `classer()` pour chacune — vérifier avec --carte-matieres.
Elles sont aussi restées sur l'ANCIEN dessin : le héros change donc de style
quand on équipe la plate d'onyx ou la maille de forge.
