#!/usr/bin/env python3.13
"""Monte la planche du HÉROS DE LA CARTE depuis les GIF de Brioche.

Deux sources, toutes deux produites par PixelLab :

  · `rotation.gif` — le TOUR SUR SOI-MÊME (8 orientations à 45°, 64×64). On n'en
    garde que les 4 cardinales, et seulement pour la pose À L'ARRÊT : le jeu ne
    déplace le héros que dans 4 directions.
  · `marche-<direction>.gif` — un CYCLE DE MARCHE par direction (6 images).

Disposition de la planche produite — 7 colonnes × 4 lignes :

    colonne 0        = DEBOUT (tirée du tour sur soi-même)
    colonnes 1 à 6   = le cycle de marche
    lignes           = bas / gauche / droite / haut  (constante LIGNE de heros.js)

Pourquoi une colonne « debout » à part : sans elle, le héros à l'arrêt resterait
figé sur une image du cycle, donc une jambe en l'air ou les pieds écartés. Un
bonhomme immobile doit se tenir droit.

TROIS CALAGES que ce script fait et qu'on raterait à la main :

1. UNE SEULE LIGNE DE SOL pour tout le monde (SOL). Les pieds du héros arrêté,
   ceux de chaque image de marche et ceux de chaque direction tombent au même
   pixel — sinon il sautille en changeant de sens, ou décolle en se mettant à
   marcher. C'est aussi ce qui garde son ombre, sa boîte de collision et les
   planches d'arme à leur place.
2. UN SEUL DÉCALAGE HORIZONTAL par cycle, calé sur la pose debout de la même
   direction. Recadrer chaque image sur son propre sujet ferait dandiner le
   corps au rythme des bras ; et caler le cycle ailleurs que sur la pose debout
   ferait sauter le héros de côté au premier pas.
3. AUCUN REDIMENSIONNEMENT. Les sources sont déjà à la bonne hauteur (~59 px,
   cf. « L'ÉCHELLE DES PERSONNAGES » dans docs/concept.md). Réduire du pixel art
   d'un facteur non entier casse les traits d'un pixel.

Usage :
    python3.13 outils/importer_heros.py --verifier
"""

import argparse
import pathlib

import numpy as np
from PIL import Image, ImageSequence

CASE = 64
SOL = 63            # ligne des pieds dans la case. La changer décalerait le héros
                    # par rapport à son ombre, à sa boîte de collision et aux armes.
POSES = 7           # 1 debout + 6 de marche  → doit correspondre à heros.js
DOSSIER = "images/heros/sources-nain"
SORTIE = "images/heros/nain.png"

# Les 4 cardinales dans le tour sur soi-même. Sens établi par la MESURE :
# les silhouettes 1/7, 2/6 et 3/5 se recouvrent à 100 % une fois retournées, et
# la case 0 porte 313 px de PEAU (visage + mains) contre 150 à la case 4 — c'est
# ce qui distingue la face du dos, que la silhouette seule confond.
REGARD = {"bas": 0, "droite": 2, "haut": 4, "gauche": 6}

# L'ordre des LIGNES de la planche == constante LIGNE de jeu/entities/heros.js.
LIGNES = ["bas", "gauche", "droite", "haut"]


def charger(chemin):
    return [f.convert("RGBA") for f in ImageSequence.Iterator(Image.open(chemin))]


def boite(f):
    a = np.asarray(f)
    ys, xs = np.where(a[..., 3] > 16)
    return xs.min(), xs.max(), ys.min(), ys.max()


def calage(images):
    """Le bas et le centre horizontal d'un GROUPE d'images, pris ensemble."""
    b = [boite(f) for f in images]
    return max(x[3] for x in b), (min(x[0] for x in b) + max(x[1] for x in b)) // 2


