#!/usr/bin/env python3.13
"""Découpe les planches de DÉCOR en pièces posables (caisses, tonneaux, pierres…).

    python3.13 outils/importer_decors.py              # toutes les planches
    python3.13 outils/importer_decors.py caisses      # une seule
    python3.13 outils/importer_decors.py --verifier   # relit ce qui a été écrit

CE QUE C'EST. Un entrepôt, un quai, un fond de boutique, une ruelle de
marchands, un chantier de taille : il manquait de quoi meubler. Chaque planche
de Brioche donne douze à seize morceaux, à poser dans l'éditeur comme n'importe
quel décor illustré.

⚠ UNE SEULE ÉCHELLE PAR PLANCHE, et c'est tout l'enjeu. Ces morceaux sont faits
pour être posés les uns à côté des autres : si chacun était mis à sa propre
taille, deux piles voisines n'auraient pas des caisses de la même taille, et ça
se verrait bien plus qu'une pile un peu trop grande.

⚠ TOUS LES MORCEAUX NE SERVENT PAS DE RÉFÉRENCE. Une pile de trois caisses fait
trois fois la hauteur d'une caisse : la prendre comme étalon écraserait toute
la planche. Chaque pièce dit donc si elle compte (`ref`), et on prend la
MÉDIANE de ces hauteurs-là — pas la moyenne, qu'un morceau atypique tirerait.

⚠ UNE PLANCHE N'EST PAS À L'ÉCHELLE D'UNE AUTRE, et il ne faut pas chercher à
les y forcer. Dans le dessin du chariot de fret, les tonneaux chargés dessus
sont minuscules ; les caler sur la taille d'un vrai tonneau du jeu donnerait un
chariot de six cases de large. Chaque planche est donc jugée POUR ELLE-MÊME,
contre le nain, à trois valeurs — c'est la méthode du projet et elle tranche
vite.

⚠ ON DILATE AVANT DE REGROUPER. Le couvercle d'une caisse est appuyé contre
elle sans la toucher tout à fait : sans les quelques pixels de dilatation, le
détourage en ferait deux décors séparés. La boîte est ensuite remesurée sur les
pixels VRAIS, pas sur la version dilatée.

APRÈS CE SCRIPT, DEUX CHOSES RESTENT À FAIRE (il les rappelle à la fin) :
  1. déclarer les pièces dans `jeu/data/batiments.js` ;
  2. relancer `python3.13 outils/calculer_collisions.py`, sans quoi les décors
     ne bloqueraient rien et le héros les traverserait.
"""

import pathlib
import sys
from collections import deque

import numpy as np
from PIL import Image

RACINE = pathlib.Path(__file__).resolve().parent.parent
BAT = RACINE / "images" / "batiments"
TUILE = 32
MINI = 3000        # px opaques : en dessous, c'est une poussière
COLLE = 5          # px de dilatation : recolle un couvercle posé de travers

