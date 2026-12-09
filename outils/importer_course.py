#!/usr/bin/env python3.13
"""Monte la planche de COURSE du héros depuis les quatre GIF de Brioche.

Depuis décembre, le héros ne marche plus sur la carte : il COURT. Son cycle de
marche n'est pas jeté pour autant — il reste dans `images/heros/nain.png` (c'est
elle qui fournit la pose DEBOUT, et c'est elle qu'on reprendra le jour où un
héros devra marcher). La course vit dans sa propre planche, à côté.

POURQUOI UNE CASE PLUS GRANDE QUE 64. En courant, le nain se détend : sa tête
monte plus haut que debout, et il atteint 65 px du pied au sommet du crâne. Dans
une case de 64 on lui couperait le haut du crâne sur les images du rebond — un
défaut qu'on ne voit pas sur une planche de contact et qui saute aux yeux en
mouvement. La planche de minage avait déjà le même besoin (la pioche passe
au-dessus de la tête) et la même réponse : une case plus grande, dessinée avec
une marge, exactement comme `dessinerHerosMinage`.

TROIS CALAGES que ce script fait et qu'on raterait à la main :

1. LES PIEDS AU MÊME PIXEL QUE LA POSE DEBOUT. On relève la ligne de sol de la
   course (l'image où le pied descend le plus bas) et on la pose sur celle du
   héros arrêté. Sans ça, il décolle ou s'enfonce dans le sol en démarrant.

2. LE CORPS AU MÊME ENDROIT, HORIZONTALEMENT. Le centre du sujet est aligné sur
   celui de la pose debout de la MÊME direction. Sinon le nain fait un petit
   écart de côté à chaque départ et à chaque arrêt.

3. UN SEUL DÉCALAGE PAR DIRECTION, pas un par image. Les images d'un GIF sont
   déjà calées entre elles ; recadrer chacune sur son propre sujet supprimerait
   le rebond du pas — le nain glisserait, tout raide.

Le script annonce aussi les IMAGES DE CONTACT (celles où un pied touche le sol) :
c'est là que le jeu sème la poussière, et c'est à recopier dans heros.js.

Usage :
    python3.13 outils/importer_course.py --verifier
"""

import argparse
import pathlib

import numpy as np
from PIL import Image, ImageSequence

CASE = 80                 # case de la planche de course (64 serait trop court)
CASE_HEROS = 64           # case de la planche du héros arrêté
MARGE = (CASE - CASE_HEROS) // 2
DIRECTIONS = ["bas", "gauche", "droite", "haut"]   # == LIGNE dans heros.js
SOURCE = "images/heros/sources-course/course-{d}.gif"
HEROS = "images/heros/nain.png"
SORTIE = "images/heros/nain-course.png"


def creux(pieds):
    """Les rangs où le pied touche le sol : les minimums locaux, en tournant."""
    n = len(pieds)
    return [i for i in range(n)
            if pieds[i] >= pieds[(i - 1) % n] and pieds[i] >= pieds[(i + 1) % n]
            and (pieds[i] > pieds[(i - 1) % n] or pieds[i] > pieds[(i + 1) % n])]


def boite(a):
    ys, xs = np.where(a[..., 3] > 16)
    return xs.min(), xs.max(), ys.min(), ys.max()


