#!/usr/bin/env python3
"""DESSINE le nain de la carte — planche de marche 4 directions × 4 images.

    python3 outils/dessiner_nain.py                  # -> images/heros/nain-v2.png
    python3 outils/dessiner_nain.py --sortie X.png
    python3 outils/dessiner_nain.py --planche-contact /tmp/apercu.png

╔══════════════════════════════════════════════════════════════════════════════╗
║ LA MÉTHODE — pourquoi ça ne ressemble pas à du dessin « fait par un script »  ║
║                                                                              ║
║ Le défaut du nain d'avant : des APLATS. Une couleur par matière, un contour  ║
║ noir, aucun volume. À côté des PNJ (qui ont des dégradés), il faisait pauvre.║
║                                                                              ║
║ Ici, le personnage est un assemblage de MASSES (dôme du casque, barrique du  ║
║ torse, capsules des bras et des jambes…). Chaque masse porte une « hauteur » ║
║ calculée : au centre elle bombe, sur les bords elle fuit. De cette hauteur   ║
║ on tire une NORMALE, qu'on éclaire par une lumière venue du haut-gauche.     ║
║ Le résultat continu est ensuite QUANTIFIÉ sur une rampe de 4 teintes par     ║
║ matière — c'est cette quantification qui donne le grain « pixel art » propre ║
║ plutôt qu'un dégradé mou.                                                    ║
║                                                                              ║
║ Deux règles de métier appliquées partout :                                   ║
║  · CONTOUR COLORÉ, jamais noir : chaque matière a son ton de contour, plus   ║
║    sombre et plus saturé qu'elle. Le noir pur écrase et fait « sticker ».    ║
║  · LUMIÈRE CONSTANTE : une seule direction pour tout le jeu (haut-gauche),   ║
║    la même que celle des tuiles et de l'ombre portée.                        ║
╚══════════════════════════════════════════════════════════════════════════════╝
"""

import argparse
import pathlib

import numpy as np
from PIL import Image

RACINE = pathlib.Path(__file__).resolve().parent.parent
CASE = 64                 # la case de la planche (grille de jeu/core/sprites.js)
SS = 4                    # suréchantillonnage : on calcule en 4× puis on réduit
LUMIERE = np.array([-0.42, -0.58, 0.70])   # haut-GAUCHE, comme le reste du jeu
LUMIERE /= np.linalg.norm(LUMIERE)

# ---- Palettes ---------------------------------------------------------------
# Une matière = 4 teintes (de l'ombre à la lumière) + 1 ton de contour.
# Les teintes ne se contentent pas de s'éclaircir : elles se RÉCHAUFFENT vers la
# lumière et se refroidissent vers l'ombre. C'est ce qui fait respirer un sprite.
def rampe(*hexs):
    return [tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) for h in hexs]

MATIERES = {
    "casque":  dict(rampe=rampe("4a5058", "6f777f", "99a2ab", "c2cbd4"), contour="23272c"),
    "peau":    dict(rampe=rampe("8a5436", "b4764d", "d79a6c", "efc49a"), contour="43251a"),
    "barbe":   dict(rampe=rampe("6d2f12", "9c4b1c", "c56f2a", "e59a4c"), contour="3a1709"),
    "tunique": dict(rampe=rampe("1b3059", "2a4a85", "3d6cb4", "5b93dd"), contour="101c36"),
    "cuir":    dict(rampe=rampe("33241a", "513925", "71523a", "947155"), contour="1c1210"),
    "or":      dict(rampe=rampe("7a5b16", "a8802a", "d2ab45", "f3da84"), contour="3f2c08"),
    "fer":     dict(rampe=rampe("3c4046", "585e66", "787f88", "9aa2ac"), contour="1d2024"),
    "oeil":    dict(rampe=rampe("14100e", "1d1714", "261e1a", "2e2520"), contour="0c0908"),
}


# ---- Masses -----------------------------------------------------------------
# Chaque masse rend (masque, hauteur). La hauteur est un dôme : 1 au cœur de la
# forme, 0 sur son bord. C'est elle qui porte tout le relief.

def grille(n=CASE * SS):
    ys, xs = np.mgrid[0:n, 0:n]
    return xs + 0.5, ys + 0.5


def ellipse(X, Y, cx, cy, rx, ry, aplat=1.0):
    """Un dôme elliptique. `aplat` < 1 = forme plus plate (moins bombée)."""
    d = ((X - cx) / rx) ** 2 + ((Y - cy) / ry) ** 2
    m = d <= 1.0
    return m, np.sqrt(np.clip(1 - d, 0, 1)) * aplat


