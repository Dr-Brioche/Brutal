#!/usr/bin/env python3.13
"""Met un dessin de BÂTIMENT à la taille du jeu.

    python3.13 outils/importer_batiment.py <source> <nom> <largeur>x<hauteur>
                                           [--sol=<y>]

    <largeur>x<hauteur> : la taille voulue EN CASES de 32 px.
                          Ex. 9x9, ou 7x11 pour tasser un peu un bâtiment
                          dessiné trop élancé.

    --fumee=x0,y0,x1,y1 : extrait la FUMÉE de cheminée contenue dans ce
                          rectangle de la source, et l'écrit à part dans
                          `<nom>-fumee.png`. Le jeu la fera monter et se
                          dissiper par-dessus le dessin (cf. jeu/world/
                          batiments.js) — une fumée immobile, ça fait carte
                          postale. Le rectangle ne sert qu'à CHERCHER au bon
                          endroit : dedans, on ne garde que ce qui est à la
                          fois très CLAIR et PEU SATURÉ, ce qui écarte la
                          tuile rouge du toit et la pierre de la cheminée.
                          ⚠ La fumée reste AUSSI dans le dessin de base : les
                          bouffées du bas chevauchent le toit, les effacer y
                          ferait un trou. Celle qui bouge s'y ajoute, en
                          naissant transparente juste au-dessus du conduit.

    --sol=<y>           : jette tout ce qui est SOUS la ligne y de la source.
                          À sortir quand le générateur a dessiné un bout de
                          rue sous le bâtiment : laissée là, cette bande de
                          pavés ferait une tache rectangulaire au milieu des
                          vraies tuiles du jeu. On coupe à l'endroit où les
                          murs touchent le sol — c'est la ligne de base.

Exemple :
    python3.13 outils/importer_batiment.py images/batiments/sources/forge.webp forge 7x7.5

CE QU'IL FAIT
-------------
1. **Détoure** : il coupe au plus près du dessin (bord alpha), en ignorant le
   halo presque transparent que laissent les générateurs d'images.
2. **Réduit** à la taille demandée, au filtre Lanczos. Les dessins arrivent dix
   fois trop grands : cette réduction-là est ce qui donne des bords nets. (Les
   générateurs ne respectent jamais la grille de pixels demandée ; inutile de
   se battre avec eux, la réduction remet tout d'aplomb.)
3. **Écrit** `images/batiments/<nom>.png` et rappelle la ligne de base — le bas
   du dessin, c'est-à-dire l'endroit où les murs touchent le sol. C'est elle qui
   servira de profondeur au tri d'affichage : le héros passera devant si ses
   pieds sont plus bas, derrière sinon.

L'ÉCHELLE : COMMENT ON LA CHOISIT
---------------------------------
On ne la devine pas, on la MESURE sur un détail dont on connaît la taille :

- **la porte** d'abord, tant que c'est une porte d'homme (elle doit faire
  environ la hauteur du héros, soit ~52 px en jeu) ;
- **les tonneaux et les caisses** sinon — quand il n'y a pas de porte (marché
  ouvert) ou quand elle est surdimensionnée (double porte de chargement d'un
  entrepôt). Un tonneau fait la même taille partout.

Le relevé des bâtiments déjà calés est dans `docs/prompts-images.md`.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

RACINE = Path(__file__).resolve().parent.parent
CASE = 32


def boite_detourage(im, seuil=60):
    masque = im.getchannel("A").point(lambda v: 255 if v > seuil else 0)
    b = masque.getbbox()
    if b is None:
        raise SystemExit("⛔ l'image est entièrement transparente")
    return b


def detourer(im, seuil=60):
    """Coupe au plus près du dessin, sans se laisser avoir par le halo.

    Les générateurs laissent une frange de pixels à alpha 1-20 tout autour :
    un `getbbox()` naïf rend alors l'image entière.
    """
    masque = im.getchannel("A").point(lambda v: 255 if v > seuil else 0)
    boite = masque.getbbox()
    if boite is None:
        raise SystemExit("⛔ l'image est entièrement transparente")
    return im.crop(boite)


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if len(args) < 3:
        print(__doc__)
        return 1
    source, nom, taille = Path(args[0]), args[1], args[2]
    if not source.is_absolute():
        source = RACINE / source
    try:
        lc, hc = (float(v) for v in taille.lower().split("x"))
    except ValueError:
        raise SystemExit(f"⛔ taille illisible : {taille!r} (attendu : 9x9)")

    im = Image.open(source).convert("RGBA")
    brut = im

    # Le sol dessiné avec le bâtiment : on le jette AVANT de détourer, sinon
    # il tire la boîte vers le bas et fausse la ligne de base.
    coupe = next((a for a in sys.argv[1:] if a.startswith("--sol=")), None)
    if coupe:
        y = int(coupe.split("=", 1)[1])
        im = im.crop((0, 0, im.width, y))
        print(f"  sol dessiné coupé à y = {y}")

    d_boite = boite_detourage(im)
    d = im.crop(d_boite)
    L, H = round(lc * CASE), round(hc * CASE)
    sortie = d.resize((L, H), Image.LANCZOS)

    # Un écrasement important déforme le dessin : on prévient.
    ecart = abs((H / d.height) / (L / d.width) - 1)
    if ecart > 0.05:
        print(f"  ⚠ écrasement vertical de {round(ecart * 100)}% "
              f"(au-delà de ~15% ça commence à se voir)")

    dossier = RACINE / "images" / "batiments"
    dossier.mkdir(parents=True, exist_ok=True)
    dest = dossier / f"{nom}.png"
    sortie.save(dest)

    # LA FUMÉE, à part, pour que le jeu puisse la faire monter.
    rect = next((a for a in sys.argv[1:] if a.startswith("--fumee=")), None)
    if rect:
        x0, y0, x1, y1 = (int(v) for v in rect.split("=", 1)[1].split(","))
        a = np.asarray(im).astype(float)
        mx = a[:, :, :3].max(2)
        satur = np.where(mx > 0, (mx - a[:, :, :3].min(2)) / np.maximum(mx, 1), 0)
        zone = np.zeros(mx.shape, bool)
        zone[y0:y1, x0:x1] = True
        # Clair ET peu saturé : la tuile du toit est claire mais très saturée,
        # la pierre de la cheminée est peu saturée mais sombre. Entre les deux,
        # il ne reste que la fumée.
        garde = zone & (a[:, :, 3] > 80) & (mx / 255 > 0.76) & (satur < 0.36)
        px = np.asarray(im).copy()
        px[:, :, 3] = np.where(garde, px[:, :, 3], 0)
        fum = Image.fromarray(px)
        if coupe:
            fum = fum.crop((0, 0, fum.width, int(coupe.split("=", 1)[1])))
        fum = fum.crop(d_boite).resize((L, H), Image.LANCZOS)
        cheminFum = dossier / f"{nom}-fumee.png"
        fum.save(cheminFum)
        print(f"  fumée : {garde.sum()} px retenus -> {cheminFum.relative_to(RACINE)}")
    print(f"✔ {dest.relative_to(RACINE)} · {L}×{H} px = {lc}×{hc} cases")
    print(f"  source {im.size} → détourée {d.size}")
    print(f"  ligne de base : le bas de l'image (y = {H})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
