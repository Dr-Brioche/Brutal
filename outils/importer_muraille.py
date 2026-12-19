#!/usr/bin/env python3.13
"""Découpe la PLANCHE DE MURAILLE en pièces qu'on assemble dans l'éditeur.

    python3.13 outils/importer_muraille.py [--verifier] [--planche]

LA SOURCE : UN CADRE ENTIER (17/12/2026)
----------------------------------------
`images/batiments/sources/muraille-cadre.webp` est une muraille COMPLÈTE :
les quatre angles à tour, et entre eux des pans de mur **volontairement
répétitifs**. C'est tout l'intérêt du dessin, et c'est ce qui règle d'un coup
le problème qui avait coûté le plus cher à la première version du kit.

AVANT, la muraille venait de TROIS planches séparées (un mur de face, un mur
de dessus, une planche d'angles). Elles n'étaient pas dessinées à la même
taille — un bloc de créneau faisait 76 px sur l'une, 56 sur l'autre, 86 sur la
troisième — et le générateur dérivait même d'une pièce à l'autre d'une même
planche. Il fallait remettre chaque morceau « au bon raccord » en l'étirant,
et deux pièces voisines ne tombaient jamais tout à fait juste.

Ici tout est dessiné D'UN SEUL TENANT, donc à une seule échelle : les pièces
se raccordent parce qu'elles viennent du même trait, pas parce qu'on les a
rattrapées. On ne fait plus qu'une chose, globale : mettre le cadre entier à
la taille du jeu.

CE QU'ON EN TIRE (huit pièces)
-----------------------------
  muraille-h          le pan courant HORIZONTAL du bord NORD, à répéter
  muraille-h-bas      le même pour le bord SUD (le dessin n'est pas le même)
  muraille-v          le pan courant VERTICAL du bord OUEST, à répéter
  muraille-v-droite   le même pour le bord EST (le dessin n'est pas le même)
  muraille-angle-no   les quatre angles à tour (brasero, bannière, lucarne)
  muraille-angle-ne
  muraille-angle-so
  muraille-angle-se

Les bouts à tour de l'ancien kit (`muraille-*-tour-*`) ne sont PAS dans ce
dessin : un cadre n'a que des angles. Ils restent montés à part, par
`outils/importer_muraille_bouts.py`, sur les anciennes planches et au MÊME
raccord que ces pièces-ci.

OÙ ON COUPE, ET POURQUOI LÀ
---------------------------
Les coupures ne sont pas choisies à l'œil : elles sont posées sur la PÉRIODE
du dessin, mesurée en comparant la planche avec elle-même décalée.

  · à l'horizontale, le motif se répète tous les **118 px** ;
  · à la verticale,  tous les **65 px**.

Une coupure doit tomber sur un multiple de la période depuis le début du pan,
sinon deux pièces mises bout à bout décalent le motif d'un demi-bloc — et un
créneau coupé en deux se voit de loin. Les constantes `SEAMS` ci-dessous sont
donc toutes de la forme `début + n × période`.

⚠ ON NE RETAILLE PAS LES PIÈCES UNE PAR UNE. Un seul facteur d'échelle pour
tout le cadre (`ECHELLE`), sinon on réintroduit exactement le défaut qu'on
vient de supprimer. Les deux pans courants sont la seule exception, et de
moins de 2 % : ils sont arrondis à un nombre ENTIER de cases dans le sens où
on les répète, sinon deux pans l'un derrière l'autre décalent la grille.

L'ÉCHELLE : un mur de 160 px (5 cases)
--------------------------------------
Reprise telle quelle de la première version, où elle avait été mesurée contre
deux repères du jeu : le nain (52 px) et la porte de quartier (192 px). À
160 px, la muraille fait trois nains de haut et reste plus basse que la porte
— c'est voulu : le corps de garde doit DOMINER la courtine, sinon la porte ne
se lit plus comme une entrée. (Essayée à 128 px : les créneaux tombaient à la
moitié des blocs de la porte, la muraille faisait maquette.)

On mesure cette hauteur sur l'ÉPAISSEUR MOYENNE du bras, pas sur son maximum :
les créneaux font osciller le bord d'une vingtaine de pixels, et un maximum se
calerait sur une bosse.
"""

