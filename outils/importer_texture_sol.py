#!/usr/bin/env python3.13
"""Met une TEXTURE DE SOL continue à la taille du jeu, et vérifie qu'elle boucle.

    python3.13 outils/importer_texture_sol.py <source> <nom> [--cases=12]
    python3.13 outils/importer_texture_sol.py --verifier

CE QU'EST UNE « TEXTURE CONTINUE » (par opposition à une planche d'autotuilage) :
une image CARRÉE et RACCORDABLE — son bord droit continue son bord gauche, son
bas continue son haut — dans laquelle le jeu découpe chaque case à la position
de cette case DANS LE MONDE (cf. `dessinerTextureSol`, jeu/world/tileset.js).
Deux cases voisines prennent donc deux morceaux voisins de l'image : la roche
court d'une case à l'autre, et le motif ne revient que tous les
`côté ÷ 32` pas. C'est ce qu'il faut pour une étendue sans bord qu'on parcourt
longtemps — une planche d'autotuilage, elle, recompose chaque case à partir des
mêmes six carrés, et l'œil repère le motif au bout de dix cases.

⚠ LA TAILLE EST UN CHOIX, PAS UNE FORMALITÉ. Elle décide DEUX choses à la fois :

  · **tous les combien le motif revient** — 4 cases, c'est trop peu, le sol
    « bat » ; 12 cases, on ne le voit plus ;
  · **la taille du grain** — réduire une source de 1254 px à 128 px, c'est
    diviser par dix : les plaques de roche deviennent du grésil et le sol vire
    à l'aplat.

Mesuré sur les deux sources de Brioche (17/12) : leur motif se décorrèle au
bout de 50 à 130 px, soit dix à vingt motifs par côté. À 384 px (12 cases), un
motif fait de 15 à 40 px — entre un demi et une case, ce qui est juste. À
128 px il en fait 5, et le sol devient uniforme. **12 cases est donc le défaut.**

⚠ IL NE REND PAS UNE IMAGE RACCORDABLE, IL VÉRIFIE QU'ELLE L'EST. Recoller les
bords soi-même (miroir, fondu) laisse une bande molle au milieu du dessin, bien
plus visible qu'une petite marche. Si la source ne boucle pas, le script le dit
et on redemande le dessin — ou on le passe dans un outil fait pour ça
(texturize.app/tools/make-seamless).

COMMENT ON JUGE LE RACCORD. On ne compare pas les bords dans l'absolu : une
texture bruitée a de gros écarts partout. On compare l'écart AU RACCORD à
l'écart entre deux colonnes VOISINES du dessin. Au-dessous de 2, la couture est
noyée dans le grain et personne ne la verra ; au-delà de 3, elle dessine une
grille.
"""

import pathlib
import sys

import numpy as np
from PIL import Image

RACINE = pathlib.Path(__file__).resolve().parent.parent
TUILES = RACINE / "images" / "tuiles"
CASE = 32
CASES_DEFAUT = 12
RACCORD_BON = 2.0      # au-delà, on prévient
RACCORD_MAUVAIS = 3.0  # au-delà, on refuse

# Les textures déjà montées, relues par `--verifier`.
MONTEES = ["sol-roche-sombre", "sol-roche-mauve", "sol-mine"]


def raccord(img):
    """(gauche/droite, haut/bas) : l'écart au raccord divisé par l'écart voisin."""
    a = np.asarray(img.convert("RGB"), float)
    gd = np.abs(a[:, 0] - a[:, -1]).mean() / max(1e-6, np.abs(a[:, 1:] - a[:, :-1]).mean())
    hb = np.abs(a[0] - a[-1]).mean() / max(1e-6, np.abs(a[1:] - a[:-1]).mean())
    return gd, hb


def verdict(gd, hb):
    pire = max(gd, hb)
    if pire <= RACCORD_BON:
        return f"✔ raccord invisible (G/D {gd:.1f}× · H/B {hb:.1f}×)"
    if pire <= RACCORD_MAUVAIS:
        return f"⚠ raccord limite (G/D {gd:.1f}× · H/B {hb:.1f}×) — à regarder pavé"
    return f"⛔ raccord VISIBLE (G/D {gd:.1f}× · H/B {hb:.1f}×)"


def verifier():
    for nom in MONTEES:
        f = TUILES / f"{nom}.png"
        if not f.exists():
            print(f"  {nom:22s} absente")
            continue
        img = Image.open(f)
        L, H = img.size
        souci = "" if L == H and L % CASE == 0 else "  ⛔ pas un carré multiple de 32 !"
        print(f"  {nom:22s} {L}×{H} = {L // CASE} cases   {verdict(*raccord(img))}{souci}")


def importer(source, nom, cases):
    src = pathlib.Path(source)
    if not src.exists():
        raise SystemExit(f"⛔ source absente : {source}")
    img = Image.open(src).convert("RGB")
    if img.width != img.height:
        raise SystemExit(f"⛔ la source doit être CARRÉE (ici {img.width}×{img.height}).")
    cote = cases * CASE

    gd0, hb0 = raccord(img)
    print(f"source {src.name} · {img.width}×{img.height}")
    print(f"  avant réduction : {verdict(gd0, hb0)}")
    if max(gd0, hb0) > RACCORD_MAUVAIS:
        raise SystemExit("⛔ cette image ne boucle pas : elle ferait une grille à l'écran.\n"
                         "   Redemande un dessin raccordable, ou passe-la dans un outil "
                         "de mise en boucle (texturize.app/tools/make-seamless).")

    petite = img.resize((cote, cote), Image.LANCZOS)
    gd, hb = raccord(petite)
    sortie = TUILES / f"{nom}.png"
    petite.save(sortie)
    print(f"✔ {sortie.relative_to(RACINE)} · {cote}×{cote} = {cases} cases "
          f"(réduite de {img.width / cote:.1f}×)")
    print(f"  après réduction : {verdict(gd, hb)}")
    print(f"  → le motif revient tous les {cases} pas.")
    print(f"  → à brancher dans jeu/data/tuiles.js : "
          f'texture: "images/tuiles/{nom}.png"')


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    opts = [a for a in sys.argv[1:] if a.startswith("--")]
    if "--verifier" in opts:
        verifier()
    elif len(args) >= 2:
        cases = CASES_DEFAUT
        for o in opts:
            if o.startswith("--cases="):
                cases = int(o.split("=", 1)[1])
        importer(args[0], args[1], cases)
    else:
        raise SystemExit(__doc__)
