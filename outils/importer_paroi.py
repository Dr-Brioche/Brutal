#!/usr/bin/env python3.13
"""Découpe la PAROI ROCHEUSE en pièces assemblables (mur de décor infranchissable).

    python3.13 outils/importer_paroi.py [--planche]

LA SOURCE : `images/batiments/sources/paroi-cadre.webp`, un enclos de roche
entier — quatre angles, et entre eux des pans de paroi.

⚠ CE DESSIN N'EST PAS PÉRIODIQUE AU PIXEL PRÈS, contrairement à la muraille.
Comparée à elle-même décalée, la muraille montre un creux net à 118 px (écart
6,9) : c'est une vraie répétition. Ici la courbe est plate — tous les décalages
se valent (écart ~19). Le rocher est dessiné au hasard, et c'est normal : une
roche régulière ne ressemblerait à rien.

ON NE COUPE DONC PAS SUR UNE PÉRIODE, ON COUPE SUR UNE CASSURE FRANCHE.
Pour que deux pièces s'enchaînent sans marche, il suffit que la silhouette soit
continue au raccord : le bord haut et le bord bas de la bande doivent être, à
l'endroit de la coupe, à leur hauteur MÉDIANE. Coupé au milieu d'un bloc qui
dépasse, le raccord ferait une marche ; coupé là où la paroi est « à plat »,
n'importe quelle pièce suit n'importe quelle autre.

Les coupes ci-dessous sont celles que Brioche a montrées, recalées sur la
cassure franche la plus proche (relevé des profils, cf. `--verifier`).

CE QU'ON EN TIRE (huit pièces) :
  paroi-h           le pan courant HORIZONTAL du haut, à répéter
  paroi-h-bas       celui du bas
  paroi-v           le pan courant VERTICAL de gauche
  paroi-v-droite    celui de droite
  paroi-angle-no/ne/so/se   les quatre angles

⚠ LES QUATRE PANS SORTENT, PAS UN SEUL DE CHAQUE SENS (19/12/2026, signalé par
Brioche sur la muraille : « tu m'as mis que la verticale de gauche, pas celle
de droite, et elles ne sont pas identiques »). Le même défaut était ici. Et il
coûte plus cher sur la paroi que sur la muraille, justement parce que ce
dessin n'est pas périodique : avec un seul pan par sens, on répétait le MÊME
rocher tout autour de l'enclos, ce qui se voit tout de suite. Mesuré sur la
planche : les quatre bandes diffèrent de 42 à 44 en écart moyen, contre 32,5
entre un pan et lui-même décalé — et leur épaisseur va de 179 à 196 px.

L'ÉCHELLE. Une bande horizontale est ramenée à 128 px (4 cases) d'épaisseur.
Jugée en mettant la paroi à trois tailles à côté du nain : à 3,5 cases c'est un
muret sur lequel on croit pouvoir monter, à 4 cases la face rocheuse fait une
fois et demie sa hauteur — elle se lit comme infranchissable, ce qu'elle est.
"""

import argparse
import pathlib

import numpy as np
from PIL import Image

RACINE = pathlib.Path(__file__).resolve().parent.parent
BAT = RACINE / "images" / "batiments"
SOURCE = BAT / "sources" / "paroi-cadre.webp"

TUILE = 32
EPAIS_H = 4 * TUILE        # 128 px : épaisseur d'une bande horizontale
EPAIS_V = 137              # px : largeur d'une bande verticale (même échelle)

# LES COUPES, en pixels de la source. Celles de Brioche, recalées sur la
# cassure franche la plus proche.
XH0, XH1 = 438, 843        # bande du HAUT   : le pan courant
YV0, YV1 = 435, 849        # bande de GAUCHE : le pan courant
XB0, XB1 = 415, 877        # bande du BAS    : bords des angles du bas
YD0, YD1 = 488, 851        # bande de DROITE : bords des angles de droite
BORD_G, BORD_H, BORD_D, BORD_B = 16, 13, 1237, 1238

# Jusqu'où va chaque bande dans l'autre sens. Large d'une dizaine de pixels
# exprès : on garde l'anticrénelage du bord, sinon les pièces montrent une
# arête dure là où le dessin s'estompe.
BANDE_H_HAUT = (0, 250)
BANDE_H_BAS = (1010, BORD_B + 4)
BANDE_V_GAUCHE = (0, 240)
BANDE_V_DROITE = (1015, BORD_D + 4)