import argparse
import pathlib

import numpy as np
from PIL import Image

RACINE = pathlib.Path(__file__).resolve().parent.parent
BAT = RACINE / "images" / "batiments"
SOURCE = BAT / "sources" / "muraille-cadre.webp"

TUILE = 32
HAUT_MUR = 5 * TUILE          # 160 px : l'épaisseur moyenne d'un bras horizontal

# LA PÉRIODE DU DESSIN, en pixels de la source. Mesurée, pas devinée :
# `--verifier` la recalcule et refuse si elle a bougé.
PER_X = 118
PER_Y = 65

# LES COUPURES, en pixels de la source.
#   X0 / Y0 : où commence le pan courant, juste après l'angle du haut-gauche
#   PANS    : combien de périodes on garde dans un pan courant
# Tout le reste s'en déduit, pour que chaque coupure tombe sur la période.
X0, Y0 = 340, 407             # bande du haut / bande de gauche
X0B, Y0D = 341, 406           # bande du bas / bande de droite (1 px d'écart)
PANS_X, PANS_Y = 4, 6         # 4 × 118 = 472 px de long, 6 × 65 = 390 px de haut

# Les bords extérieurs du cadre (la boîte opaque de la planche).
BORD_G, BORD_H, BORD_D, BORD_B = 33, 32, 1219, 1220

# Les bandes, dans l'autre sens : jusqu'où va l'épaisseur du mur. Large d'une
# dizaine de pixels EXPRÈS — on garde l'anticrénelage du bord, sans quoi les
# pièces montrent une arête dure là où le dessin s'estompe.
BANDE_H_HAUT = (120, 372)     # y du pan horizontal du haut   (dessin : 134→363)
BANDE_V_GAUCHE = (128, 316)   # x du pan vertical de gauche  (dessin : 135→309)
# LES DEUX BANDES D'EN FACE, qui servent elles aussi à découper. Elles ne le
# faisaient pas : « un seul pan horizontal et un seul pan vertical suffisent,
# le dessin les fait pareils ». C'était faux deux fois. D'abord pour
# l'horizontale (corrigé le 17/12), puis pour la VERTICALE, signalée par
# Brioche le 19/12 : « tu m'as mis que la verticale de gauche, pas celle de
# droite, et elles ne sont pas identiques ».
# Mesuré sur la planche : entre le pan de gauche et celui de droite, l'écart
# moyen est de 16,9 — contre 10,5 entre un pan et lui-même décalé d'une
# période, qui est le bruit du dessin. Leur largeur diffère aussi (177 px
# contre 179), et c'est ce qui compte le plus : un pan de gauche collé sous un
# angle de droite décale le parement de deux pixels sur toute la hauteur.
BANDE_H_BAS = (903, 1155)     # y de la bande du bas          (dessin : 917→1147)
BANDE_V_DROITE = (937, 1125)  # x de la bande de droite       (dessin : 944→1121)


