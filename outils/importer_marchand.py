#!/usr/bin/env python3.13
"""Monte la planche du MARCHAND (et de ses quatre jumeaux) depuis le GIF de Brioche.

La source est un TOUR SUR SOI-MÊME : les 4 orientations cardinales (face,
profil droit, dos, profil gauche), dans un GIF de 64×64. Ce n'est pas un cycle
de marche — le personnage est STATIONNAIRE. Ce qu'on en tire, c'est la règle
absolue des PNJ : quand on se colle à lui, il se tourne vers le héros.

Trois choses que ce script fait et qu'on oublierait à la main :

1. IL NE REDIMENSIONNE RIEN. Le sujet fait 62 px de haut, soit l'échelle du jeu
   (le héros en fait 59 — cf. « L'ÉCHELLE DES PERSONNAGES » dans
   docs/concept.md). Réduire du pixel art d'un facteur non entier casse les
   traits d'un pixel ; ici il n'y a rien à faire, Brioche a généré à la bonne
   taille.

2. IL GARDE LE CALAGE DE LA SOURCE. Les 8 images du GIF sont déjà alignées entre
   elles dans leur toile de 128×128. On calcule donc UN SEUL décalage, depuis
   l'image de face, et on l'applique aux 8. Recadrer chaque image sur son propre
   sujet ferait au contraire dandiner le corps à mesure que le sac à dos entre
   dans le champ.

3. IL POSE LES PIEDS AU MÊME ENDROIT QUE L'ANCIENNE PLANCHE (ligne SOL), ET
   GARDE SA CASE DE 104×88. C'est pour ça que les cinq PNJ rétrécissent de 83 à
   62 px SANS BOUGER D'UN PIXEL : la case est juste plus grande que le sujet, et
   le vide autour ne coûte rien. Changer la taille de la case obligerait à
   recalculer à la main la position et la boîte d'obstacle des cinq PNJ dans
   principal.js — beaucoup de risque pour aucun gain.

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

# L'ordre des 4 orientations tel qu'il sort du GIF. On ne réordonne PAS : le
# tableau `regard` de jeu/data/pnj.js pointe directement dedans.
# Établi par la MESURE, pas à l'œil : la case 0 porte 204 px de PEAU (visage et
# mains) contre 50 à la case 2 — c'est ce qui sépare la face du dos, que la
# silhouette seule confond. Les cases 1 et 3 se recouvrent à 92 % une fois l'une
# retournée : ce sont bien les deux profils.
REGARD = {"bas": 0, "droite": 1, "haut": 2, "gauche": 3}


def charger(chemin):
    im = Image.open(chemin)
    return [f.convert("RGBA") for f in ImageSequence.Iterator(im)]


def boite(a):
    ys, xs = np.where(a[..., 3] > 16)
    return xs.min(), xs.max(), ys.min(), ys.max()


def monter(images):
    if len(images) != len(REGARD):
        raise SystemExit(f"⛔ {len(images)} images dans le GIF : il en faut {len(REGARD)} "
                         "(face, profil droit, dos, profil gauche)")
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
    # Seuil à 85 % et pas 90 : le personnage porte des objets ASYMÉTRIQUES (une
    # lanterne d'un côté, une hache de l'autre, un bâton de marche). Ils ne se
    # reflètent pas, donc les deux profils ne peuvent pas coïncider parfaitement.
    # En dessous de 85 %, en revanche, c'est que deux vues ont été interverties.
    print(f"   profils gauche/droite : miroirs à {rec*100:.1f} % "
          f"({'cohérent' if rec > 0.85 else '⛔ SUSPECT — deux vues interverties ?'})")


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
    print("    anims: { debout: { frames: [0], ips: 1, boucle: true } },")
    if args.verifier:
        print()
        verifier(chemin)


if __name__ == "__main__":
    main()
