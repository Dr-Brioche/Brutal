#!/usr/bin/env python3.13
"""Fabrique la VIGNETTE d'un item à partir d'un petit dessin pixel art.

À quoi ça sert : dans les menus (sac, marchand, coffre, butin, forge, hôtel des
ventes…) un item est affiché soit par un carré de couleur bouche-trou, soit par
une vraie image si son champ `image` est renseigné dans jeu/data/items.js. Les
ressources (minerais, bois, cuirs) ont déjà les leurs, dessinées grand et
détourées. Les ARMES et ARMURES, elles, arrivent en pixel art de 32×32 : affichées
telles quelles dans une case de 46 px, le navigateur les étire et les rend floues.

Ce que fait le script : il détoure le sujet, l'agrandit d'un facteur ENTIER (donc
sans écraser un seul pixel : chaque pixel devient un carré net), puis le centre
sur un carré transparent de la taille des vignettes de ressources. Résultat : une
vignette au même format que les autres, que les menus savent déjà afficher — il
n'y a qu'à ajouter `image:` sur l'item.

⚠ LE CARRÉ N'EST PAS UN CHOIX DE CADRAGE. Partout, l'image est affichée
« contenue » (CSS `contain`) : c'est la forme DU DESSIN qui décide de la place
qu'il prend, pas celle du fichier. Fabriquer la vignette en 1×2 pour une arme ne
la grandit donc pas d'un pixel dans sa case haute du sac — essayé, mesuré. Un
objet dessiné en diagonale (une hache à 45°) restera petit dans une case haute ;
pour qu'il la remplisse, c'est LE DESSIN qu'il faut faire debout, manche vertical.

Usage :
    python3.13 outils/vignette_item.py images/items/sources/hache-rouillee.png hache-rouillee
    → images/items/hache-rouillee.png
"""

import argparse
import pathlib

import numpy as np
from PIL import Image

COTE = 240          # côté de la vignette finale, comme images/ressources/*.png
DOSSIER = pathlib.Path("images/items")


def detourer(im):
    """Rogne les bords transparents : on ne garde que le dessin."""
    a = np.asarray(im)
    ys, xs = np.where(a[..., 3] > 16)
    if not len(xs):
        raise SystemExit("image vide (tout est transparent)")
    return im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))


def main():
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("source", help="le dessin pixel art (PNG à fond transparent)")
    ap.add_argument("id", help="l'id de l'item (= nom du fichier produit)")
    ap.add_argument("--marge", type=int, default=0,
                    help="marge laissée autour du sujet, en pixels de la vignette "
                         "(0 par défaut : aussi grand que ça rentre)")
    args = ap.parse_args()

    sujet = detourer(Image.open(args.source).convert("RGBA"))
    utile = COTE - 2 * args.marge
    # Facteur ENTIER : c'est ce qui garde les pixels carrés et nets. On prend le
    # plus grand qui tienne dans la vignette, au minimum 1.
    k = max(1, min(utile // sujet.width, utile // sujet.height))
    grand = sujet.resize((sujet.width * k, sujet.height * k), Image.NEAREST)

    vignette = Image.new("RGBA", (COTE, COTE), (0, 0, 0, 0))
    vignette.alpha_composite(grand, ((COTE - grand.width) // 2, (COTE - grand.height) // 2))

    DOSSIER.mkdir(parents=True, exist_ok=True)
    chemin = DOSSIER / f"{args.id}.png"
    vignette.save(chemin, optimize=True)
    print(f"{chemin}  {COTE}×{COTE}  (sujet {sujet.width}×{sujet.height} agrandi ×{k})  "
          f"{chemin.stat().st_size / 1024:.1f} Ko")
    print(f"→ ajouter  image: \"images/items/{args.id}.png\"  sur l'item dans jeu/data/items.js")


if __name__ == "__main__":
    main()
