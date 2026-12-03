#!/usr/bin/env python3.13
"""Fabrique la BOUCLE SONORE de la montée d'XP (fin de combat), et de quoi la juger.

Pourquoi un outil et pas un fichier déposé à la main : ce son a une contrainte
que les autres bruitages n'ont pas — il TOURNE EN BOUCLE pendant 3 à 6 secondes
(selon le gain), et il est COUPÉ NET quand la barre se remplit ou quand le
joueur zappe l'animation (cf. jeu/ui/gainXp.js). Donc :

  · il doit se raccorder PARFAITEMENT (sinon un « clac » à chaque tour) ;
  · il doit être STATIONNAIRE : aucun crescendo, aucune montée, rien qui
    raconte une histoire — sinon la coupure s'entend comme un bug.

La seule façon fiable d'avoir un raccord parfait, c'est de fabriquer le son
PÉRIODIQUE PAR CONSTRUCTION, pas de le recoudre après coup :

  · le fond (grondement, souffle) est tiré dans le domaine des FRÉQUENCES puis
    ramené en temps par une FFT inverse. Une FFT suppose le signal périodique :
    ce qui en sort reboucle donc exactement, au échantillon près.
  · les clics sont posés avec DÉBORDEMENT CIRCULAIRE : un clic placé juste
    avant la fin repasse par le début. Sa queue n'est jamais tronquée.

Usage :
    python3.13 outils/generer_son_xp.py                 # les 3 propositions + l'actuel
    python3.13 outils/generer_son_xp.py --sortie /tmp/x # ailleurs que dans sons/
    python3.13 outils/generer_son_xp.py --variante A    # une seule

Chaque variante sort en DEUX fichiers :
    <nom>-boucle.mp3  la boucle nue (c'est elle qui irait dans le jeu)
    <nom>-demo.mp3    la boucle jouée ~3,4 s, COUPÉE NET, puis le ding de fin
                      — c'est-à-dire exactement ce que le joueur entend.
"""

import argparse
import pathlib
import subprocess
import wave

import numpy as np

SR = 48000          # échantillons par seconde
DUREE = 1.6         # longueur de la boucle, en secondes. Assez longue pour qu'on
                    # n'entende pas « ça tourne » sur une montée de 3 à 6 s.
N = int(SR * DUREE)


# ---------------------------------------------------------------------------
# Briques de base — toutes PÉRIODIQUES sur N échantillons
# ---------------------------------------------------------------------------

def bruit_colore(rng, bas, haut, pente=0.0):
    """Bruit filtré entre `bas` et `haut` Hz, exactement périodique sur N.

    On tire le spectre, on le met en forme, on revient en temps : la FFT
    inverse d'un spectre quelconque est périodique par définition. Aucun
    raccord à faire.
    """
    f = np.fft.rfftfreq(N, 1 / SR)
    spec = rng.normal(size=f.size) + 1j * rng.normal(size=f.size)
    # Cloche douce entre bas et haut (pas un mur : un filtre raide « sonne »).
    centre = np.sqrt(bas * haut)
    largeur = np.log(haut / bas) / 2
    with np.errstate(divide="ignore"):
        ecart = np.log(np.maximum(f, 1e-6) / centre) / largeur
    forme = np.exp(-(ecart ** 2))
    if pente:                       # pente spectrale (négative = plus sourd)
        forme *= np.maximum(f, 20.0) ** pente
    spec *= forme
    spec[0] = 0
    x = np.fft.irfft(spec, N)
    return x / (np.abs(x).max() + 1e-12)


def poser(buf, debut, son):
    """Ajoute `son` dans `buf` à partir de `debut`, EN DÉBORDANT PAR LE DÉBUT.

    C'est ce qui rend la boucle propre : la queue d'un clic posé à la fin
    réapparaît au début, donc au tour suivant elle est déjà là.
    """
    idx = (np.arange(son.size) + int(debut)) % buf.size
    np.add.at(buf, idx, son)


