#!/usr/bin/env python3.13
"""Range une planche de ROUTE (chemins pavés) en une bande prête pour le jeu.

    python3.13 outils/importer_route.py <source.png> <nom> [--verifier]

Exemple :  python3.13 outils/importer_route.py images/tuiles/sources/route-source.png route

CE QUE LA SOURCE DOIT CONTENIR
------------------------------
Une grille de tuiles CARRÉES (séparées ou non par une gouttière d'un pixel),
qui couvre les 16 façons dont un morceau de chemin peut se raccorder à ses
quatre voisins (nord/est/sud/ouest) :

    4 culs-de-sac · 2 droits · 4 coudes · 4 « T » · 1 croisée · 1 case isolée

plus, en bonus et dans n'importe quel ordre :
  • des cases SANS chemin du tout  → ce sont les variantes du SOL d'origine ;
  • une case ENTIÈREMENT pavée     → la « pleine », posée quand les 8 voisins
    sont du chemin (une croisée garderait ses 4 coins de pierre au milieu d'une
    place, ce qui ferait un damier).

Aucun ordre n'est imposé : le script REGARDE chaque tuile et en déduit sa place.

CE QU'IL PRODUIT
----------------
`images/tuiles/<nom>.png` : une bande de 17 tuiles collées, dans l'ordre des
masques 0→15 (bit 1 = nord, 2 = est, 4 = sud, 8 = ouest), puis la « pleine ».
C'est ce que lit `dessinerRoute()` (jeu/world/tileset.js) : l'index EST le
masque, donc aucune table de correspondance à maintenir côté code.

⚠ LE SOL EST DÉCOUPÉ. La planche d'origine dessine le chemin SUR sa propre
pierre (bleu sombre). Le jeu, lui, pose le chemin PAR-DESSUS le sol de la ville
(pavés gris) : on efface donc tout ce qui est « froid » (bleu/gris, b >= r) et
on ne garde que le chemin et son liseré sombre, qui sont « chauds » (r > b).
Les deux familles de couleurs ne se touchent jamais dans la palette (21 teintes
en tout), donc la découpe est nette — pas de frange.
"""
import sys
from pathlib import Path
from PIL import Image

RACINE = Path(__file__).resolve().parent.parent


def chaud(p):
    """Un pixel du CHEMIN (ou de son liseré) : teinte chaude. Le sol est froid."""
    r, g, b, a = p
    return a > 10 and r > b


def decouper_grille(im):
    """Rend la liste des tuiles carrées de la planche, dans l'ordre de lecture.

    On déduit le pas de la grille des colonnes/rangées ENTIÈREMENT vides
    (gouttières). Sans gouttière, on suppose des tuiles carrées déduites de la
    plus petite dimension.
    """
    w, h = im.size
    px = im.load()
    vide_col = [all(px[x, y][3] < 10 for y in range(h)) for x in range(w)]
    vide_lig = [all(px[x, y][3] < 10 for x in range(w)) for y in range(h)]

    def pas(vides, taille):
        # Première gouttière = largeur d'une tuile ; le pas ajoute la gouttière.
        for i, v in enumerate(vides):
            if v:
                largeur = i
                # épaisseur de la gouttière
                j = i
                while j < taille and vides[j]:
                    j += 1
                return largeur, j - i
        return taille, 0

    tw, gx = pas(vide_col, w)
    th, gy = pas(vide_lig, h)
    if tw != th:                      # pas de gouttière horizontale fiable
        th, gy = tw, gx
    cote = tw
    tuiles = []
    y = 0
    while y + cote <= h:
        x = 0
        while x + cote <= w:
            tuiles.append(im.crop((x, y, x + cote, y + cote)))
            x += cote + gx
        y += cote + gy
    return tuiles, cote


