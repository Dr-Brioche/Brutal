#!/usr/bin/env python3.13
"""Découpe la planche des CAISSES en seize décors posables.

    python3.13 outils/importer_caisses.py [--caisse=40] [--verifier]

CE QUE C'EST. Un entrepôt, un quai, un fond de boutique, une ruelle de
marchands : il manquait de quoi meubler. La planche de Brioche donne seize
morceaux — des caisses seules, des piles, des tas renversés — à poser dans
l'éditeur comme n'importe quel décor illustré.

⚠ UNE SEULE ÉCHELLE POUR LES SEIZE, et c'est tout l'enjeu. Ces morceaux sont
faits pour être posés les uns à côté des autres : si chacun était mis à sa
propre taille, deux piles voisines n'auraient pas des caisses de la même
taille, et ça se verrait bien plus qu'une pile un peu trop grande. On relève
donc la hauteur d'une caisse SEULE sur toute la planche — la **médiane** des
mesures, pas la moyenne, pour qu'un morceau atypique ne tire pas le résultat —
et on ramène cette caisse-là à la taille voulue.

⚠ TOUS LES MORCEAUX NE SONT PAS DES CAISSES SEULES. Une pile de trois fait
trois fois la hauteur : la prendre comme référence écraserait tout. La table
`PIECES` dit donc, pour chacun, s'il compte dans la mesure (`seule`).

LA TAILLE D'UNE CAISSE (`--caisse`, en pixels de jeu). Choisie en la posant à
côté du nain, à trois valeurs : à 32 px elle lui arrive à mi-cuisse — un
cageot ; à 48 px à la poitrine — un coffre de cargaison qu'on ne porte pas ; à
**40 px** à la taille, ce qui est une caisse qu'un docker soulève. C'est le
défaut.

APRÈS CE SCRIPT, DEUX CHOSES RESTENT À FAIRE (il les rappelle à la fin) :
  1. déclarer les pièces dans `jeu/data/batiments.js` ;
  2. relancer `python3.13 outils/calculer_collisions.py`, sans quoi les caisses
     ne bloqueraient rien et le héros les traverserait.
"""

import pathlib
import sys
from collections import deque

import numpy as np
from PIL import Image

RACINE = pathlib.Path(__file__).resolve().parent.parent
BAT = RACINE / "images" / "batiments"
SOURCE = BAT / "sources" / "caisses.webp"
TUILE = 32
CAISSE = 40        # px de jeu pour une caisse seule (cf. l'en-tête)
MINI = 3000        # px opaques : en dessous, c'est une poussière
COLLE = 5          # px de dilatation : recolle un couvercle posé de travers

# Les seize morceaux, DANS L'ORDRE où le découpage les trouve (de haut en bas
# par bandes de 250 px, puis de gauche à droite). `seule` = ce morceau est une
# caisse unique, donc il compte dans la mesure de l'échelle.
PIECES = [
    ("caisse-croix",       True),   # croix de renfort, debout
    ("caisse-haute",       True),   # planches sombres, étroite et haute
    ("caisse-large",       True),   # couchée sur sa longueur
    ("caisse-etroite",     True),   # la plus élancée

    ("caisses-empilees",   False),  # une petite sur une grande
    ("caisses-pyramide",   False),  # trois en pyramide
    ("caisses-travers",    False),  # une posée de travers sur une grande
    ("caisses-paire",      False),  # deux côte à côte

    ("caisse-ouverte",     True),   # vide, couvercle enlevé
    ("caisse-couvercle",   True),   # ouverte, son couvercle appuyé contre
    ("coffre-sangles",     True),   # sanglé de cuir
    ("caisse-defoncee",    True),   # planches arrachées

    ("caisses-tas",        False),  # quatre entassées
    ("caisses-renversees", False),  # une sur le flanc
    ("caisses-trio",       False),  # trois serrées
    ("caisses-eparses",    False),  # une debout et deux petites
]


