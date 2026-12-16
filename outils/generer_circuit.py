#!/usr/bin/env python3.13
"""Fabrique la bande de CHEMIN du « circuit de conduits » de la cité.

    python3.13 outils/generer_circuit.py           # écrit images/tuiles/circuit.png
    python3.13 outils/generer_circuit.py --apercu  # + un aperçu de contrôle

POURQUOI ON LE PEINT AU LIEU DE LE DÉCOUPER
-------------------------------------------
Brioche a fourni un dessin de circuit (`images/tuiles/sources/circuit-orange.png`,
1254 px) : des conduits lumineux qui serpentent sur un dallage. On ne peut pas
y découper les 17 raccords dont le jeu a besoin, pour deux raisons mesurées sur
le dessin lui-même :

  · SES AXES NE TOMBENT SUR AUCUNE GRILLE. Les conduits sont espacés de 144,
    253, 415, 254 et 137 px : le dessin est une illustration d'ensemble, tracée
    à la main, pas une planche de tuiles. Un découpage en carrés donnerait des
    bouts de tuyau qui ne se raccorderaient jamais entre eux.
  · IL N'EST PAS À L'ÉCHELLE DU JEU. Le ruban y fait 8 px de large. Pour qu'il
    reste visible sur une case de 32 px, il faut l'épaissir — à l'échelle du
    dessin, son circuit couvrirait 29 × 29 cases.
  · ET IL NE CONTIENT PAS TOUS LES CAS : pas de croisée, pas de case isolée,
    deux orientations de cul-de-sac sur quatre.

On REPREND donc son motif — deux rubans accolés, liseré clair sur chaque bord,
coins coupés à 45°, et ses couleurs relevées au pixel sur le dessin — et on
peint les 17 cas. À 32 px, le résultat est indiscernable de son trait, et tous
les raccords sont exacts par construction.

LA BANDE PRODUITE
-----------------
17 cases de 32 px collées, dans l'ordre des masques 0→15 (bit 1 = nord,
2 = est, 4 = sud, 8 = ouest), puis la « pleine » — exactement ce que lit
`dessinerRoute()` (jeu/world/tileset.js), comme la rue pavée.
"""

import argparse
import pathlib
import sys

from PIL import Image, ImageDraw

RACINE = pathlib.Path(__file__).resolve().parent.parent
SORTIE = RACINE / "images" / "tuiles" / "circuit.png"
APERCU = RACINE / "images" / "tuiles" / "sources" / "circuit-apercu.png"

TUILE = 32
CASES = 17

# Les couleurs, relevées au pixel sur le dessin de Brioche (coupe en travers
# d'un conduit). De l'extérieur vers le cœur du ruban.
CONTOUR = (110, 60, 53)      # le trait sombre qui le détache du sol
BORD    = (163, 84, 27)      # l'ombre du tuyau
CLAIR   = (255, 176, 61)     # le liseré qui accroche la lumière
CORPS   = (245, 160, 53)     # l'orange du conduit
CREUX   = (150, 76, 30)      # le sillon entre les deux rubans accolés

# La géométrie du ruban, du CENTRE vers le bord. Le dessin d'origine montre
# deux rubans accolés séparés d'un sillon : on garde cette lecture, c'est elle
# qui fait reconnaître le circuit d'un coup d'œil.
#
# ⚠ ON DÉCRIT UN DEMI-PROFIL, ET ON INDEXE PAR LA DISTANCE ENTIÈRE AU CENTRE.
# Première version : un profil entier, indexé par `round(demi - d)`. Le centre
# d'une case de 32 px tombant ENTRE deux pixels, les distances valaient 0,5 /
# 1,5 / 2,5… et l'arrondi « au pair » de Python sautait une couche sur deux —
# le sillon et l'ombre du tuyau disparaissaient, et le ruban sortait uni. On
# compte donc les couches depuis le centre, ce qui ne dépend d'aucun arrondi.
DEMI = [CREUX, CORPS, CORPS, CLAIR, BORD, CONTOUR]
LARGEUR = 2 * len(DEMI)            # 12 px de large