# Les planches. Pour chacune :
#   source  : le fichier dans images/batiments/sources/
#   cible   : la hauteur en px de jeu de la pièce de RÉFÉRENCE
#   bande   : hauteur d'une rangée de la planche, pour trier les morceaux
#   pieces  : (nom du fichier écrit, sert-il d'étalon ?) dans l'ordre du
#             découpage — de haut en bas par bandes, puis de gauche à droite
PLANCHES = {
    # ÉCHELLE : une caisse seule arrive à la CEINTURE du nain. Essayée à 32 px
    # (mi-cuisse — un cageot), 48 px (la poitrine — un coffre qu'on ne porte
    # pas) et 40 px, qui est une caisse qu'un docker soulève.
    "caisses": dict(source="caisses.webp", cible=40, bande=250, pieces=[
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
    ]),
    # ÉCHELLE : un tonneau debout est un peu plus haut qu'une caisse — c'est
    # vrai d'un vrai tonneau. Essayé à 44, 50 et 56 px : à 44, le gros fût
    # arrive à l'épaule du nain et fait la hauteur d'une pile de caisses ; à
    # 50 il la dépasse déjà.
    # ⚠ Seuls les tonneaux DEBOUT servent d'étalon : un fût couché sur son
    # chevalet est plus large que haut.
    "tonneaux": dict(source="tonneaux.webp", cible=44, bande=250, pieces=[
        ("tonneau-petit",      True),   # le plus petit, debout
        ("tonneau-gros",       True),   # le gros fût
        ("tonneau-chevalet",   False),  # couché sur chevalet, vu de face
        ("tonneau-couche",     False),  # couché de profil sur deux cales
        ("tonneaux-paire",     False),  # deux côte à côte
        ("tonneau-ouvert",     True),   # vide, couvercle enlevé
        ("tonneau-chope",      True),   # à l'enseigne de la chope
        ("tonneau-robinet",    False),  # sur chevalet, robinet de bois
        ("tonneau-ble",        True),   # frappé de l'épi
        ("tonneau-blason",     False),  # sur chevalet, blason aux marteaux
        ("tonneaux-pyramide",  False),  # trois sur un rack
        ("tonneaux-rack",      False),  # deux couchés sur un rack
        ("tonneaux-tas",       False),  # un tas de petits
        ("tonneaux-trio",      False),  # deux debout, un couché
        ("tonneaux-rangee",    False),  # quatre serrés
        ("tonneaux-couche",    False),  # deux debout, un couché devant
    ]),
    # ÉCHELLE : un chariot arrive à l'ÉPAULE du nain. Essayé à 50 px (plus bas
    # qu'une pile de caisses, il fait jouet), 72 px (il dépasse le nain) et
    # 60 px. Les tas de pierre suivent la même échelle : ils sont de la même
    # planche et se posent sur le même chantier.
    "pierres-chariots": dict(source="pierres-chariots.webp", cible=60, bande=250, pieces=[
        ("pierres-tas",        False),  # petit tas de cailloux
        ("pierres-rochers",    False),  # gros rochers
        ("blocs-tailles",      False),  # trois blocs taillés empilés
        ("bloc-taille",        False),  # un bloc seul
        ("dalles-palette",     False),  # des dalles sur une palette
        ("blocs-pile",         False),  # une pile et deux cubes
        ("chariot-vivres",     True),   # sacs, pommes, choux
        ("chariot-minerai",    True),   # deux minerais
        ("charrette-bois",     True),   # rondins et planches
        ("chariot-pierre",     True),   # deux blocs taillés
        ("chariot-fret",       True),   # tonneaux et caisses
        ("charrette-vide",     True),   # vide, brancards en avant
    ]),
    # ÉCHELLE : une statue de dévotion arrive à l'ÉPAULE du nain. Essayée à 54,
    # 64 et 77 px. Ce sont de PETITES statues, à poser dans un temple ou au
    # coin d'une place — pas le monument du roi, qui fait 12,6 cases à lui
    # seul. Toutes les pièces servent d'étalon : ce sont des objets uniques de
    # taille comparable, aucun n'est un empilement.
    "devotion": dict(source="devotion.webp", cible=64, bande=290, rangees=4,
                     mini=2000, pieces=[(n, True) for n in [
        "croix-pierre", "croix-bois", "banniere-hampe", "bannieres-double",
        "statue-marteau", "statue-bouclier", "statue-moine-assis", "statue-moine",
        "autel-bougies", "autel-livre", "niche-coupe", "reliquaire",
        "banniere-murale", "niche-bougies", "fonts", "encensoir",
    ]]),
    # LES MÊMES, DE TROIS QUARTS — huit objets, chacun en deux orientations.
    # ⚠ `-g` et `-d` sont simplement la pièce de GAUCHE et celle de DROITE sur
    # la planche, pas une affirmation sur le côté qu'on voit : à l'usage on
    # prend celle qui tombe bien, et un nom qui prétendrait décrire la rotation
    # serait faux une fois sur deux.
    # ⚠ Même échelle que la planche de face, à 4 % près : la statue du roi y
    # mesure 305 px, ici 307. On ne voit jamais une face et un trois-quarts du
    # même objet côte à côte, et 4 % sur 64 px font deux pixels et demi.
    "devotion-3q": dict(source="devotion-troisquarts.webp", cible=64, bande=290,
                        rangees=4, mini=2000, pieces=[(n, True) for n in [
        "croix-pierre-g", "croix-pierre-d", "banniere-hampe-g", "banniere-hampe-d",
        "statue-marteau-g", "statue-marteau-d", "statue-moine-g", "statue-moine-d",
        "statue-moine-assis-g", "statue-moine-assis-d", "autel-bougies-g", "autel-bougies-d",
        "niche-coupe-g", "niche-coupe-d", "autel-livre-g", "autel-livre-d",
    ]]),
    # ÉCHELLE : 56 px, soit la même échelle de dessin que la dévotion (0,224
    # contre 0,222) — les trois planches viennent du même trait, et leurs
    # objets gardent donc entre eux les proportions qu'ils ont sur le papier.
    # Un banc arrive à mi-cuisse du nain, un puits à sa ceinture.
    # LA CASERNE : râteliers d'armes, mannequins, cibles, billot. Même trait et
    # même échelle que la déco de ville (le mannequin de paille mesure 300 px
    # ici, 291 sur la planche de biais : les deux planches sont jumelles).
    # ⚠ DIX-SEPT pièces, pas seize : les deux carquois à flèches, côte à côte
    # sur le dessin, sont bien deux objets séparés — et c'est tant mieux, on
    # les pose l'un sans l'autre.
    "caserne": dict(source="caserne.webp", cible=56, bande=300, rangees=4,
                    mini=2000, pieces=[(n, True) for n in [
        "ratelier-epees", "ratelier-marteaux", "ratelier-haches", "ratelier-hallebardes",
        "presentoir-boucliers", "table-armure", "ratelier-arcs", "carquois-bas", "carquois-haut",
        "mannequin-paille", "mannequin-bois", "cible-ronde", "cible-longue",
        "ratelier-entrainement", "enclume-marteau", "panneau-armes", "billot",
    ]]),
    # Les mêmes de biais : huit objets en deux angles, `-g` et `-d` comme pour
    # la dévotion (la pièce de gauche et celle de droite sur la planche).
    "caserne-3q": dict(source="caserne-troisquarts.webp", cible=63, bande=300,
                       rangees=4, mini=2000, pieces=[(n, True) for n in [
        "ratelier-epees-g", "ratelier-epees-d", "ratelier-haches-g", "ratelier-haches-d",
        "presentoir-boucliers-g", "presentoir-boucliers-d", "ratelier-arcs-g", "ratelier-arcs-d",
        "mannequin-paille-g", "mannequin-paille-d", "mannequin-bois-g", "mannequin-bois-d",
        "cible-ronde-g", "cible-ronde-d", "cible-longue-g", "cible-longue-d",
    ]]),
    # LES COFFRES : six matières, trois vues chacune. ⚠ La planche en a QUATRE,
    # mais Brioche l'a signalé — les colonnes 2 et 4 sont le MÊME profil, au
    # pixel près (133 et 135 px de large, 136 et 136, 143 et 143…). On détoure
    # donc les quatre pour ne pas perdre le compte, et on n'écrit que trois.
    # ÉCHELLE : 42 px, la hauteur d'une caisse — un coffre se pose à côté
    # d'elle sans la dominer, et reste sous le gros tonneau (49 px). Essayé à
    # 36 (trop menu) et 48 (il dépasse le tonneau).
    "coffres": dict(source="coffres.webp", cible=42, bande=260, rangees=6,
                    mini=2000, pieces=[(n, n is not None) for n in [
        "coffre-bois", "coffre-bois-profil", "coffre-bois-dos", None,
        "coffre-acajou", "coffre-acajou-profil", "coffre-acajou-dos", None,
        "coffre-pierre", "coffre-pierre-profil", "coffre-pierre-dos", None,
        "coffre-fer", "coffre-fer-profil", "coffre-fer-dos", None,
        "coffre-royal", "coffre-royal-profil", "coffre-royal-dos", None,
        "coffre-or", "coffre-or-profil", "coffre-or-dos", None,
    ]]),
    "ville-deco": dict(source="ville-deco.webp", cible=56, bande=290, mini=2000,
                       pieces=[(n, True) for n in [
        "borne-lanterne", "brasero", "banc", "puits",
        "panneau-affichage", "ratelier-pioches", "ratelier-cordes", "sacs-grain",
        "wagonnet-minerai", "tas-buches", "pierre-outils", "etal-marche",
        "autel-marteaux", "baquet", "champignons", "coffre-sac",
    ]]),
}


