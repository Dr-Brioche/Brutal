#!/usr/bin/env python3.13
"""Range la planche des BORDURES DE SOL en une bande de 16 cases pour le jeu.

    python3.13 outils/importer_bordures.py [--case=77] [--verifier]

CE QU'EST UNE BORDURE. Un petit ourlet de pierre posé À PLAT sur le sol, qu'on
suit le long d'une allée ou qu'on tend à la jonction de deux textures pour que
la couture cesse d'être une ligne nue. Ce n'est ni un mur (on marche dessus) ni
un muret (on le voit de dessus, pas de face).

Techniquement c'est un CHEMIN, exactement comme la rue pavée : ce qui compte
n'est pas « de quelle matière sont mes huit voisins » mais « vers lesquels de
mes quatre côtés est-ce que je continue ». Le jeu lit donc une BANDE de 16
cases indexée par le masque (bit 1 = nord, 2 = est, 4 = sud, 8 = ouest), c'est
`dessinerRoute()` qui s'en charge, et il n'y a aucune table à maintenir.

POURQUOI UN IMPORTEUR À PART (et pas `importer_route.py`). Celui-là attend une
GRILLE de cases carrées, une par cas. La planche de Brioche n'est pas ça : ce
sont seize MORCEAUX ASSEMBLÉS, posés librement, chacun long de plusieurs
pierres — un pan droit de quatre pierres, un « T » de trois branches, un
cul-de-sac avec son bout arrondi. Il faut donc trouver chaque morceau, deviner
à quel cas il correspond, et n'en découper QUE LA CASE DU NŒUD.

COMMENT ON DEVINE LE CAS, SANS RIEN ÉCRIRE À LA MAIN. On regarde l'épaisseur de
matière sur chacun des quatre bords de la boîte du morceau :

  · ~49 px (l'épaisseur du ruban)  → le ruban SORT par là      → c'est une branche
  · 55-58 px                        → un bout ARRONDI (cul-de-sac)
  · toute la longueur du côté       → le ruban LONGE ce bord, il n'en sort pas

Les seize morceaux donnent ainsi les seize masques, 0 à 15, sans trou ni
doublon — c'est vérifié à chaque passage, et le script refuse d'écrire sinon.

LA TAILLE D'UNE CASE (`--case`, en pixels de la source). C'est elle qui règle
l'ÉPAISSEUR du ruban : plus on prend large dans la source, plus la bordure est
fine une fois ramenée à 32 px.

  77 px  → ruban de 20 px sur 32   une pierre = une case : un trottoir
  100 px → ruban de 16 px
  120 px → ruban de 14 px          ← le défaut

La première version était à 77, calée sur une mesure : le pan droit fait
307 px pour quatre pierres, soit 76,75 — une pierre tombait donc pile sur une
case. **Brioche l'a trouvée trop grosse** (18/12), et il a raison : à 20 px sur
32, ce n'était plus un ourlet mais un muret écrasé, qui mangeait les deux tiers
de la case. À 14 px le relief des blocs se lit encore et la bordure redevient
ce qu'elle doit être — une limite, pas un obstacle.

⚠ LA CASE EST CENTRÉE SUR LE NŒUD, pas sur la boîte du morceau. Le nœud, c'est
l'endroit où les branches se rejoignent : le coin d'un coude, le centre d'un
« T », le bout arrondi d'un cul-de-sac. On le calcule en relevant l'axe de
chaque branche — la plage de matière sur le bord par lequel elle sort — et non
en coupant la boîte en deux : la boîte d'un coude n'a pas son coin au milieu.

⚠ LE RUBAN SE POSE SUR LA JONCTION, ET ÇA NE SE JOUE PAS ICI. Une bordure
marque la LIMITE entre deux cases, pas une case. Ce décalage d'une demi-case
est fait **à l'affichage** (`surJonction` dans `jeu/data/tuiles.js`, appliqué
par `dessinerTuile()` dans `jeu/world/carte.js`) : la bande reste dessinée
centrée, comme tous les chemins, pour que le moteur n'ait pas deux conventions
à tenir.

"""

import pathlib
import sys
from collections import deque

import numpy as np
from PIL import Image