def analyser(tuile):
    """(masque des 4 raccords, nb de pixels chauds, nb de pixels froids)."""
    n = tuile.width
    px = tuile.load()
    marge = 2                 # le tout premier pixel est du liseré : on rentre un peu
    bande = range(n // 4, 3 * n // 4)   # moitié centrale de chaque bord
    nord = any(chaud(px[x, marge]) for x in bande)
    sud = any(chaud(px[x, n - 1 - marge]) for x in bande)
    ouest = any(chaud(px[marge, y]) for y in bande)
    est = any(chaud(px[n - 1 - marge, y]) for y in bande)
    chauds = froids = 0
    for y in range(n):
        for x in range(n):
            p = px[x, y]
            if p[3] < 10:
                continue
            if chaud(p):
                chauds += 1
            else:
                froids += 1
    masque = (1 if nord else 0) | (2 if est else 0) | (4 if sud else 0) | (8 if ouest else 0)
    return masque, chauds, froids


def sans_sol(tuile):
    """Efface la pierre d'origine : seuls le chemin et son liseré survivent."""
    out = tuile.copy()
    px = out.load()
    for y in range(out.height):
        for x in range(out.width):
            if not chaud(px[x, y]):
                px[x, y] = (0, 0, 0, 0)
    return out


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    verifier = "--verifier" in sys.argv
    if len(args) < 2:
        print(__doc__)
        return 1
    source, nom = Path(args[0]), args[1]
    if not source.is_absolute():
        source = RACINE / source
    im = Image.open(source).convert("RGBA")
    tuiles, cote = decouper_grille(im)
    print(f"planche {im.size} → {len(tuiles)} tuiles de {cote}px")

    # On range d'abord TOUS les candidats par masque, puis on tranche : une
    # planche fournit souvent DEUX croisées — celle qui garde ses quatre coins
    # de pierre, et la « pleine » (presque plus de pierre du tout). La seconde
    # se reconnaît à sa part de pierre, pas à sa place dans la grille.
    candidats = {}
    sols = []
    for t in tuiles:
        masque, chauds, froids = analyser(t)
        if chauds == 0:
            if froids:
                sols.append(t)          # une variante du sol d'origine
            continue                    # (ou une case vide du bas de planche)
        candidats.setdefault(masque, []).append((froids / (chauds + froids), t))

    par_masque = {}
    pleine = None
    for masque, liste in candidats.items():
        liste.sort(key=lambda p: p[0])          # du plus pavé au plus pierreux
        part, t = liste[-1]
        par_masque[masque] = t                  # la pièce « normale »
        if masque == 15 and liste[0][0] < 0.25:
            pleine = liste[0][1]                # la croisée sans coins = la pleine
        if len(liste) > 2:
            print(f"  ⚠ masque {masque} : {len(liste)} tuiles, les surnuméraires sont ignorées")

    manquants = [m for m in range(1, 16) if m not in par_masque]
    print(f"  raccords trouvés : {len(par_masque)}/15 · sols : {len(sols)} · pleine : {'oui' if pleine else 'non'}")
    if manquants:
        print(f"  ⚠ masques manquants : {manquants}")

    # Masque 0 = un bout de chemin ISOLÉ : la case pleine fait très bien l'affaire.
    if 0 not in par_masque:
        par_masque[0] = pleine or par_masque.get(15)
    if pleine is None:
        pleine = par_masque.get(15)

    if verifier:
        print("  (--verifier : rien n'est écrit)")
        return 0 if not manquants else 1

    bande = Image.new("RGBA", (cote * 17, cote), (0, 0, 0, 0))
    for m in range(16):
        t = par_masque.get(m)
        if t is not None:
            bande.alpha_composite(sans_sol(t), (m * cote, 0))
    bande.alpha_composite(sans_sol(pleine), (16 * cote, 0))
    dest = RACINE / "images" / "tuiles" / f"{nom}.png"
    bande.save(dest)
    print(f"✔ {dest.relative_to(RACINE)} ({bande.width}×{bande.height})")

    # Le SOL d'origine est rangé à part : il ne sert pas au jeu (le chemin se
    # pose sur le sol de la ville), mais il dit avec quoi l'artiste a dessiné.
    if sols:
        dsol = RACINE / "images" / "tuiles" / "sources" / f"{nom}-sol.png"
        bloc = Image.new("RGBA", (cote * len(sols), cote), (0, 0, 0, 0))
        for i, t in enumerate(sols):
            bloc.alpha_composite(t, (i * cote, 0))
        bloc.save(dsol)
        print(f"✔ {dsol.relative_to(RACINE)} ({len(sols)} variante(s) de sol, non utilisées)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