def capsule(X, Y, x0, y0, x1, y1, r, aplat=1.0):
    """Un cylindre à bouts ronds (membres) : bombé en travers."""
    dx, dy = x1 - x0, y1 - y0
    n = max(dx * dx + dy * dy, 1e-6)
    t = np.clip(((X - x0) * dx + (Y - y0) * dy) / n, 0, 1)
    d = np.sqrt((X - (x0 + t * dx)) ** 2 + (Y - (y0 + t * dy)) ** 2) / r
    m = d <= 1.0
    return m, np.sqrt(np.clip(1 - d ** 2, 0, 1)) * aplat


def boite(X, Y, x, y, w, h, r=0.0, aplat=1.0):
    """Un pavé aux coins adoucis, bombé vers son centre."""
    cx, cy = x + w / 2, y + h / 2
    qx = np.abs(X - cx) - (w / 2 - r)
    qy = np.abs(Y - cy) - (h / 2 - r)
    d = np.sqrt(np.maximum(qx, 0) ** 2 + np.maximum(qy, 0) ** 2) + np.minimum(np.maximum(qx, qy), 0)
    m = d <= 0
    prof = np.clip(-d / max(r if r else min(w, h) / 2, 1e-6), 0, 1)
    return m, np.sqrt(prof) * aplat


def boite_c(X, Y, cx, cy, w, h, r=0.0, aplat=1.0):
    """Comme `boite`, mais placée par son CENTRE. C'est la forme à utiliser dès
    qu'on miroite une vue : miroiter un coin haut-gauche décale la forme d'une
    largeur, miroiter un centre ne décale rien."""
    return boite(X, Y, cx - w / 2, cy - h / 2, w, h, r, aplat)


# ---- Rendu d'une pose -------------------------------------------------------

class Toile:
    """Un empilement de masses. La dernière posée gagne (comme un pinceau)."""

    def __init__(self):
        n = CASE * SS
        self.X, self.Y = grille(n)
        self.mat = np.full((n, n), -1, np.int16)      # index de matière
        self.haut = np.zeros((n, n))                  # hauteur du dôme
        self.nx = np.zeros((n, n))                    # pente (pour la normale)
        self.ny = np.zeros((n, n))
        self.cles = list(MATIERES)

    def poser(self, matiere, forme, eclat=0.0):
        """`eclat` décale la teinte vers la lumière (pièce de métal, boucle…)."""
        m, h = forme
        i = self.cles.index(matiere)
        self.mat[m] = i
        self.haut[m] = h[m]
        # Pente locale : dérivée de la hauteur. Calculée APRÈS coup sur la carte
        # complète (cf. finir) — ici on retient juste l'éclat éventuel.
        if eclat:
            self.haut[m] = np.clip(self.haut[m] + eclat, 0, 1.6)

    def finir(self):
        """Éclaire la toile et rend les CHAMPS bruts (matière + lumière).

        ⚠ On ne fabrique PAS les couleurs ici. Quantifier à 4× puis réduire
        ferait la MOYENNE de teintes voisines et inventerait des couleurs hors
        palette : le sprite perdrait sa pureté et prendrait un air flou,
        « peint », au lieu d'un vrai rendu pixel art. On réduit d'abord, on
        choisit les teintes ensuite (cf. reduire).
        """
        gy, gx = np.gradient(self.haut)
        ech = 6.0 * SS                       # raideur du relief
        nx, ny, nz = -gx * ech, -gy * ech, np.ones_like(self.haut)
        norme = np.sqrt(nx * nx + ny * ny + nz * nz)
        lum = (nx * LUMIERE[0] + ny * LUMIERE[1] + nz * LUMIERE[2]) / norme
        # Une pincée d'occlusion : les creux (hauteur faible) s'assombrissent.
        lum = lum * (0.72 + 0.28 * np.clip(self.haut, 0, 1))
        return self.mat, lum


SEUILS = [0.46, 0.64, 0.82]      # bornes des 4 teintes d'une rampe


