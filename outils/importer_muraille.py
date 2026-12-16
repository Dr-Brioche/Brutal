#!/usr/bin/env python3.13
"""Découpe les PLANCHES DE MURAILLE et met chaque pièce à la taille du jeu.

    python3.13 outils/importer_muraille.py [--verifier]

Le générateur rend la muraille par PLANCHES : plusieurs pièces posées côte à
côte sur un même fond transparent. Ce script les détoure **une par une**, les
met toutes à la même échelle, et écrit `images/batiments/muraille-*.png`.

LES PLANCHES (dans images/batiments/sources/) :
  muraille-horizontale.webp  le mur vu de FACE   : bout gauche, pan courant, bout droit
  muraille-angles.webp       les quatre ANGLES   : nord-ouest, nord-est, sud-ouest, sud-est
  muraille-verticale.webp    le mur vu de DESSUS : bout haut, pan courant, bout bas

POURQUOI DEUX VUES. Un mur qui court d'est en ouest montre sa FACE (on voit sa
hauteur, ses contreforts). Un mur qui court du nord au sud montre son DESSUS
(on voit le chemin de ronde entre ses deux parapets). C'est la même convention
que les portes de quartier (`-flanc-g`, `-flanc-d`, `-dos`) : en élévation, la
caméra ne tourne pas, c'est le dessin qui change selon le sens du mur.

LE SEUL VRAI PROBLÈME : LES RACCORDS
------------------------------------
Les trois planches ne sont PAS dessinées à la même échelle (un bloc de
créneau fait 76 px sur l'une, 56 sur l'autre, 86 sur la troisième), et le
générateur dérive même d'une pièce à l'autre d'une même planche. Mis bout à
bout tels quels, les morceaux font une MARCHE au raccord — et une marche de
10 px sur un mur, ça se voit tout de suite.

On ne met donc PAS toutes les pièces à la même échelle : on les met au même
RACCORD. Deux mesures, prises sur la partie DROITE de chaque bras (jamais sur
une tour, jamais sur un bout qui s'amincit) :

  - un bras HORIZONTAL est mis à `HAUT_MUR` px de haut  (la hauteur du mur) ;
  - un bras VERTICAL   est mis à `LARG_MUR` px de large (le chemin de ronde).

Un angle a les deux : il est donc redimensionné un chouïa différemment en x et
en y (moins de 2 %, invisible) pour tomber juste des deux côtés. Les pans
courants, eux, sont en plus arrondis à un nombre ENTIER de cases dans le sens
où on les répète — sinon deux pans l'un derrière l'autre décalent la grille.

L'ÉCHELLE : 160 px de haut, soit 5 cases
----------------------------------------
Mesurée contre deux repères du jeu : le nain (52 px) et la porte de quartier
(192 px). À 160 px, la muraille fait trois nains de haut et reste plus basse
que la porte — c'est ce qu'on veut : le corps de garde doit DOMINER la
courtine, sinon la porte ne se lit plus comme une entrée. (Essayée à 128 px :
les créneaux devenaient deux fois plus petits que les blocs de la porte, la
muraille faisait maquette.)
"""

import argparse
import pathlib
import sys
from collections import deque

import numpy as np
from PIL import Image

RACINE = pathlib.Path(__file__).resolve().parent.parent
BAT = RACINE / "images" / "batiments"
SOURCES = BAT / "sources"

TUILE = 32
HAUT_MUR = 5 * TUILE      # 160 px : hauteur d'un mur vu de face
LARG_MUR = 3.5 * TUILE    # 112 px : largeur d'un mur vu de dessus

# Les pièces de chaque planche, DANS L'ORDRE où le découpage les trouve
# (de haut en bas, puis de gauche à droite).
#   nom      : le fichier écrit, et l'id du catalogue
#   bras_h   : la tranche en x (fraction de la largeur) où mesurer la hauteur
#              du bras horizontal — None s'il n'y en a pas
#   bras_v   : la tranche en y où mesurer la largeur du bras vertical
#   cases    : ("x", n) ou ("y", n) force la pièce à n cases pile dans le sens
#              où on la répète (uniquement les pans courants)
PLANCHES = {
    "muraille-horizontale.webp": [
        dict(nom="muraille-h-tour-g", bras_h=(0.40, 0.98), bras_v=None),
        dict(nom="muraille-h",        bras_h=(0.03, 0.97), bras_v=None, cases=("x", 15)),
        dict(nom="muraille-h-tour-d", bras_h=(0.02, 0.65), bras_v=None),
    ],
    "muraille-angles.webp": [
        dict(nom="muraille-angle-no", bras_h=(0.50, 0.97), bras_v=(0.70, 0.98)),
        dict(nom="muraille-angle-ne", bras_h=(0.03, 0.55), bras_v=(0.70, 0.98)),
        dict(nom="muraille-angle-so", bras_h=(0.55, 0.98), bras_v=(0.02, 0.28)),
        dict(nom="muraille-angle-se", bras_h=(0.03, 0.48), bras_v=(0.02, 0.30)),
    ],
    "muraille-verticale.webp": [
        dict(nom="muraille-v-tour-h", bras_h=None, bras_v=(0.50, 0.98)),
        dict(nom="muraille-v",        bras_h=None, bras_v=(0.03, 0.97), cases=("y", 14)),
        dict(nom="muraille-v-tour-b", bras_h=None, bras_v=(0.02, 0.55)),
    ],
}


