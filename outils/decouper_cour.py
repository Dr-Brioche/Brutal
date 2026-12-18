#!/usr/bin/env python3.13
"""Découpe les COUCHES des bâtiments à cour (scierie, tannerie, hôtel des ventes).

    python3.13 outils/decouper_cour.py

POURQUOI DES COUCHES. Ces trois bâtiments ont une COUR JOUABLE : le héros entre
dedans, y parle à quelqu'un, en ressort. Le dessin doit donc être coupé en
morceaux que le jeu trie séparément à la profondeur (cf. `couches` dans
jeu/data/batiments.js) :

  le FOND       la maison, la cour, tout ce qui est derrière le héros
  les MEUBLES   ce derrière quoi on se tient (le pupitre du commissaire)
  le DEVANT     la barrière de cour, qui passe devant tout le monde

Sans le DEVANT, le héros marche PAR-DESSUS la barrière : il entre dans la cour
en passant à travers, et la cour cesse d'être une cour. Sans les MEUBLES, le
commissaire se tient DEVANT son pupitre au lieu d'être derrière.

⚠ LA DÉCOUPE EST RECTANGULAIRE, ET C'EST ASSUMÉ. On a essayé de détourer les
meubles par la couleur : impossible ici. Le sol de la cour et les coffres dorés
ont exactement la même teinte (mesuré : sol r162 v80 b35, coffre r173 v91 b34).
Un rectangle serré autour de l'objet emporte donc un peu de plancher avec lui —
invisible, puisque ce plancher est redessiné à l'identique par-dessus le même
plancher.

⚠ LE DEVANT EST RETIRÉ DU FOND, LES MEUBLES NON. La barrière doit laisser voir
la rue derrière elle quand on la dessine à part, donc on la découpe vraiment.
Un meuble, lui, reste dans le fond : la couche du dessus le redessine
simplement au même endroit, ce qui ne change rien à l'œil mais donne au jeu une
ligne de tri supplémentaire. C'est aussi ce qui évite un trou si la couche se
charge plus tard que le fond.

⚠ CHAQUE COUCHE GARDE LA TAILLE DU DESSIN ENTIER, transparente ailleurs. C'est
la convention du jeu (cf. l'outil Découpe de l'éditeur) : une couche se
superpose au dessin SANS calage à refaire.

⚠ PIÈGE DÉJÀ PAYÉ — L'OUTIL SE MORDAIT LA QUEUE. Il lisait `nom.png`, en
retirait le devant, et réécrivait `nom.png` par-dessus. Au deuxième passage il
recoupait donc un trou : la couche `-devant` ressortait VIDE. Ajouter la forge
au tableau a suffi pour vider d'un coup celles de la scierie, de la tannerie et
de l'hôtel des ventes — trois barrières disparues, trois cours qu'on traverse.
→ On garde maintenant une copie INTACTE dans `sources/nom-entier.png`, et c'est
TOUJOURS d'elle qu'on repart. L'outil se relance donc autant qu'on veut. Si on
réimporte le bâtiment (le fond redevient plein), la copie est refaite toute
seule au passage suivant.
"""

import pathlib

from PIL import Image

RACINE = pathlib.Path(__file__).resolve().parent.parent
BAT = RACINE / "images" / "batiments"
SOURCES = BAT / "sources"

