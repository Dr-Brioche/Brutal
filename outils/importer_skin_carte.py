#!/usr/bin/env python3.13
"""Monte le SKIN DE CARTE d'un set d'armure, depuis l'export du générateur.

Sur la carte, le héros avait toujours la même tête quelle que soit son armure :
le set ne se voyait qu'en combat. Ce script monte, pour un set, les deux
planches qu'il faut pour que l'équipement se voie aussi EN EXPLORATION :

  images/heros/carte-<set>.png         la pose DEBOUT   (64×256 : 1 colonne, 4 directions)
  images/heros/carte-<set>-course.png  le cycle de COURSE (640×320 : 8 images, 4 directions)

⚠ LE PRÉFIXE EST `carte-`, PAS `nain-`. Les planches de COMBAT des sets
s'appellent déjà `nain-onyx.png`, `nain-forge.png` : avec le même préfixe, le
skin de carte du set d'onyx aurait ÉCRASÉ sa planche de combat, en silence et
sans que rien ne plante avant de le voir à l'écran. Le script refuse d'écrire
sur un fichier `nain-*` pour cette raison.

ENTRÉE : le dossier décompressé de l'export (celui qui contient `rotations/`
et `animations/Running/`), avec ses quatre rotations 64×64 et ses 8 images de
course par direction. Si une direction en a moins (ça arrive : l'export du set
d'onyx n'avait que 7 images vers le bas), la dernière pose est tenue sur les
emplacements qui manquent et le script le signale — voir `lire_cycle`.

    python3.13 outils/importer_skin_carte.py <dossier> <set> [--verifier]

Exemple :
    python3.13 outils/importer_skin_carte.py /tmp/Blood_set sang

TOUT LE TRAVAIL EST DANS LE CALAGE, et il n'est pas négociable : on change
d'armure EN JEU, sur place. Si le nouveau skin n'est pas au pixel près sur
l'ancien, le nain SAUTE au moment où l'on équipe. Trois règles, les mêmes que
pour la planche de course du héros de base (cf. outils/importer_course.py) :

1. LES PIEDS SUR LA MÊME LIGNE DE SOL que le nain de base, direction par
   direction. On relève la ligne de sol de la source et on la pose sur celle de
   `images/heros/nain.png` (debout) ou `nain-course.png` (course).

2. LE CORPS AU MÊME ENDROIT HORIZONTALEMENT, direction par direction. Le centre
   du sujet est aligné sur celui du nain de base. Sans ça, le nain fait un
   petit écart de côté quand on change d'armure — et, en course, le générateur
   décale franchement le sujet (jusqu'à +11 px ici).

3. UN SEUL DÉCALAGE PAR DIRECTION, PAS UN PAR IMAGE. Les images d'un cycle sont
   déjà calées entre elles ; les recadrer une à une supprimerait le rebond du
   pas — le nain glisserait, tout raide. On mesure donc sur l'ENSEMBLE des huit
   (sol = l'image où le pied descend le plus bas, centre = la moyenne).

PAS DE REDIMENSIONNEMENT. Le générateur rend le personnage à la même taille que
le nain de base (58-59 px du pied au crâne) : on ne fait que translater. Le
script le VÉRIFIE et refuse de travailler si l'écart dépasse 2 px — rééchelonner
un pixel art à la main abîmerait le dessin, mieux vaut redemander l'image.

⚠ CE CONTRÔLE SE FAIT SUR LA POSE DEBOUT, PAS SUR LA COURSE. L'échelle est une
propriété de l'EXPORT ENTIER : si le générateur avait rendu plus petit, les
quatre rotations debout le diraient tout de suite — elles ont exactement la même
pose que la référence, c'est donc la sonde fiable. La hauteur d'un CYCLE DE
COURSE, elle, dépend de la COIFFE : le nain de base a une tignasse ébouriffée
qui dépasse de 4 px, là où le croisé porte un heaume lisse. Mesurer l'échelle
là-dessus faisait refuser un export parfaitement calé (set du Croisé, 16/12) —
le script se contentait de dire « taille incompatible, redemander l'image »,
alors qu'il n'y avait rien à redemander. La course garde donc un seuil large
(ECART_SILHOUETTE), qui n'attrape plus qu'un vrai changement d'échelle, et
signale sans refuser ce qui n'est qu'une différence de casque.
"""

