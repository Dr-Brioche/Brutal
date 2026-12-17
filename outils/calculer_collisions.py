#!/usr/bin/env python3.13
"""Calcule, pour CHAQUE bâtiment, la forme exacte qui arrête le héros.

POURQUOI. Le héros se déplace AU PIXEL, mais le blocage d'un bâtiment était
peint en CASES DE 32 px (le `B` du plan de la zone). Frôler une façade
l'arrêtait donc jusqu'à une demi-case trop tôt, contre un mur invisible — et
c'est d'autant plus voyant que le dessin, lui, est centré sur ses cases et ne
s'aligne pas sur la grille (cf. `centrageX` dans jeu/world/batiments.js).

Le jeu sait pourtant déjà bloquer au pixel près : la fontaine, le coffre, les
panneaux et les PNJ sont des RECTANGLES en pixels (`obstaclesVille` dans
jeu/principal.js). Les bâtiments ne s'en servaient pas. Ce script leur donne la
même chose, déduite de leur dessin.

CE QU'IL PRODUIT : jeu/data/collisions.js, un bloc balisé `<<COLLISIONS-AUTO>>`
qui donne, par bâtiment, une liste de rectangles en PIXELS DE SON IMAGE
(origine : le coin haut-gauche du dessin).

    python3.13 outils/calculer_collisions.py            # recalcule tout
    python3.13 outils/calculer_collisions.py --verifier # ne réécrit rien

⚠ CE QUI EST RETOUCHÉ À LA MAIN N'EST JAMAIS ÉCRASÉ. Les retouches faites au
pinceau dans l'éditeur de carte sont rangées HORS du bloc balisé, dans
`COLLISIONS_RETOUCHEES`, et elles priment. Relancer ce script met à jour les
contours automatiques sans toucher à ce qui a été corrigé à la main — c'est la
même règle que les importeurs de l'Excel.

COMMENT LE CONTOUR EST DÉDUIT. Un bâtiment est vu de trois quarts : son toit
est en l'air, ses murs touchent le sol. On ne peut pas deviner parfaitement ce
qui arrête le héros, mais on peut faire beaucoup mieux qu'un pavé de cases :

1. On part de la SILHOUETTE OPAQUE du dessin, lue sur une grille de 8 px —
   quatre fois plus fine que la case du jeu, assez pour que longer un mur soit
   cohérent, assez grossière pour ne pas produire des milliers de rectangles.
2. On y creuse la BANDE PRATICABLE : deux rangées situées cinq rangées au-dessus
   du bas, pour les bâtiments assez hauts. C'est par là qu'on passe DERRIÈRE un
   bâtiment, et c'est ce qui donne sa profondeur à une ville — exactement la
   règle de l'empreinte automatique de l'éditeur, reprise ici en pixels.
3. On fusionne les sous-cases en RECTANGLES MAXIMAUX : les murs étant droits,
   une façade de 300 px de haut tient en un ou deux rectangles au lieu de
   quarante. Le moteur teste ces rectangles à chaque image, ils doivent rester
   peu nombreux.
"""

import argparse
import json
import pathlib
import re
import sys

import numpy as np
from PIL import Image

RACINE = pathlib.Path(__file__).resolve().parent.parent
CATALOGUE = RACINE / "jeu" / "data" / "batiments.js"
SORTIE = RACINE / "jeu" / "data" / "collisions.js"

PAS = 8          # finesse de la grille de collision, en px (la case fait 32)
SEUIL = 128      # alpha au-delà duquel un pixel compte comme « plein »
PART = 0.25      # part de la sous-case à remplir pour qu'elle bloque
TUILE = 32
SOCLE, BANDE = 5, 2        # cf. l'empreinte auto de l'éditeur, en RANGÉES
HAUTEUR_MINI = 9           # en rangées : en dessous, pas de passage derrière

DEBUT = "// <<COLLISIONS-AUTO>>"
FIN = "// <<FIN-COLLISIONS-AUTO>>"


def batiments():
    """Les bâtiments du catalogue : id → chemin de son image principale.

    ⚠ `sansCollision` est sauté : une dalle de sol ornée est un DÉCOR PLAT, et
    son dessin est plein. Lui calculer un contour la transformerait en bloc de
    pierre — on murerait la place en la décorant.
    """
    src = CATALOGUE.read_text()
    out = []
    for m in re.finditer(r'^\s*"?([\w-]+)"?:\s*\{(.{0,400}?)\}', src, re.M | re.S):
        corps = m.group(2)
        f = re.search(r'fichier:\s*"([^"]+)"', corps)
        if not f or "sansCollision" in corps:
            continue
        air = re.search(r"enLAir:\s*(\d+)", corps)
        out.append((m.group(1), f.group(1), "sansPassage" in corps,
                    int(air.group(1)) if air else 0))
    return out