def reduire(champs):
    """Ramène les champs 4× à la case de 64 px, PUIS choisit les couleurs.

    C'est l'ordre qui fait le pixel art : chaque pixel final reçoit une teinte
    de la palette, jamais une moyenne. Les bords sont nets (seuil d'alpha), les
    aplats sont purs, et le contour est posé à la résolution finale — donc épais
    d'exactement un pixel, comme il doit l'être.
    """
    mat, lum = champs
    n = CASE
    # Réduction par blocs de SS×SS : la matière est prise AU CENTRE du bloc
    # (choisir une majorité baverait sur les petits détails comme les yeux),
    # la lumière et le remplissage sont moyennés.
    c = SS // 2
    mat_p = mat[c::SS, c::SS][:n, :n]
    bloc = lambda a: a.reshape(n, SS, n, SS).mean(axis=(1, 3))
    lum_p = bloc(lum)
    plein_p = bloc((mat >= 0).astype(float)) > 0.42
    mat_p = np.where(plein_p, mat_p, -1)
    # Un pixel retenu mais dont le centre tombait dans le vide : on lui donne la
    # matière d'un voisin, sinon il reste un trou au bord de la silhouette.
    trous = plein_p & (mat_p < 0)
    if trous.any():
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            v = np.roll(np.roll(mat_p, dy, 0), dx, 1)
            mat_p = np.where(trous & (mat_p < 0) & (v >= 0), v, mat_p)
        mat_p = np.where(mat_p < 0, 0, mat_p)

    img = np.zeros((n, n, 4), np.uint8)
    cles = list(MATIERES)
    for i, cle in enumerate(cles):
        sel = plein_p & (mat_p == i)
        if not sel.any():
            continue
        niv = np.digitize(lum_p[sel], SEUILS)
        img[sel, :3] = np.array(MATIERES[cle]["rampe"], np.uint8)[niv]
        img[sel, 3] = 255

    # CONTOUR, à la résolution FINALE : chaque pixel plein qui touche le vide
    # prend le ton de contour de SA matière (jamais un noir unique — le noir pur
    # écrase les couleurs et donne un air d'autocollant).
    vide = ~plein_p
    bord = plein_p & (np.roll(vide, 1, 0) | np.roll(vide, -1, 0)
                      | np.roll(vide, 1, 1) | np.roll(vide, -1, 1))
    for i, cle in enumerate(cles):
        sel = bord & (mat_p == i)
        if sel.any():
            h = MATIERES[cle]["contour"]
            img[sel, :3] = [int(h[k:k + 2], 16) for k in (0, 2, 4)]
    return img


# ---- LE NAIN ----------------------------------------------------------------
# Toutes les coordonnées sont en pixels de la CASE (64×64), pieds posés à y=63 —
# la même ligne de contact que la planche d'avant, pour que rien ne bouge côté
# collisions ni côté ombre portée.
#
# Les quatre images d'une direction forment le cycle classique :
#   0 = appui neutre · 1 = pas gauche · 2 = appui neutre · 3 = pas droit
# ⚠ Les poses 0 et 2 ne sont PAS identiques ici (c'était le défaut de l'ancienne
#   planche) : le balancement des bras s'inverse, donc la marche respire.

# Décalages du cycle : (jambe avant levée, jambe arrière, balancement des bras)
CYCLE = [
    dict(gauche=0.0, droite=0.0, bras=+1.0),   # 0 : appui, bras gauche en avant
    dict(gauche=-2.5, droite=0.0, bras=0.0),   # 1 : pas gauche
    dict(gauche=0.0, droite=0.0, bras=-1.0),   # 2 : appui, bras droit en avant
    dict(gauche=0.0, droite=-2.5, bras=0.0),   # 3 : pas droit
]


