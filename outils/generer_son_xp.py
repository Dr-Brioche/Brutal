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


def caler_raccord(x, fenetre=0.004):
    """Fait tomber le point de bouclage dans le CREUX le plus silencieux.

    Une boucle peut être tournée sur elle-même sans rien changer à ce qu'on
    entend : décaler le début de 300 ms, c'est le même son une fois bouclé. On
    s'en sert pour placer la couture là où il ne se passe rien, entre deux
    cliquets. Le pas au raccord devient alors minuscule.

    Ce n'est pas de la coquetterie : le navigateur RÉÉCHANTILLONNE le fichier
    pour le faire coller à sa propre fréquence, et un rééchantillonneur ignore
    qu'il travaille sur une boucle — il « sonne » un peu sur les deux bords. Si
    ces bords sont déjà silencieux, le défaut n'a rien sur quoi s'appuyer.
    (Mesuré dans Chromium : sans ce calage, le pas au raccord dépassait 99,9 %
    des pas du son ; avec, il rentre dans le lot.)
    """
    f = max(4, int(SR * fenetre))
    energie = np.convolve(x ** 2, np.ones(f) / f, mode="same")
    return np.roll(x, -int(np.argmin(energie)))


def normaliser(x, crete=0.89):
    return x / (np.abs(x).max() + 1e-12) * crete


# ---------------------------------------------------------------------------
# Les trois propositions
# ---------------------------------------------------------------------------

def rochet(rng, *, nb, accent_tous, f_accent, f_clic, declin, souffle, bande,
           grondement, grondement_bande, aigus, jeu=18, corps=(1.0, 0.45, 0.2)):
    """LE ROUAGE DE NAIN, avec tous ses boutons. (Variante A et ses déclinaisons.)

    C'est une mécanique qui tourne : des cliquets qui frappent, un temps marqué
    de loin en loin, et la masse de pierre qui gronde en-dessous. Les réglages :

      nb                combien de cliquets sur la boucle (÷1,6 s = par seconde)
      accent_tous       un cliquet marqué tous les N (c'est lui qui donne la
                        sensation d'un ENGRENAGE et pas d'une sonnerie)
      f_accent / f_clic hauteur du choc marqué / du choc ordinaire, en Hz.
                        BAS = bois, lourd ; HAUT = métal, fin
      declin            (marqué, ordinaire) : combien de temps le choc résonne
      souffle / bande   le « ts » de l'attaque : son niveau, et entre quelles
                        fréquences. C'est lui qui rend le son clair ou sourd
      grondement        niveau de la masse qui tourne, + sa bande de fréquences
      aigus             poussière d'aigus continue (le son « respire »)
      jeu               flottement de placement, en échantillons : une vraie
                        mécanique n'est jamais parfaitement régulière
      corps             poids des 3 partiels du choc (plus de partiels = métal)
    """
    buf = bruit_colore(rng, *grondement_bande, pente=-0.4) * grondement
    buf += bruit_colore(rng, 900, 5000, pente=-0.8) * aigus
    pas = N / nb
    for i in range(nb):
        marque = (i % accent_tous == 0)
        f0 = f_accent if marque else f_clic
        c = clic(declin[0] * 5 if marque else declin[1] * 5,
                 [f0, f0 * 2.07, f0 * 3.4], list(corps),
                 declin[0] if marque else declin[1], rng,
                 bruit=(souffle, *bande))
        poser(buf, i * pas + rng.uniform(-jeu, jeu), c * (0.95 if marque else 0.6))
    return buf