RACINE = pathlib.Path(__file__).resolve().parent.parent
SOURCE = RACINE / "images" / "tuiles" / "sources" / "bordures.webp"
SORTIE = RACINE / "images" / "tuiles" / "bordure-pierre.png"
CASE_SOURCE = 120     # px de la source pour une case de jeu (cf. l'en-tête)
CASE_JEU = 32
OUVERT = 53             # au-delà, le bord n'est pas une sortie de ruban
MINI = 500              # px : en dessous, c'est une poussière, pas un morceau

NOMS = ["isolé", "N", "E", "NE", "S", "NS", "ES", "NES",
        "W", "NW", "EW", "NEW", "SW", "NSW", "ESW", "croisée"]


def morceaux(alpha):
    """Les composantes connexes de la planche, en boîtes (x0, y0, x1, y1)."""
    H, L = alpha.shape
    vu = np.zeros_like(alpha)
    out = []
    for y in range(H):
        for x in range(L):
            if not alpha[y, x] or vu[y, x]:
                continue
            q = deque([(y, x)])
            vu[y, x] = 1
            xs, ys = [], []
            while q:
                cy, cx = q.popleft()
                xs.append(cx)
                ys.append(cy)
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        ny, nx = cy + dy, cx + dx
                        if 0 <= ny < H and 0 <= nx < L and alpha[ny, nx] and not vu[ny, nx]:
                            vu[ny, nx] = 1
                            q.append((ny, nx))
            if len(xs) >= MINI:
                out.append((min(xs), min(ys), max(xs) + 1, max(ys) + 1))
    return out


def lire(alpha, boite):
    """(masque, noeud_x, noeud_y) d'un morceau."""
    x0, y0, x1, y1 = boite
    m = alpha[y0:y1, x0:x1]
    # Une SORTIE : le ruban est coupé net au bord, donc l'épaisseur qu'on y lit
    # est celle du ruban. Un bout arrondi en montre un peu plus, un ruban qui
    # longe le bord en montre toute la longueur.
    sorties = {
        1: m[1].sum() <= OUVERT,      # nord
        2: m[:, -2].sum() <= OUVERT,  # est
        4: m[-2].sum() <= OUVERT,     # sud
        8: m[:, 1].sum() <= OUVERT,   # ouest
    }
    masque = sum(bit for bit, oui in sorties.items() if oui)

    def axe(ligne):
        """Le milieu de la plage de matière sur une ligne ou une colonne."""
        ou = np.flatnonzero(ligne)
        return (ou[0] + ou[-1]) / 2 if len(ou) else len(ligne) / 2

    def bout(epaisseurs, cote):
        """Le milieu du BOUT ARRONDI d'un cul-de-sac, mesuré et non supposé.

        Le bout est plus large que le ruban (66 px contre 49 sur cette
        planche) : les tranches où l'épaisseur dépasse `OUVERT` sont donc
        exactement celles du bout. On prend le groupe situé du côté fermé.
        Centrer la case sur le BORD de la boîte, comme on le faisait d'abord,
        collait le bout au bord de la case — et un cul-de-sac collé au bord
        a l'air de continuer dans la case suivante.
        """
        gros = np.flatnonzero(epaisseurs > OUVERT)
        if not len(gros):
            return len(epaisseurs) - CASE_SOURCE / 2 if cote > 0 else CASE_SOURCE / 2
        # le groupe d'un seul tenant le plus proche du côté fermé
        if cote > 0:
            fin = gros[-1]
            deb = fin
            while deb - 1 in set(gros.tolist()):
                deb -= 1
        else:
            deb = gros[0]
            fin = deb
            while fin + 1 in set(gros.tolist()):
                fin += 1
        return (deb + fin) / 2

    demi = CASE_SOURCE / 2
    # EN X : l'axe de la branche verticale si elle existe ; sinon le bout
    # arrondi s'il n'y a qu'une branche horizontale ; sinon le milieu.
    if sorties[1]:
        nx = x0 + axe(m[1])
    elif sorties[4]:
        nx = x0 + axe(m[-2])
    elif sorties[8] and not sorties[2]:
        nx = x0 + bout(m.sum(axis=0), +1)   # le ruban part à l'ouest, le bout est à l'est
    elif sorties[2] and not sorties[8]:
        nx = x0 + bout(m.sum(axis=0), -1)
    elif not sorties[2] and not sorties[8]:
        nx = x0 + bout(m.sum(axis=0), +1)   # isolé : le bout EST le morceau
    else:
        nx = (x0 + x1) / 2
    # EN Y : symétrique.
    if sorties[8]:
        ny = y0 + axe(m[:, 1])
    elif sorties[2]:
        ny = y0 + axe(m[:, -2])
    elif sorties[1] and not sorties[4]:
        ny = y0 + bout(m.sum(axis=1), +1)   # le ruban part au nord, le bout est au sud
    elif sorties[4] and not sorties[1]:
        ny = y0 + bout(m.sum(axis=1), -1)
    elif not sorties[1] and not sorties[4]:
        ny = y0 + bout(m.sum(axis=1), +1)
    else:
        ny = (y0 + y1) / 2
    return masque, nx, ny