def _nain_face(t, c, dos=False):
    """Vue de FACE (ou de DOS si `dos`).

    PROPORTIONS — c'est là que tout se joue. Le nain tient sur 58 px, répartis
    en bandes qui ne doivent PAS se recouvrir, sinon une pièce en avale une
    autre (premier essai : la barbe mangeait tout le torse) :
        casque 6-24 · visage 22-30 · barbe 28-45 · torse 30-48
        ceinture 45-50 · jambes 49-58 · bottes 57-63
    Tête volontairement GROSSE (un tiers de la hauteur) : à 64 px, une tête
    réaliste devient illisible — tous les sprites de ce genre trichent ainsi.
    """
    X, Y = t.X, t.Y
    s = lambda v: v * SS
    jg, jd, br = c["gauche"], c["droite"], c["bras"]

    # 1. Jambes et bottes (tout le reste passera devant).
    for dx, lev in ((-6.5, jg), (6.5, jd)):
        t.poser("cuir", capsule(X, Y, s(32 + dx), s(49 + lev), s(32 + dx), s(58 + lev), s(4.0)))
        t.poser("cuir", boite_c(X, Y, s(32 + dx), s(60 + lev), s(10), s(6.5), s(2.0)))

    # 2. Bras : manche + main. ⚠ COLLÉS AU BORD et fins : le torse ne fait que
    #    35 px de large, si les bras mordent dedans il ne reste plus un pixel de
    #    tunique visible entre eux et la barbe — le nain devient une barbe sur
    #    pattes (c'était le défaut du 2e essai).
    for cote in (-1, 1):
        dy = br * cote
        t.poser("tunique", capsule(X, Y, s(32 + cote * 16), s(33), s(32 + cote * 17.5), s(44 + dy), s(3.7)))
        t.poser("peau", ellipse(X, Y, s(32 + cote * 17.5), s(46.5 + dy), s(3.2), s(3.2)))

    # 3. Torse : une barrique large, épaules hautes.
    t.poser("tunique", boite_c(X, Y, s(32), s(39), s(35), s(18), s(7)))
    # Encolure : une entaille plus claire qui casse l'aplat du torse.
    t.poser("tunique", ellipse(X, Y, s(32), s(31.5), s(7.5), s(3.2)), eclat=0.3)

    if dos:
        # De dos : la nuque et la barbe qui déborde des épaules, rien d'autre.
        t.poser("barbe", ellipse(X, Y, s(32), s(29.5), s(8.4), s(5.6)))
    else:
        # 4. Visage, PUIS la barbe — assez étroite pour laisser voir les épaules.
        t.poser("peau", ellipse(X, Y, s(32), s(27.5), s(8.0), s(7.2)))
        t.poser("barbe", ellipse(X, Y, s(32), s(37), s(7.2), s(8.4)))
        t.poser("barbe", ellipse(X, Y, s(32), s(33), s(8.6), s(4.6)))      # la moustache
        t.poser("peau", ellipse(X, Y, s(32), s(29.5), s(2.5), s(2.9)), eclat=0.35)  # nez
        for ex in (28.6, 35.4):
            t.poser("oeil", ellipse(X, Y, s(ex), s(26.8), s(1.4), s(1.5)))

    if dos:
        # Une sangle de sac en travers du dos : sans elle, le dos est une plaque
        # bleue vide, et le nain de dos n'a plus aucune lecture.
        t.poser("cuir", capsule(X, Y, s(23), s(32), s(41), s(45), s(2.6)))

    # 5. Ceinture + boucle, SOUS la barbe donc bien visibles.
    t.poser("cuir", boite_c(X, Y, s(32), s(47.5), s(33), s(5), s(1.5)))
    t.poser("or", boite_c(X, Y, s(32), s(47.5), s(7), s(6), s(1.5)), eclat=0.25)

    # 6. Casque : calotte + CRÊTE + bandeau, posé en dernier.
    #    La crête n'est pas décorative : un dôme lisse, à cette taille, se lit
    #    comme un béret. L'arête verticale lui rend sa silhouette de heaume.
    t.poser("casque", ellipse(X, Y, s(32), s(15.5), s(10.8), s(9.2)))
    t.poser("fer", boite_c(X, Y, s(32), s(13.5), s(3.2), s(13), s(1.4)), eclat=0.45)
    t.poser("fer", boite_c(X, Y, s(32), s(22), s(24), s(5.0), s(2.0)), eclat=0.25)
    if not dos:
        t.poser("fer", boite_c(X, Y, s(32), s(25.5), s(2.4), s(6), s(1.0)), eclat=0.4)  # nasal
    for rx in (23, 41):
        t.poser("fer", ellipse(X, Y, s(rx), s(22), s(1.2), s(1.2)), eclat=0.6)
    return t