# Les réglages du rouage, en TABLEAUX plutôt qu'en appels : c'est ce qui permet
# de fabriquer un son « entre les deux » sans recopier douze chiffres à la main
# (cf. `entre()` juste dessous). Pour en ajouter un, copier un tableau et tourner
# les boutons — le reste du fichier n'a pas à bouger.
ROUAGES = {
    # A — la version retenue par Brioche. 20 cliquets/s de bois et de métal, un
    # temps marqué sur quatre, sur un grondement de pierre.
    "A": dict(nb=32, accent_tous=4, f_accent=780, f_clic=1180,
              declin=(0.010, 0.0065), souffle=0.55, bande=(1600, 7000),
              grondement=0.22, grondement_bande=(55, 180), aigus=0.045,
              jeu=18, corps=(1.0, 0.45, 0.2)),
    # A1 — plus sourd, plus bois : graves, espacés, résonance longue, peu de
    # souffle d'attaque. Le plus chaud, le plus discret sous la musique.
    "A1": dict(nb=26, accent_tous=4, f_accent=420, f_clic=640,
               declin=(0.018, 0.011), souffle=0.26, bande=(700, 3200),
               grondement=0.30, grondement_bande=(48, 150), aigus=0.020,
               jeu=26, corps=(1.0, 0.30, 0.10)),
    # A2 — plus fin, plus rapide : hauts et très courts, proche du « frrrr »
    # continu de l'actuel mais en mécanique. Le plus nerveux.
    "A2": dict(nb=40, accent_tous=5, f_accent=1500, f_clic=2250,
               declin=(0.0060, 0.0038), souffle=0.50, bande=(2500, 9500),
               grondement=0.14, grondement_bande=(60, 200), aigus=0.055,
               jeu=12, corps=(1.0, 0.50, 0.28)),
    # A3 — plus lourd, plus lent : un marqué sur deux, graves et longs, grosse
    # masse qui gronde. Ce n'est plus un rouage mais un treuil : ça se compte.
    "A3": dict(nb=22, accent_tous=2, f_accent=300, f_clic=520,
               declin=(0.032, 0.014), souffle=0.34, bande=(600, 4000),
               grondement=0.40, grondement_bande=(42, 130), aigus=0.016,
               jeu=30, corps=(1.0, 0.55, 0.22)),
}


def entre(a, b, k=0.5):
    """Un rouage à mi-chemin entre deux autres. `k`=0 donne `a`, 1 donne `b`.

    Les hauteurs se mélangent en GÉOMÉTRIQUE (×, pas +) : l'oreille entend des
    rapports, pas des écarts. Le milieu entre 600 et 2400 Hz, c'est 1200, pas
    1500. Pareil pour les durées de résonance. Le reste se mélange tout droit.
    """
    def mix(cle, x, y):
        if isinstance(x, tuple):
            return tuple(mix(cle, u, v) for u, v in zip(x, y))
        droit = x + (y - x) * k
        if cle in ("nb", "accent_tous", "jeu"):
            return max(1, int(round(droit)))
        if cle in ("f_accent", "f_clic", "declin", "bande", "grondement_bande"):
            return float(x) ** (1 - k) * float(y) ** k      # mélange géométrique
        return droit
    return {c: mix(c, a[c], b[c]) for c in a}


ROUAGES["A4"] = entre(ROUAGES["A"], ROUAGES["A2"], 0.5)


def rouage(cle):
    """Renvoie la fonction qui fabrique le rouage `cle` (pour le tableau des
    variantes). Écrit ainsi pour qu'ajouter un réglage n'ajoute pas de code."""
    return lambda rng: rochet(rng, **ROUAGES[cle])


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
    "A": ("A-rouage", rouage("A")),
    "A1": ("A1-bois-sourd", rouage("A1")),
    "A2": ("A2-fin-rapide", rouage("A2")),
    "A3": ("A3-treuil-lourd", rouage("A3")),
    "A4": ("A4-entre-A-et-A2", rouage("A4")),   # pile au milieu de A et A2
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

SR_JEU = 48000     # la boucle du jeu. Mesuré dans Chromium : descendre à 32 kHz
                   # allège de 50 Ko mais ABÎME le raccord, parce que le navigateur
                   # rééchantillonne ensuite vers sa propre fréquence. 150 Ko est
                   # un prix dérisoire pour une boucle qui ne claque pas.


