#!/usr/bin/env python3.13
"""Monte les QUATRE VUES de la PORTE DE MURAILLE (face, dos, deux flancs).

    python3.13 outils/importer_muraille_portes.py [--verifier]

POURQUOI UNE PORTE DE PLUS. Le jeu avait déjà quatre portes de quartier, mais
leur pierre est GRISE alors que celle du kit de muraille est MAUVE : posées
l'une contre l'autre, les deux ne se fondent pas — c'était noté comme un défaut
ouvert dans `images/batiments/LISEZMOI.md`. Celle-ci est dessinée dans la
pierre de la muraille. Les portes de quartier restent : elles sont liées aux
cartes existantes, et ce sont deux objets différents.

LES QUATRE VUES, et quand on pose laquelle — c'est la règle générale des
portes, elle n'est pas propre à celle-ci :

    bord NORD        la FACE      on voit son arche, on monte dedans
    bord SUD         le DOS       elle sort du cadre par le bas
    bord EST/OUEST   un FLANC     à cheval sur le bord, coupée net

⚠ LA VUE DE FLANC MONTRE ENFIN UNE OUVERTURE. L'ancienne ne montrait qu'un pan
de mur avec sa lanterne : rien n'y disait « passage », et seuls les deux seuils
posés dessus portaient l'information. Celle-ci a une ouverture éclairée visible
de biais — c'était exactement ce qui était demandé dans le LISEZMOI.

⚠ ON RACCORDE, ON N'UNIFORMISE PAS. Les quatre vues viennent de la même
planche, mais elles ne se raccordent pas au même pan : la face et le dos se
posent entre deux `muraille-h`, les flancs entre deux `muraille-v`. Chaque vue
est donc ramenée à la taille du pan QU'ELLE TOUCHE — la hauteur de `muraille-h`
pour les deux premières, la largeur de `muraille-v` pour les deux autres. Les
deux facteurs qui en sortent diffèrent de 15 %, parce que le dessin des flancs
est un peu plus gros relativement. C'est le même arbitrage que pour les bouts à
tour : un raccord juste vaut mieux qu'une échelle uniforme, puisqu'on ne voit
jamais une face et un flanc côte à côte (une carte a un bord nord OU un bord
est).

L'échelle a d'abord été jugée À L'ŒIL, en montant pan + porte + pan à trois
valeurs : à 40 % les blocs de la porte ont la taille de ceux du pan, à 45 et
50 % ils sont visiblement plus gros. Les deux règles ci-dessus retombent
dessus (0,393 et 0,454), ce qui est la vérification qu'on cherchait. On ne les
a PAS calées sur un pas de blocs mesuré : l'autocorrélation ne prend pas sur
ces pièces, qui sont des blocs pleins et non des silhouettes découpées
(corrélations de 0,18 à 0,33, donc du bruit).

⚠ DEUX PIÈCES DE LA PLANCHE SE TOUCHENT. Le bas de la vue de dos et le haut du
flanc droit partagent deux lignes de pixels : un détourage par connexité en
fait un seul morceau, même sans dilatation. On coupe donc la planche en deux à
sa ligne la plus creuse avant de détourer. On y perd les deux lignes du sommet
des flancs — soit moins d'un pixel une fois réduit.
"""

import pathlib
import sys
from collections import deque

import numpy as np
from PIL import Image

RACINE = pathlib.Path(__file__).resolve().parent.parent
BAT = RACINE / "images" / "batiments"
SOURCE = BAT / "sources" / "muraille-portes.webp"
TUILE = 32
MINI = 4000

# Les quatre vues, dans l'ordre du découpage : la moitié haute de gauche à
# droite, puis la moitié basse.
#   nom     : le fichier écrit, et l'id du catalogue
#   pan     : la pièce de muraille à laquelle elle se raccorde
#   sens    : "h" = on cale sa HAUTEUR sur celle du pan ; "v" = sa LARGEUR
VUES = [
    ("muraille-porte",         "muraille-h", "h"),   # la face, bord nord
    ("muraille-porte-dos",     "muraille-h", "h"),   # le dos, bord sud
    ("muraille-porte-flanc-g", "muraille-v", "v"),   # lanterne à gauche
    ("muraille-porte-flanc-d", "muraille-v", "v"),   # lanterne à droite
]


def detourer(masque, decalage_y):
    H, L = masque.shape
    vu = np.zeros_like(masque)
    out = []
    for y in range(H):
        for x in range(L):
            if not masque[y, x] or vu[y, x]:
                continue
            q = deque([(y, x)])
            vu[y, x] = 1
            px = []
            while q:
                cy, cx = q.popleft()
                px.append((cy, cx))
                for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
                    if 0 <= ny < H and 0 <= nx < L and masque[ny, nx] and not vu[ny, nx]:
                        vu[ny, nx] = 1
                        q.append((ny, nx))
            if len(px) < MINI:
                continue
            ys = [p[0] for p in px]
            xs = [p[1] for p in px]
            out.append((min(xs), min(ys) + decalage_y, max(xs) + 1, max(ys) + 1 + decalage_y))
    out.sort(key=lambda b: b[0])
    return out


