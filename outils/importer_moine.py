#!/usr/bin/env python3
"""Monte la planche du MOINE à partir des 8 vues fournies par Brioche.

    python3 outils/importer_moine.py          # -> images/pnj/moine.png

Les sources (images/pnj/sources-moine/1..8.png) sont un TOUR SUR SOI-MÊME :
huit orientations à 45°, pas un cycle de marche. Le sens de chacune a été
établi par la mesure, pas à l'œil — la silhouette de la 1 et le miroir de la 5
coïncident à 99 %, ce sont donc bien les deux profils opposés ; le décalage du
visage par rapport au centre du corps dit ensuite lequel regarde à gauche.

Ordre de rotation retenu dans la planche (c'est lui que lit jeu/data/pnj.js) :

    case : 0     1       2       3       4     5       6       7
    vue  : face  ¾ dr.   profil  ¾ dr.   dos   ¾ g.    profil  ¾ g.
                         droite  arrière             gauche
    src  : 4.png 3.png   5.png   8.png   7.png 6.png  1.png   2.png

⚠ Il n'y a AUCUNE image de marche là-dedans. Le moteur tient donc la frame
« debout » de la bonne direction et c'est le rebond de marche (entities/pnj.js)
qui donne le mouvement. Quand Brioche fournira de vraies images de pas, il
suffira d'allonger la planche et de déclarer marcheGauche/marcheDroite/…
"""

import pathlib

from PIL import Image

RACINE = pathlib.Path(__file__).resolve().parent.parent
SOURCES = RACINE / "images" / "pnj" / "sources-moine"
SORTIE = RACINE / "images" / "pnj" / "moine.png"

# Fenêtre de découpe dans les sources (120×120). Choisie pour que TOUTES les
# vues tiennent : la plus large (la face) va de x=42 à x=76, le sujet occupe
# y=30..89 partout. On centre sur l'axe de la source (x=60) plutôt que sur le
# sujet de chaque image — sinon le personnage sautillerait d'une vue à l'autre.
FENETRE = (40, 28, 80, 92)              # → cases de 40 × 64
ROTATION = [4, 3, 5, 8, 7, 6, 1, 2]     # cf. le tableau ci-dessus


def main():
    cases = []
    for n in ROTATION:
        src = Image.open(SOURCES / f"{n}.png").convert("RGBA").crop(FENETRE)
        cases.append(src)
    l, h = cases[0].size
    planche = Image.new("RGBA", (l * len(cases), h))
    for i, c in enumerate(cases):
        planche.paste(c, (i * l, 0))
    planche.save(SORTIE)
    print(f"  {SORTIE.name}  {planche.width}×{planche.height}  "
          f"({len(cases)} cases de {l}×{h})  {SORTIE.stat().st_size / 1024:.1f} Ko")


if __name__ == "__main__":
    main()