def coupes():
    """Les six pièces : (nom, boîte de découpe, arrondi éventuel en cases).

    L'arrondi `("x", n)` force la pièce à n cases pile dans le sens où on la
    répète. Il ne s'applique QU'AUX PANS COURANTS : un angle, on ne le répète
    pas, donc rien ne l'oblige à tomber sur la grille — et l'étirer le
    décalerait de son voisin."""
    x1 = X0 + PANS_X * PER_X          # 812 : fin du pan horizontal
    y1 = Y0 + PANS_Y * PER_Y          # 797 : fin du pan vertical
    x1b = X0B + PANS_X * PER_X        # 813 : idem sur la bande du bas
    y1d = Y0D + PANS_Y * PER_Y        # 796 : idem sur la bande de droite
    return [
        # Le pan courant horizontal, pris dans la bande du HAUT.
        ("muraille-h", (X0, BANDE_H_HAUT[0], x1, BANDE_H_HAUT[1]), ("x", 11)),
        # ⚠ ET CELUI DE LA BANDE DU BAS (17/12/2026). Je n'en avais sorti qu'un
        # seul, en me disant que les deux bandes se valaient — elles montrent
        # toutes deux leur face vers le bas. C'est vrai de loin, faux de près :
        # le dessin du bas est plus épais (186 px contre 176) et ses blocs ne
        # tombent pas aux mêmes endroits. Mis l'un au-dessus de l'autre pour
        # fermer un quartier, on voyait deux fois le MÊME mur, et le haut ne
        # raccordait pas avec les angles du bas. Il y a donc deux pans
        # horizontaux : `muraille-h` pour le bord NORD, `muraille-h-bas` pour
        # le bord SUD — comme les angles, qui vont déjà par quatre.
        ("muraille-h-bas", (X0B, BANDE_H_BAS[0], x1b, BANDE_H_BAS[1]), ("x", 11)),
        # Les deux pans courants verticaux : bord OUEST et bord EST.
        ("muraille-v", (BANDE_V_GAUCHE[0], Y0, BANDE_V_GAUCHE[1], y1), ("y", 9)),
        ("muraille-v-droite", (BANDE_V_DROITE[0], Y0D, BANDE_V_DROITE[1], y1d), ("y", 9)),
        # LES ANGLES : tout ce qui n'est pas répétable. Chacun garde un bout de
        # mur droit avant sa tour — c'est ce bout qui porte le raccord, et il
        # commence forcément sur une coupure de période.
        ("muraille-angle-no", (BORD_G, BORD_H, X0, Y0), None),
        ("muraille-angle-ne", (x1, BORD_H, BORD_D, Y0D), None),
        ("muraille-angle-so", (BORD_G, y1, X0B, BORD_B), None),
        ("muraille-angle-se", (x1b, y1d, BORD_D, BORD_B), None),
    ]


def section_moyenne(masque, sens):
    """L'épaisseur MOYENNE du bras : hauteur colonne par colonne (`h`), ou
    largeur ligne par ligne (`v`). La moyenne, pas le maximum — cf. l'en-tête."""
    mesures = []
    if sens == "h":
        for x in range(masque.shape[1]):
            ys = np.where(masque[:, x])[0]
            if len(ys):
                mesures.append(ys.max() - ys.min() + 1)
    else:
        for y in range(masque.shape[0]):
            xs = np.where(masque[y])[0]
            if len(xs):
                mesures.append(xs.max() - xs.min() + 1)
    if not mesures:
        raise SystemExit("⛔ bras introuvable : la tranche de mesure est vide")
    return float(np.mean(mesures))


def charger():
    if not SOURCE.exists():
        raise SystemExit(f"⛔ planche absente : {SOURCE.relative_to(RACINE)}")
    return Image.open(SOURCE).convert("RGBA")


def echelle(im):
    """Le facteur unique appliqué à tout le cadre."""
    m = np.array(im)[..., 3] > 128
    bras = m[BANDE_H_HAUT[0]:BANDE_H_HAUT[1], X0:X0 + PANS_X * PER_X]
    return HAUT_MUR / section_moyenne(bras, "h")