import argparse
import pathlib
import sys

import numpy as np
from PIL import Image

RACINE = pathlib.Path(__file__).resolve().parent.parent
HEROS = RACINE / "images" / "heros"

CASE = 64          # case de la planche DEBOUT
CASE_COURSE = 80   # case de la planche de COURSE (le nain se détend en courant)
IMAGES_COURSE = 8

# L'ordre des rangées dans les planches du jeu (cf. LIGNE dans entities/heros.js)
# et le nom que leur donne l'export du générateur.
DIRECTIONS = [("bas", "south"), ("gauche", "west"), ("droite", "east"), ("haut", "north")]

ECART_TOLERE = 2      # px admis sur la pose DEBOUT : c'est la sonde d'échelle
# Sur un CYCLE DE COURSE, la hauteur mesurée dépend aussi de la coiffe (cheveux
# ébouriffés contre heaume lisse : 4 px d'écart entre le nain de base et le
# croisé). On garde un seuil, parce qu'un export rendu à la mauvaise échelle
# doit toujours être refusé — mais assez large pour ne plus confondre une
# coupe de cheveux avec un redimensionnement. 8 px sur ~60, c'est déjà 13 % :
# un vrai rééchelonnement passerait largement au-dessus.
ECART_SILHOUETTE = 8


def boite(im, seuil=20):
    """La boîte du sujet : ce qui n'est pas transparent."""
    a = np.array(im.convert("RGBA"))[..., 3]
    ys, xs = np.where(a > seuil)
    if not len(ys):
        return None
    return int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())


def case(chemin, colonne, ligne, taille):
    im = Image.open(chemin).convert("RGBA")
    return im.crop((colonne * taille, ligne * taille,
                    (colonne + 1) * taille, (ligne + 1) * taille))


def repere(images):
    """Sol et centre d'un groupe d'images : le sol est le point le plus bas de
    TOUTES (l'appui le plus appuyé), le centre leur moyenne."""
    boites = [boite(im) for im in images]
    boites = [b for b in boites if b]
    if not boites:
        raise SystemExit("⛔ images vides")
    sol = max(b[3] for b in boites)
    centre = sum((b[0] + b[2]) / 2 for b in boites) / len(boites)
    haut = max(b[3] - b[1] + 1 for b in boites)
    return sol, centre, haut


def poser(source, taille, dx, dy):
    """Recopie `source` dans une case de `taille`, décalée de (dx, dy)."""
    sortie = Image.new("RGBA", (taille, taille), (0, 0, 0, 0))
    sortie.alpha_composite(source, (round(dx), round(dy)))
    return sortie


def lire_cycle(dossier_c, sens):
    """Les 8 images d'un cycle de course. L'export du générateur en perd
    parfois une (le set d'onyx n'avait que 7 images vers le bas) : plutôt que
    de refuser tout le set pour une image, on TIENT LA DERNIÈRE POSE sur les
    emplacements qui restent, et on le dit très fort. Le cycle fait alors un
    micro-temps d'arrêt d'une image sur huit, dans cette seule direction ;
    réexporter proprement et relancer le script l'efface."""
    fichiers = sorted(dossier_c.glob("frame_*.png"))
    if not fichiers:
        raise SystemExit(f"⛔ aucune image de course dans {dossier_c}")
    images = [Image.open(f).convert("RGBA") for f in fichiers[:IMAGES_COURSE]]
    manque = IMAGES_COURSE - len(images)
    if manque > IMAGES_COURSE // 2:
        raise SystemExit(
            f"⛔ course {sens} : {len(images)} image(s) seulement sur "
            f"{IMAGES_COURSE} — export trop incomplet, il faut le refaire.")
    # La planche garde ses 8 colonnes (c'est une grille), et les cases en trop
    # reçoivent la dernière pose. Ce n'est PAS ce que le jeu jouera : il
    # bouclera sur les vraies images (`imagesCourse` dans data/items.js). C'est
    # un filet — si la déclaration se perd, on retombe sur un micro-temps
    # d'arrêt, pas sur un nain qui disparaît une image sur huit.
    images += [images[-1]] * manque
    return images, manque