def coupes():
    """(nom, boîte, mesure du bras h, mesure du bras v, arrondi en cases).

    `mesure` = la tranche de la source sur laquelle relever l'épaisseur du
    bras, pour le ramener à la référence. Jamais sur un angle : on mesure la
    partie DROITE de chaque bras, sinon on calerait l'échelle sur un coin.
    """
    return [
        ("paroi-h", (XH0, BANDE_H_HAUT[0], XH1, BANDE_H_HAUT[1]),
         (XH0, XH1, BANDE_H_HAUT), None, ("x", 9)),
        ("paroi-h-bas", (XB0, BANDE_H_BAS[0], XB1, BANDE_H_BAS[1]),
         (XB0, XB1, BANDE_H_BAS), None, ("x", 10)),
        ("paroi-v", (BANDE_V_GAUCHE[0], YV0, BANDE_V_GAUCHE[1], YV1),
         None, (YV0, YV1, BANDE_V_GAUCHE), ("y", 9)),
        ("paroi-v-droite", (BANDE_V_DROITE[0], YD0, BANDE_V_DROITE[1], YD1),
         None, (YD0, YD1, BANDE_V_DROITE), ("y", 8)),
        ("paroi-angle-no", (BORD_G, BORD_H, XH0, YV0),
         (XH0 - 110, XH0, BANDE_H_HAUT), (YV0 - 110, YV0, BANDE_V_GAUCHE), None),
        ("paroi-angle-ne", (XH1, BORD_H, BORD_D, YD0),
         (XH1, XH1 + 110, BANDE_H_HAUT), (YD0 - 110, YD0, BANDE_V_DROITE), None),
        ("paroi-angle-so", (BORD_G, YV1, XB0, BORD_B),
         (XB0 - 110, XB0, BANDE_H_BAS), (YV1, YV1 + 110, BANDE_V_GAUCHE), None),
        ("paroi-angle-se", (XB1, YD1, BORD_D, BORD_B),
         (XB1, XB1 + 110, BANDE_H_BAS), (YD1, YD1 + 110, BANDE_V_DROITE), None),
    ]


def epaisseur(masque, a, b, bande, vertical):
    """L'épaisseur MÉDIANE du bras entre a et b (en coordonnées de la source).

    La médiane, pas la moyenne ni le maximum : un bloc qui dépasse tire une
    moyenne, et un maximum se cale dessus. La médiane décrit la paroi telle
    qu'elle est sur la plus grande partie de sa longueur."""
    # ⚠ BORNÉ À SA BANDE. Une colonne du cadre traverse DEUX bandes (celle du
    # haut et celle du bas) : mesurée sur toute la hauteur de l'image, elle
    # donnait 1225 px au lieu de 176, et les pièces sortaient dix fois trop
    # petites. On ne mesure que la tranche où vit le bras.
    sous = masque[bande[0]:bande[1], :] if not vertical else masque[:, bande[0]:bande[1]]
    v = []
    for t in range(a, b):
        s = np.where(sous[:, t] if not vertical else sous[t])[0]
        if len(s):
            v.append(s.max() - s.min() + 1)
    if not v:
        raise SystemExit("⛔ bras introuvable : la tranche de mesure est vide")
    return float(np.median(v))


def profils(masque, a, b, vertical):
    """Les deux bords de la bande, et leur médiane."""
    p1, p2 = [], []
    for t in range(a, b):
        s = np.where(masque[:, t] if not vertical else masque[t])[0]
        if len(s):
            p1.append(s.min()); p2.append(s.max())
    return np.array(p1), np.array(p2)