# Les rectangles sont donnés en FRACTIONS du dessin, pas en pixels : ils
# restent justes si on réimporte le bâtiment à une autre taille.
#   nom : [(suffixe, (x0, y0, x1, y1), retirer_du_fond), ...]
COUPES = {
    "scierie": [
        # La barrière de cour, à droite de la maison, et son perron.
        ("devant", (0.321, 0.818, 1.0, 1.0), True),
    ],
    "tannerie": [
        # La barrière entre les deux bâtiments, plus la charrette qui la borde :
        # on passe DERRIÈRE la charrette, pas dedans.
        ("devant", (0.280, 0.800, 0.846, 1.0), True),
    ],
    "forge-cour": [
        # L'ENCLUME, au milieu de la cour : c'est derrière elle que se tient le
        # forgeron. Elle reste aussi dans le fond (cf. l'en-tête).
        ("enclume", (0.360, 0.450, 0.655, 0.735), False),
        # Le mur de clôture, devant, avec ses deux lanternes.
        ("devant", (0.0, 0.812, 1.0, 1.0), True),
    ],
    "place-arbre": [
        # L'ARBRE SACRÉ et son enclos octogonal, au milieu de la place. Sa
        # ligne de tri est le BAS de l'enclos : on passe derrière l'arbre en
        # longeant le nord, devant en passant au sud. Gardé aussi dans le fond
        # (cf. l'en-tête) — c'est un meuble, pas une barrière.
        # ⚠ Le feuillage monte haut et cache le héros qui marche au nord de
        # l'enclos. C'est voulu : dans cette projection, le haut du dessin est
        # de la HAUTEUR, pas du sol plus au nord — un grand arbre masque ce
        # qu'il y a derrière lui, et c'est ce qui donne sa profondeur à la
        # place.
        ("arbre", (0.21, 0.13, 0.80, 0.72), False),
        # Le muret SUD, qu'on longe par l'intérieur : il passe devant le héros.
        ("devant", (0.0, 0.875, 1.0, 1.0), True),
    ],
    "hotel-ventes": [
        # LE PUPITRE du commissaire, celui derrière lequel il se tient. Les
        # autres meubles (coffres, armure, hache, calice) restent dans le fond :
        # personne n'a à se poster derrière eux, et l'empreinte les bloque.
        ("pupitre", (0.370, 0.693, 0.642, 0.831), False),
        # La barrière qui ceint la cour, sur toute la largeur.
        ("devant", (0.0, 0.831, 1.0, 1.0), True),
    ],
}


def deja_coupe(fond, couches):
    """Vrai si toutes les zones « à retirer » sont déjà transparentes."""
    L, H = fond.size
    zones = [c for c in couches if c[2]]
    if not zones:
        return False
    for _, (fx0, fy0, fx1, fy1), _ in zones:
        bout = fond.crop((round(fx0 * L), round(fy0 * H), round(fx1 * L), round(fy1 * H)))
        if bout.getchannel("A").getextrema()[1] > 0:
            return False
    return True


def decouper():
    for nom, couches in COUPES.items():
        src = BAT / f"{nom}.png"
        if not src.exists():
            raise SystemExit(f"⛔ dessin absent : {src.relative_to(RACINE)}")
        fond = Image.open(src).convert("RGBA")
        L, H = fond.size
        # ON REPART TOUJOURS DU DESSIN INTACT (cf. l'en-tête). Le fond posé dans
        # images/ a déjà ses trous : le recouper donnerait des couches vides.
        entier = SOURCES / f"{nom}-entier.png"
        if deja_coupe(fond, couches) and entier.exists():
            fond = Image.open(entier).convert("RGBA")
            if fond.size != (L, H):
                raise SystemExit(f"⛔ {entier.name} ne fait pas la taille de {nom}.png "
                                 f"({fond.size} contre {(L, H)}) — réimporte le bâtiment.")
            venu = "copie intacte"
        else:
            SOURCES.mkdir(parents=True, exist_ok=True)
            fond.save(entier)
            venu = "dessin neuf, copie intacte mise de côté"
        print(f"{nom} ({L}×{H}) — {venu}")
        for suffixe, (fx0, fy0, fx1, fy1), retirer in couches:
            x0, y0 = round(fx0 * L), round(fy0 * H)
            x1, y1 = round(fx1 * L), round(fy1 * H)
            couche = Image.new("RGBA", (L, H), (0, 0, 0, 0))
            couche.paste(fond.crop((x0, y0, x1, y1)), (x0, y0))
            couche.save(BAT / f"{nom}-{suffixe}.png")
            if retirer:
                fond.paste(Image.new("RGBA", (x1 - x0, y1 - y0), (0, 0, 0, 0)), (x0, y0))
            print(f"  {nom}-{suffixe}.png  x {x0}..{x1}  y {y0}..{y1}"
                  f"   {'découpé du fond' if retirer else 'laissé aussi dans le fond'}")
        fond.save(src)
        # La ligne de tri d'une couche de meuble : son BAS, en pixels du dessin.
        for suffixe, (_, _, _, fy1), retirer in couches:
            if not retirer:
                print(f"  → dans batiments.js : base: {round(fy1 * H)} pour {nom}-{suffixe}")


if __name__ == "__main__":
    decouper()