def monter(tour, marches):
    planche = Image.new("RGBA", (CASE * POSES, CASE * len(LIGNES)), (0, 0, 0, 0))
    rapport = []
    for l, nom in enumerate(LIGNES):
        debout = tour[REGARD[nom]]
        bas_d, cx_d = calage([debout])
        poser(planche, debout, 0, l, CASE // 2 - cx_d, SOL - bas_d, nom, "debout")

        cycle = marches.get(nom)
        if not cycle:
            # Pas (encore) de marche pour cette direction : on répète la pose
            # debout. Le héros glissera, mais rien ne casse — et le jour où le
            # GIF arrive, c'est une ligne de plus dans MARCHES.
            for p in range(1, POSES):
                poser(planche, debout, p, l, CASE // 2 - cx_d, SOL - bas_d, nom, "debout")
            rapport.append(f"   {nom:7} : pas de cycle de marche (pose debout répétée)")
            continue
        if len(cycle) != POSES - 1:
            raise SystemExit(f"⛔ « {nom} » : {len(cycle)} images de marche, il en faut {POSES-1}")
        bas_m, cx_m = calage(cycle)
        # Le cycle est calé sur la POSE DEBOUT de la même direction : le héros ne
        # doit pas sauter de côté ni décoller au premier pas.
        for p, f in enumerate(cycle, start=1):
            poser(planche, f, p, l, CASE // 2 - cx_m, SOL - bas_m, nom, f"marche {p}")
        rapport.append(f"   {nom:7} : debout + {len(cycle)} images de marche")
    return planche, rapport


def poser(planche, f, pose, ligne, dx, dy, nom, quoi):
    x0, x1, y0, y1 = boite(f)
    if not (0 <= x0 + dx and x1 + dx < CASE and 0 <= y0 + dy and y1 + dy < CASE):
        raise SystemExit(f"⛔ « {nom} / {quoi} » déborde de la case de {CASE} px "
                         f"(sujet {x1-x0+1}×{y1-y0+1}) — agrandir la case plutôt que rogner")
    planche.alpha_composite(f, (pose * CASE + dx, ligne * CASE + dy))


def verifier(chemin):
    a = np.asarray(Image.open(chemin).convert("RGBA")).astype(int)
    print(f"  {a.shape[1]//CASE} poses × {a.shape[0]//CASE} directions, cases de {CASE}×{CASE}")
    for l, nom in enumerate(LIGNES):
        pieds, hauts, bouge = [], [], 0
        ref = None
        for p in range(a.shape[1] // CASE):
            c = a[l*CASE:(l+1)*CASE, p*CASE:(p+1)*CASE]
            ys, xs = np.where(c[..., 3] > 16)
            pieds.append(ys.max()); hauts.append(ys.max()-ys.min()+1)
            if ref is None: ref = c
            elif not np.array_equal(c, ref): bouge += 1
        # La LIGNE DE SOL est le point le plus bas du cycle, pas celui de chaque
        # image : quand une jambe se lève, le pied le plus bas REMONTE — c'est la
        # marche, pas un défaut. Ce qu'on vérifie, c'est donc : la pose debout
        # touche le sol exactement, aucune image ne passe SOUS la ligne, et le
        # cycle la touche au moins une fois (sinon il flotte).
        assert pieds[0] == SOL, f"⛔ « {nom} » : la pose debout est à y={pieds[0]}, pas {SOL}"
        assert max(pieds) <= SOL, f"⛔ « {nom} » : une pose passe sous le sol ({max(pieds)})"
        assert max(pieds[1:]) == SOL, f"⛔ « {nom} » : le cycle de marche flotte au-dessus du sol"
        print(f"   {nom:7} debout y={pieds[0]} · marche y={min(pieds[1:])}→{max(pieds[1:])} "
              f"(le pied se lève de {SOL-min(pieds[1:])} px) · hauteurs {min(hauts)}-{max(hauts)} px "
              f"· {bouge} poses distinctes")
    g = a[1*CASE:2*CASE, 0:CASE, 3] > 16
    d = (a[2*CASE:3*CASE, 0:CASE, 3] > 16)[:, ::-1]
    rec = max(np.logical_and(g, np.roll(d, k, axis=1)).sum() /
              max(np.logical_or(g, np.roll(d, k, axis=1)).sum(), 1) for k in range(-6, 7))
    print(f"   profils gauche/droite (debout) : miroirs à {rec*100:.1f} % "
          f"({'cohérent' if rec > 0.9 else '⛔ SUSPECT'})")


def main():
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--dossier", default=DOSSIER)
    ap.add_argument("--sortie", default=SORTIE)
    ap.add_argument("--verifier", action="store_true")
    args = ap.parse_args()

    d = pathlib.Path(args.dossier)
    tour = charger(d / "rotation.gif")
    marches = {nom: charger(d / f"marche-{nom}.gif")
               for nom in LIGNES if (d / f"marche-{nom}.gif").exists()}
    planche, rapport = monter(tour, marches)
    chemin = pathlib.Path(args.sortie)
    planche.save(chemin, optimize=True)
    print(f"{chemin}  {planche.width}×{planche.height}  {chemin.stat().st_size/1024:.1f} Ko")
    print("\n".join(rapport))
    if args.verifier:
        print()
        verifier(chemin)


if __name__ == "__main__":
    main()