def pieces(im, seuil=20, marge=4, mini=2000):
    """Les morceaux séparés d'une planche. La `marge` recolle au passage ce qui
    ne se touche pas tout à fait — un drapeau claque à côté de sa hampe, une
    flamme flotte au-dessus de son brasero, et ce sont bien des morceaux de la
    même pièce."""
    a = np.array(im.convert("RGBA"))[..., 3] > seuil
    d = a.copy()
    for dy in range(-marge, marge + 1):
        for dx in range(-marge, marge + 1):
            d |= np.roll(np.roll(a, dy, 0), dx, 1)
    H, W = a.shape
    lab = np.zeros((H, W), np.int32)
    n = 0
    for y in range(H):
        for x in range(W):
            if d[y, x] and lab[y, x] == 0:
                n += 1
                f = deque([(y, x)])
                lab[y, x] = n
                while f:
                    cy, cx = f.popleft()
                    for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
                        if 0 <= ny < H and 0 <= nx < W and d[ny, nx] and lab[ny, nx] == 0:
                            lab[ny, nx] = n
                            f.append((ny, nx))
    boites = []
    for i in range(1, n + 1):
        ys, xs = np.where((lab == i) & a)
        if len(ys) < mini:
            continue
        boites.append((int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())))
    # de haut en bas (par bandes de 100 px), puis de gauche à droite
    boites.sort(key=lambda b: (b[1] // 100, b[0]))
    return boites


def section(im, sens, a, b):
    """L'épaisseur MOYENNE du bras, mesurée entre les fractions a et b.
    La moyenne, pas le maximum : les créneaux font osciller le bord d'une
    dizaine de pixels, et un maximum se calerait sur une bosse."""
    m = np.array(im.convert("RGBA"))[..., 3] > 128
    H, W = m.shape
    mesures = []
    if sens == "h":   # hauteur, colonne par colonne
        for x in range(int(a * W), int(b * W)):
            ys = np.where(m[:, x])[0]
            if len(ys):
                mesures.append(ys.max() - ys.min() + 1)
    else:             # largeur, ligne par ligne
        for y in range(int(a * H), int(b * H)):
            xs = np.where(m[y])[0]
            if len(xs):
                mesures.append(xs.max() - xs.min() + 1)
    if not mesures:
        raise SystemExit("⛔ bras introuvable : la tranche de mesure est vide")
    return float(np.mean(mesures))


def monter(verbeux=True):
    ecrits = []
    for planche, attendu in PLANCHES.items():
        src = SOURCES / planche
        if not src.exists():
            raise SystemExit(f"⛔ planche absente : {src.relative_to(RACINE)}")
        im = Image.open(src).convert("RGBA")
        boites = pieces(im)
        if len(boites) != len(attendu):
            raise SystemExit(
                f"⛔ {planche} : {len(boites)} morceau(x) détouré(s), "
                f"{len(attendu)} attendu(s). La planche a changé — "
                f"il faut remettre à jour la table PLANCHES.")
        if verbeux:
            print(f"--- {planche}")
        for b, spec in zip(boites, attendu):
            p = im.crop((b[0], b[1], b[2] + 1, b[3] + 1))
            sx = sy = None
            detail = []
            if spec["bras_h"]:
                h = section(p, "h", *spec["bras_h"])
                sy = HAUT_MUR / h
                detail.append(f"mur {h:.0f}→{HAUT_MUR:.0f}")
            if spec["bras_v"]:
                w = section(p, "v", *spec["bras_v"])
                sx = LARG_MUR / w
                detail.append(f"ronde {w:.0f}→{LARG_MUR:.0f}")
            # une seule mesure : on garde les proportions
            sx = sx if sx is not None else sy
            sy = sy if sy is not None else sx
            L, H = round(p.width * sx), round(p.height * sy)
            if spec.get("cases"):
                axe, n = spec["cases"]
                if axe == "x":
                    L = n * TUILE
                else:
                    H = n * TUILE
                detail.append(f"arrondi à {n} cases en {axe}")
            out = p.resize((L, H), Image.LANCZOS)
            f = BAT / f"{spec['nom']}.png"
            out.save(f)
            ecrits.append((spec["nom"], L, H))
            if verbeux:
                print(f"  {spec['nom']:18s} {p.width:4d}×{p.height:4d} → {L:3d}×{H:3d} px"
                      f"  ({L/TUILE:5.2f}×{H/TUILE:5.2f} cases)   {' · '.join(detail)}")
    return ecrits


def verifier():
    """Les raccords : toutes les pièces doivent présenter la MÊME tranche à
    leurs voisines, sinon le mur fait une marche. On remesure sur le fichier
    de sortie, pas sur la source."""
    souci = 0
    for planche, attendu in PLANCHES.items():
        for spec in attendu:
            f = BAT / f"{spec['nom']}.png"
            if not f.exists():
                print(f"  ⛔ {spec['nom']} : absent")
                souci += 1
                continue
            im = Image.open(f)
            for cle, sens, cible in (("bras_h", "h", HAUT_MUR), ("bras_v", "v", LARG_MUR)):
                if not spec[cle]:
                    continue
                m = section(im, sens, *spec[cle])
                ecart = m - cible
                etat = "OK" if abs(ecart) <= 2 else "⛔"
                if etat == "⛔":
                    souci += 1
                quoi = "hauteur du mur " if sens == "h" else "chemin de ronde"
                print(f"  {spec['nom']:18s} {quoi} {m:6.1f} px  (visé {cible:.0f}, "
                      f"écart {ecart:+.1f})  → {etat}")
    print("✔ toutes les pièces se raccordent" if not souci else f"⛔ {souci} raccord(s) faux")
    return 1 if souci else 0


def main():
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--verifier", action="store_true",
                    help="remesure les raccords des pièces déjà montées")
    a = ap.parse_args()
    if a.verifier:
        return verifier()
    monter()
    print("\nÀ déclarer dans jeu/data/batiments.js (famille « muraille »).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
