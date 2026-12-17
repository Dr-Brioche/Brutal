#!/usr/bin/env python3.13
"""Recoupe une planche de SOL sur ses joints, tuile par tuile.

    python3.13 outils/importer_tileset_sol.py [--verifier]

CE QUI N'ALLAIT PAS (17/12/2026, signalé par Brioche)
-----------------------------------------------------
Ces planches ne sont PAS « un dessin de sol » : ce sont des **tilesets**, une
grille de 4 × 4 dalles carrées, chacune dessinée pour être posée seule sur une
case du jeu. Je les avais importées en réduisant la planche entière de 1254 px
à 128 px, puis en pavant le monde avec des morceaux de 32 px pris à
`(colonne % 4, ligne % 4)`.

Le résultat était faux d'une poignée de pixels, et ça se voit : le dessin a une
marge sur ses bords, donc 1254 / 4 ne tombe pas sur les joints. Chaque case du
jeu montrait un bout de dalle PLUS un bout de sa voisine, le joint traversant
la case au lieu d'en border le pourtour. D'où des dalles qui ne s'alignent pas
sur le quadrillage, alors qu'elles sont faites pour ça.

CE QU'ON FAIT À LA PLACE
------------------------
On relève les JOINTS — les lignes sombres qui séparent les dalles — et on
découpe chaque dalle entre deux joints. Chacune est ensuite ramenée à 32 px
pile et reposée dans une planche de 128 × 128. Le jeu continue de paver avec
`(colonne % 4, ligne % 4)` : rien ne change de son côté, mais chaque case tombe
désormais sur UNE dalle entière.

⚠ ON NE CHERCHE PAS LES JOINTS AU MILIEU. Un joint se repère sur toute la
longueur de la planche : c'est une ligne DANS SON ENSEMBLE plus sombre que ses
voisines. Une fissure dessinée sur une dalle est sombre elle aussi, mais sur
quelques pixels seulement — la moyenne de la ligne ne bouge pas.
"""

import argparse
import pathlib

import numpy as np
from PIL import Image

RACINE = pathlib.Path(__file__).resolve().parent.parent
TUILES = RACINE / "images" / "tuiles"
SOURCES = TUILES / "sources"

CASE = 32          # la case du jeu
GRILLE = 4         # 4 × 4 dalles par planche

PLANCHES = ["sol-dallage-lisse", "sol-dallage-liseres", "sol-dalles-usees"]


def joints(a, axe):
    """Les GRILLE+1 lignes de coupe, en pixels de la source.

    On part des positions théoriques (la planche divisée en parts égales) et on
    glisse chacune vers la ligne la plus sombre de son voisinage. C'est plus sûr
    que de chercher les minima dans toute la planche : une planche bien dessinée
    a ses joints à peu près régulièrement espacés, et on ne risque pas de
    prendre deux fois le même ni d'en sauter un.
    """
    gris = a[..., :3].mean(2)
    profil = gris.mean(1 - axe)          # moyenne par ligne (ou par colonne)
    n = len(profil)
    pas = n / GRILLE
    marge = int(pas * 0.14)              # jusqu'où on autorise le glissement
    coupes = []
    for k in range(GRILLE + 1):
        vise = round(k * pas)
        d, f = max(0, vise - marge), min(n, vise + marge + 1)
        if k == 0:
            coupes.append(0)             # le bord : rien à chercher
        elif k == GRILLE:
            coupes.append(n)
        else:
            coupes.append(d + int(np.argmin(profil[d:f])))
    return coupes


def monter(verbeux=True):
    for nom in PLANCHES:
        src = SOURCES / f"{nom}.png"
        if not src.exists():
            raise SystemExit(f"⛔ planche absente : {src.relative_to(RACINE)}")
        im = Image.open(src).convert("RGBA")
        a = np.array(im)
        cx, cy = joints(a, 1), joints(a, 0)
        out = Image.new("RGBA", (GRILLE * CASE, GRILLE * CASE))
        for j in range(GRILLE):
            for i in range(GRILLE):
                dalle = im.crop((cx[i], cy[j], cx[i + 1], cy[j + 1]))
                out.paste(dalle.resize((CASE, CASE), Image.LANCZOS), (i * CASE, j * CASE))
        out.save(TUILES / f"{nom}.png")
        if verbeux:
            ecart_x = [cx[k + 1] - cx[k] for k in range(GRILLE)]
            ecart_y = [cy[k + 1] - cy[k] for k in range(GRILLE)]
            print(f"{nom:22s} {im.width}×{im.height} → {GRILLE * CASE}×{GRILLE * CASE}")
            print(f"  joints en x : {cx}   (largeurs {ecart_x})")
            print(f"  joints en y : {cy}   (hauteurs {ecart_y})")


def verifier():
    """Les dalles d'une même planche doivent faire À PEU PRÈS la même taille.

    Si l'une est deux fois plus large qu'une autre, c'est qu'un joint a été
    manqué ou qu'une fissure a été prise pour un joint — et on l'aurait vu en
    jeu sous la forme d'une dalle écrasée au milieu des autres."""
    souci = 0
    for nom in PLANCHES:
        im = Image.open(SOURCES / f"{nom}.png").convert("RGBA")
        a = np.array(im)
        for axe, lettre in ((1, "x"), (0, "y")):
            c = joints(a, axe)
            e = [c[k + 1] - c[k] for k in range(GRILLE)]
            ecart = (max(e) - min(e)) / (sum(e) / len(e))
            ok = ecart < 0.25
            souci += not ok
            print(f"  {nom:22s} {lettre} : dalles de {min(e)} à {max(e)} px "
                  f"(dispersion {ecart * 100:.0f} %) {'✔' if ok else '⛔ un joint a été manqué'}")
    print("\n✔ les joints tombent juste." if not souci else f"\n⛔ {souci} planche(s) à revoir.")
    return souci


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--verifier", action="store_true", help="remesure, n'écrit rien")
    o = ap.parse_args()
    if o.verifier:
        raise SystemExit(1 if verifier() else 0)
    monter()