def monter(verbeux=True):
    im = Image.open(SOURCE).convert("RGBA")
    m = np.array(im)[..., 3] > 128
    ecrits = []
    if verbeux:
        print(f"planche {im.width}×{im.height}")
    for nom, boite, bras_h, bras_v, arrondi in coupes():
        p = im.crop(boite)
        sy = EPAIS_H / epaisseur(m, *bras_h, False) if bras_h else None
        sx = EPAIS_V / epaisseur(m, *bras_v, True) if bras_v else None
        # Un seul bras : on garde les proportions. Deux bras (un angle) : il est
        # redimensionné un peu différemment en x et en y, pour tomber juste des
        # DEUX côtés. C'est invisible sur du rocher, et c'est ce qui fait que
        # l'angle raccorde aussi bien avec le pan horizontal qu'avec le vertical.
        sx = sx if sx is not None else sy
        sy = sy if sy is not None else sx
        L, H = round(p.width * sx), round(p.height * sy)
        note = ""
        if arrondi:
            axe, n = arrondi
            vise, avant = n * TUILE, (L if axe == "x" else H)
            if axe == "x":
                L = vise
            else:
                H = vise
            note = (f"   arrondi à {n} cases en {axe} "
                    f"({avant} → {vise} px, {abs(vise - avant) / avant * 100:.1f} %)")
        p.resize((L, H), Image.LANCZOS).save(BAT / f"{nom}.png")
        # L'ANCRE : où passe la paroi DANS la pièce, une fois mise à l'échelle.
        # C'est elle qui dit comment poser deux pièces l'une à côté de l'autre :
        # elles ne font pas la même taille, les caler bord à bord ne veut rien
        # dire. On les cale sur leur paroi.
        ah = av = None
        if bras_h:
            p1, _ = profils(m[bras_h[2][0]:bras_h[2][1], :], bras_h[0], bras_h[1], False)
            ah = round((np.median(p1) + bras_h[2][0] - boite[1]) * sy)
        if bras_v:
            p1, _ = profils(m[:, bras_v[2][0]:bras_v[2][1]], bras_v[0], bras_v[1], True)
            av = round((np.median(p1) + bras_v[2][0] - boite[0]) * sx)
        ecrits.append((nom, L, H, ah, av))
        if verbeux:
            print(f"  {nom:18s} {p.width:4d}×{p.height:4d} → {L:3d}×{H:3d} px"
                  f"  ({L / TUILE:5.2f}×{H / TUILE:5.2f} cases){note}")

    # LE CONTRÔLE QUI COMPTE : les coupes tombent-elles sur une cassure franche ?
    # On mesure, à chaque coupe, de combien le bord de la bande s'écarte de sa
    # hauteur médiane. C'est exactement la marche qu'on verrait au raccord.
    print("\néc art des bords à leur médiane, à chaque coupe (0 = raccord invisible) :")
    souci = 0
    for nom, (a, b), (c, d), vertical in (
            ("bande du haut", (XH0, XH1), BANDE_H_HAUT, False),
            ("bande de gauche", (YV0, YV1), BANDE_V_GAUCHE, True),
            ("bande du bas", (XB0, XB1), BANDE_H_BAS, False),
            ("bande de droite", (YD0, YD1), BANDE_V_DROITE, True)):
        sous = m[c:d, :] if not vertical else m[:, c:d]
        p1, p2 = profils(sous, a - 60, b + 60, vertical)
        m1, m2 = np.median(p1), np.median(p2)
        for cote, t in (("début", 60), ("fin", len(p1) - 61)):
            e = max(abs(p1[t] - m1), abs(p2[t] - m2))
            ok = e <= 6
            souci += not ok
            print(f"  {nom:16s} {cote:5s} {e:5.1f} px  {'✔' if ok else '⛔ coupe au milieu d un bloc'}")
    print("\n✔ toutes les coupes sont franches." if not souci
          else f"\n⛔ {souci} coupe(s) à recaler.")
    return ecrits


