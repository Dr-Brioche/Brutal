#!/usr/bin/env python3.13
"""Range un KIT de murs 2,5D en une bande prête pour le jeu.

    python3.13 outils/importer_mur.py <dossier_du_kit> <nom> [--verifier]

Exemple :
    python3.13 outils/importer_mur.py images/tuiles/sources/mur-ville-kit mur-ville

LE KIT
------
Un dossier `map_tiles/` de pièces NOMMÉES (le format que sortent les
générateurs de kits : `01_wall_N.png`, `10_outer_corner_SE.png`…), toutes de
la même taille, toutes calées sur la même EMPREINTE au sol : le carré de la
case, quelque part dans l'image, le reste étant la hauteur du mur qui monte
au-dessus (vue 3/4). Un `kit.json` à côté donne la taille de case.

CE QU'ON EN GARDE
-----------------
Un mur de Brütàl est un bloc PLEIN : ce qu'on voit d'une case de mur dépend
de ses côtés OUVERTS (ceux qui donnent sur le vide), pas de ses côtés pleins.
Une case ouverte au sud montre sa façade ; une case ouverte au nord et à
l'ouest est un angle ; une case fermée des 4 côtés est au milieu du bloc et
ne montre que de la pierre. D'où la table `PAR_OUVERTURE` ci-dessous, qui
range 16 pièces dans l'ordre du masque (1 nord · 2 est · 4 sud · 8 ouest).

On ajoute une 17ᵉ case : le REMPLISSAGE, une façade pleine posée SOUS chaque
pièce. Sans elle, les pièces d'angle laissent voir le sol par les trous que le
kit réserve au plancher des pièces intérieures — ça faisait des fentes claires
en travers des bâtiments.

CE QU'IL PRODUIT
----------------
`images/tuiles/<nom>.png` : 17 cases collées, à lire par `dessinerMurHaut()`
(jeu/world/tileset.js). Chaque case est RECADRÉE pour que le bas de
l'empreinte touche le bas de l'image : le code n'a plus qu'à poser le bas de
la case sur le bas de la tuile, et le mur dépasse naturellement vers le haut.
"""
import json
import sys
from pathlib import Path
from PIL import Image

RACINE = Path(__file__).resolve().parent.parent

# masque des côtés OUVERTS → pièce du kit. (1 nord · 2 est · 4 sud · 8 ouest)
PAR_OUVERTURE = {
    0: "44_upper_floor",         # au cœur du bloc : rien que de la pierre
    1: "01_wall_N",              # ouvert au nord → on voit son dos
    2: "02_wall_E",
    4: "03_wall_S",              # ouvert au sud → LA façade, celle qu'on voit
    8: "04_wall_W",
    3: "09_outer_corner_NE",     # angles saillants (c'est la bonne famille :
    6: "10_outer_corner_SE",     #  les `corner_*` sont les angles INTÉRIEURS
    12: "11_outer_corner_SW",    #  d'une salle, ils s'ouvrent à l'envers)
    9: "12_outer_corner_NW",
    5: "03_wall_S",              # mur d'une case d'épaisseur, est-ouest
    10: "54_wall_junction_NS",   # … et nord-sud
    7: "10_outer_corner_SE",     # bouts de mur : on reprend l'angle le plus proche
    13: "11_outer_corner_SW",
    11: "01_wall_N",
    14: "03_wall_S",
    15: "31_pillar",             # un bloc tout seul : un pilier
}
REMPLISSAGE = "03_wall_S"        # posé SOUS chaque pièce (cf. en-tête)


def empreinte(images, cote):
    """Rend (x0, bas) : le coin gauche et le BAS de l'empreinte au sol.

    L'empreinte est le carré de la case. On la trouve sur la pièce `00_floor`,
    qui n'est QUE ça.
    """
    sol = images.get("00_floor")
    if sol is None:
        raise SystemExit("⛔ le kit n'a pas de 00_floor : impossible de caler l'empreinte")
    bbox = sol.getbbox()
    if bbox is None:
        raise SystemExit("⛔ 00_floor est vide")
    x0, _, x1, bas = bbox
    if x1 - x0 != cote:
        print(f"  ⚠ empreinte large de {x1 - x0}px alors que le kit annonce {cote}px")
    return x0, bas


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    verifier = "--verifier" in sys.argv
    if len(args) < 2:
        print(__doc__)
        return 1
    dossier, nom = Path(args[0]), args[1]
    if not dossier.is_absolute():
        dossier = RACINE / dossier
    tuiles = dossier / "map_tiles"
    if not tuiles.is_dir():
        raise SystemExit(f"⛔ {tuiles} introuvable (il faut le dossier map_tiles/ du kit)")

    manifeste = dossier / "kit.json"
    cote = 32
    if manifeste.is_file():
        cote = json.loads(manifeste.read_text()).get("tile_size", 32)

    images = {}
    for f in tuiles.glob("*.png"):
        images[f.stem] = Image.open(f).convert("RGBA")
    print(f"kit : {len(images)} pièces · case de {cote}px")

    besoin = set(PAR_OUVERTURE.values()) | {REMPLISSAGE, "00_floor"}
    manque = sorted(b for b in besoin if b not in images)
    if manque:
        raise SystemExit("⛔ pièces manquantes dans le kit : " + ", ".join(manque))

    x0, bas = empreinte(images, cote)
    modele = images["00_floor"]
    L, H = modele.width, bas          # on coupe tout ce qui est SOUS l'empreinte
    print(f"  empreinte : x={x0} bas={bas} → case de {L}×{H} (débord {x0}px à gauche/droite)")

    if verifier:
        print("  (--verifier : rien n'est écrit)")
        return 0

    bande = Image.new("RGBA", (L * 17, H), (0, 0, 0, 0))
    for m in range(16):
        bande.alpha_composite(images[PAR_OUVERTURE[m]].crop((0, 0, L, H)), (m * L, 0))
    bande.alpha_composite(images[REMPLISSAGE].crop((0, 0, L, H)), (16 * L, 0))
    dest = RACINE / "images" / "tuiles" / f"{nom}.png"
    bande.save(dest)
    print(f"✔ {dest.relative_to(RACINE)} ({bande.width}×{bande.height})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
