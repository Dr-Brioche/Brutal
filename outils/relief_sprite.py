#!/usr/bin/env python3
"""DONNE DU RELIEF à un sprite existant, sans toucher à son dessin.

    python3 outils/relief_sprite.py images/heros/nain.png -o images/heros/nain-relief.png
    python3 outils/relief_sprite.py images/heros/nain.png --carte-matieres /tmp/debug.png

L'idée : le nain actuel a une bonne SILHOUETTE mais des APLATS — une couleur par
matière, aucun volume. Le redessiner de zéro fait perdre la silhouette (essayé :
cf. outils/dessiner_nain.py). Donc on garde le dessin et on ne refait que la
lumière.

╔══════════════════════════════════════════════════════════════════════════════╗
║ COMMENT ON DEVINE LE RELIEF D'UNE IMAGE PLATE                                ║
║                                                                              ║
║ 1. RECONNAÎTRE LES MATIÈRES. Chaque couleur du sprite est classée (casque,   ║
║    peau, barbe, tunique, cuir, or, contour) d'après sa teinte, sa saturation ║
║    et sa clarté. `--carte-matieres` sort une image de contrôle pour vérifier ║
║    le classement à l'œil — ne JAMAIS se fier au classement sans la regarder. ║
║                                                                              ║
║ 2. GONFLER CHAQUE MATIÈRE. Pour chaque zone d'une même matière, on mesure la ║
║    distance de chaque pixel au bord de cette zone. Loin du bord = au sommet  ║
║    du volume ; collé au bord = sur la tranche. C'est ce champ de distance    ║
║    qui tient lieu de relief — un bras devient un cylindre, une barbe une     ║
║    masse bombée, sans qu'on ait rien à décrire.                              ║
║                                                                              ║
║ 3. ÉCLAIRER ET QUANTIFIER, avec la même lumière que le reste du jeu          ║
║    (haut-gauche) et les mêmes rampes de 4 teintes que outils/dessiner_nain.  ║
║                                                                              ║
║ Le CONTOUR d'origine est conservé tel quel : c'est lui qui porte la          ║
║ silhouette, et c'est la seule chose qu'il ne faut surtout pas recalculer.    ║
╚══════════════════════════════════════════════════════════════════════════════╝
"""

import argparse
import colorsys
import pathlib
import sys

import numpy as np
from PIL import Image

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from dessiner_nain import LUMIERE, MATIERES, SEUILS  # noqa: E402

CASE = 64
# Rayon (px) au-delà duquel une matière est « au sommet » de son volume. Plus
# petit = relief plus dur, plus gros = volumes plus mous.
RAYON = 4.5
# Relief MINIMUM d'une zone. Sans ce plancher, une zone fine (le bandeau de
# visage entre le casque et la barbe, une main) n'atteint jamais qu'une faible
# hauteur et se retrouve entièrement dans la teinte la plus sombre — le nain
# attrapait un teint de terre cuite au premier essai.
SOCLE = 0.45
# Poids de l'ombrage D'ORIGINE réinjecté dans le calcul. Le dessin de départ
# contient du détail peint à la main (les mèches de la barbe, les plis) qu'un
# éclairage calculé efface. On garde donc la nuance relative de chaque pixel
# dans sa propre matière, et on la mélange à la lumière calculée.
POIDS_ORIGINE = 0.34
# Couleurs de contrôle de --carte-matieres (une par matière, bien distinctes).
TEMOINS = {"casque": (120, 200, 255), "peau": (255, 190, 140), "barbe": (255, 90, 40),
           "tunique": (60, 90, 255), "cuir": (150, 95, 40), "or": (255, 220, 30),
           "fer": (190, 190, 200), "oeil": (255, 0, 255), "contour": (25, 25, 25)}


def classer(r, g, b):
    """À quelle matière appartient cette couleur ? Les seuils viennent de la
    palette réelle du nain (40 couleurs), relus un par un sur la carte de
    contrôle — pas de devinette en l'air."""
    h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    v = max(r, g, b) / 255
    sat = 0 if v == 0 else (v - min(r, g, b) / 255) / v
    deg = h * 360
    if v < 0.20:
        return "contour"                      # noirs : contour et yeux
    if sat < 0.18:
        return "casque"                       # gris : heaume et ferrures
    if 195 <= deg <= 265:
        return "tunique"                      # bleus
    if 38 <= deg <= 62 and sat > 0.20:
        return "or"                           # jaunes : boucle, fermoirs
    if v < 0.50:
        return "cuir"                         # bruns sombres : bottes, braies
    return "barbe" if sat >= 0.62 else "peau"  # orangés saturés = poil, sinon chair


def distance_interieure(masque):
    """Distance de chaque pixel au bord de sa zone, par érosions successives.
    Pas besoin de scipy : une zone de sprite fait au plus une vingtaine de px."""
    d = np.zeros(masque.shape, np.float32)
    cur = masque.copy()
    for pas in range(1, 24):
        if not cur.any():
            break
        # Érosion 4-voisins : un pixel survit si ses 4 voisins sont dans la zone.
        p = np.pad(cur, 1, constant_values=False)
        cur = cur & p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:]
        d[cur] = pas
    return d