def reechantillonner(x, sr_sortie):
    """Change la fréquence d'échantillonnage SANS casser le bouclage.

    On passe par la FFT : on garde les harmoniques de la boucle et on en
    reconstruit moins (ou plus). Le résultat reste exactement périodique — ce
    qu'une interpolation échantillon par échantillon ne garantit pas aux bords.
    """
    n2 = int(round(x.size * sr_sortie / SR))
    spec = np.fft.rfft(x)
    garde = min(spec.size, n2 // 2 + 1)
    neuf = np.zeros(n2 // 2 + 1, dtype=complex)
    neuf[:garde] = spec[:garde]
    return np.fft.irfft(neuf, n2) * (n2 / x.size)


def ecrire_wav(chemin, x, sr=None):
    """WAV mono 16 bits. C'est le format de la boucle DANS LE JEU : le MP3
    ajoute un silence d'encodage au début et à la fin du fichier, invisible sur
    un bruitage one-shot, mais qui ferait un micro-trou à CHAQUE tour de boucle."""
    pcm = (np.clip(x, -1, 1) * 32767).astype("<i2")
    with wave.open(str(chemin), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr or SR_JEU)
        w.writeframes(pcm.tobytes())
    return chemin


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

    RACCORD : on mesure le pas entre le dernier échantillon et le premier, puis
    on regarde OÙ IL SE SITUE parmi tous les pas entre échantillons voisins du
    son. S'il est dans le lot (disons sous le 99,9e centile), c'est un pas
    ordinaire : l'oreille ne peut pas le distinguer des autres, la boucle ne
    claque pas. Comparer ce pas à la MOYENNE ne vaut rien : un son percussif a
    des pas très inégaux, et un rapport de 10 à la moyenne y est banal — c'est
    l'erreur que faisait la première version de ce contrôle.

    STABILITÉ : l'écart entre la tranche la plus forte et la plus faible (par
    fenêtres de 100 ms). Un son qui monte ou qui retombe s'entendrait quand le
    jeu le coupe en plein milieu ; ici on veut un écart faible.
    """
    pas = np.abs(np.diff(x))
    saut = abs(float(x[0] - x[-1]))
    centile = float((pas < saut).mean() * 100)
    f = int(SR * 0.1)
    tranches = np.array([np.sqrt((x[i:i + f] ** 2).mean())
                         for i in range(0, x.size - f, f)])
    ecart = 20 * np.log10(tranches.max() / (tranches.min() + 1e-12))
    etat = "ordinaire" if centile < 99.9 else "SUSPECT"
    return f"raccord au {centile:5.1f}e centile ({etat})  stabilité {ecart:4.1f} dB"


def main():
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--sortie", default="sons/interface/essais-xp",
                    help="dossier de sortie (défaut : sons/interface/essais-xp)")
    ap.add_argument("--variante", choices=sorted(VARIANTES), action="append",
                    help="n'en fabriquer qu'une (répétable)")
    ap.add_argument("--graine", type=int, default=7,
                    help="graine du hasard : changer = une autre prise du même son")
    ap.add_argument("--installer", metavar="VARIANTE",
                    help="écrit DIRECTEMENT la boucle du jeu "
                         "(sons/interface/xp-montee.wav) à partir de cette variante, "
                         "en WAV mono 32 kHz — et rien d'autre")
    args = ap.parse_args()

    if args.installer:
        nom, fabrique = VARIANTES[args.installer]
        boucle = caler_raccord(normaliser(fabrique(
            np.random.default_rng(args.graine + sum(args.installer.encode())))))
        cible = pathlib.Path("sons/interface/xp-montee.wav")
        cible.parent.mkdir(parents=True, exist_ok=True)
        ecrire_wav(cible, reechantillonner(boucle, SR_JEU))
        ko = cible.stat().st_size / 1024
        print(f"installé : {cible}  ({nom}, {DUREE:.2f}s, {SR_JEU} Hz, {ko:.0f} Ko)")
        print(f"           {verdict(boucle)}")
        return

    dossier = pathlib.Path(args.sortie)
    dossier.mkdir(parents=True, exist_ok=True)
    choisies = args.variante or sorted(VARIANTES)

    for cle in choisies:
        nom, fabrique = VARIANTES[cle]
        boucle = caler_raccord(normaliser(fabrique(
            np.random.default_rng(args.graine + sum(cle.encode())))))
        f1 = ecrire(dossier / f"{nom}-boucle", boucle)
        f2 = ecrire(dossier / f"{nom}-demo", normaliser(demo(boucle), 0.95))
        print(f"{nom:16} boucle {DUREE:.2f}s  {verdict(boucle)}"
              f"  → {f1.name} / {f2.name}")


if __name__ == "__main__":
    main()