def morceaux(alpha):
    """Les quatre vues. On coupe la planche en deux AVANT de détourer : deux
    pièces se touchent sur deux lignes (cf. l'en-tête)."""
    lignes = alpha.sum(1)
    milieu = len(lignes) // 2
    fenetre = slice(int(milieu * 0.8), int(milieu * 1.2))
    ysep = int(np.argmin(lignes[fenetre])) + fenetre.start
    hauts = detourer(alpha[:ysep], 0)
    bas = detourer(alpha[ysep:], ysep)
    return ysep, hauts + bas


def mesure(im, sens, a=0.05, b=0.95):
    """La taille médiane de la silhouette : sa hauteur (sens « h ») ou sa
    largeur (sens « v »), relevée tranche par tranche. La médiane, pas le
    maximum : un créneau ou une lanterne se calerait sur une bosse."""
    m = np.asarray(im.convert("RGBA"))[..., 3] > 128
    H, W = m.shape
    v = []
    if sens == "h":
        for x in range(int(a * W), int(b * W)):
            ys = np.flatnonzero(m[:, x])
            if len(ys):
                v.append(ys.max() - ys.min() + 1)
    else:
        for y in range(int(a * H), int(b * H)):
            xs = np.flatnonzero(m[y])
            if len(xs):
                v.append(xs.max() - xs.min() + 1)
    if not v:
        raise SystemExit("⛔ silhouette vide : la tranche de mesure ne touche rien")
    return float(np.median(v))


def taille_pan(nom, sens):
    """La taille d'IMAGE du pan de muraille — pas celle de sa silhouette.
    C'est bien l'image qu'il faut : une porte se pose à côté d'un pan, et c'est
    l'encombrement qui doit coïncider, marges comprises."""
    im = Image.open(BAT / f"{nom}.png")
    return im.height if sens == "h" else im.width


def importer():
    if not SOURCE.exists():
        raise SystemExit(f"⛔ planche absente : {SOURCE.relative_to(RACINE)}")
    img = Image.open(SOURCE).convert("RGBA")
    alpha = np.asarray(img)[:, :, 3] > 40
    ysep, boites = morceaux(alpha)
    print(f"planche {SOURCE.name} · {img.width}×{img.height} · coupée à y={ysep} "
          f"· {len(boites)} morceaux")
    if len(boites) != len(VUES):
        raise SystemExit(f"⛔ {len(boites)} morceau(x), {len(VUES)} attendu(s). "
                         "La planche a changé — il faut remettre à jour la table VUES.")

    for b, (nom, pan, sens) in zip(boites, VUES):
        p = img.crop(b)
        cible = taille_pan(pan, sens)
        actuel = p.height if sens == "h" else p.width
        f = cible / actuel
        L, H = max(1, round(p.width * f)), max(1, round(p.height * f))
        p.resize((L, H), Image.LANCZOS).save(BAT / f"{nom}.png")
        quoi = "hauteur" if sens == "h" else "largeur"
        print(f"  {nom:24s} {p.width:3d}×{p.height:4d} → {L:3d}×{H:3d} px "
              f"({L / TUILE:4.2f}×{H / TUILE:4.2f} cases)   "
              f"{quoi} {actuel}→{cible} sur {pan} (×{f:.3f})")
    print("\nÀ FAIRE ENSUITE :")
    print("  1. déclarer les vues dans jeu/data/batiments.js (famille « Muraille ») ;")
    print("  2. python3.13 outils/calculer_collisions.py.")


def verifier():
    """Remesure sur les fichiers écrits : chaque vue doit présenter au pan
    qu'elle touche exactement son encombrement."""
    souci = 0
    for nom, pan, sens in VUES:
        f = BAT / f"{nom}.png"
        if not f.exists():
            print(f"  ⛔ {nom} : absent")
            souci += 1
            continue
        im = Image.open(f)
        cible = taille_pan(pan, sens)
        vu = im.height if sens == "h" else im.width
        ecart = vu - cible
        ok = abs(ecart) <= 2
        souci += 0 if ok else 1
        quoi = "hauteur" if sens == "h" else "largeur"
        print(f"  {nom:24s} {im.width:3d}×{im.height:3d} px · {quoi} {vu} "
              f"(visé {cible} comme {pan}, écart {ecart:+d})  → {'OK' if ok else '⛔'}")
    print("✔ les quatre vues se raccordent" if not souci else f"⛔ {souci} raccord(s) faux")
    return 1 if souci else 0


if __name__ == "__main__":
    sys.exit(verifier() if "--verifier" in sys.argv else (importer() or 0))