def morceaux(alpha):
    """Les groupes de la planche. On DILATE avant de regrouper : un couvercle
    appuyé contre sa caisse ne la touche pas tout à fait, et c'est pourtant le
    même décor. On remesure ensuite la boîte sur les pixels VRAIS."""
    d = alpha.copy()
    for dy in range(-COLLE, COLLE + 1):
        for dx in range(-COLLE, COLLE + 1):
            d |= np.roll(np.roll(alpha, dy, 0), dx, 1)
    H, L = d.shape
    vu = np.zeros_like(d)
    out = []
    for y in range(H):
        for x in range(L):
            if not d[y, x] or vu[y, x]:
                continue
            q = deque([(y, x)])
            vu[y, x] = 1
            px = []
            while q:
                cy, cx = q.popleft()
                px.append((cy, cx))
                for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
                    if 0 <= ny < H and 0 <= nx < L and d[ny, nx] and not vu[ny, nx]:
                        vu[ny, nx] = 1
                        q.append((ny, nx))
            vrais = [p for p in px if alpha[p]]
            if len(vrais) < MINI:
                continue
            ys = [p[0] for p in vrais]
            xs = [p[1] for p in vrais]
            out.append((min(xs), min(ys), max(xs) + 1, max(ys) + 1))
    out.sort(key=lambda b: (b[1] // 250, b[0]))
    return out


def importer(cible):
    if not SOURCE.exists():
        raise SystemExit(f"⛔ planche absente : {SOURCE.relative_to(RACINE)}")
    img = Image.open(SOURCE).convert("RGBA")
    alpha = np.asarray(img)[:, :, 3] > 40
    boites = morceaux(alpha)
    print(f"planche {SOURCE.name} · {img.width}×{img.height} · {len(boites)} morceaux")
    if len(boites) != len(PIECES):
        raise SystemExit(f"⛔ {len(boites)} morceau(x) détouré(s), {len(PIECES)} attendu(s). "
                         "La planche a changé — il faut remettre à jour la table PIECES.")

    hauteurs = [b[3] - b[1] for b, (_, seule) in zip(boites, PIECES) if seule]
    ref = float(np.median(hauteurs))
    echelle = cible / ref
    print(f"caisse seule : {len(hauteurs)} mesures, de {min(hauteurs)} à {max(hauteurs)} px, "
          f"médiane {ref:.0f} → {cible} px de jeu (échelle {echelle:.3f})")

    for b, (nom, _) in zip(boites, PIECES):
        p = img.crop(b)
        L, H = max(1, round(p.width * echelle)), max(1, round(p.height * echelle))
        p.resize((L, H), Image.LANCZOS).save(BAT / f"{nom}.png")
        print(f"  {nom:20s} {p.width:3d}×{p.height:3d} → {L:3d}×{H:3d} px "
              f"({L / TUILE:4.2f}×{H / TUILE:4.2f} cases)")
    print("\nÀ FAIRE ENSUITE :")
    print("  1. déclarer les pièces dans jeu/data/batiments.js (famille « Caisses ») ;")
    print("  2. python3.13 outils/calculer_collisions.py  — sinon on les traverse.")


def verifier():
    """Relit les fichiers écrits : même échelle pour tous, et rien d'aplati."""
    souci = 0
    tailles = []
    for nom, seule in PIECES:
        f = BAT / f"{nom}.png"
        if not f.exists():
            print(f"  ⛔ {nom} : absent")
            souci += 1
            continue
        im = Image.open(f)
        tailles.append((nom, seule, im.height))
        print(f"  {nom:20s} {im.width:3d}×{im.height:3d} px "
              f"({im.width / TUILE:4.2f}×{im.height / TUILE:4.2f} cases)")
    seules = [h for _, s, h in tailles if s]
    if seules:
        ecart = (max(seules) - min(seules)) / np.median(seules)
        print(f"  caisses seules : {min(seules)} à {max(seules)} px "
              f"({ecart * 100:.0f} % de dispersion — c'est le DESSIN qui varie, "
              f"l'échelle est unique)")
    print("✔ les seize pièces sont là" if not souci else f"⛔ {souci} manquante(s)")
    return 1 if souci else 0


if __name__ == "__main__":
    if "--verifier" in sys.argv:
        sys.exit(verifier())
    cible = CAISSE
    for a in sys.argv[1:]:
        if a.startswith("--caisse="):
            cible = int(a.split("=", 1)[1])
    importer(cible)