def main():
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--verifier", action="store_true",
                    help="mesure la planche produite et annonce les images de contact")
    args = ap.parse_args()

    heros = Image.open(HEROS).convert("RGBA")
    cycles = {}
    for d in DIRECTIONS:
        gif = Image.open(SOURCE.format(d=d))
        cycles[d] = [f.convert("RGBA") for f in ImageSequence.Iterator(gif)]
    n = len(cycles[DIRECTIONS[0]])
    if any(len(v) != n for v in cycles.values()):
        raise SystemExit("les quatre GIF n'ont pas le même nombre d'images : "
                         + ", ".join(f"{d}={len(v)}" for d, v in cycles.items()))

    out = Image.new("RGBA", (CASE * n, CASE * len(DIRECTIONS)), (0, 0, 0, 0))
    contacts = {}

    for l, d in enumerate(DIRECTIONS):
        # La pose DEBOUT de cette direction : c'est elle, la référence.
        debout = np.asarray(heros.crop((0, CASE_HEROS * l, CASE_HEROS, CASE_HEROS * (l + 1))))
        dx0, dx1, _, dsol = boite(debout)
        centre_ref = (dx0 + dx1) / 2 + MARGE      # dans la case de course
        sol_ref = dsol + MARGE

        # La course : un seul décalage pour tout le cycle.
        tableaux = [np.asarray(f) for f in cycles[d]]
        boites = [boite(a) for a in tableaux]
        cx0 = min(b[0] for b in boites); cx1 = max(b[1] for b in boites)
        csol = max(b[3] for b in boites)
        decX = round(centre_ref - (cx0 + cx1) / 2)
        decY = round(sol_ref - csol)

        hauteur = max(b[3] - b[2] + 1 for b in boites)
        if hauteur > CASE:
            raise SystemExit(f"{d} : le sujet fait {hauteur} px de haut, la case en fait {CASE}")

        for c, img in enumerate(cycles[d]):
            out.alpha_composite(img, (c * CASE + decX, l * CASE + decY))

        # LES IMAGES DE CONTACT, mesurées et non devinées : celles où le pied
        # descend le plus bas, c'est-à-dire les CREUX de la courbe (un pied qui
        # se pose, puis se relève). On cherche donc les minimums locaux, en
        # tournant (la dernière image précède la première).
        pieds = [int(b[3]) + decY for b in boites]
        contacts[d] = creux(pieds)
        print(f"{d:7s} décalage ({decX:+3d}, {decY:+3d}) · sujet {hauteur} px de haut "
              f"· pied {pieds} · contacts {contacts[d] or '— (plat)'}")

    chemin = pathlib.Path(SORTIE)
    out.save(chemin, optimize=True)
    print(f"\n{chemin}  {out.width}×{out.height}  ({n} images × {len(DIRECTIONS)} directions, "
          f"case {CASE})  {chemin.stat().st_size / 1024:.1f} Ko")

    # Les PROFILS sont souvent « plats » : le pied arrière traîne au sol d'un
    # bout à l'autre du cycle, donc aucun creux ne s'y dégage. Ce sont les vues
    # de FACE et de DOS qui disent la vérité sur le pas — on les écoute, elles.
    francs = [contacts[d] for d in ("bas", "haut") if contacts[d]]
    retenus = sorted(set.intersection(*(set(v) for v in francs))) if francs else []
    print(f"\nÀ recopier dans jeu/entities/heros.js :")
    print(f"    const COURSE_CASE = {CASE};")
    print(f"    const COURSE = [{', '.join(str(i) for i in range(n))}];")
    print(f"    const CONTACTS = [{', '.join(str(i) for i in retenus)}];"
          f"   // mesuré sur les vues de face et de dos")

    if args.verifier:
        verifier(out, heros, n)


def verifier(out, heros, n):
    """Relit la planche produite : pieds alignés, rien qui dépasse."""
    print("\n--- vérification de la planche produite ---")
    for l, d in enumerate(DIRECTIONS):
        debout = np.asarray(heros.crop((0, CASE_HEROS * l, CASE_HEROS, CASE_HEROS * (l + 1))))
        sol_ref = boite(debout)[3] + MARGE
        sols, hauts, dedans = [], [], True
        for c in range(n):
            a = np.asarray(out.crop((c * CASE, l * CASE, (c + 1) * CASE, (l + 1) * CASE)))
            x0, x1, y0, y1 = boite(a)
            sols.append(y1); hauts.append(y0)
            if x0 < 1 or x1 > CASE - 2 or y0 < 1 or y1 > CASE - 2:
                dedans = False
        etat = "ok" if (max(sols) == sol_ref and dedans) else "⚠"
        print(f"  {etat} {d:7s} sol {min(sols)}..{max(sols)} (attendu {sol_ref}) · "
              f"sommet {min(hauts)} · tout dans la case : {dedans}")


if __name__ == "__main__":
    main()
