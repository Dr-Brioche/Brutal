#!/usr/bin/env python3.13
"""Monte la planche du MARCHAND (et de ses quatre jumeaux) depuis le GIF de Brioche.

La source est un TOUR SUR SOI-MÊME : 8 orientations à 45°, dans un GIF de
128×128. Ce n'est pas un cycle de marche — le personnage est STATIONNAIRE. Ce
qu'on en tire, c'est la règle absolue des PNJ : quand on lui parle, il se tourne
vers le héros (face / dos / les deux profils).

Trois choses que ce script fait et qu'on oublierait à la main :

1. IL NE REDIMENSIONNE RIEN. Le sujet fait 84 px de haut, l'ancienne planche du
   marchand en faisait 81 : à 3 px près c'est la même taille à l'écran, donc on
   garde les pixels tels quels. Réduire du pixel art d'un facteur non entier
   (0,7 par exemple) casse les traits d'un pixel — on ne le fait jamais sans
   nécessité.

2. IL GARDE LE CALAGE DE LA SOURCE. Les 8 images du GIF sont déjà alignées entre
   elles dans leur toile de 128×128. On calcule donc UN SEUL décalage, depuis
   l'image de face, et on l'applique aux 8. Recadrer chaque image sur son propre
   sujet ferait au contraire dandiner le corps à mesure que le sac à dos entre
   dans le champ.

3. IL POSE LES PIEDS AU MÊME ENDROIT QUE L'ANCIENNE PLANCHE (ligne SOL). Sans
   ça, tous les PNJ de la ville sauteraient de quelques pixels, et leurs boîtes
   d'obstacle — réglées à la main dans principal.js — seraient à refaire.

Usage :
    python3.13 outils/importer_marchand.py
    python3.13 outils/importer_marchand.py --source autre.gif --verifier
"""

import argparse
import pathlib

import numpy as np
from PIL import Image, ImageSequence

CASE_L, CASE_H = 104, 88      # mêmes cases que l'ancienne planche : rien à recâbler
SOL = 84                      # ligne des pieds dans la case (celle d'avant)
SOURCE = "images/pnj/sources-marchand/rotation.gif"
SORTIE = "images/pnj/marchand.png"

# L'ordre des 8 orientations tel qu'il sort du GIF. On ne réordonne PAS : le
# tableau `regard` de jeu/data/pnj.js pointe directement dedans.
#   0 face (bas) · 2 profil droit · 4 dos (haut) · 6 profil gauche
# Établi par la MESURE, pas à l'œil : les silhouettes 2 et 6 se recouvrent à
# 98,4 % une fois l'une retournée (ce sont bien les deux profils), et la barbe
# est décalée de 8 px vers la droite en 2, de 9 px vers la gauche en 6.
REGARD = {"bas": 0, "droite": 2, "haut": 4, "gauche": 6}


def charger(chemin):
    im = Image.open(chemin)
    return [f.convert("RGBA") for f in ImageSequence.Iterator(im)]


def boite(a):
    ys, xs = np.where(a[..., 3] > 16)
    return xs.min(), xs.max(), ys.min(), ys.max()


def monter(images):
    tab = [np.asarray(f).astype(int) for f in images]
    boites = [boite(a) for a in tab]

    # Ligne de sol COMMUNE : le pied le plus bas de toutes les orientations.
    # (Prendre celui de chaque image ferait monter et descendre le personnage.)
    bas = max(b[3] for b in boites)
    dy = SOL - bas

    # Décalage horizontal UNIQUE, calé sur l'image de FACE : c'est elle qu'on
    # voit par défaut, c'est donc elle qui doit être centrée dans la case.
    x0, x1, _, _ = boites[0]
    dx = CASE_L // 2 - (x0 + x1 + 1) // 2

    planche = Image.new("RGBA", (CASE_L * len(images), CASE_H), (0, 0, 0, 0))
    debords = []
    for i, f in enumerate(images):
        x0, x1, y0, y1 = boites[i]
        if not (0 <= x0 + dx and x1 + dx < CASE_L and 0 <= y0 + dy and y1 + dy < CASE_H):
            debords.append(i)
        planche.alpha_composite(f, (i * CASE_L + dx, dy))
    if debords:
        raise SystemExit(f"⛔ les images {debords} débordent de la case {CASE_L}×{CASE_H} — "
                         "agrandir la case plutôt que rogner (on ne coupe jamais un sprite)")
    return planche, dx, dy


def verifier(chemin):
    """Contrôle de non-régression : la planche écrite dit-elle ce qu'on croit ?"""
    a = np.asarray(Image.open(chemin).convert("RGBA")).astype(int)
    n = a.shape[1] // CASE_L
    print(f"  {n} cases de {CASE_L}×{CASE_H}")
    pieds = []
    for i in range(n):
        c = a[:, i * CASE_L:(i + 1) * CASE_L]
        ys, xs = np.where(c[..., 3] > 16)
        pieds.append(ys.max())
        print(f"   case {i}: sujet {xs.max()-xs.min()+1:3}×{ys.max()-ys.min()+1:3} px, "
              f"pieds y={ys.max()}")
    assert max(pieds) == SOL, f"ligne de sol cassée : {max(pieds)} au lieu de {SOL}"
    # Les deux profils doivent rester miroirs l'un de l'autre.
    g = (a[:, REGARD["gauche"] * CASE_L:(REGARD["gauche"] + 1) * CASE_L, 3] > 16)
    d = (a[:, REGARD["droite"] * CASE_L:(REGARD["droite"] + 1) * CASE_L, 3] > 16)[:, ::-1]
    rec = max(np.logical_and(g, np.roll(d, k, axis=1)).sum() /
              max(np.logical_or(g, np.roll(d, k, axis=1)).sum(), 1) for k in range(-6, 7))
    print(f"   profils gauche/droite : miroirs à {rec*100:.1f} % "
          f"({'cohérent' if rec > 0.9 else '⛔ SUSPECT'})")


def main():
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--source", default=SOURCE)
    ap.add_argument("--sortie", default=SORTIE)
    ap.add_argument("--verifier", action="store_true",
                    help="relit la planche écrite et vérifie le calage")
    args = ap.parse_args()

    images = charger(args.source)
    planche, dx, dy = monter(images)
    chemin = pathlib.Path(args.sortie)
    chemin.parent.mkdir(parents=True, exist_ok=True)
    planche.save(chemin, optimize=True)
    ko = chemin.stat().st_size / 1024
    print(f"{chemin}  {planche.width}×{planche.height} "
          f"({len(images)} cases de {CASE_L}×{CASE_H})  {ko:.1f} Ko   [décalage {dx:+}, {dy:+}]")
    print("\nÀ recopier dans jeu/data/pnj.js :")
    print(f"    regard: {{ bas: {REGARD['bas']}, droite: {REGARD['droite']}, "
          f"haut: {REGARD['haut']}, gauche: {REGARD['gauche']} }},")
    print("    anims: { repos: { frames: [0], ips: 1, boucle: true } },")
    if args.verifier:
        print()
        verifier(chemin)


if __name__ == "__main__":
    main()
