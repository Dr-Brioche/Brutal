#!/usr/bin/env python3.13
"""Monte la planche de MINAGE du héros depuis les 4 GIF de Brioche.

Un coup de pioche ne tient pas dans la case du héros : la pioche passe
au-dessus de la tête et les éclats de roche giclent sous ses pieds (mesuré :
jusqu'à 75 px de haut pour une case de 64). Le minage a donc sa PROPRE planche,
avec une case plus grande, et un calage qui la raccroche au héros.

Trois choses que ce script fait et qu'on raterait à la main :

1. IL CALE CHAQUE CYCLE SUR LA POSE DEBOUT DU HÉROS. On cherche, par recherche
   exhaustive, le décalage qui fait coïncider au mieux la 1re image du GIF (le
   nain au repos, pioche encore rangée) avec la pose debout de la même direction
   dans `nain.png`. Sans ça le héros saute d'un cran au moment où il commence à
   miner, et re-saute quand il s'arrête.
2. IL RÉSERVE LA PLACE DES ÉCLATS. Les débris tombent SOUS la ligne de sol : la
   case garde une marge en bas, sinon ils sont rognés.
3. IL TROUVE L'IMAGE DU CHOC, qui sert à déclencher le SON pile au moment où la
   pioche mord. On compte les pixels apparus sous les pieds (les éclats) : le
   choc est la première image où ils surgissent. Vérifié à l'œil sur les trois
   vues où le choc est visible ; de dos il l'est à peine, d'où l'affichage du
   compte, à relire si le rendu paraît décalé.

Usage :
    python3.13 outils/importer_minage.py --verifier
"""

import argparse
import pathlib

import numpy as np
from PIL import Image, ImageSequence

CASE = 96          # case du minage (celle du héros fait 64) — doit valoir MINAGE_CASE
                   # dans jeu/entities/heros.js
CASE_HEROS = 64
SOL_HEROS = 63     # ligne des pieds dans la case du héros
DOSSIER = "images/heros/sources-nain"
PLANCHE_HEROS = "images/heros/nain.png"
SORTIE = "images/heros/nain-minage.png"

LIGNES = ["bas", "gauche", "droite", "haut"]   # == LIGNE dans jeu/entities/heros.js


def charger(chemin):
    return [f.convert("RGBA") for f in ImageSequence.Iterator(Image.open(chemin))]


def masque(f):
    return np.asarray(f)[..., 3] > 16


def debout_heros(ligne):
    """La pose DEBOUT du héros pour cette direction (colonne 0 de sa planche)."""
    a = Image.open(PLANCHE_HEROS).convert("RGBA")
    l = LIGNES.index(ligne)
    return a.crop((0, l * CASE_HEROS, CASE_HEROS, (l + 1) * CASE_HEROS))


def caler(repos, reference):
    """Décalage (dx, dy) qui superpose au mieux `repos` sur `reference`.

    Recherche exhaustive sur une petite fenêtre : c'est 2 000 essais, instantané,
    et ça évite de se fier à une heuristique de centre de gravité que la pioche
    ou le sac à dos font mentir.
    """
    a, b = masque(repos), masque(reference)
    ya, xa = np.where(a); yb, xb = np.where(b)
    # point de départ : on fait coïncider les boîtes
    dx0 = int(round((xb.min() + xb.max()) / 2 - (xa.min() + xa.max()) / 2))
    dy0 = int(yb.max() - ya.max())
    best = (-1, dx0, dy0)
    H, L = b.shape
    for dy in range(dy0 - 12, dy0 + 13):
        for dx in range(dx0 - 12, dx0 + 13):
            dec = np.zeros_like(b)
            ys, xs = np.where(a)
            yy, xx = ys + dy, xs + dx
            ok = (yy >= 0) & (yy < H) & (xx >= 0) & (xx < L)
            dec[yy[ok], xx[ok]] = True
            score = np.logical_and(dec, b).sum() / max(np.logical_or(dec, b).sum(), 1)
            if score > best[0]:
                best = (score, dx, dy)
    return best


def choc_de(images):
    """L'image où la pioche MORD : la première où des éclats jaillissent."""
    base = masque(images[0])
    bas = np.where(base)[0].max()
    comptes = [int((masque(f)[bas - 6:, :] & ~base[bas - 6:, :]).sum()) for f in images]
    seuil = max(comptes) * 0.45
    return next(i for i, v in enumerate(comptes) if v >= seuil), comptes