def distance_au_chemin(x, y, branches):
    """Distance d'un pixel au squelette du chemin, en norme « carrée » (L∞).

    ⚠ C'EST CETTE NORME QUI DONNE DES COINS NETS. Premier essai : peindre une
    bande par branche et les laisser se chevaucher au centre. Les coudes y
    gagnaient un décrochement — la seconde bande réécrivait le profil de la
    première en travers, et le ruban montrait une marche à chaque angle.
    En mesurant plutôt la distance au squelette, le profil est le MÊME partout,
    y compris dans l'angle : le coude se referme tout seul, carré, comme la
    ferronnerie du dessin d'origine.
    """
    mi = TUILE / 2 - 0.5
    d = 99.0
    for dx, dy in branches:
        # Le segment va du centre au bord, dans la direction (dx, dy).
        bx, by = mi + dx * TUILE, mi + dy * TUILE
        # Projection sur le segment, bornée à ses extrémités.
        if dx:
            px = min(max(x, min(mi, bx)), max(mi, bx)); py = mi
        else:
            px = mi; py = min(max(y, min(mi, by)), max(mi, by))
        d = min(d, max(abs(x - px), abs(y - py)))
    return d


def case(masque):
    """Une case du chemin, pour un masque de voisins donné."""
    im = Image.new("RGBA", (TUILE, TUILE), (0, 0, 0, 0))
    px = im.load()
    branches = []
    if masque & 1: branches.append((0, -1))   # nord
    if masque & 2: branches.append((1, 0))    # est
    if masque & 4: branches.append((0, 1))    # sud
    if masque & 8: branches.append((-1, 0))   # ouest
    mi = TUILE // 2

    # ISOLÉ (aucun voisin) : une borne. Sans elle, une case de circuit posée
    # seule ne dessinerait RIEN et on la croirait effacée.
    if not branches:
        branches = [(0, 0)]

    for y in range(TUILE):
        for x in range(TUILE):
            # Les distances valent 0,5 · 1,5 · 2,5… : `int()` les range donc
            # en couches 0, 1, 2… depuis le centre, sans arrondi à décider.
            couche = int(distance_au_chemin(x, y, branches))
            if couche >= len(DEMI):
                continue
            px[x, y] = DEMI[couche] + (255,)

    # LE NŒUD, sur les croisées et les T : le dessin d'origine pose une pièce de
    # jonction là où deux conduits se rencontrent. Sans elle, le sillon des deux
    # rubans se coupe en croix et fait une tache au milieu.
    if bin(masque).count("1") >= 3:
        g = ImageDraw.Draw(im)
        r = LARGEUR // 2
        g.rectangle([mi - r, mi - r, mi + r - 1, mi + r - 1], fill=CORPS + (255,), outline=BORD + (255,))
        g.rectangle([mi - r + 2, mi - r + 2, mi + r - 3, mi + r - 3], fill=CLAIR + (255,))
    return im


def main():
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--apercu", action="store_true",
                    help="écrit aussi une planche de contrôle, agrandie")
    a = ap.parse_args()

    bande = Image.new("RGBA", (TUILE * CASES, TUILE), (0, 0, 0, 0))
    for m in range(16):
        bande.paste(case(m), (m * TUILE, 0))
    # La 17ᵉ : la « pleine », posée quand les huit voisins sont du circuit.
    # Pour un conduit ça n'arrive pas (on ne pave pas une place de tuyaux) :
    # on y remet la croisée, qui est ce qu'on veut voir si ça se produit.
    bande.paste(case(15), (16 * TUILE, 0))
    SORTIE.parent.mkdir(parents=True, exist_ok=True)
    bande.save(SORTIE)
    print(f"✔ {SORTIE.relative_to(RACINE)} · {bande.size[0]}×{bande.size[1]} "
          f"({CASES} cases de {TUILE} px)")

    if a.apercu:
        # Un bout de circuit d'épreuve : on vérifie que les raccords tombent
        # juste, ce qu'une bande seule ne montre pas.
        plan = ["..........", ".┌──┬──┐..", ".│..│..│..", ".├──┼──┤..",
                ".│..│..│..", ".└──┴──┘..", ".........."]
        voisins = {(c, l) for l, r in enumerate(plan) for c, ch in enumerate(r) if ch != "."}
        ap_im = Image.new("RGBA", (len(plan[0]) * TUILE, len(plan) * TUILE), (60, 45, 55, 255))
        for l in range(len(plan)):
            for c in range(len(plan[0])):
                if (c, l) not in voisins: continue
                m = ((c, l - 1) in voisins) | (((c + 1, l) in voisins) << 1) \
                  | (((c, l + 1) in voisins) << 2) | (((c - 1, l) in voisins) << 3)
                ap_im.paste(case(m), (c * TUILE, l * TUILE), case(m))
        ap_im = ap_im.resize((ap_im.width * 3, ap_im.height * 3), Image.NEAREST)
        APERCU.parent.mkdir(parents=True, exist_ok=True)
        ap_im.save(APERCU)
        print(f"✔ aperçu : {APERCU.relative_to(RACINE)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