def monter(dossier, nom, verbeux=True):
    courts = {}   # direction → nombre réel d'images, quand il y en a moins de 8
    dossier = pathlib.Path(dossier)
    # Le zip du générateur emballe parfois tout dans un sous-dossier.
    if not (dossier / "rotations").is_dir():
        sous = [d for d in dossier.iterdir() if (d / "rotations").is_dir()]
        if not sous:
            raise SystemExit(f"⛔ pas de dossier `rotations/` sous {dossier}")
        dossier = sous[0]

    planche_repos = Image.new("RGBA", (CASE, CASE * 4), (0, 0, 0, 0))
    planche_course = Image.new("RGBA", (CASE_COURSE * IMAGES_COURSE, CASE_COURSE * 4), (0, 0, 0, 0))
    rapport = []

    for ligne, (sens, export) in enumerate(DIRECTIONS):
        # ---- la pose DEBOUT -------------------------------------------------
        src = Image.open(dossier / "rotations" / f"{export}.png").convert("RGBA")
        ref = case(HEROS / "nain.png", 0, ligne, CASE)
        s_sol, s_cx, s_h = repere([src])
        r_sol, r_cx, r_h = repere([ref])
        if abs(s_h - r_h) > ECART_TOLERE:
            raise SystemExit(
                f"⛔ {sens} : le sujet fait {s_h} px de haut, le nain de base {r_h}. "
                f"Ce script ne redimensionne pas (ça abîmerait le pixel art) — "
                f"il faut redemander l'image à la bonne taille.")
        planche_repos.alpha_composite(poser(src, CASE, r_cx - s_cx, r_sol - s_sol),
                                      (0, ligne * CASE))
        rapport.append(f"  debout {sens:7s} décalé de ({r_cx - s_cx:+5.1f}, {r_sol - s_sol:+3d})"
                       f"  hauteur {s_h} (base {r_h})")

        # ---- le cycle de COURSE --------------------------------------------
        dossier_c = dossier / "animations" / "Running" / export
        images, manque = lire_cycle(dossier_c, sens)
        refs = [case(HEROS / "nain-course.png", i, ligne, CASE_COURSE)
                for i in range(IMAGES_COURSE)]
        s_sol, s_cx, s_h = repere(images)
        r_sol, r_cx, r_h = repere(refs)
        # La course ne sert PAS de sonde d'échelle (cf. l'en-tête) : la pose
        # debout, juste au-dessus, l'a déjà prouvée. Ici on n'attrape plus qu'un
        # écart si gros qu'aucune coiffe ne l'expliquerait.
        if abs(s_h - r_h) > ECART_SILHOUETTE:
            raise SystemExit(
                f"⛔ course {sens} : sujet {s_h} px, base {r_h} px — "
                f"l'écart est trop grand pour une différence de casque, "
                f"c'est une taille incompatible : redemander l'image.")
        silhouette = (f"   (silhouette : {s_h - r_h:+d} px — casque, pas échelle)"
                      if abs(s_h - r_h) > ECART_TOLERE else "")
        dx, dy = r_cx - s_cx, r_sol - s_sol
        for i, im in enumerate(images):
            planche_course.alpha_composite(poser(im, CASE_COURSE, dx, dy),
                                           (i * CASE_COURSE, ligne * CASE_COURSE))
        rapport.append(f"  course {sens:7s} décalé de ({dx:+5.1f}, {dy:+3d})"
                       f"  hauteur {s_h} (base {r_h})"
                       + (f"   ⚠ {IMAGES_COURSE - manque} image(s) seulement"
                          if manque else "")
                       + silhouette)
        if manque:
            courts[sens] = IMAGES_COURSE - manque

    f_repos = HEROS / f"carte-{nom}.png"
    f_course = HEROS / f"carte-{nom}-course.png"
    # Garde-fou : on n'écrase jamais une planche de COMBAT (cf. l'en-tête).
    for f in (f_repos, f_course):
        if f.name.startswith("nain-"):
            raise SystemExit(f"⛔ {f.name} : nom réservé aux planches de combat")
    planche_repos.save(f_repos)
    planche_course.save(f_course)
    if verbeux:
        print("\n".join(rapport))
        print(f"✔ {f_repos.relative_to(RACINE)} · {planche_repos.size[0]}×{planche_repos.size[1]}")
        print(f"✔ {f_course.relative_to(RACINE)} · {planche_course.size[0]}×{planche_course.size[1]}")
        print(f"  À déclarer dans jeu/data/items.js sur les pièces du set :")
        print(f'      plancheCarte: "images/heros/carte-{nom}.png",')
        print(f'      plancheCourse: "images/heros/carte-{nom}-course.png",')
        if courts:
            lignes = ", ".join(f"{d}: {n}" for d, n in courts.items())
            print(f'      imagesCourse: {{ {lignes} }},')
            print("  ⚠ CETTE DERNIÈRE LIGNE N'EST PAS FACULTATIVE : sans elle, le jeu")
            print("    tiendrait la dernière pose sur les cases manquantes, et le nain")
            print("    marquerait un temps d'arrêt à chaque foulée dans ce sens.")
    return f_repos, f_course