def main():
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--dossier", default=DOSSIER)
    ap.add_argument("--sortie", default=SORTIE)
    ap.add_argument("--verifier", action="store_true")
    ap.add_argument("--apercu", metavar="DOSSIER",
                    help="écrit un GIF par direction qui REJOUE la séquence exactement "
                         "comme le jeu la joue (même suite d'images, même vitesse) — "
                         "le seul moyen de la voir : en jeu elle dure moins d'une seconde")
    ap.add_argument("--duree", type=float, default=0.69,
                    help="durée d'un coup, en secondes, pour l'aperçu (0,69 = de l'or "
                         "avec une pioche de référence ; 0,55 = du fer ; 1,04 = du diamant)")
    args = ap.parse_args()
    d = pathlib.Path(args.dossier)

    cycles = {nom: charger(d / f"minage-{nom}.gif") for nom in LIGNES}
    nb_max = max(len(c) for c in cycles.values())
    planche = Image.new("RGBA", (CASE * nb_max, CASE * len(LIGNES)), (0, 0, 0, 0))

    lignes_js = []
    for l, nom in enumerate(LIGNES):
        cycle = cycles[nom]
        # Calage sur la pose debout du héros, puis report dans la case agrandie :
        # la case de minage est centrée sur celle du héros, d'où le + (CASE-64)/2.
        score, dx, dy = caler(cycle[0], debout_heros(nom))
        marge = (CASE - CASE_HEROS) // 2
        dx += marge; dy += marge
        deborde = []
        for i, f in enumerate(cycle):
            ys, xs = np.where(masque(f))
            if not (0 <= xs.min()+dx and xs.max()+dx < CASE and 0 <= ys.min()+dy and ys.max()+dy < CASE):
                deborde.append(i)
            planche.alpha_composite(f, (i * CASE + dx, l * CASE + dy))
        # Les images manquantes (cycles plus courts) répètent la dernière : la
        # planche reste rectangulaire sans trou noir si on lit trop loin.
        for i in range(len(cycle), nb_max):
            planche.alpha_composite(cycle[-1], (i * CASE + dx, l * CASE + dy))
        choc, comptes = choc_de(cycle)
        if deborde:
            raise SystemExit(f"⛔ « {nom} » : les images {deborde} débordent de la case de {CASE} px — "
                             f"agrandir CASE (ici et dans heros.js) plutôt que rogner")
        lignes_js.append(f'  {nom}: {{ images: {len(cycle)}, choc: {choc} }},')
        print(f"  {nom:7} {len(cycle):2} images · choc à l'image {choc} · "
              f"calage ({dx-marge:+},{dy-marge:+}) sur la pose debout, recouvrement {score*100:.0f} %")
        if args.verifier:
            print(f"          éclats par image : {comptes}")

    chemin = pathlib.Path(args.sortie)
    planche.save(chemin, optimize=True)
    print(f"\n{chemin}  {planche.width}×{planche.height} "
          f"({nb_max} images × {len(LIGNES)} directions, cases de {CASE}×{CASE})  "
          f"{chemin.stat().st_size/1024:.1f} Ko")
    print("\nÀ recopier dans jeu/entities/heros.js :")
    print("const MINAGE = {")
    print("\n".join(lignes_js))
    print("};")
    if args.apercu:
        apercu(planche, cycles, args.apercu, args.duree)


# Les mêmes règles que construireSequenceMinage() dans jeu/entities/heros.js.
# Dupliquées ici EXPRÈS : cet aperçu doit pouvoir être fabriqué sans navigateur,
# et c'est 10 lignes. Si l'une des deux bouge, l'autre doit suivre.
CADENCE_COUP = 0.20
COUPS_MIN, COUPS_MAX = 2, 4
REPRISE = 4


def sequence(nb_images, choc, duree):
    coups = min(COUPS_MAX, max(COUPS_MIN, round(duree / CADENCE_COUP)))
    images, impacts = list(range(choc + 1)), {choc}
    depart = max(0, choc - REPRISE + 1)
    for _ in range(coups - 1):
        images += list(range(depart, choc + 1))
        impacts.add(len(images) - 1)
    images += list(range(choc + 1, nb_images))
    return images, impacts, coups


def apercu(planche, cycles, dossier, duree):
    d = pathlib.Path(dossier); d.mkdir(parents=True, exist_ok=True)
    for l, nom in enumerate(LIGNES):
        cycle = cycles[nom]
        choc, _ = choc_de(cycle)
        images, impacts, coups = sequence(len(cycle), choc, duree)
        ms = max(20, int(round(duree * 1000 / len(images))))
        vues = []
        for i in images:
            c = planche.crop((i * CASE, l * CASE, (i + 1) * CASE, (l + 1) * CASE))
            fond = Image.new("RGB", (CASE, CASE), (38, 32, 26))
            fond.paste(c, (0, 0), c)
            vues.append(fond.resize((CASE * 3, CASE * 3), Image.NEAREST))
        f = d / f"minage-{nom}.gif"
        vues[0].save(f, save_all=True, append_images=vues[1:], duration=ms, loop=0)
        print(f"   aperçu {nom:7} : {coups} frappes · {len(images)} images · "
              f"{ms} ms/image · {f}")


if __name__ == "__main__":
    main()
