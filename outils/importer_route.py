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


PART_SOL = 0.42   # cf. palette_du_sol


def palette_du_sol(tuiles, refs):
    """Les couleurs du SOL sur lequel la planche a été dessinée.

    `refs` = les indices des cases SANS chemin (les variantes du sol seul).
    Par convention ces générateurs les mettent en tête de planche, d'où le
    défaut `0,1` ; `--sol` permet de le dire autrement.

    On ne peut PAS se contenter de « quelles couleurs apparaissent dans ces
    cases-là » : sur la planche de vieilles planches, la roche et le bois
    partagent 19 teintes sur 20 (quelques pixels de bois traînent dans la
    roche, et réciproquement). On compare donc des DENSITÉS : une teinte est
    du sol si sa part dans les cases de référence pèse au moins `PART_SOL` de
    sa part totale. Le bois, lui, est quasi absent des cases de sol.

    (Première version : « chaud = chemin, froid = sol ». Ça marchait pour la
    rue dorée sur pierre bleue, et ça s'est cassé net sur des planches brunes
    posées sur une roche brune — les deux sont chaudes.)
    """
    def densites(indices):
        n = 0
        d = {}
        for i in indices:
            for p in tuiles[i].getdata():
                if p[3] > 10:
                    d[p] = d.get(p, 0) + 1
                    n += 1
        return {c: k / n for c, k in d.items()} if n else {}

    autres = [i for i in range(len(tuiles)) if i not in refs]
    dref, dres = densites(refs), densites(autres)
    return {c for c in set(dref) | set(dres)
            if dref.get(c, 0) >= PART_SOL * (dref.get(c, 0) + dres.get(c, 0))}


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


