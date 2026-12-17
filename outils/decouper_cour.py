#!/usr/bin/env python3.13
"""Découpe les COUCHES des bâtiments à cour (scierie, tannerie, hôtel des ventes).

    python3.13 outils/decouper_cour.py

POURQUOI DES COUCHES. Ces trois bâtiments ont une COUR JOUABLE : le héros entre
dedans, y parle à quelqu'un, en ressort. Le dessin doit donc être coupé en
morceaux que le jeu trie séparément à la profondeur (cf. `couches` dans
jeu/data/batiments.js) :

  le FOND       la maison, la cour, tout ce qui est derrière le héros
  les MEUBLES   ce derrière quoi on se tient (le pupitre du commissaire)
  le DEVANT     la barrière de cour, qui passe devant tout le monde

Sans le DEVANT, le héros marche PAR-DESSUS la barrière : il entre dans la cour
en passant à travers, et la cour cesse d'être une cour. Sans les MEUBLES, le
commissaire se tient DEVANT son pupitre au lieu d'être derrière.

⚠ LA DÉCOUPE EST RECTANGULAIRE, ET C'EST ASSUMÉ. On a essayé de détourer les
meubles par la couleur : impossible ici. Le sol de la cour et les coffres dorés
ont exactement la même teinte (mesuré : sol r162 v80 b35, coffre r173 v91 b34).
Un rectangle serré autour de l'objet emporte donc un peu de plancher avec lui —
invisible, puisque ce plancher est redessiné à l'identique par-dessus le même
plancher.

⚠ LE DEVANT EST RETIRÉ DU FOND, LES MEUBLES NON. La barrière doit laisser voir
la rue derrière elle quand on la dessine à part, donc on la découpe vraiment.
Un meuble, lui, reste dans le fond : la couche du dessus le redessine
simplement au même endroit, ce qui ne change rien à l'œil mais donne au jeu une
ligne de tri supplémentaire. C'est aussi ce qui évite un trou si la couche se
charge plus tard que le fond.

⚠ CHAQUE COUCHE GARDE LA TAILLE DU DESSIN ENTIER, transparente ailleurs. C'est
la convention du jeu (cf. l'outil Découpe de l'éditeur) : une couche se
superpose au dessin SANS calage à refaire.
"""

import pathlib

from PIL import Image

RACINE = pathlib.Path(__file__).resolve().parent.parent
BAT = RACINE / "images" / "batiments"

# Les rectangles sont donnés en FRACTIONS du dessin, pas en pixels : ils
# restent justes si on réimporte le bâtiment à une autre taille.
#   nom : [(suffixe, (x0, y0, x1, y1), retirer_du_fond), ...]
COUPES = {
    "scierie": [
        # La barrière de cour, à droite de la maison, et son perron.
        ("devant", (0.321, 0.818, 1.0, 1.0), True),
    ],
    "tannerie": [
        # La barrière entre les deux bâtiments, plus la charrette qui la borde :
        # on passe DERRIÈRE la charrette, pas dedans.
        ("devant", (0.280, 0.800, 0.846, 1.0), True),
    ],
    "hotel-ventes": [
        # LE PUPITRE du commissaire, celui derrière lequel il se tient. Les
        # autres meubles (coffres, armure, hache, calice) restent dans le fond :
        # personne n'a à se poster derrière eux, et l'empreinte les bloque.
        ("pupitre", (0.370, 0.693, 0.642, 0.831), False),
        # La barrière qui ceint la cour, sur toute la largeur.
        ("devant", (0.0, 0.831, 1.0, 1.0), True),
    ],
}


def decouper():
    for nom, couches in COUPES.items():
        src = BAT / f"{nom}.png"
        if not src.exists():
            raise SystemExit(f"⛔ dessin absent : {src.relative_to(RACINE)}")
        fond = Image.open(src).convert("RGBA")
        L, H = fond.size
        print(f"{nom} ({L}×{H})")
        for suffixe, (fx0, fy0, fx1, fy1), retirer in couches:
            x0, y0 = round(fx0 * L), round(fy0 * H)
            x1, y1 = round(fx1 * L), round(fy1 * H)
            couche = Image.new("RGBA", (L, H), (0, 0, 0, 0))
            couche.paste(fond.crop((x0, y0, x1, y1)), (x0, y0))
            couche.save(BAT / f"{nom}-{suffixe}.png")
            if retirer:
                fond.paste(Image.new("RGBA", (x1 - x0, y1 - y0), (0, 0, 0, 0)), (x0, y0))
            print(f"  {nom}-{suffixe}.png  x {x0}..{x1}  y {y0}..{y1}"
                  f"   {'découpé du fond' if retirer else 'laissé aussi dans le fond'}")
        fond.save(src)
        # La ligne de tri d'une couche de meuble : son BAS, en pixels du dessin.
        for suffixe, (_, _, _, fy1), retirer in couches:
            if not retirer:
                print(f"  → dans batiments.js : base: {round(fy1 * H)} pour {nom}-{suffixe}")


if __name__ == "__main__":
    decouper()