def clic(duree, freqs, poids, declin, rng, bruit=(0.0, 0, 0)):
    """Un petit choc : des partiels qui s'éteignent, plus un souffle d'attaque.

    `freqs`/`poids` : les composantes du choc (du bois = peu de partiels bien
    rangés ; du métal = des partiels inharmoniques qui battent entre eux).
    `declin` : constante de temps de l'extinction, en secondes.
    """
    n = int(SR * duree)
    t = np.arange(n) / SR
    env = np.exp(-t / declin)
    x = np.zeros(n)
    for f, p in zip(freqs, poids):
        x += p * np.sin(2 * np.pi * f * t + rng.uniform(0, 2 * np.pi))
    x *= env
    niv, b1, b2 = bruit
    if niv > 0:                       # le « ts » de l'attaque, très court
        souffle = rng.normal(size=n)
        # filtrage passe-bande bon marché par moyenne glissante différenciée
        k = max(2, int(SR / max(b2, 1)))
        souffle = souffle - np.convolve(souffle, np.ones(k) / k, mode="same")
        k2 = max(2, int(SR / max(b1, 1)))
        souffle = np.convolve(souffle, np.ones(k2) / k2, mode="same")
        x += niv * souffle / (np.abs(souffle).max() + 1e-12) * np.exp(-t / (declin * 0.45))
    return x / (np.abs(x).max() + 1e-12)


def normaliser(x, crete=0.89):
    return x / (np.abs(x).max() + 1e-12) * crete


# ---------------------------------------------------------------------------
# Les trois propositions
# ---------------------------------------------------------------------------

def rochet_nain(rng):
    """A — Un ROUAGE DE NAIN. Des clics secs de bois et de métal, serrés et
    réguliers, sur un grondement de pierre. C'est le plus proche du « drrrr »
    actuel, en moins synthétique : on entend une mécanique, pas un buzzer."""
    buf = bruit_colore(rng, 55, 180, pente=-0.4) * 0.22      # grondement de pierre
    buf += bruit_colore(rng, 900, 5000, pente=-0.8) * 0.045  # poussière d'aigus
    nb = 32                                   # 20 clics/seconde
    pas = N / nb
    for i in range(nb):
        accent = (i % 4 == 0)                 # un temps marqué sur quatre
        f0 = 780 if accent else 1180
        c = clic(0.055 if accent else 0.035,
                 [f0, f0 * 2.07, f0 * 3.4], [1.0, 0.45, 0.2],
                 0.010 if accent else 0.0065, rng,
                 bruit=(0.55, 1600, 7000))
        poser(buf, i * pas + rng.uniform(-18, 18), c * (0.95 if accent else 0.6))
    return buf


def cristal(rng):
    """B — CRISTAL. Des petites billes de verre qui tombent, un souffle d'air
    clair en-dessous. Plus magique, moins « machine » : l'XP est une matière
    qui coule, pas un compteur qui tourne."""
    buf = bruit_colore(rng, 240, 900, pente=-0.6) * 0.09     # souffle chaud
    buf += bruit_colore(rng, 5000, 13000, pente=-0.5) * 0.05  # air brillant
    nb = 38
    pas = N / nb
    gamme = [3136, 3520, 4186, 4699, 5274, 6272]   # une échelle, pas des notes au hasard
    for i in range(nb):
        f0 = gamme[rng.integers(0, len(gamme))]
        c = clic(0.09, [f0, f0 * 2.76, f0 * 5.4], [1.0, 0.3, 0.12], 0.016, rng,
                 bruit=(0.25, 4000, 14000))
        poser(buf, i * pas + rng.uniform(-40, 40), c * rng.uniform(0.45, 0.85))
    return buf


def pieces_d_or(rng):
    """C — PIÈCES D'OR. Des petites pièces qui tombent dans un tas, une par une
    mais vite. Moins de clics, plus gros : on COMPTE le butin. Le plus lisible
    des trois, et le plus « récompense »."""
    buf = bruit_colore(rng, 70, 260, pente=-0.5) * 0.14      # le tas qui s'affaisse
    nb = 22                                   # ~14 pièces/seconde : on les distingue
    pas = N / nb
    for i in range(nb):
        f0 = rng.uniform(2300, 3400)
        # Partiels INHARMONIQUES : c'est ce qui fait « métal » et non « cloche ».
        c = clic(0.16, [f0, f0 * 1.41, f0 * 2.13, f0 * 3.07, f0 * 4.61],
                 [1.0, 0.7, 0.55, 0.3, 0.16], 0.030, rng,
                 bruit=(0.3, 3000, 12000))
        poser(buf, i * pas + rng.uniform(-90, 90), c * rng.uniform(0.5, 1.0))
    return buf


def actuel(rng):
    """0 — CE QU'IL Y A AUJOURD'HUI, refait à l'identique pour comparer :
    du bruit blanc passé dans un passe-bande à 280 Hz, haché par un trémolo à
    25 Hz (cf. creerSonRemplissage dans jeu/core/sons.js)."""
    x = bruit_colore(rng, 150, 520)
    t = np.arange(N) / SR
    tremolo = 0.5 + 0.35 * np.sin(2 * np.pi * 25 * t)   # exactement 40 cycles sur 1,6 s
    return x * tremolo


