#!/usr/bin/env python3
"""Monte la planche du MOINE : les orientations fixes + les cycles de marche.

    python3 outils/importer_moine.py          # -> images/pnj/moine.png

Deux sortes de sources, dans images/pnj/sources-moine/ :

1. HUIT IMAGES FIXES (1..8.png) — un tour sur soi-même, 8 orientations à 45°.
   Le sens de chacune a été établi par la mesure, pas à l'œil : la silhouette
   de 1.png et le miroir de 5.png coïncident à 99 % (ce sont donc bien les deux
   profils opposés), et le décalage du visage par rapport au centre du corps
   dit lequel regarde à gauche.

       case : 0     1       2       3       4     5       6       7
       vue  : face  ¾ dr.   profil  ¾ dr.   dos   ¾ g.    profil  ¾ g.
                            droite  arrière             gauche
       src  : 4.png 3.png   5.png   8.png   7.png 6.png  1.png   2.png

2. DES GIF D'ANIMATION (marche-bas.gif, priere.gif, …). Chaque GIF
   est ajouté à la suite, et le script IMPRIME la ligne d'animation à recopier
   dans jeu/data/pnj.js (numéros de cases + vitesse déduite de la durée du GIF).

╔══════════════════════════════════════════════════════════════════════════════╗
║ LE SEUL VRAI PIÈGE : LA LIGNE DE SOL                                         ║
║                                                                              ║
║ Les sources fixes et les GIF n'ont ni la même taille de toile ni le même     ║
║ cadrage. Si on découpait au même endroit, le moine SAUTERAIT d'un pixel ou   ║
║ deux en passant de l'arrêt à la marche. On ne découpe donc pas à une         ║
║ position fixe : on cherche dans chaque source le PIED LE PLUS BAS (sur un    ║
║ GIF, le pied d'appui, donc le maximum sur toutes les images du cycle) et on  ║
║ aligne tout le monde sur cette ligne-là. Horizontalement, on centre sur le   ║
║ sujet, pas sur la toile.                                                     ║
╚══════════════════════════════════════════════════════════════════════════════╝
"""

import pathlib

import numpy as np
from PIL import Image, ImageSequence

RACINE = pathlib.Path(__file__).resolve().parent.parent
SOURCES = RACINE / "images" / "pnj" / "sources-moine"
SORTIE = RACINE / "images" / "pnj" / "moine.png"

# Taille d'une case. ⚠ 72 et non 40 : la BÉNÉDICTION écarte les bras sur 68 px.
# Une case trop étroite ne rogne pas en silence — l'importeur refuse la source —
# mais il faut alors élargir ici ET corriger le décalage de placement dans
# principal.js (x = colonne × TUILE + 16 − CASE_L/2).
CASE_L, CASE_H = 72, 64
SOL = 61                    # hauteur des pieds DANS la case (depuis le haut)
ROTATION = [4, 3, 5, 8, 7, 6, 1, 2]
# Les animations GIF, dans l'ordre où elles s'ajoutent à la planche.
# Le 3e champ dit si l'animation BOUCLE : une marche tourne en rond, une prière
# se joue une fois puis rend la main (cf. `passif` dans jeu/data/pnj.js).
# ⚠ Le sens des deux PROFILS a été établi par la mesure, pas à l'œil : la
# silhouette de marche-droite et le miroir de marche-gauche coïncident à 95 %
# (ce sont bien les deux profils opposés), et le visage de marche-droite est
# décalé vers la droite du corps. Confirmé par un zoom sur les deux têtes.
ANIMS = [
    ("marcheBas", "marche-bas.gif", True),
    ("marcheHaut", "marche-haut.gif", True),
    ("marcheGauche", "marche-gauche.gif", True),
    ("marcheDroite", "marche-droite.gif", True),
    # Les animations d'attente : le jeu en tire une AU HASARD à chaque fois
    # (cf. `passif.anims` dans jeu/data/pnj.js). Nommées par ce qu'elles
    # montrent, pas « passive1/2 » : on les relira dans six mois.
    ("attenteTete", "attente-tete.gif", False),     # il baisse la tête
    ("attenteMains", "attente-mains.gif", False),   # il lève et joint les mains
    ("soin", "soin.gif", False),                    # il bénit (quand il soigne le héros)
]


def boite(images):
    """Le rectangle qui contient le sujet sur TOUTES les images données."""
    x0, y0, x1, y1 = 10**9, 10**9, -1, -1
    for im in images:
        ys, xs = np.where(np.array(im)[:, :, 3] > 0)
        x0, x1 = min(x0, xs.min()), max(x1, xs.max())
        y0, y1 = min(y0, ys.min()), max(y1, ys.max())
    return x0, y0, x1, y1


def decouper(images, etiquette):
    """Recadre un groupe d'images en cases, calées sur la même ligne de sol."""
    x0, y0, x1, y1 = boite(images)
    if x1 - x0 + 1 > CASE_L or y1 - y0 + 1 > CASE_H:
        raise SystemExit(f"{etiquette} : le sujet ({x1-x0+1}×{y1-y0+1}) ne tient pas "
                         f"dans une case de {CASE_L}×{CASE_H}.")
    gx = (x0 + x1) // 2 - CASE_L // 2        # centré sur le SUJET, pas sur la toile
    gy = y1 - SOL                            # pied le plus bas = la ligne de sol
    print(f"    {etiquette:12} sujet {x1-x0+1:2}×{y1-y0+1:2}  sol à y={y1:3}  "
          f"→ fenêtre ({gx}, {gy})")
    return [im.crop((gx, gy, gx + CASE_L, gy + CASE_H)) for im in images]


def main():
    cases, anims = [], []

    fixes = [Image.open(SOURCES / f"{n}.png").convert("RGBA") for n in ROTATION]
    cases += decouper(fixes, "rotation")

    for nom, fichier, boucle in ANIMS:
        chemin = SOURCES / fichier
        if not chemin.exists():
            print(f"    {nom:12} (absent : {fichier})")
            continue
        gif = Image.open(chemin)
        frames = [f.convert("RGBA") for f in ImageSequence.Iterator(gif)]
        duree = frames[0].info.get("duration") or gif.info.get("duration") or 200
        debut = len(cases)
        cases += decouper(frames, nom)
        ips = round(1000 / duree, 2)
        anims.append(f"      {nom}: {{ frames: {list(range(debut, len(cases)))}, "
                     f"ips: {ips:g}, boucle: {str(boucle).lower()} }},")

    planche = Image.new("RGBA", (CASE_L * len(cases), CASE_H))
    for i, c in enumerate(cases):
        planche.paste(c, (i * CASE_L, 0))
    planche.save(SORTIE)
    print(f"\n  {SORTIE.name}  {planche.width}×{planche.height}  "
          f"({len(cases)} cases de {CASE_L}×{CASE_H})  {SORTIE.stat().st_size / 1024:.1f} Ko")
    if anims:
        print("\n  À recopier dans `anims` (jeu/data/pnj.js) :")
        print("\n".join(anims))


if __name__ == "__main__":
    main()