def relief_case(case):
    """Rééclaire UNE case de 64×64 (RGBA). Rend la case modifiée."""
    a = case.astype(np.int16)
    plein = a[:, :, 3] > 0
    if not plein.any():
        return case

    # 1. Matières
    mats = np.full(case.shape[:2], "", dtype=object)
    couleurs = {}
    for (r, g, b) in np.unique(a[plein][:, :3].reshape(-1, 3), axis=0):
        couleurs[(r, g, b)] = classer(int(r), int(g), int(b))
    for (r, g, b), m in couleurs.items():
        mats[plein & (a[:, :, 0] == r) & (a[:, :, 1] == g) & (a[:, :, 2] == b)] = m

    # 2. Relief : chaque matière gonfle dans sa propre zone. Le contour est
    #    rattaché à la silhouette entière (il borde tout, il ne gonfle pas).
    haut = np.zeros(case.shape[:2], np.float32)
    for m in set(couleurs.values()):
        if m == "contour":
            continue
        sel = mats == m
        haut[sel] = SOCLE + (1 - SOCLE) * np.sqrt(
            np.clip(distance_interieure(sel)[sel] / RAYON, 0, 1))

    # 3. Lumière, puis choix de la teinte dans la rampe de la matière.
    gy, gx = np.gradient(haut)
    nx, ny, nz = -gx * 3.4, -gy * 3.4, np.ones_like(haut)
    norme = np.sqrt(nx * nx + ny * ny + nz * nz)
    lum = (nx * LUMIERE[0] + ny * LUMIERE[1] + nz * LUMIERE[2]) / norme
    lum = lum * (0.84 + 0.16 * np.clip(haut, 0, 1))

    # 4. On réinjecte l'ombrage d'origine : dans chaque matière, les couleurs du
    #    dessin sont classées de la plus sombre à la plus claire, et ce rang
    #    nuance la lumière calculée. C'est ce qui sauve les mèches de la barbe
    #    et les plis de la tunique, qu'un éclairage pur aplatirait.
    rang = np.zeros(case.shape[:2], np.float32)
    for m in set(couleurs.values()):
        tons = sorted({c for c, mm in couleurs.items() if mm == m},
                      key=lambda c: 0.30 * c[0] + 0.59 * c[1] + 0.11 * c[2])
        if len(tons) < 2:
            continue
        for i, (r, g, b) in enumerate(tons):
            sel = plein & (a[:, :, 0] == r) & (a[:, :, 1] == g) & (a[:, :, 2] == b)
            rang[sel] = i / (len(tons) - 1) - 0.5
    lum = lum + rang * POIDS_ORIGINE

    out = case.copy()
    for m in set(couleurs.values()):
        if m == "contour":
            continue                          # on NE TOUCHE PAS au contour
        sel = mats == m
        niv = np.digitize(lum[sel], SEUILS)
        out[sel, :3] = np.array(MATIERES[m]["rampe"], np.uint8)[niv]
    return out


def carte_matieres(img):
    """Image de contrôle : chaque matière reconnue en couleur vive."""
    a = np.array(img)
    out = np.zeros_like(a)
    plein = a[:, :, 3] > 0
    for (r, g, b) in np.unique(a[plein][:, :3].reshape(-1, 3), axis=0):
        m = classer(int(r), int(g), int(b))
        sel = plein & (a[:, :, 0] == r) & (a[:, :, 1] == g) & (a[:, :, 2] == b)
        out[sel, :3] = TEMOINS[m]
        out[sel, 3] = 255
    return Image.fromarray(out, "RGBA")


def main():
    ap = argparse.ArgumentParser(description="Donne du relief à un sprite plat.")
    ap.add_argument("source")
    ap.add_argument("-o", "--sortie")
    ap.add_argument("--carte-matieres", help="image de contrôle du classement des couleurs")
    a = ap.parse_args()

    img = Image.open(a.source).convert("RGBA")
    if a.carte_matieres:
        carte = carte_matieres(img)
        carte.resize((carte.width * 4, carte.height * 4), Image.NEAREST).save(a.carte_matieres)
        print(f"  carte des matières → {a.carte_matieres}")
    if not a.sortie:
        return

    src = np.array(img)
    out = src.copy()
    # Case par case : un champ de distance ne doit pas déborder sur la case voisine.
    for ly in range(img.height // CASE):
        for lx in range(img.width // CASE):
            y, x = ly * CASE, lx * CASE
            out[y:y + CASE, x:x + CASE] = relief_case(src[y:y + CASE, x:x + CASE])
    res = Image.fromarray(out, "RGBA")
    res.save(a.sortie)
    n = len(np.unique(out[out[:, :, 3] > 0][:, :3].reshape(-1, 3), axis=0))
    print(f"  {pathlib.Path(a.sortie).name}  {res.width}×{res.height}  "
          f"{n} couleurs  ({pathlib.Path(a.sortie).stat().st_size / 1024:.1f} Ko)")


if __name__ == "__main__":
    main()