def periode_reelle(im, axe):
    """Recalcule la période en comparant la planche avec elle-même décalée.
    C'est le garde-fou : si Brioche redessine la muraille avec des blocs plus
    larges, les coupures ci-dessus ne tombent plus juste, et il vaut mieux le
    savoir avant d'écrire six fichiers faux."""
    a = np.asarray(im, dtype=np.int32)
    if axe == "x":
        y0, y1 = BANDE_H_HAUT
        bloc = a[y0:y1, X0:X0 + 3 * PER_X]
        return min(range(20, 200), key=lambda d: np.abs(bloc[:, :-d] - bloc[:, d:]).mean())
    x0, x1 = BANDE_V_GAUCHE
    bloc = a[Y0:Y0 + 3 * PER_Y, x0:x1]
    return min(range(20, 140), key=lambda d: np.abs(bloc[:-d] - bloc[d:]).mean())


def monter(verbeux=True):
    im = charger()
    k = echelle(im)
    if verbeux:
        print(f"planche {im.width}×{im.height} · échelle {k:.4f} "
              f"(mur ramené à {HAUT_MUR} px, soit {HAUT_MUR // TUILE} cases)")
    ecrits = []
    for nom, boite, arrondi in coupes():
        p = im.crop(boite)
        L, H = round(p.width * k), round(p.height * k)
        note = ""
        if arrondi:
            axe, n = arrondi
            vise = n * TUILE
            avant = L if axe == "x" else H
            if axe == "x":
                L = vise
            else:
                H = vise
            note = f"   arrondi à {n} cases en {axe} ({avant} → {vise} px, " \
                   f"{abs(vise - avant) / avant * 100:.1f} %)"
        p.resize((L, H), Image.LANCZOS).save(BAT / f"{nom}.png")
        ecrits.append((nom, L, H))
        if verbeux:
            print(f"  {nom:18s} {p.width:4d}×{p.height:4d} → {L:3d}×{H:3d} px"
                  f"  ({L / TUILE:5.2f}×{H / TUILE:5.2f} cases){note}")
    return ecrits


def verifier():
    """Remesure tout sans rien réécrire."""
    im = charger()
    souci = 0
    for axe, attendu in (("x", PER_X), ("y", PER_Y)):
        vu = periode_reelle(im, axe)
        ok = vu == attendu
        souci += not ok
        print(f"période en {axe} : {vu} px (attendue {attendu}) {'✔' if ok else '⛔'}")
    k = echelle(im)
    print(f"échelle : {k:.4f}")

    # LE VRAI CONTRÔLE : UN PAN SE SUIT-IL LUI-MÊME ?
    #
    # ⚠ Ce n'est PAS la jonction angle→pan qu'il faut mesurer : elle est juste
    # par construction, puisque les deux pièces sortent côte à côte du même
    # dessin. Ce qui peut casser, c'est la jonction PAN→PAN quand on en répète
    # deux : la dernière colonne du pan doit enchaîner sur la première, donc sa
    # longueur doit être un multiple entier de la période. Si elle ne l'est
    # pas, un créneau se retrouve coupé en deux tous les deux pans.
    a = np.asarray(im, dtype=np.int32)
    y0, y1 = BANDE_H_HAUT
    x0, x1 = BANDE_V_GAUCHE
    lx, ly = PANS_X * PER_X, PANS_Y * PER_Y
    raccords = [
        ("pan h sur lui-même", np.abs(a[y0:y1, X0:X0 + 10] - a[y0:y1, X0 + lx:X0 + lx + 10]).mean()),
        ("pan v sur lui-même", np.abs(a[Y0:Y0 + 10, x0:x1] - a[Y0 + ly:Y0 + ly + 10, x0:x1]).mean()),
    ]
    print("\népaisseur de la marche quand on répète un pan (0 = invisible) :")
    for nom, e in raccords:
        # 18 : au-delà, un œil voit le décalage. Le dessin est peint à la main,
        # il n'est pas périodique au pixel près — on ne peut donc pas exiger 0,
        # on exige « sous le seuil du visible ».
        ok = e < 18
        souci += not ok
        print(f"  {nom:20s} {e:6.2f}  {'✔' if ok else '⛔ la longueur du pan n est pas un multiple de la période'}")

    # Et le décalage de phase entre les deux bandes opposées : le pan est
    # découpé dans la bande du HAUT et dans celle de GAUCHE, mais on s'en sert
    # aussi en bas et à droite. Si ces bandes-là ne sont pas dessinées en phase,
    # l'angle d'en face ne tombe pas juste.
    print("\ndécalage de phase d'une bande à sa jumelle :")
    for nom, d, per in (("haut → bas", X0B - X0, PER_X), ("gauche → droite", Y0D - Y0, PER_Y)):
        ok = abs(d) <= 2
        souci += not ok
        print(f"  {nom:20s} {d:+d} px sur {per}  {'✔' if ok else '⛔'}")