VARIANTES = {
    "0": ("0-actuel", actuel),
    "A": ("A-rochet-nain", rochet_nain),
    "B": ("B-cristal", cristal),
    "C": ("C-pieces-d-or", pieces_d_or),
}


# ---------------------------------------------------------------------------
# Le ding de fin (repris de jouerSonDing, pour que la démo soit honnête)
# ---------------------------------------------------------------------------

def ding():
    n = int(SR * 1.9)
    t = np.arange(n) / SR
    x = 0.70 * np.sin(2 * np.pi * 1046 * t) * np.exp(-t / 0.45)     # Do6
    x += 0.25 * np.sin(2 * np.pi * 2637 * t) * np.exp(-t / 0.17)    # éclat métallique
    attaque = np.minimum(1.0, t / 0.008)
    return x * attaque


# ---------------------------------------------------------------------------
# Écriture
# ---------------------------------------------------------------------------

def ecrire(chemin, x):
    """WAV 16 bits puis MP3 (ffmpeg). On garde le WAV : c'est lui qui sert si
    on veut retoucher, le MP3 n'est là que pour écouter."""
    pcm = np.clip(x, -1, 1)
    pcm = (pcm * 32767).astype("<i2")
    wav = chemin.with_suffix(".wav")
    with wave.open(str(wav), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav),
                    "-b:a", "128k", str(chemin.with_suffix(".mp3"))], check=True)
    wav.unlink()
    return chemin.with_suffix(".mp3")


def demo(boucle, tours=2.15):
    """Ce que le JOUEUR entend : la boucle qui tourne, coupée NET en plein
    milieu (le cas qui révèle un son mal fichu), puis le ding de fin."""
    n = int(N * tours)
    suite = np.tile(boucle, int(np.ceil(tours)) + 1)[:n]
    # Coupure franche, comme dans le jeu — juste 4 ms pour éviter le claquement
    # d'un arrêt à mi-oscillation (le jeu fait pareil, cf. sons.js).
    k = int(SR * 0.004)
    suite[-k:] *= np.linspace(1, 0, k)
    d = ding()
    sortie = np.zeros(n + d.size)
    sortie[:n] = suite
    sortie[n:] += d * 0.9
    return sortie


def verdict(x):
    """Les deux mesures qui disent si la boucle est utilisable.

    RACCORD : le pas entre le dernier échantillon et le premier, comparé au pas
    habituel entre deux échantillons voisins. Autour de 1, le raccord est
    invisible — la boucle ne claque pas. À 20, elle claque à chaque tour.

    STABILITÉ : l'écart entre la tranche la plus forte et la plus faible (par
    fenêtres de 100 ms). Un son qui monte ou qui retombe s'entendrait quand le
    jeu le coupe en plein milieu ; ici on veut un écart faible.
    """
    saut = abs(float(x[0] - x[-1]))
    habituel = float(np.abs(np.diff(x)).mean())
    raccord = saut / (habituel + 1e-12)
    f = int(SR * 0.1)
    tranches = np.array([np.sqrt((x[i:i + f] ** 2).mean())
                         for i in range(0, x.size - f, f)])
    ecart = 20 * np.log10(tranches.max() / (tranches.min() + 1e-12))
    return f"raccord ×{raccord:4.1f}  stabilité {ecart:4.1f} dB"


def main():
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--sortie", default="sons/interface/essais-xp",
                    help="dossier de sortie (défaut : sons/interface/essais-xp)")
    ap.add_argument("--variante", choices=sorted(VARIANTES), action="append",
                    help="n'en fabriquer qu'une (répétable)")
    ap.add_argument("--graine", type=int, default=7,
                    help="graine du hasard : changer = une autre prise du même son")
    args = ap.parse_args()

    dossier = pathlib.Path(args.sortie)
    dossier.mkdir(parents=True, exist_ok=True)
    choisies = args.variante or sorted(VARIANTES)

    for cle in choisies:
        nom, fabrique = VARIANTES[cle]
        boucle = normaliser(fabrique(np.random.default_rng(args.graine + ord(cle))))
        f1 = ecrire(dossier / f"{nom}-boucle", boucle)
        f2 = ecrire(dossier / f"{nom}-demo", normaliser(demo(boucle), 0.95))
        print(f"{nom:16} boucle {DUREE:.2f}s  {verdict(boucle)}"
              f"  → {f1.name} / {f2.name}")


if __name__ == "__main__":
    main()