def analyser(tuile, sol):
    """(masque des 4 raccords, nb de pixels de CHEMIN, nb de pixels de SOL).

    On analyse la tuile DÉJÀ NETTOYÉE (cf. sans_sol) : sans ça, quelques
    cailloux mal classés au bord font croire que le chemin sort par là.
    """
    n = tuile.width
    total = sum(1 for p in tuile.getdata() if p[3] > 10)
    propre = sans_sol(tuile, sol)
    px = propre.load()
    chemin = lambda p: p[3] > 10
    marge = 2                 # le tout premier pixel est du liseré : on rentre un peu
    bande = list(range(n // 4, 3 * n // 4))   # moitié centrale de chaque bord
    # ⚠ un SEUL pixel ne suffit pas à dire « le chemin sort par ici » : il reste
    # toujours quelques points de sol mal classés (une roche et des planches
    # brunes partagent presque toute leur palette). On exige un TIERS du bord.
    assez = lambda v: sum(v) >= len(bande) / 3
    nord = assez([chemin(px[x, marge]) for x in bande])
    sud = assez([chemin(px[x, n - 1 - marge]) for x in bande])
    ouest = assez([chemin(px[marge, y]) for y in bande])
    est = assez([chemin(px[n - 1 - marge, y]) for y in bande])
    chauds = sum(1 for p in propre.getdata() if p[3] > 10)
    froids = total - chauds
    masque = (1 if nord else 0) | (2 if est else 0) | (4 if sud else 0) | (8 if ouest else 0)
    return masque, chauds, froids


MINI_TACHE = 24   # cf. sans_sol


def sans_sol(tuile, sol):
    """Efface le sol d'origine : seuls le chemin et son liseré survivent.

    Puis NETTOIE : on jette les taches de moins de `MINI_TACHE` pixels. Sur une
    planche où le sol et le chemin partagent leur palette (roche brune / bois
    brun), le tri par couleur laisse toujours quelques cailloux mal classés —
    quatre pixels perdus au milieu de rien. Posés sur le sol de la ville, ils
    se verraient comme des mouches, et au bord d'une case ils faisaient croire
    au code que le chemin sortait par là.
    """
    out = tuile.copy()
    px = out.load()
    n = out.width
    for y in range(out.height):
        for x in range(n):
            if px[x, y] in sol:
                px[x, y] = (0, 0, 0, 0)

    vu = [[False] * out.height for _ in range(n)]
    for y0 in range(out.height):
        for x0 in range(n):
            if vu[x0][y0] or px[x0, y0][3] < 10:
                continue
            pile, tache = [(x0, y0)], []
            vu[x0][y0] = True
            while pile:
                x, y = pile.pop()
                tache.append((x, y))
                for dx in (-1, 0, 1):
                    for dy in (-1, 0, 1):
                        a, b = x + dx, y + dy
                        if 0 <= a < n and 0 <= b < out.height and not vu[a][b] and px[a, b][3] > 10:
                            vu[a][b] = True
                            pile.append((a, b))
            if len(tache) < MINI_TACHE:
                for x, y in tache:
                    px[x, y] = (0, 0, 0, 0)
    return out


def etendre_bords(tuile, masque):
    """Pousse le chemin jusqu'au BORD de la case, du côté où il continue.

    ⚠ LE PIÈGE QUI A ÉTÉ PAYÉ. Les planches dessinent presque toujours un
    liseré d'un pixel tout autour de chaque case — une fois la pierre
    découpée, cette ligne devient TRANSPARENTE. Deux cases de chemin côte à
    côte laissaient donc 2 px de vide entre elles, et on voyait le sol à
    travers : une rue hachurée de fentes claires tous les 32 px.

    On recopie donc, sur chaque côté où le chemin CONTINUE (bit du masque), la
    première ligne non vide par-dessus les lignes vides du bord. Les côtés où
    le chemin s'arrête ne sont pas touchés : leur bord doit rester transparent,
    c'est la fin du pavé.
    """
    out = tuile.copy()
    px = out.load()
    n = out.width
    vide = lambda p: p[3] < 10

    def ligne_vide(y):
        return all(vide(px[x, y]) for x in range(n))

    def colonne_vide(x):
        return all(vide(px[x, y]) for y in range(n))

    if masque & 1:                                  # continue au NORD
        y = next((y for y in range(n) if not ligne_vide(y)), None)
        for yy in range(y or 0):
            for x in range(n):
                px[x, yy] = px[x, y]
    if masque & 4:                                  # au SUD
        y = next((y for y in range(n - 1, -1, -1) if not ligne_vide(y)), None)
        for yy in range((y or 0) + 1, n):
            for x in range(n):
                px[x, yy] = px[x, y]
    if masque & 8:                                  # à l'OUEST
        x = next((x for x in range(n) if not colonne_vide(x)), None)
        for xx in range(x or 0):
            for y in range(n):
                px[xx, y] = px[x, y]
    if masque & 2:                                  # à l'EST
        x = next((x for x in range(n - 1, -1, -1) if not colonne_vide(x)), None)
        for xx in range((x or 0) + 1, n):
            for y in range(n):
                px[xx, y] = px[x, y]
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

    # --etirer : certaines planches dessinent la case en 32 × 24 (une bande
    # transparente en haut et en bas), parce que le générateur visait une vue
    # 3/4. Pour un chemin OPAQUE, cette bande est un trou noir à chaque joint :
    # on étire alors le dessin sur toute la hauteur de la case. (Un chemin
    # découpé, lui, n'en a pas besoin : sa bande transparente laisse voir le
    # sol de la ville, ce qui est exactement ce qu'on veut.)
    if "--etirer" in sys.argv:
        boites = [t.getbbox() for t in tuiles if t.getbbox()]
        x0 = min(b[0] for b in boites); y0 = min(b[1] for b in boites)
        x1 = max(b[2] for b in boites); y1 = max(b[3] for b in boites)
        print(f"  --etirer : contenu {x1 - x0}×{y1 - y0} → {cote}×{cote}")
        tuiles = [t.crop((x0, y0, x1, y1)).resize((cote, cote), Image.NEAREST) for t in tuiles]

    # On range d'abord TOUS les candidats par masque, puis on tranche : une
    # planche fournit souvent DEUX croisées — celle qui garde ses quatre coins
    # de pierre, et la « pleine » (presque plus de pierre du tout). La seconde
    # se reconnaît à sa part de pierre, pas à sa place dans la grille.
    refs = [int(a.split("=", 1)[1].split(",")[i]) for a in sys.argv if a.startswith("--sol=")
            for i in range(len(a.split("=", 1)[1].split(",")))] or [0, 1]
    opaque = "--opaque" in sys.argv
    sol = set() if opaque else palette_du_sol(tuiles, refs)
    if opaque:
        print("  --opaque : le sol de la planche est GARDÉ (chemin posé en opaque)")
    else:
        print(f"  sol d'origine : cases {refs} → {len(sol)} teintes (découpées)")

    # --masques=1,8,4,… : l'ordre des pièces, DÉCLARÉ à la main. À n'utiliser
    # que si la reconnaissance automatique se trompe — c'est le cas quand le
    # chemin et son sol partagent leur palette : plus rien ne distingue un bord
    # ouvert d'un bord fermé. La liste commence à la première case qui n'est pas
    # un sol de référence, et la DERNIÈRE case de la planche est la « pleine ».
    declare = next((a.split("=", 1)[1] for a in sys.argv if a.startswith("--masques=")), None)
    if declare:
        voulus = [int(v) for v in declare.split(",")]
        utiles = [i for i in range(len(tuiles)) if i not in refs and tuiles[i].getbbox()]
        if len(utiles) != len(voulus) + 1:
            raise SystemExit(f"⛔ --masques donne {len(voulus)} pièces, la planche en a "
                             f"{len(utiles) - 1} (hors sols et case pleine)")
        par_masque = {m: tuiles[i] for m, i in zip(voulus, utiles)}
        pleine = tuiles[utiles[-1]]
        if 0 not in par_masque:
            par_masque[0] = pleine
        print(f"  ordre déclaré : {len(voulus)} pièces + la pleine")
        return ecrire(nom, par_masque, pleine, sol, cote, tuiles, refs)
    candidats = {}
    sols = []
    for t in tuiles:
        masque, chauds, froids = analyser(t, sol)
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

    return ecrire(nom, par_masque, pleine, sol, cote, tuiles, refs)


def ecrire(nom, par_masque, pleine, sol, cote, tuiles, refs):
    """Assemble la bande et l'écrit, plus le sol d'origine en souvenir."""
    bande = Image.new("RGBA", (cote * 17, cote), (0, 0, 0, 0))
    for m in range(16):
        t = par_masque.get(m)
        if t is not None:
            bande.paste(etendre_bords(sans_sol(t, sol), m), (m * cote, 0))
    # La case pleine est posée au milieu d'une place : elle continue des 4 côtés.
    bande.paste(etendre_bords(sans_sol(pleine, sol), 15), (16 * cote, 0))
    dest = RACINE / "images" / "tuiles" / f"{nom}.png"
    bande.save(dest)
    print(f"✔ {dest.relative_to(RACINE)} ({bande.width}×{bande.height})")

    # Le SOL d'origine est rangé à part : il ne sert pas au jeu (le chemin se
    # pose sur le sol de la ville), mais il dit avec quoi l'artiste a dessiné.
    refsol = [tuiles[i] for i in refs if tuiles[i].getbbox()]
    if refsol:
        dsol = RACINE / "images" / "tuiles" / "sources" / f"{nom}-sol.png"
        bloc = Image.new("RGBA", (cote * len(refsol), cote), (0, 0, 0, 0))
        for i, t in enumerate(refsol):
            bloc.alpha_composite(t, (i * cote, 0))
        bloc.save(dsol)
        print(f"✔ {dsol.relative_to(RACINE)} ({len(refsol)} variante(s) de sol)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