def planche_controle(pieces):
    """Remonte un enclos À PARTIR DES PIÈCES ÉCRITES. Si une coupe est fausse,
    la marche se voit tout de suite ici."""
    p = {n: Image.open(BAT / f"{n}.png").convert("RGBA") for n, _, _, _, _ in coupes()}
    A = {n: (ah, av) for n, _, _, ah, av in pieces}
    h, v = p["paroi-h"], p["paroi-v"]
    # Les pans d'EN FACE : ce sont des dessins différents, et c'est justement
    # ce que ce contrôle doit montrer depuis qu'il y en a quatre.
    hb, vd = p["paroi-h-bas"], p["paroi-v-droite"]
    no, ne, so, se = (p["paroi-angle-no"], p["paroi-angle-ne"],
                      p["paroi-angle-so"], p["paroi-angle-se"])
    nh, nv = 3, 2
    L = no.width + nh * h.width + ne.width
    H = no.height + nv * v.height + se.height
    out = Image.new("RGBA", (L, H), (26, 22, 26, 255))
    # ON CALE SUR LES ANCRES, pas bord à bord : chaque pièce dit où passe sa
    # paroi, et deux parois qui se suivent doivent être à la même hauteur.
    xNE = no.width + nh * h.width
    ySO = no.height + nv * v.height
    # LA POSITION DE CHAQUE ANGLE, d'abord : les quatre n'ont ni la même
    # taille ni la même ancre, et c'est de là que partent les pans.
    xy = {
        "paroi-angle-no": (0, 0),
        "paroi-angle-ne": (xNE, A["paroi-angle-no"][0] - A["paroi-angle-ne"][0]),
        "paroi-angle-so": (A["paroi-angle-no"][1] - A["paroi-angle-so"][1], ySO),
        "paroi-angle-se": (xNE + A["paroi-angle-ne"][1] - A["paroi-angle-se"][1],
                           ySO + A["paroi-angle-ne"][0] - A["paroi-angle-se"][0]),
    }
    for nom, (x, y) in xy.items():
        out.alpha_composite(p[nom], (x, y))

    # ⚠ CHAQUE PAN PART DE SON ANGLE ET VA JUSQU'AU SUIVANT. Le contrôle les
    # posait tous depuis le coin de l'angle NO, en supposant les quatre angles
    # de même taille : il restait une fente noire au départ du mur du bas, et
    # une encoche avant l'angle SE. La fente était dans le CONTRÔLE, pas dans
    # les pièces — mais un contrôle qui montre un défaut inexistant ne sert à
    # rien. Les pans n'ont pas non plus la même longueur d'un côté à l'autre,
    # et il ne faut pas les y forcer : les étirer pour tomber sur le même
    # compte coûterait jusqu'à 11 % de déformation, alors que dans l'éditeur
    # on pose simplement le nombre de pans qu'il faut. Le dernier passe donc
    # sous l'angle d'arrivée, comme on le ferait à la main.
    def longer(nom, depart, arrivee, y_ou_x, vertical=False):
        piece = p[nom]
        pas = piece.height if vertical else piece.width
        for i in range(max(1, -(-(arrivee - depart) // pas))):
            out.alpha_composite(piece, (y_ou_x, depart + i * pas) if vertical
                                       else (depart + i * pas, y_ou_x))

    x_so, y_so2 = xy["paroi-angle-so"]
    x_ne, y_ne = xy["paroi-angle-ne"]
    x_se, y_se = xy["paroi-angle-se"]
    longer("paroi-h", no.width, xNE,
           A["paroi-angle-no"][0] - A["paroi-h"][0])
    longer("paroi-h-bas", x_so + so.width, x_se,
           y_so2 + A["paroi-angle-so"][0] - A["paroi-h-bas"][0])
    longer("paroi-v", no.height, ySO,
           A["paroi-angle-no"][1] - A["paroi-v"][1], True)
    longer("paroi-v-droite", y_ne + ne.height, y_se,
           x_ne + A["paroi-angle-ne"][1] - A["paroi-v-droite"][1], True)
    f = RACINE / "outils" / "paroi-controle.webp"
    out.convert("RGB").save(f, quality=88, method=6)
    print(f"enclos de contrôle : {f.relative_to(RACINE)}  ({L}×{H} px)")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--planche", action="store_true",
                    help="remonte un enclos à partir des pièces écrites")
    o = ap.parse_args()
    pieces = monter()
    # OÙ POSER LES ANGLES. L'éditeur pose par la rangée du bas et la colonne de
    # gauche ; les pièces n'ayant pas la même taille, il faut décaler. Les
    # flèches du clavier décalent de 1 px (8 px avec Maj).
    A = {n: (ah, av) for n, _, _, ah, av in pieces}
    H = {n: h for n, _, h, _, _ in pieces}
    Lg = {n: l for n, l, _, _, _ in pieces}
    print("\nOÙ POSER LES ANGLES (l'éditeur pose par le bas et par la gauche) :")
    for n in ("paroi-angle-no", "paroi-angle-ne", "paroi-angle-so", "paroi-angle-se"):
        dy = (H[n] - A[n][0]) - (H["paroi-h"] - A["paroi-h"][0])
        dx = A[n][1] - A["paroi-v"][1]
        print(f"  {n:18s} {dy:+4d} px en hauteur / pan h   {dx:+4d} px à gauche / pan v")
    if o.planche:
        planche_controle(pieces)
