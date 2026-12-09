#!/usr/bin/env python3.13
"""Monte la planche du HÉROS DE LA CARTE depuis le GIF de Brioche.

La source est un TOUR SUR SOI-MÊME : 8 orientations à 45°, dans un GIF de
64×64. On n'en garde que les 4 cardinales (face, profils, dos) : le jeu ne
déplace le héros que dans 4 directions.

⚠ LA PLANCHE DU HÉROS N'EST PAS CELLE D'UN PNJ. Sa disposition est imposée par
jeu/entities/heros.js et par TOUTES les planches d'armure et d'arme, qui se
superposent case pour case :

    4 colonnes = les 4 POSES de marche (0 et 2 identiques, 1 et 3 = les appuis)
    4 lignes   = bas / gauche / droite / haut   (constante LIGNE de heros.js)

Donc on ne change pas la grille : on remplit les 4 poses d'une ligne avec la
MÊME image tant qu'on n'a pas de vrai cycle de marche. Le héros ne remue pas
les jambes, mais le rebond d'un pixel (REBOND, dans heros.js) et la poussière
des pas restent là, et surtout : les armures, les armes et l'écran de combat
continuent de tomber pile — zéro ligne de code à toucher.

Quand Brioche fournira les cycles de marche (PixelLab : « Add Animation » →
`walk`, qui sort les 8 directions d'un coup), il suffira de remplir les colonnes
1 et 3 avec les vraies poses d'appui : --marche <gif> est prévu pour ça.

Usage :
    python3.13 outils/importer_heros.py --verifier
    python3.13 outils/importer_heros.py --source autre.gif
"""

import argparse
import pathlib

import numpy as np
from PIL import Image, ImageSequence

CASE = 64
SOL = 63                      # ligne des pieds dans la case — celle de l'ancienne
                              # planche. La changer déplacerait le héros par rapport
                              # à son ombre, à sa boîte de collision et aux armes.
SOURCE = "images/heros/sources-nain/rotation.gif"
SORTIE = "images/heros/nain.png"

# Les 4 cardinales dans le tour sur soi-même, et l'ordre des LIGNES de la planche.
# Sens établi par la mesure, pas à l'œil : les silhouettes 1/7, 2/6 et 3/5 se
# recouvrent à 100 % une fois retournées (PixelLab a bel et bien produit les
# miroirs), et la barbe est décalée vers la droite en case 2, vers la gauche en 6.
REGARD = {"bas": 0, "droite": 2, "haut": 4, "gauche": 6}
LIGNES = ["bas", "gauche", "droite", "haut"]   # == LIGNE dans jeu/entities/heros.js


def charger(chemin):
    return [f.convert("RGBA") for f in ImageSequence.Iterator(Image.open(chemin))]


def boite(f):
    a = np.asarray(f)
    ys, xs = np.where(a[..., 3] > 16)
    return xs.min(), xs.max(), ys.min(), ys.max()


def monter(images):
    if len(images) < 7:
        raise SystemExit(f"⛔ {len(images)} images dans le GIF : il en faut 8 (tour sur soi-même)")
    # Ligne de sol COMMUNE à toutes les orientations : sinon le héros monte et
    # descend d'un pixel selon le sens dans lequel il regarde.
    bas = max(boite(f)[3] for f in images)
    dy = SOL - bas
    planche = Image.new("RGBA", (CASE * 4, CASE * 4), (0, 0, 0, 0))
    for l, nom in enumerate(LIGNES):
        f = images[REGARD[nom]]
        x0, x1, y0, y1 = boite(f)
        if not (0 <= y0 + dy and y1 + dy < CASE):
            raise SystemExit(f"⛔ l'orientation « {nom} » déborde de la case de {CASE} px")
        for pose in range(4):
            planche.alpha_composite(f, (pose * CASE, l * CASE + dy))
    return planche, dy


def verifier(chemin):
    a = np.asarray(Image.open(chemin).convert("RGBA")).astype(int)
    assert a.shape[:2] == (CASE * 4, CASE * 4), f"taille inattendue : {a.shape}"
    print(f"  {a.shape[1]//CASE} poses × {a.shape[0]//CASE} directions, cases de {CASE}×{CASE}")
    for l, nom in enumerate(LIGNES):
        c = a[l * CASE:(l + 1) * CASE, 0:CASE]
        ys, xs = np.where(c[..., 3] > 16)
        memes = all(np.array_equal(c, a[l * CASE:(l + 1) * CASE, p * CASE:(p + 1) * CASE])
                    for p in range(1, 4))
        print(f"   {nom:7} sujet {xs.max()-xs.min()+1:2}×{ys.max()-ys.min()+1:2} px, "
              f"pieds y={ys.max()}, 4 poses identiques : {memes}")
        assert ys.max() == SOL, f"ligne de sol cassée sur « {nom} » : {ys.max()} au lieu de {SOL}"
    # Les deux profils doivent rester miroirs l'un de l'autre.
    g = a[1 * CASE:2 * CASE, 0:CASE, 3] > 16
    d = (a[2 * CASE:3 * CASE, 0:CASE, 3] > 16)[:, ::-1]
    rec = max(np.logical_and(g, np.roll(d, k, axis=1)).sum() /
              max(np.logical_or(g, np.roll(d, k, axis=1)).sum(), 1) for k in range(-6, 7))
    print(f"   profils gauche/droite : miroirs à {rec*100:.1f} % "
          f"({'cohérent' if rec > 0.9 else '⛔ SUSPECT'})")


def main():
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--source", default=SOURCE)
    ap.add_argument("--sortie", default=SORTIE)
    ap.add_argument("--verifier", action="store_true")
    args = ap.parse_args()

    planche, dy = monter(charger(args.source))
    chemin = pathlib.Path(args.sortie)
    chemin.parent.mkdir(parents=True, exist_ok=True)
    planche.save(chemin, optimize=True)
    print(f"{chemin}  {planche.width}×{planche.height}  "
          f"{chemin.stat().st_size/1024:.1f} Ko   [calage vertical {dy:+} px]")
    if args.verifier:
        print()
        verifier(chemin)


if __name__ == "__main__":
    main()