def importer(case_source):
    if not SOURCE.exists():
        raise SystemExit(f"⛔ source absente : {SOURCE.relative_to(RACINE)}")
    img = Image.open(SOURCE).convert("RGBA")
    alpha = (np.asarray(img)[:, :, 3] > 40).astype(np.uint8)
    boites = morceaux(alpha)
    print(f"source {SOURCE.name} · {img.width}×{img.height} · {len(boites)} morceaux")

    trouves = {}
    for b in boites:
        masque, nx, ny = lire(alpha, b)
        if masque in trouves:
            raise SystemExit(f"⛔ deux morceaux donnent le même cas « {NOMS[masque]} » "
                             f"(masque {masque}) : {trouves[masque][0]} et {b}")
        trouves[masque] = (b, nx, ny)

    manquants = [m for m in range(16) if m not in trouves]
    if manquants:
        raise SystemExit("⛔ cas absents de la planche : "
                         + ", ".join(f"{NOMS[m]} ({m})" for m in manquants))

    bande = Image.new("RGBA", (16 * CASE_JEU, CASE_JEU), (0, 0, 0, 0))
    demi = case_source / 2
    for masque in range(16):
        b, nx, ny = trouves[masque]
        morceau = img.crop((round(nx - demi), round(ny - demi),
                            round(nx - demi) + case_source,
                            round(ny - demi) + case_source))
        bande.paste(morceau.resize((CASE_JEU, CASE_JEU), Image.LANCZOS),
                    (masque * CASE_JEU, 0))
        print(f"  {masque:2d} {NOMS[masque]:8s} nœud ({nx:6.1f}, {ny:6.1f})  "
              f"morceau {b[2] - b[0]:3d}×{b[3] - b[1]:3d}")
    bande.save(SORTIE)
    print(f"✔ {SORTIE.relative_to(RACINE)} · bande de 16 cases de {CASE_JEU} px")
    verifier()


def verifier():
    """Relit la bande écrite : continuité du ruban d'une case à l'autre."""
    if not SORTIE.exists():
        raise SystemExit(f"⛔ {SORTIE.relative_to(RACINE)} absente")
    a = np.asarray(Image.open(SORTIE).convert("RGBA"))[:, :, 3] > 40
    print("contrôle de la bande :")
    soucis = 0
    for masque in range(16):
        c = a[:, masque * CASE_JEU:(masque + 1) * CASE_JEU]
        # ⚠ UN RUBAN QUI N'ATTEINT PAS LE BORD LAISSE UNE FENTE. Deux cases
        # voisines se touchent au pixel près : s'il manque une colonne de
        # matière au bord, la rue se retrouve hachurée tous les 32 px. Le piège
        # a déjà été payé sur les chemins (cf. docs/tests.md).
        bords = {1: c[0].sum(), 2: c[:, -1].sum(), 4: c[-1].sum(), 8: c[:, 0].sum()}
        for bit, n in bords.items():
            attendu = bool(masque & bit)
            if attendu and n == 0:
                print(f"  ⛔ {NOMS[masque]:8s} : rien ne touche le bord {bit} → fente")
                soucis += 1
            if not attendu and n > 0:
                print(f"  ⚠ {NOMS[masque]:8s} : {n} px débordent du bord {bit}")
    print("  ✔ aucune fente" if not soucis else f"  {soucis} fente(s)")


if __name__ == "__main__":
    if "--verifier" in sys.argv:
        verifier()
    else:
        case = CASE_SOURCE
        for a in sys.argv[1:]:
            if a.startswith("--case="):
                case = int(a.split("=", 1)[1])
        importer(case)