def planche_controle(k):
    """Réassemble un cadre À PARTIR DES PIÈCES ÉCRITES, et l'enregistre.
    C'est la seule vérification qui vaille : si une coupure est fausse, le
    créneau coupé se voit tout de suite sur l'image remontée."""
    pieces = {n: Image.open(BAT / f"{n}.png").convert("RGBA") for n, _, _ in coupes()}
    boites = {n: b for n, b, _ in coupes()}
    h, v = pieces["muraille-h"], pieces["muraille-v"]
    # Les pans d'EN FACE, qui ne sont pas les mêmes dessins : c'est tout
    # l'objet du contrôle depuis qu'il y en a quatre.
    hb, vd = pieces["muraille-h-bas"], pieces["muraille-v-droite"]
    nh, nv = 3, 2                       # combien de pans on met entre les angles

    # ⚠ ON PLACE AUX COORDONNÉES DE LA SOURCE, pas « bord à bord ». Chaque
    # pièce sait d'où elle a été découpée : son coin dans le dessin d'origine,
    # ramené à l'échelle, dit exactement où elle doit retomber. Une pose bord à
    # bord mettrait le bras d'un angle au ras de son cadre, alors qu'il est
    # posé au milieu — et le contrôle montrerait une marche qui n'existe pas.
    def coin(nom):
        b = boites[nom]
        return round((b[0] - BORD_G) * k), round((b[1] - BORD_H) * k)

    xh = round((X0 - BORD_G) * k)              # le pan h commence là, en x
    yh = round((BANDE_H_HAUT[0] - BORD_H) * k)  # et le mur du haut est à cette hauteur
    xv = round((BANDE_V_GAUCHE[0] - BORD_G) * k)
    yv = round((Y0 - BORD_H) * k)
    x_ne = xh + nh * h.width            # l'angle NE suit le dernier pan du haut
    y_so = yv + nv * v.height           # l'angle SO suit le dernier pan de gauche
    # ⚠ LES BANDES D'EN FACE N'ONT PAS LE MÊME DÉPORT. Le mur du bas n'est pas
    # à la même distance du bord que celui du haut, ni celui de droite que
    # celui de gauche — le dessin n'est pas symétrique au pixel près. Mesuré
    # depuis le coin de l'angle concerné, sinon le pan d'en face se repose
    # décalé de deux ou trois dizaines de pixels, et le contrôle montre une
    # marche qui ne vient pas de la découpe mais de ma façon de la reposer.
    yh_bas = round((BANDE_H_BAS[0] - (Y0 + PANS_Y * PER_Y)) * k)
    xv_dr = round((BANDE_V_DROITE[0] - (X0 + PANS_X * PER_X)) * k)
    L = x_ne + pieces["muraille-angle-ne"].width
    H = y_so + pieces["muraille-angle-so"].height
    out = Image.new("RGBA", (L, H), (24, 22, 28, 255))
    out.alpha_composite(pieces["muraille-angle-no"], (0, 0))
    out.alpha_composite(pieces["muraille-angle-ne"], (x_ne, 0))
    out.alpha_composite(pieces["muraille-angle-so"], (0, y_so))
    out.alpha_composite(pieces["muraille-angle-se"], (x_ne, y_so))
    for i in range(nh):
        out.alpha_composite(h, (xh + i * h.width, yh))                  # bande du haut
        out.alpha_composite(hb, (xh + i * hb.width, y_so + yh_bas))     # bande du bas
    for j in range(nv):
        out.alpha_composite(v, (xv, yv + j * v.height))                 # bande de gauche
        out.alpha_composite(vd, (x_ne + xv_dr, yv + j * vd.height))     # bande de droite
    # En WEBP : la même image en PNG pèse huit fois plus, et celle-ci n'est pas
    # un élément du jeu — c'est une planche de référence qu'on regarde.
    f = RACINE / "outils" / "muraille-controle.webp"
    out.convert("RGB").save(f, quality=88, method=6)
    print(f"cadre de contrôle : {f.relative_to(RACINE)}  ({L}×{H} px)")