def masque(chemin, sans_passage=False, en_l_air=0):
    """La silhouette du dessin sur la grille de PAS px, bande praticable creusée.

    `sans_passage` : ne pas creuser la bande. À sortir pour un bâtiment ADOSSÉ,
    dont la façade est plate et monte d'un seul tenant — la banque est au bord
    sud de la Haute Ville, il n'y a rien derrière elle. La bande tombait alors
    en plein milieu de son mur, et on traversait la façade à hauteur du coffre.

    `en_l_air` : hauteur, en pixels depuis le HAUT du dessin, de ce qui ne
    touche pas le sol — et ne doit donc rien arrêter. La colonne centrale d'une
    fontaine se dresse AU MILIEU de son bassin : dans le dessin elle recouvre
    du sol situé bien plus au nord, et on butait sur un mur invisible en
    passant derrière. La bande praticable ne règle pas ce cas : elle n'est
    creusée qu'à partir de HAUTEUR_MINI rangées, et une fontaine en fait six.
    La valeur se MESURE sur le dessin — la ligne où la silhouette s'élargit
    d'un coup, c'est le bord arrière du bassin.
    """
    im = Image.open(RACINE / chemin).convert("RGBA")
    a = np.array(im)[..., 3] > SEUIL
    h, l = a.shape
    sl, sh = -(-l // PAS), -(-h // PAS)          # division entière par excès
    m = np.zeros((sh, sl), dtype=bool)
    for sy in range(sh):
        for sx in range(sl):
            bloc = a[sy * PAS:(sy + 1) * PAS, sx * PAS:(sx + 1) * PAS]
            m[sy, sx] = bloc.size and bloc.mean() >= PART
    # LA BANDE PRATICABLE — le passage DERRIÈRE le bâtiment. Comptée depuis le
    # BAS du dessin, comme dans l'éditeur : son bas tombe au bas de sa rangée.
    if h >= HAUTEUR_MINI * TUILE and not sans_passage:
        bas = sh
        y0 = bas - (SOCLE + BANDE) * TUILE // PAS
        y1 = bas - SOCLE * TUILE // PAS
        m[max(0, y0):max(0, y1), :] = False
    # CE QUI EST EN L'AIR N'ARRÊTE RIEN.
    if en_l_air:
        m[:en_l_air // PAS, :] = False
    return m, im.size


def rectangles(m):
    """Fusionne les sous-cases pleines en rectangles maximaux (en pixels).

    Glouton, et c'est suffisant : on prend le coin libre le plus haut à gauche,
    on étend à droite tant que la ligne est pleine, puis vers le bas tant que la
    tranche entière est pleine. Les murs étant droits, ça donne quelques
    rectangles par bâtiment là où un balayage naïf en donnerait des centaines.
    """
    reste = m.copy()
    out = []
    h, l = reste.shape
    for y in range(h):
        x = 0
        while x < l:
            if not reste[y, x]:
                x += 1
                continue
            x1 = x
            while x1 + 1 < l and reste[y, x1 + 1]:
                x1 += 1
            y1 = y
            while y1 + 1 < h and reste[y1 + 1, x:x1 + 1].all():
                y1 += 1
            reste[y:y1 + 1, x:x1 + 1] = False
            out.append([x * PAS, y * PAS, (x1 - x + 1) * PAS, (y1 - y + 1) * PAS])
            x = x1 + 1
    return out


def retouches():
    """Ce qui a été corrigé à la main : on ne le recalcule jamais."""
    if not SORTIE.exists():
        return {}
    m = re.search(r"COLLISIONS_RETOUCHEES = (\{.*?\n\});", SORTIE.read_text(), re.S)
    if not m:
        return {}
    try:
        return json.loads(m.group(1))
    except json.JSONDecodeError:
        print("⚠ COLLISIONS_RETOUCHEES illisible — rien n'est écrasé, corrige-le à la main.")
        sys.exit(1)


def main():
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--verifier", action="store_true", help="mesure sans rien réécrire")
    a = ap.parse_args()

    gardees = retouches()
    lignes, total = [], 0
    for bid, chemin, sans_passage, en_l_air in batiments():
        f = RACINE / chemin
        if not f.exists():
            print(f"⛔ {bid} : image absente ({chemin})")
            continue
        m, (l, h) = masque(chemin, sans_passage, en_l_air)
        rects = rectangles(m)
        total += len(rects)
        marque = "  (retouché à la main : non recalculé)" if bid in gardees else ""
        if sans_passage: marque += "  (adossé : pas de passage derrière)"
        if en_l_air: marque += f"  (les {en_l_air} px du haut sont en l'air)"
        print(f"  {bid:26s} {l:4d}×{h:<4d} → {len(rects):3d} rectangle(s){marque}")
        lignes.append(f'  "{bid}": {json.dumps(rects)},')

    print(f"\n{len(lignes)} bâtiment(s), {total} rectangles au total "
          f"({total / max(1, len(lignes)):.1f} par bâtiment).")
    if gardees:
        print(f"{len(gardees)} retouche(s) à la main conservée(s) : {', '.join(gardees)}")
    if a.verifier:
        print("\n(--verifier : rien n'a été réécrit)")
        return 0

    bloc = "\n".join(lignes)
    if SORTIE.exists():
        src = SORTIE.read_text()
        # ⚠ ON VÉRIFIE QUE LE BLOC EXISTE AVANT DE CROIRE L'AVOIR REMPLACÉ.
        # Sans ce contrôle, `re.sub` ne trouvait rien, réécrivait le fichier à
        # l'identique… et le script annonçait « écrit ». Le jour où la banque a
        # changé de dessin, le jeu a donc gardé le contour de l'ANCIENNE pendant
        # qu'on lisait « 33 rectangles » à l'écran. Un outil qui ment sur ce
        # qu'il a fait coûte plus cher qu'un outil qui plante.
        if DEBUT not in src or FIN not in src:
            print(f"\n⛔ {SORTIE.name} n'a plus ses balises {DEBUT} / {FIN}.")
            print("   Rien n'a été écrit. Remets-les autour du bloc COLLISIONS_AUTO,")
            print("   ou supprime le fichier pour le laisser se régénérer.")
            return 1
        src = re.sub(f"{re.escape(DEBUT)}.*?{re.escape(FIN)}",
                     f"{DEBUT}\n{bloc}\n{FIN}", src, flags=re.S)
    else:
        src = MODELE.replace("@@BLOC@@", bloc)
    SORTIE.write_text(src)
    # On RELIT ce qu'on vient d'écrire : c'est la seule preuve que le bloc est
    # bien passé dans le fichier.
    relu = SORTIE.read_text()
    manquants = [bid for bid, _, _ in batiments() if f'"{bid}":' not in relu]
    if manquants:
        print(f"\n⛔ absents du fichier après écriture : {', '.join(manquants)}")
        return 1
    print(f"\n✔ {SORTIE.relative_to(RACINE)} écrit, {len(lignes)} bâtiments relus.")
    return 0


MODELE = '''// CE QUI ARRÊTE LE HÉROS, bâtiment par bâtiment — au PIXEL, pas à la case.
//
// ⚠ FICHIER EN PARTIE GÉNÉRÉ. Le bloc balisé `<<COLLISIONS-AUTO>>` est réécrit
// par `python3.13 outils/calculer_collisions.py` à partir des dessins : ne rien
// y corriger à la main, ce serait perdu au prochain calcul.
//
// Le héros se déplace au pixel, mais son blocage était peint en cases de 32 px.
// Frôler une façade l'arrêtait donc jusqu'à une demi-case trop tôt, contre un
// mur invisible. Chaque bâtiment porte maintenant sa vraie forme : une liste de
// rectangles `[x, y, largeur, hauteur]` en pixels de SON image (origine : le
// coin haut-gauche du dessin), que `obstaclesVille` (jeu/principal.js) pose
// dans le monde à chaque endroit où le bâtiment est posé.
//
// Les retouches faites au pinceau dans l'éditeur de carte vont dans
// COLLISIONS_RETOUCHEES, plus bas : elles PRIMENT sur le contour automatique et
// ne sont jamais recalculées. Une forme corrigée une fois vaut pour toutes les
// poses de ce bâtiment, dans tous les quartiers.

const COLLISIONS_AUTO = {
// <<COLLISIONS-AUTO>>
@@BLOC@@
// <<FIN-COLLISIONS-AUTO>>
};

// Les formes corrigées À LA MAIN (peintes dans l'éditeur, puis collées ici).
// Elles remplacent entièrement le contour automatique du bâtiment.
export const COLLISIONS_RETOUCHEES = {
};

export const COLLISIONS = { ...COLLISIONS_AUTO, ...COLLISIONS_RETOUCHEES };
'''

if __name__ == "__main__":
    sys.exit(main())
