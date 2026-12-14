# Les BÂTIMENTS illustrés

Des dessins entiers, posés sur la carte, par-dessus le sol — par opposition
aux murs en tuiles (`images/tuiles/mur-ville.png`), qui se recomposent case
par case.

- `sources/` : les dessins d'origine, tels que Brioche les a générés. **On n'y
  touche pas** : c'est la matière première, on peut toujours re-caler autrement.
- la racine : les versions **à la taille du jeu**, prêtes à poser.

Monter un bâtiment :

```bash
python3.13 outils/importer_batiment.py images/batiments/sources/<nom>.webp <nom> <L>x<H>
```

`<L>x<H>` est la taille voulue **en cases de 32 px**. On ne la devine pas : on
mesure un détail dont on connaît la taille (la porte, ou les tonneaux quand la
porte ment). Le relevé de tous les bâtiments déjà calés, avec la méthode, est
dans `docs/prompts-images.md`.

| fichier | cases | calé sur |
|---|---|---|
| `forge.png` | 6,9 × 7,5 | sa porte (265 px) |
| `maison-commerce.png` | 11,7 × 10,8 | sa porte (169 px) |
| `echoppe-auvent.png` | 7 × 11 | sa porte, **puis tassée de 14 %** — dessinée trop élancée |
| `comptoir-tour.png` | 12,4 × 12,2 | sa porte (156 px) |
| `marche-couvert.png` | 16 × 6,4 | ses tonneaux — pas de porte, c'est une halle ouverte |
| `drapier.png` | 9,2 × 9,1 | sa porte (214 px) |
| `entrepot.png` | 10 × 9,6 | ses tonneaux — sa porte de chargement est surdimensionnée |
| `magasin-general.png` | 9,9 × 5 | sa porte (266 px) |
| `guilde.png` | 16,4 × 10,9 | sa porte (149 px), recoupé sur les tonneaux |

⚠ **La ligne de base d'un bâtiment est le BAS de son image** : l'endroit où les
murs touchent le sol. C'est elle qui donnera sa profondeur au tri d'affichage —
le héros passe devant si ses pieds sont plus bas, derrière sinon. D'où la
consigne de cadrage côté dessin : rien ne doit être coupé par le bord bas.