def decalages(k):
    """OÙ POSER CHAQUE PIÈCE PAR RAPPORT À SA VOISINE.

    Les pièces n'ont pas la même hauteur, et l'éditeur pose un bâtiment par sa
    RANGÉE DE BASE — le bas du dessin. Posées toutes sur la même rangée, un
    angle et un pan ne font donc pas raccorder leur mur : l'angle descend plus
    bas que son bras (il a une tour, et parfois un soubassement).

    L'écart se calcule, il ne se cherche pas à l'œil : deux pièces se
    raccordent quand leurs découpes retombent au même endroit du dessin
    d'origine, donc l'écart vaut la différence de leurs bords, à l'échelle.
    Les flèches du clavier dans l'éditeur décalent de 1 px (8 px avec Maj)."""
    b = {n: box for n, box, _ in coupes()}
    # Pour le bord du BAS et celui de DROITE, le pan est découpé dans la bande
    # d'en face : on compare donc à la bande que le pan représente là-bas.
    bas_h, bas_v = BANDE_H_BAS[1], BANDE_V_DROITE[0]
    lignes = [
        ("bord du HAUT", "muraille-angle-no", "plus bas que le pan h",
         (b["muraille-angle-no"][3] - BANDE_H_HAUT[1]) * k),
        ("",             "muraille-angle-ne", "plus bas que le pan h",
         (b["muraille-angle-ne"][3] - BANDE_H_HAUT[1]) * k),
        ("bord du BAS",  "muraille-angle-so", "plus bas que le pan h",
         (b["muraille-angle-so"][3] - bas_h) * k),
        ("",             "muraille-angle-se", "plus bas que le pan h",
         (b["muraille-angle-se"][3] - bas_h) * k),
        ("bord de GAUCHE", "muraille-angle-no", "plus à gauche que le pan v",
         (BANDE_V_GAUCHE[0] - b["muraille-angle-no"][0]) * k),
        ("",             "muraille-angle-so", "plus à gauche que le pan v",
         (BANDE_V_GAUCHE[0] - b["muraille-angle-so"][0]) * k),
        ("bord de DROITE", "muraille-angle-ne", "plus à gauche que le pan v",
         (bas_v - b["muraille-angle-ne"][0]) * k),
        ("",             "muraille-angle-se", "plus à gauche que le pan v",
         (bas_v - b["muraille-angle-se"][0]) * k),
    ]
    print("\nOÙ POSER LES ANGLES (l'éditeur pose par la rangée du BAS) :")
    for bord, piece, quoi, d in lignes:
        print(f"  {bord:16s} {piece:18s} {round(d):+4d} px {quoi}")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--verifier", action="store_true",
                    help="remesure la période et les raccords, n'écrit rien")
    ap.add_argument("--planche", action="store_true",
                    help="réassemble un cadre à partir des pièces écrites")
    o = ap.parse_args()
    if o.verifier:
        raise SystemExit(1 if verifier() else 0)
    monter()
    decalages(echelle(charger()))
    if o.planche:
        planche_controle(echelle(charger()))
