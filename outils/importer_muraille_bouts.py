#!/usr/bin/env python3.13
"""Monte les QUATRE BOUTS À TOUR de la muraille, qui ferment un mur qui s'arrête.

    python3.13 outils/importer_muraille_bouts.py

POURQUOI UN SCRIPT À PART
-------------------------
Le gros du kit vient d'un seul dessin, `muraille-cadre.webp`, monté par
`outils/importer_muraille.py` : les deux pans courants et les quatre angles.
Mais un CADRE n'a que des angles — il n'y a pas, dedans, de mur qui s'arrête
net et se termine par une tour. Ces quatre bouts-là viennent donc d'une
planche à eux, `muraille-tours.webp` :

  muraille-h-tour-g / -d   un mur horizontal qui finit par une tour
  muraille-v-tour-h / -b   un mur vertical qui finit par une tour

⚠ MÊME TRAIT QUE LE CADRE DEPUIS LE 17/12/2026. Avant, ces quatre bouts
étaient découpés dans les deux anciennes planches (`muraille-horizontale.webp`
et `muraille-verticale.webp`), qui n'avaient ni le même trait ni la même
échelle que le cadre : un bloc de créneau y faisait 76 px d'un côté, 56 de
l'autre, et mis côte à côte sur un mur droit, ça se voyait. Brioche a redessiné
les quatre bouts dans le style du cadre — c'était justement ce qui était noté
comme « à demander » dans `images/batiments/LISEZMOI.md`. Les deux anciennes
planches ne servent plus à rien et restent dans `sources/` pour mémoire.

⚠ ON NE LES MET PAS À LA MÊME ÉCHELLE, ON LES MET AU MÊME RACCORD. Même au bon
trait, une pièce dessinée à part n'a pas l'épaisseur exacte du cadre : mesuré
sur cette planche, le bras horizontal fait 213 px et les deux bras verticaux
184 et 171 — 7 % d'écart entre eux. Chaque bras est donc mesuré sur SA PARTIE
DROITE (jamais sur une tour, jamais sur un bout qui s'amincit) et ramené à la
tranche de référence. Ces deux tranches sont celles du CADRE : c'est lui qui
fait loi, et elles sont recopiées ici depuis `importer_muraille.py`.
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
# LES DEUX TRANCHES DE RÉFÉRENCE, recopiées de `importer_muraille.py` : c'est
# le cadre qui les fixe. Si elles changent là-bas, elles changent ici, sinon
# les bouts ne raccordent plus sur les pans.
HAUT_MUR = 160            # épaisseur moyenne d'un bras horizontal
LARG_MUR = 124            # épaisseur moyenne d'un bras vertical (chemin de ronde)

# Les pièces de la planche, DANS L'ORDRE où le découpage les trouve
# (de haut en bas par bandes de 100 px, puis de gauche à droite).
#   nom      : le fichier écrit, et l'id du catalogue
#   bras_h   : la tranche en x (fraction de la largeur) où mesurer la hauteur
#              du bras horizontal — None s'il n'y en a pas
#   bras_v   : la tranche en y où mesurer la largeur du bras vertical
#   cases    : ("x", n) ou ("y", n) force la pièce à n cases pile dans le sens
#              où on la répète (uniquement les pans courants)
# ⚠ LES TRANCHES ÉVITENT LA TOUR ET LES BOUTS. Mesurée sur toute la pièce, la
# « hauteur du mur » d'un bout à tour serait celle de la tour, drapeau compris.
# Chaque tranche est relevée sur le profil de la pièce : pour `h-tour-g`, les
# colonnes du bras donnent 211 à 217 px, celles de la tour 238 à 329.
PLANCHES = {
    "muraille-tours.webp": [
        dict(nom="muraille-h-tour-g", bras_h=(0.50, 0.98), bras_v=None, garde=True),
        dict(nom="muraille-h-tour-d", bras_h=(0.02, 0.48), bras_v=None, garde=True),
        dict(nom="muraille-v-tour-h", bras_h=None, bras_v=(0.52, 0.88), garde=True),
        dict(nom="muraille-v-tour-b", bras_h=None, bras_v=(0.10, 0.30), garde=True),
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
            if not spec.get("garde"):
                continue   # le cadre fournit cette pièce-là, on ne l'écrase pas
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
            # Seulement les bouts : les pans courants de cette table servent à
            # ne pas perdre le compte au détourage, mais le fichier qui porte
            # leur nom vient du CADRE et se mesure autrement.
            if not spec.get("garde"):
                continue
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
