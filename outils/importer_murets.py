#!/usr/bin/env python3.13
"""Découpe la planche des PETITS MURS (murets de rue) en pièces posables.

    python3.13 outils/importer_murets.py

La planche `images/batiments/sources/murets.webp` porte six morceaux posés
côte à côte sur du vide : trois murets vus de FACE (pour un mur qui court
d'est en ouest) et trois vus de DESSUS (pour un mur qui court du nord au sud).
Ils servent à meubler une rue — fermer un fond de cour, border un escalier,
séparer deux étals — là où une vraie muraille serait hors de propos.

⚠ UNE SEULE ÉCHELLE POUR TOUTE LA PLANCHE, et c'est le point important. Les
six morceaux sont faits pour être posés les uns à côté des autres : si chacun
était mis à sa propre taille, deux murets voisins n'auraient pas des blocs de
la même taille, et ça se verrait immédiatement — bien plus qu'un pan un peu
trop long. On relève donc la taille d'un bloc sur la planche entière, et on
ramène CE bloc à une case du jeu.

POURQUOI UN BLOC = UNE CASE (32 px). Un muret fait deux assises, soit environ
40 px de haut : les deux tiers du nain (58 px), donc à hauteur de taille. On
s'y appuie, on voit par-dessus. C'est ce qu'on attend d'un muret ; à un bloc
de 64 px il faudrait se hisser, et ce serait une muraille.

⚠ ON N'ARRONDIT PAS à un nombre entier de cases, contrairement aux pans de
muraille. Un pan de muraille se répète bout à bout, et un demi-pixel d'écart
décale toute la file. Un muret se pose à l'unité, là où il manque quelque
chose, et son blocage est calculé au pixel (`jeu/data/collisions.js`) : rien
ne l'oblige à tomber sur la grille, et l'y forcer déformerait ses blocs.
"""

import pathlib
from collections import deque

import numpy as np
from PIL import Image

RACINE = pathlib.Path(__file__).resolve().parent.parent
BAT = RACINE / "images" / "batiments"
SOURCE = BAT / "sources" / "murets.webp"

TUILE = 32
MINI = 2000        # un morceau plus petit que ça est une poussière de la planche

# Les six morceaux, dans l'ordre de lecture : rangée du haut de gauche à
# droite, puis rangée du bas. Chacun dit COMBIEN DE BLOCS il fait dans son
# sens, ce qui sert à relever la taille d'un bloc — et à vérifier qu'on a bien
# découpé ce qu'on croit.
MORCEAUX = [
    ("muret-h-court", "x", 3),   # vu de face, trois blocs
    ("muret-h-long",  "x", 6),   # vu de face, six blocs
    ("muret-h-haut",  "x", 3),   # vu de face, trois blocs mais trois assises
    ("muret-v-court", "y", 3),   # vu de dessus, trois blocs
    ("muret-v-long",  "y", 6),   # vu de dessus, six blocs
    ("muret-v-moyen", "y", 4),   # vu de dessus, quatre blocs
]


def morceaux(im):
    """Les blocs séparés de la planche, en ordre de lecture."""
    a = np.array(im)[..., 3] > 20
    H, W = a.shape
    vu = np.zeros((H, W), bool)
    boites = []
    for y in range(H):
        for x in range(W):
            if not a[y, x] or vu[y, x]:
                continue
            f = deque([(y, x)])
            vu[y, x] = True
            x0 = x1 = x
            y0 = y1 = y
            while f:
                cy, cx = f.popleft()
                x0, x1 = min(x0, cx), max(x1, cx)
                y0, y1 = min(y0, cy), max(y1, cy)
                for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
                    if 0 <= ny < H and 0 <= nx < W and a[ny, nx] and not vu[ny, nx]:
                        vu[ny, nx] = True
                        f.append((ny, nx))
            if (x1 - x0) * (y1 - y0) >= MINI:
                boites.append((x0, y0, x1, y1))
    # ⚠ ON SÉPARE LES DEUX RANGÉES PAR LA FORME, PAS PAR LA POSITION. Premier
    # essai : « au-dessus du milieu de la planche ». Raté — les morceaux de la
    # rangée du bas ne commencent pas tous à la même hauteur (un muret de trois
    # blocs démarre bien plus bas qu'un de six), et le plus long d'entre eux
    # passait dans la rangée du haut. Le muret vu de DESSUS se retrouvait alors
    # nommé comme un muret vu de FACE.
    # La forme, elle, ne ment pas : un muret vu de face est plus large que haut,
    # un muret vu de dessus est plus haut que large.
    face = sorted((b for b in boites if b[2] - b[0] > b[3] - b[1]), key=lambda b: b[0])
    dessus = sorted((b for b in boites if b[2] - b[0] <= b[3] - b[1]), key=lambda b: b[0])
    return face + dessus


def monter():
    im = Image.open(SOURCE).convert("RGBA")
    boites = morceaux(im)
    if len(boites) != len(MORCEAUX):
        raise SystemExit(f"⛔ {len(boites)} morceau(x) détouré(s), {len(MORCEAUX)} attendu(s). "
                         "La planche a changé — mettre à jour MORCEAUX.")
    # LA TAILLE D'UN BLOC, relevée sur toute la planche : chaque morceau donne
    # sa longueur divisée par son nombre de blocs, on en prend la médiane. La
    # médiane et pas la moyenne — un morceau dont le dernier bloc est rogné
    # tirerait une moyenne, alors qu'il ne décrit pas le bloc courant.
    mesures = []
    for (x0, y0, x1, y1), (_, axe, n) in zip(boites, MORCEAUX):
        mesures.append(((x1 - x0 + 1) if axe == "x" else (y1 - y0 + 1)) / n)
    bloc = float(np.median(mesures))
    k = TUILE / bloc
    print(f"planche {im.width}×{im.height} · bloc relevé à {bloc:.1f} px "
          f"→ ramené à {TUILE} px (échelle {k:.3f})")
    print("  blocs mesurés morceau par morceau : "
          + ", ".join(f"{m:.0f}" for m in mesures))
    for (x0, y0, x1, y1), (nom, axe, n) in zip(boites, MORCEAUX):
        p = im.crop((x0, y0, x1 + 1, y1 + 1))
        L, H = max(1, round(p.width * k)), max(1, round(p.height * k))
        p.resize((L, H), Image.LANCZOS).save(BAT / f"{nom}.png")
        print(f"  {nom:16s} {p.width:4d}×{p.height:4d} → {L:3d}×{H:3d} px"
              f"  ({L / TUILE:4.2f}×{H / TUILE:4.2f} cases)  {n} blocs en {axe}")


if __name__ == "__main__":
    monter()