def groupes(alpha, decalage_y, mini):
    """Les composantes connexes d'une bande, après dilatation."""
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
            if len(vrais) < mini:
                continue
            ys = [p[0] for p in vrais]
            xs = [p[1] for p in vrais]
            out.append((min(xs), min(ys) + decalage_y, max(xs) + 1, max(ys) + 1 + decalage_y))
    return out


def morceaux(alpha, bande, rangees, mini):
    """Les morceaux de la planche, triés comme on les lit : de haut en bas,
    puis de gauche à droite.

    ⚠ `rangees` COUPE LA PLANCHE AVANT DE DÉTOURER. Sur certaines planches,
    une pièce touche celle du dessous par quelques pixels — la hampe d'une
    bannière effleure la croix de la rangée suivante — et un détourage par
    connexité en fait un seul morceau de 617 px de haut, même sans dilatation.
    Quand on sait combien de rangées la planche compte, on la coupe d'abord aux
    lignes les plus creuses, cherchées autour de chaque fraction. Sur les
    planches dont les rangées ne se touchent pas, on laisse `rangees` à None et
    on trie simplement par bande.
    """
    H = alpha.shape[0]
    if not rangees or rangees < 2:
        out = groupes(alpha, 0, mini)
        out.sort(key=lambda b: (b[1] // bande, b[0]))
        return out
    lignes = alpha.sum(1)
    marge = H // (rangees * 4)
    coupes = []
    for k in range(1, rangees):
        centre = k * H // rangees
        f = slice(max(0, centre - marge), min(H, centre + marge))
        coupes.append(int(np.argmin(lignes[f])) + f.start)
    out = []
    for a, b in zip([0] + coupes, coupes + [H]):
        bande_tri = sorted(groupes(alpha[a:b], a, mini), key=lambda x: x[0])
        out += bande_tri
    return out


def importer(nom_planche, spec):
    src = BAT / "sources" / spec["source"]
    if not src.exists():
        raise SystemExit(f"⛔ planche absente : {src.relative_to(RACINE)}")
    img = Image.open(src).convert("RGBA")
    alpha = np.asarray(img)[:, :, 3] > 40
    boites = morceaux(alpha, spec["bande"], spec.get("rangees"), spec.get("mini", MINI))
    pieces = spec["pieces"]
    print(f"--- {nom_planche} · {spec['source']} · {img.width}×{img.height} "
          f"· {len(boites)} morceaux")
    if len(boites) != len(pieces):
        raise SystemExit(f"⛔ {len(boites)} morceau(x) détouré(s), {len(pieces)} attendu(s). "
                         "La planche a changé — il faut remettre à jour la table PLANCHES.")

    hauteurs = [b[3] - b[1] for b, (_, ref) in zip(boites, pieces) if ref]
    if not hauteurs:
        raise SystemExit(f"⛔ {nom_planche} : aucune pièce de référence déclarée.")
    etalon = float(np.median(hauteurs))
    echelle = spec["cible"] / etalon
    print(f"  étalon : {len(hauteurs)} pièces, de {min(hauteurs)} à {max(hauteurs)} px, "
          f"médiane {etalon:.0f} → {spec['cible']} px de jeu (×{echelle:.3f})")

    for b, (nom, _) in zip(boites, pieces):
        p = img.crop(b)
        # ⚠ UN NOM À `None` = on DÉTOURE MAIS ON N'ÉCRIT PAS. Il faut quand
        # même compter le morceau : le découpage repère les pièces par leur
        # ORDRE sur la planche, et sauter celle du milieu décalerait toutes
        # les suivantes — on écrirait un profil sous le nom d'une face sans
        # que rien ne le signale. Sert aux planches qui répètent un dessin
        # (les coffres ont le même profil en colonne 2 et en colonne 4).
        if nom is None:
            print(f"  {'—':20s} {p.width:3d}×{p.height:3d}   (doublon, non écrit)")
            continue
        L, H = max(1, round(p.width * echelle)), max(1, round(p.height * echelle))
        p.resize((L, H), Image.LANCZOS).save(BAT / f"{nom}.png")
        print(f"  {nom:20s} {p.width:3d}×{p.height:3d} → {L:3d}×{H:3d} px "
              f"({L / TUILE:4.2f}×{H / TUILE:4.2f} cases)")


def verifier(choisies):
    souci = 0
    for nom_planche, spec in choisies.items():
        print(f"--- {nom_planche}")
        tailles = []
        for nom, ref in spec["pieces"]:
            if nom is None:
                continue
            f = BAT / f"{nom}.png"
            if not f.exists():
                print(f"  ⛔ {nom} : absent")
                souci += 1
                continue
            im = Image.open(f)
            tailles.append((ref, im.height))
            print(f"  {nom:20s} {im.width:3d}×{im.height:3d} px "
                  f"({im.width / TUILE:4.2f}×{im.height / TUILE:4.2f} cases)")
        etalons = [h for r, h in tailles if r]
        if etalons:
            disp = (max(etalons) - min(etalons)) / np.median(etalons) * 100
            print(f"  étalons : {min(etalons)} à {max(etalons)} px ({disp:.0f} % de "
                  f"dispersion — c'est le DESSIN qui varie, l'échelle est unique)")
    print("✔ toutes les pièces sont là" if not souci else f"⛔ {souci} manquante(s)")
    return 1 if souci else 0


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    inconnues = [a for a in args if a not in PLANCHES]
    if inconnues:
        raise SystemExit(f"⛔ planche inconnue : {', '.join(inconnues)}.\n"
                         f"   Au choix : {', '.join(PLANCHES)}")
    choisies = {k: v for k, v in PLANCHES.items() if not args or k in args}
    if "--verifier" in sys.argv:
        sys.exit(verifier(choisies))
    for nom, spec in choisies.items():
        importer(nom, spec)
    print("\nÀ FAIRE ENSUITE :")
    print("  1. déclarer les pièces dans jeu/data/batiments.js ;")
    print("  2. python3.13 outils/calculer_collisions.py  — sinon on les traverse.")