def _nain_profil(t, c, sens=1):
    """Vue de PROFIL. `sens` = +1 regarde à droite, -1 à gauche.

    ⚠ On miroite la GÉOMÉTRIE, pas l'image finale. Retourner l'image ferait
    passer la lumière du haut-gauche au haut-droit d'un sprite à l'autre : le
    personnage changerait d'éclairage en se retournant, et ça se voit.
    """
    X, Y = t.X, t.Y
    s = lambda v: v * SS
    mx = lambda v: s(32 + sens * (v - 32))       # miroir autour de l'axe du corps
    jg, jd, br = c["gauche"], c["droite"], c["bras"]

    # Jambe ARRIÈRE et bras arrière d'abord (ils seront partiellement couverts).
    t.poser("cuir", capsule(X, Y, mx(30), s(49 + jd), mx(28.5), s(58 + jd), s(3.8)))
    t.poser("cuir", boite_c(X, Y, mx(29.5), s(60 + jd), s(10), s(6.5), s(2.0)))
    t.poser("tunique", capsule(X, Y, mx(31), s(33), mx(29.5 - br), s(44), s(3.8)))

    # Torse de profil : plus étroit, mais toujours une barrique.
    t.poser("tunique", boite_c(X, Y, mx(32), s(39), s(23), s(18), s(7)))

    # Jambe AVANT + botte, par-dessus.
    t.poser("cuir", capsule(X, Y, mx(34), s(49 + jg), mx(35.5), s(58 + jg), s(4.0)))
    t.poser("cuir", boite_c(X, Y, mx(36.5), s(60 + jg), s(11), s(6.5), s(2.0)))

    t.poser("cuir", boite_c(X, Y, mx(32), s(47.5), s(22), s(5), s(1.5)))

    # Tête : crâne, puis la barbe qui part EN AVANT — c'est elle qui donne la
    # silhouette de nain de profil.
    t.poser("peau", ellipse(X, Y, mx(32.5), s(26), s(7.6), s(7.4)))
    t.poser("barbe", ellipse(X, Y, mx(34.0), s(35.5), s(8.4), s(8.6)))
    t.poser("barbe", ellipse(X, Y, mx(36.5), s(31), s(6.0), s(4.4)))
    t.poser("peau", ellipse(X, Y, mx(38.6), s(27.5), s(2.7), s(2.5)), eclat=0.35)   # nez
    t.poser("oeil", ellipse(X, Y, mx(35.0), s(25.2), s(1.4), s(1.5)))

    # Bras AVANT, par-dessus le torse et la barbe.
    t.poser("tunique", capsule(X, Y, mx(33.5), s(33), mx(35 + br), s(44), s(4.0)))
    t.poser("peau", ellipse(X, Y, mx(35 + br), s(46.5), s(3.3), s(3.3)))

    # Casque de profil.
    t.poser("casque", ellipse(X, Y, mx(32), s(16.5), s(10.4), s(9.5)))
    t.poser("fer", boite_c(X, Y, mx(32), s(22), s(22), s(5.5), s(2.2)), eclat=0.2)
    for rx in (27, 36):
        t.poser("fer", ellipse(X, Y, mx(rx), s(22), s(1.2), s(1.2)), eclat=0.55)
    return t


DIRECTIONS = ["bas", "gauche", "droite", "haut"]   # = l'ordre des lignes de la planche


def dessiner(direction, pose):
    t = Toile()
    c = CYCLE[pose]
    if direction == "bas":
        _nain_face(t, c)
    elif direction == "haut":
        _nain_face(t, c, dos=True)
    elif direction == "droite":
        _nain_profil(t, c, sens=1)
    else:
        _nain_profil(t, c, sens=-1)
    return reduire(t.finir())


def planche():
    out = np.zeros((CASE * 4, CASE * 4, 4), np.uint8)
    for li, d in enumerate(DIRECTIONS):
        for pose in range(4):
            out[li * CASE:(li + 1) * CASE, pose * CASE:(pose + 1) * CASE] = dessiner(d, pose)
    return Image.fromarray(out, "RGBA")


def main():
    ap = argparse.ArgumentParser(description="Dessine la planche de marche du nain.")
    ap.add_argument("--sortie", default=str(RACINE / "images/heros/nain-v2.png"))
    ap.add_argument("--planche-contact", help="aperçu agrandi (hors jeu)")
    a = ap.parse_args()
    pl = planche()
    pl.save(a.sortie)
    print(f"  {pathlib.Path(a.sortie).name}  {pl.width}×{pl.height}  "
          f"({pathlib.Path(a.sortie).stat().st_size / 1024:.1f} Ko)")
    if a.planche_contact:
        fond = Image.new("RGB", pl.size, (58, 54, 48))
        fond.paste(pl, (0, 0), pl)
        fond.resize((pl.width * 4, pl.height * 4), Image.NEAREST).save(a.planche_contact)
        print(f"  aperçu → {a.planche_contact}")


if __name__ == "__main__":
    main()