def verifier():
    """Contrôle de non-régression : tous les skins déjà montés doivent avoir
    les pieds et le centre du nain de base, direction par direction. C'est ce
    qui garantit qu'on ne saute pas en changeant d'armure."""
    souci = 0
    for f in sorted(HEROS.glob("carte-*.png")):
        if f.name.endswith("-course.png"):
            continue
        nom = f.stem[len("carte-"):]
        for ligne, (sens, _) in enumerate(DIRECTIONS):
            a = repere([case(f, 0, ligne, CASE)])
            b = repere([case(HEROS / "nain.png", 0, ligne, CASE)])
            ac = repere([case(HEROS / f"carte-{nom}-course.png", i, ligne, CASE_COURSE)
                         for i in range(IMAGES_COURSE)])
            bc = repere([case(HEROS / "nain-course.png", i, ligne, CASE_COURSE)
                         for i in range(IMAGES_COURSE)])
            for quoi, x, y in (("debout", a, b), ("course", ac, bc)):
                dsol, dcx = x[0] - y[0], x[1] - y[1]
                etat = "OK" if abs(dsol) <= 1 and abs(dcx) <= 1 else "⛔"
                if etat == "⛔":
                    souci += 1
                print(f"  {nom:10s} {quoi} {sens:7s} sol {dsol:+d}  centre {dcx:+.1f}   → {etat}")
    print("✔ tous les skins sont calés sur le nain de base" if not souci
          else f"⛔ {souci} écart(s)")
    return 1 if souci else 0


def main():
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("dossier", nargs="?", help="le dossier décompressé de l'export")
    ap.add_argument("set", nargs="?", help="le suffixe du skin (ex. sang)")
    ap.add_argument("--verifier", action="store_true", help="contrôle de calage, ne monte rien")
    a = ap.parse_args()
    if a.verifier:
        return verifier()
    if not a.dossier or not a.set:
        ap.error("il faut le dossier et le nom du set (ou --verifier)")
    monter(a.dossier, a.set)
    return 0


if __name__ == "__main__":
    sys.exit(main())
