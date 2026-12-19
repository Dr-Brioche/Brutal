# OÙ ON EN EST — à relire au début de chaque session

> **Ce fichier remplace la mémoire de la conversation.** Brioche efface le fil
> quand il devient trop lourd (une longue discussion coûte cher à relire à
> chaque message). Tout ce qu'une session suivante doit savoir pour reprendre
> le travail sans poser de questions est ICI.
>
> **Règle : on le met à jour À LA FIN de chaque chantier**, dans le même
> mouvement que le commit — jamais « plus tard ». Il doit tenir en une page :
> ce n'est pas un journal, c'est un point de reprise. Ce qui est fini et
> expliqué ailleurs (`concept.md`, `tests.md`, les en-têtes de fichiers) n'a
> pas à être recopié ici, juste pointé.

---

## LE CHANTIER EN COURS (19/12) : PLUS AUCUN BLOCAGE AUTOMATIQUE

**Décision de Brioche**, après trois bugs de blocage en trois jours : « les
carrés de base, on les enlève tous. Que par défaut il soit marchand partout. »

- **Un bâtiment ne bloque plus RIEN par lui-même**, ni dans l'éditeur ni dans
  le jeu. Ce qui arrête le héros, ce sont les cases bloquées **du plan**,
  peintes à la main (outil Blocage, touche 3 ; affichage touche B).
- **Rien ne se bloque tout seul, même pas une fois.** La première version du
  19/12 posait la silhouette d'un décor au premier coup de pinceau dessus :
  Brioche l'a essayée une journée et c'était pire (« ça revient à chaque fois
  qu'on met un blocage dessus »). Un trait qui traverse une rue touche
  plusieurs décors, et leurs silhouettes tombaient toutes à la fois.
  La silhouette se **demande** : bouton **« Détourer un décor »**, puis on
  clique le décor. Elle vient de `jeu/data/collisions.js`.
- **Les deux blocages ont deux couleurs** : le blocage de la CARTE est en
  **rouge hachuré**, la silhouette d'un bâtiment reste en magenta. Le rouge
  est hachuré parce qu'un aplat rouge disparaît sur un toit de tuiles rouges.
- **On peut AGRANDIR un décor** : le curseur Taille va de 10 à 300 %, il
  s'arrêtait à 100. Et le **zoom de la vue monte à 500 %**, ce qu'il fallait
  pour peindre le blocage fin au pixel.
- **Une porte ne change plus la texture du sol** : elle imposait le dallage de
  ville, elle prend maintenant la matière de son voisinage.
- **Les cinq quartiers du jeu se reprennent tout seuls dès qu'on y touche**
  (ouvrir, dupliquer, relier une porte) : la copie garde son `origine` et
  masque l'original sur le plan. C'était bloquant — un quartier neuf n'est
  joignable que si une porte d'un quartier existant pointe vers lui, et ils
  étaient intouchables. Une case « Cartes du jeu » les enlève toutes du plan.
  ⚠ Une carte reprise porte DEUX noms (id de bibliothèque et id de zone) :
  l'export traduit, sinon la porte pointe vers une zone que le jeu ne connaît
  pas.
- **Des cases de porte collées sont UNE seule porte** : une ligne dans le
  tableau, une destination pour tout le groupe, et une case ajoutée contre une
  porte hérite de sa destination. L'export reste par case (le moteur teste la
  case sous les pieds), avec la même destination partout.
- **Taille et couche sont épinglées** en haut de la colonne de gauche : plus
  besoin de remonter deux cents vignettes pour changer un réglage. Et les
  **couches vont de -5 a +5**, en boutons courts.
- **DEUX BLOCAGES, ET LES DEUX BLOQUENT** (précisé par Brioche le 19/12 : « la
  silhouette en mauve bloque aussi, c'est juste qu'une fois enregistré ça
  reste lié au bâtiment, et c'est plus précis »). L'outil **Blocage**
  (touche 3, rouge hachuré) peint des CASES qui appartiennent à la carte ;
  le pinceau **Blocage fin** (magenta) dessine au PIXEL la forme d'un
  bâtiment, qui lui reste attachée et vaut partout où on le repose. Les deux
  s'additionnent.
  ⚠ **Le blocage fin ne rejoint le jeu que collé à la main** dans
  `COLLISIONS_RETOUCHEES` (`jeu/data/collisions.js`) — le panneau de l'éditeur
  donne la ligne toute prête.
- **Rien ne recalcule plus ce blocage** — c'était la cause des trois bugs. Il
  appartient à la carte, pas au bâtiment : déplacer un décor ne déplace pas son
  blocage (ça réarme seulement son détourage).
- Supprimés côté jeu : `obstaclesDesBatiments` et `boiteBatiment`
  (`world/batiments.js`), le masque `neutralise` (`world/carte.js`).
- ⚠ **Ce qu'on y perd** : la finesse au pixel gagnée le 16/12. On revient au
  blocage à la case de 32 px — longer une façade peut arrêter une demi-case
  trop tôt. Si ça gêne à l'œil, c'est réversible (git garde les deux
  fonctions), mais ça ramènerait le mélange de deux systèmes.
- Les cartes déjà écrites gardent leurs `B` : elles ne deviennent pas des
  passoires. En revanche **les cours restent fermées** tant que Brioche ne les
  a pas repeintes — ce qu'il peut enfin faire pour de bon.

Vérifié : poser un décor → 0 case bloquée ; un coup de pinceau → sa silhouette
(175 cases pour la taverne) ; tout libérer puis ajouter ou déplacer un autre
décor → toujours 0 ; le blocage peint survit au rechargement. Le jeu tourne
sans erreur, on circule dans les cinq quartiers, la roche bloque toujours.

**Aussi le 19/12, deux manques signalés par Brioche :**

- **Les murs de pierre n'avaient qu'un pan vertical.** L'importeur de muraille
  croyait les deux bords d'en face identiques — c'est faux, le pan de droite
  est plus large de deux pixels et son parement diffère, donc il décalait le
  mur sous les angles de droite. Trois pièces de plus : `muraille-v-droite`,
  et pour la paroi rocheuse `paroi-h-bas` et `paroi-v-droite` (même défaut,
  pire conséquence : ce dessin n'est pas périodique, donc répéter le même pan
  tout autour d'un enclos se voit).
- **Les dalles ornées sont passées dans le SOL.** Elles étaient des décors en
  couche −2, donc elles recouvraient la bordure. Elles vivent maintenant dans
  `jeu/data/dalles.js` et se posent avec l'outil Sol ; l'ordre de dessin est
  **pavage → dalles → bordure**. Les cartes qui les portent encore comme
  décors sont migrées au chargement de l'éditeur.
- **La bordure de pierre est devenue un CALQUE.** Elle était une tuile du
  plan, donc elle prenait la case et la remplissait d'une des deux matières
  qu'elle était censée séparer. Elle vit maintenant à part
  (`bordures: [[c, l], …]` dans la zone, `S.calque` dans l'éditeur) et se pose
  après tous les sols. Le geste ne change pas : même entrée dans la palette.

---

## FINI (18/12) : L'ÉDITEUR DE CARTE

Brioche refait la ville lui-même ; la journée est passée à lui donner de quoi
travailler. Tout est détaillé dans `docs/tests.md` (section éditeur) :

- **Deux bugs de blocage corrigés** (dépassés depuis : le 19/12 a supprimé le
  blocage automatique tout entier) : déplacer un décor ne jetait plus ses
  retouches (couche `S.manuel`, 0 = automatique / 1 = forcé
  bloquant / 2 = forcé libre), et bloquer une case de sol ne change plus sa
  texture (chaque tuile a un **jumeau bloquant**, cf. `jeu/data/tuiles.js`).
- **Un bouton « Reprendre les cartes du jeu »** : les cinq quartiers entrent
  dans la bibliothèque sous leur vrai nom, avec leur `origine`, donc une
  retouche ressort sous la bonne constante au lieu de créer un double.
- **Les entrées de mine se posent avec l'outil Porte** (3ᵉ type, `M`) : on
  donne le nom de la mine, l'éditeur peint son **numéro** sur la case et son
  nom complet au survol.
- **Peindre crée une VARIANTE** (demande de Brioche : « ça devrait être
  unique »). Le premier coup de pinceau demande un nom et fabrique une copie
  rangée sous « Mes variantes » dans la palette, reposable à volonté. Le
  moteur et l'export reçoivent le **modèle** (ils ne lisent que les `.png` du
  dépôt) ; les lignes concernées sortent marquées `// ⚠ variante « … »` et le
  panneau d'intégration explique comment la rendre réelle
  (`images/batiments/LISEZMOI.md`, section « LES VARIANTES PEINTES »).

---

## FINI (17/12/2026) : la FORGE À COUR et les FLUIDES

**Nouvelle forge à cour (17/12).** Brioche a fourni un dessin plus grand, avec
de la place pour circuler, qui remplace l'ancien sous le même id `forge-cour`.
Elle fait **22 × 14,67 cases** (contre 15,9 × 10,1), découpée en trois couches
par `outils/decouper_cour.py` : le fond, l'**enclume** (`base: 345`, le
forgeron se tient derrière) et le **mur de clôture** devant. Vérifié en jeu :
Ferran est à sa place devant l'enclume, « [Space] Talk » s'affiche.

> ⚠ **LA PARCELLE DES FORGES EST TROP PETITE POUR ELLE, ET JE N'Y AI PAS
> TOUCHÉ** (consigne de Brioche : « arrête de modifier les cartes »). La forge
> déborde sur la **scierie**, dont le toit recouvre son mur est. Ça se voit.
> C'est à Brioche de refaire la parcelle dans l'éditeur — soit en décalant la
> scierie vers la droite, soit en déplaçant la forge.

**Les FLUIDES (eau ET lave) partagent maintenant un seul mécanisme**
(`FLUIDES` dans `jeu/world/batiments.js`) : on relève le fluide dans le dessin,
on sépare jet et nappe **par la forme**, et on fait courir de la lumière
dessus. Un nouveau bassin ou une nouvelle coulée = un drapeau `eau: true` ou
`lave: true`, rien d'autre. Tout est détaillé dans
`images/batiments/LISEZMOI.md` ; les trois pièges payés pour y arriver :

1. la détection de la lave attrapait **tout le toit** (la tuile rouge est rouge
   elle aussi) — le relevé qui tranche est `vert − bleu` ;
2. elle attrapait ensuite les **fenêtres éclairées**, qu'aucune couleur ne
   distingue — on jette les taches de moins de 200 px ;
3. **l'eau de la fontaine REMONTAIT** depuis la veille (un signe moins de trop).
   C'est Brioche qui l'a vu à l'écran, pas moi dans le code.

**Corrigé au passage : `decouper_cour.py` se mordait la queue.** Il recoupait
le fond DÉJÀ coupé : le relancer vidait les couches `-devant` de la scierie, de
la tannerie et de l'hôtel des ventes (trois barrières disparues sans un mot).
Il repart maintenant d'une copie intacte (`sources/*-entier.png`) et se relance
sans dommage — vérifié au bit près.

---

## FINI (17/12/2026) : le MUR

Le kit de muraille — dix pièces, famille « Muraille » de l'éditeur — est **fini
et en ligne**. Sa méthode de montage est dans `images/batiments/LISEZMOI.md`.

**Refait le 17/12 à partir d'un dessin de cadre entier** (`sources/muraille-cadre.webp`,
fourni par Brioche, avec la répétition du mur voulue). Six pièces sur dix en
sortent — les deux pans courants et les quatre angles — toutes au même trait et
à la même échelle, ce qui supprime le rattrapage de raccord que les trois
anciennes planches imposaient. Les quatre bouts à tour, qu'un cadre ne contient
pas, restent montés sur les anciennes planches
(`outils/importer_muraille_bouts.py`), au même raccord.
`outils/muraille-controle.webp` montre le cadre remonté à partir des pièces :
c'est la référence d'un assemblage juste.

**CE QUI RESTE À FAIRE SUR LE MUR** :
- ⚠ **Aucun quartier n'en pose encore.** Le kit existe, il est vérifié, mais la
  ville n'a pas de muraille : c'est une décision de level design (quel quartier,
  quel bord, où passent les portes) que Brioche n'a pas prise.
- ~~La pierre du kit est MAUVE, celle des portes de quartier est GRISE~~ —
  **réglé le 17/12** : Brioche a dessiné une **porte de muraille** dans la
  pierre mauve, en quatre vues (face, dos, deux flancs), montée par
  `outils/importer_muraille_portes.py`. Les portes de quartier grises restent,
  elles sont posées sur les cartes existantes. Et le flanc montre **enfin une
  ouverture** éclairée, ce qui manquait aux anciens.
- ~~Un bout à tour dans le style du cadre~~ — **fait le 17/12** : Brioche a
  redessiné les quatre bouts au trait du cadre
  (`sources/muraille-tours.webp`), ils raccordent à ±0,6 px et le mur monté
  bout + pans + bout est continu. Les deux anciennes planches ne servent plus.
  ⚠ Reste un défaut connu : le **drapeau de `muraille-v-tour-b` bloque** (44 px
  de débord dans le vide) — cf. `images/batiments/LISEZMOI.md`.

---

## FINI (16/12/2026) : habiller les sets d'armure SUR LA CARTE

L'armure ne se voyait qu'en combat : sur la carte, le nain gardait la même tête
quoi qu'il porte. Maintenant chaque armure de set déclare ses deux planches
d'exploration et on le voit marcher dedans.

**Les SEPT sets du jeu sont habillés** : plate de sang · plate bénie de Dunïr ·
plate d'onyx · âge de pierre · barbare · mailles · croisé. Il n'en reste aucun.

**Garder la recette ci-dessous** : elle resservira telle quelle le jour où
Brioche dessinera un nouveau set.

### Comment on monte un set (la recette complète)

1. Décompresser l'export du générateur dans le dossier de travail (il contient
   `rotations/` et `animations/Running/`).
2. `python3.13 outils/importer_skin_carte.py <dossier> <set>`
   → écrit `images/heros/carte-<set>.png` et `carte-<set>-course.png`,
   et **affiche les lignes à coller** dans `jeu/data/items.js`.
3. Coller ces lignes sur la **pièce de TORSE** du set (`plancheCarte`,
   `plancheCourse`, et `imagesCourse` si le script le dit).
4. `python3.13 outils/importer_skin_carte.py --verifier` → doit afficher
   « ✔ tous les skins sont calés sur le nain de base ».
5. Copier les sources dans `images/heros/sources-skins-carte/<set>/`
   (sans le `metadata.json`).
6. Tester en jeu : `window.__equiper("armure", "<id>")`, vérifier que **x/y ne
   bougent pas** au moment où l'on s'équipe, regarder les 4 sens + la course,
   et qu'une armure sans skin ramène bien le nain de base.
7. Mettre à jour la liste des faits dans `docs/concept.md` (§ « ET SUR LA
   CARTE AUSSI »), lancer `python3.13 outils/auditer_excel.py`, commettre
   `[visuel]`.

### Les quatre pièges déjà payés (ne pas les repayer)

- **Le préfixe est `carte-`, JAMAIS `nain-`.** Les planches de combat de
  certains sets s'appellent déjà `nain-onyx.png`, `nain-forge.png` : avec le
  même préfixe, l'import écraserait la planche de combat **en silence**.
  L'importeur refuse désormais d'écrire sur un `nain-*`.
- **Le calage n'est pas négociable** : on change d'armure EN JEU, sur place.
  Si le skin n'est pas au pixel près sur l'ancien, le nain **saute**.
  L'importeur pose les pieds sur la même ligne de sol et le corps au même
  endroit horizontalement, direction par direction, avec **un seul décalage
  par direction** (recadrer image par image supprimerait le rebond du pas).
- **Un cycle peut faire moins de 8 images.** On ne tient pas la dernière pose
  (ça fait un temps d'arrêt à chaque foulée) : l'armure déclare
  `imagesCourse: { bas: 7 }` et le jeu boucle sur ce qu'il a.
- **L'échelle se mesure sur le DEBOUT, pas sur la course.** La hauteur d'un
  cycle de course dépend de la coiffe : le nain de base a une tignasse qui
  monte 4 px plus haut qu'un heaume lisse. L'importeur refusait pour ça le set
  du Croisé — pourtant parfaitement calé — en réclamant une image à refaire
  alors qu'il n'y avait rien à refaire. Corrigé : contrôle strict sur les
  quatre rotations debout, seuil large sur la course.

---

## CE QUI ATTEND DERRIÈRE

- **LES COURS SE REPEIGNENT À LA MAIN** (le bug du 18/12 n'en est plus un
  depuis le 19). Le contour déduit du dessin bloquait les cours — le dallage
  d'une cour est opaque : **59 % de la forge, 73 % de la place de l'Arbre**.
  Ce contour ne sert plus en jeu, mais **les cartes déjà écrites gardent leurs
  `B`**, donc les cours y sont toujours fermées. Elles s'ouvrent maintenant en
  deux coups de pinceau dans l'éditeur, et **ça ne reviendra pas**. Les cinq
  bâtiments à cour sont concernés (forge, scierie, tannerie, hôtel des ventes,
  place de l'Arbre) ; Brioche s'en charge en refaisant ses cartes.

- **LES MINES ONT UN CATALOGUE (18/12) : `jeu/data/mines.js`.** Une entrée `M`
  nomme la mine qu'elle ouvre, et chaque mine porte un `profil` fusionné
  par-dessus `PROFIL_DEFAUT` (`jeu/world/mine.js`). **Une seule mine pour
  l'instant — **« Mine de test », numéro 01**, au profil VIDE : rien n'a changé
  en jeu, et c'est voulu. L'éditeur peint son numéro sur la case et donne son
  nom complet au survol.
  ⚠ **Ce qui reste à décider, c'est le CONTENU** : Brioche veut des mines de
  raretés différentes. Les leviers existent déjà dans le profil (`niveau`,
  `materiaux`, `nbVeines`, `monstres`, `tauxRencontre`) ; il manque les
  chiffres et les noms. Ajouter une mine = trois lignes, détaillées en tête de
  `mines.js`.
- **BRIOCHE REPREND LES CARTES.** Il refait la ville dans l'éditeur ; le bouton
  « Reprendre les cartes du jeu » y range les cinq quartiers sous leur vrai
  nom. Il redonnera un `.json` à intégrer. **Ne pas retoucher `zones.js`** en
  attendant.

- **UN NOUVEAU BÂTIMENT = UN COUP DE `calculer_collisions.py`.** Dès que
  Brioche fournit un dessin, relancer
  `python3.13 outils/calculer_collisions.py` : le contour qui arrête le héros
  est déduit du dessin, et les retouches faites au pinceau
  (`COLLISIONS_RETOUCHEES`) ne sont jamais écrasées. Sans ce passage, le
  nouveau bâtiment bloquerait encore à la case — et rien ne le signalerait.

- **L'éditeur pose les PNJ et trace leurs TOURNÉES, mais pas leur FLÂNERIE.**
  Depuis le 16/12, les habitants vivent dans le plan de leur quartier (`pnjs`
  dans `data/zones.js`), se posent à la souris (outil 9) et on leur trace un
  **trajet** (outil 0 : étapes, pauses, animation, aller-retour ou boucle ;
  un clic sur l'étape **D** referme la boucle, un autre la rouvre —
  `outils/test-trajet.html` pour le régler sans lancer le jeu).
  On règle aussi **vers où ils regardent** (`regard` dans le plan) : aux flèches
  du clavier juste après la pose, ou dans le panneau de sélection.
  Ce qui manque encore : le **rectangle d'errance** (`errance`), qui se règle à
  la main dans le fichier. Il survit à un aller-retour par l'éditeur — c'est
  vérifié — mais le dessiner demanderait un outil de rectangle, comme les
  portes. À faire si Brioche en a besoin, pas avant : deux PNJ sur vingt-quatre
  errent, et le trajet couvre désormais la plupart des besoins.
  ⚠ **AUCUN PNJ DU JEU N'A ENCORE DE TOURNÉE.** Le moteur et l'outil sont là et
  vérifiés, mais donner une ronde à un garde est une décision de gameplay que
  Brioche n'a pas prise.
- **LA FONTAINE est au catalogue (17/12), mais posée nulle part.** Famille
  « Monuments » de l'éditeur, 6 × 6,07 cases, avec son eau animée (`eau: true`,
  cf. `images/batiments/LISEZMOI.md`) — qui coule bien **vers le bas** depuis
  le 17/12 au soir. Comme la muraille, c'est une décision de level design :
  quel quartier, quelle place.
  ⚠ **Elle ne remplace PAS la fontaine de TEST** dessinée en dur dans
  `jeu/principal.js` (celle à qui on parle pour gagner un niveau d'un coup).
  Les deux coexistent ; le jour où on pose la vraie, il faudra décider si le
  raccourci de test déménage dessus ou disparaît.
- **LA SCIERIE, LA TANNERIE ET L'HÔTEL DES VENTES ont leurs vrais dessins
  (17/12).** Avant, la scierie empruntait l'ENTREPÔT des Forges et la tannerie
  la MAISON DE COMMERCE des Bas-Fonds ; les deux ont maintenant un bâtiment à
  elles, posé à la place de l'emprunté, avec son panneau « FOR SALE » replanté
  devant sa façade. L'hôtel des ventes est redessiné à l'identique côté
  fonctionnement (fond + pupitre + barrière), sa `base` de tri passe de 335 à
  364 px. Les deux bâtiments empruntés restent au catalogue comme décors, mais
  ne sont plus posés nulle part.
  ⚠ Les trois sont des **bâtiments à cour** : leur découpe en couches est
  expliquée dans `images/batiments/LISEZMOI.md` et faite par
  `outils/decouper_cour.py`.
- **TROIS MAISONS ORDINAIRES remplacent `maison` et `taudis` (17/12).**
  `maison-terrasse` (8,75 × 13,5), `maison-longue` (12,7 × 11,5) et
  `maison-fleurie` (6,85 × 12), famille « Habiter ». Les deux anciennes sont
  **supprimées** (dessins jugés faux par Brioche) : leurs trois poses ont été
  reprises — la City en col 2 prend la terrasse, les deux taudis des Bas-Fonds
  deviennent fleurie et terrasse — et les empreintes `B` de ces trois plots ont
  été recalées sur la nouvelle largeur.
  ⚠ **`maison-longue` n'est posée nulle part** : 12,7 cases de large, elle ne
  rentre dans aucun des trois plots libérés.
  ⚠ **Les Bas-Fonds ont perdu leurs taudis** et donc une part de leur allure de
  bas-quartier. À voir si Brioche veut un dessin de masure pour y remettre de
  la misère.
- **143 DÉCORS DE PLANCHE au catalogue (17-18/12), posés nulle part.** Neuf
  familles de l'éditeur, montées par `outils/importer_decors.py` :
  « Caisses » (16), « Tonneaux » (16), « Pierre et roulage » (12),
  « Dévotion » (16), « Dévotion de biais » (16, huit objets en deux angles) et
  « Déco de ville » (16 — borne à lanterne, brasero, banc, puits, panneau
  d'affichage, râteliers, étal, baquet, champignons). Une échelle par planche,
  choisie contre le nain : caisse 40 px, tonneau 44, meuble de rue 56, statue
  et chariot 60-64. S'y ajoutent « Caserne » (17 — râteliers d'armes,
  mannequins, cibles, billot), « Caserne de biais » (16) et « Coffres » (18 —
  six matières, du bois ferré à l'or massif, chacune en face, profil et dos).
  Détail dans `images/batiments/LISEZMOI.md`.
- **LE MONUMENT AU MARTEAU (18/12)** rejoint la famille « Monuments » :
  4,66 × 6 cases, volontairement plus petit que `statue-roi` (9 × 12,6), qui
  doit rester le plus grand monument de la cité. Posé nulle part.
- **DEUX ROCHES NUES en sol (17/12)** : « Dark bedrock » (`t`) et « Mauve
  bedrock » (`r`), textures continues de 12 cases de côté. Et une **BORDURE DE
  PIERRE** (`o`), un chemin au sens du moteur, qui prend le sol de son
  voisinage (`dessous: "auto"`) — faite pour ourler une allée ou une jonction
  de textures. Les trois sortent dans la palette de l'éditeur toutes seules.
  Posées nulle part non plus.
- **LES MURETS DE RUE sont au catalogue (17/12), mais posés nulle part.**
  Famille « Murets de rue » de l'éditeur, six pièces (3 vues de face, 3 vues de
  dessus), un bloc = une case — cf. `images/batiments/LISEZMOI.md`.
- **LA PAROI ROCHEUSE est au catalogue (17/12), mais posée nulle part.**
  Famille « Paroi rocheuse » de l'éditeur, six pièces (2 pans + 4 angles),
  découpées dans un enclos entier — cf. `images/batiments/LISEZMOI.md`.
  Les deux quartiers du haut sont toujours bordés par la tuile `#`, qui est une
  dalle grise plate : c'est elle que ces pièces sont faites pour remplacer.
  ⚠ Le dessin **n'a pas de bout** : une paroi qui s'arrête au milieu de nulle
  part montre une coupe nette. Il faut la faire buter sur un bord de carte, ou
  demander un dessin de bout à Brioche.
- Vieux restes : Renaud et Baldrik partagent la planche du marchand ; les
  marchands / le maître d'arène / le clochard n'ont pas d'animation d'attente ;
  `nain-onyx.png` et `nain-forge.png` (COMBAT) utilisent le VIEUX dessin du
  héros ; `objet-1.mp3` reste à enregistrer ; passe anti-emoji inachevée
  (`🃏 Deck`, `🔹`, `🪙`) ; un tenancier derrière le comptoir de la taverne
  (la couche est prête).

---

## RAPPELS DE CHANTIER (ce qui n'est écrit nulle part ailleurs)

- **`python3` est en 3.11 avec une PIL cassée → toujours `python3.13`.**
  Pas de scipy sur la machine.
- **Deux branches.** On développe sur `claude/brutal-v2-75hb9h`, puis on
  reporte par `cherry-pick` sur `claude/epic-wright-69hom4`, qui est la
  branche publiée par GitHub Pages. Toujours
  `git fetch origin claude/epic-wright-69hom4` puis
  `git checkout -B claude/epic-wright-69hom4 origin/claude/epic-wright-69hom4`
  AVANT de cherry-picker. Brioche a donné son accord pour pousser sans
  redemander.
- **Serveur local de test** : `python3 -m http.server 8900` depuis la racine.
  Playwright et Chromium sont déjà installés (ne jamais lancer
  `playwright install`) ; les scripts de test doivent être en `.cjs`.
- **Lancer le jeu dans un test** : clic `#bouton-jouer`, attendre 700 ms, clic
  `#demarrage-nouvelle`, attendre 2800 ms.
- **Crochets de debug** (dans les blocs `TODO EXPORT FINAL` de `index.html`) :
  `window.__allerZone(id, col, lig)`, `__heros`, `__godmode()`,
  `__sansRencontre()`, `__equiper(slot, id)`.
- **FAIRE ENTRER UNE CARTE DE L'ÉDITEUR DANS LE JEU — trois étapes, pas une.**
  Coller le bloc exporté dans `jeu/data/zones.js` ; l'inscrire au registre
  `ZONES` ; et qu'une **porte d'un quartier existant pointe vers elle**, sinon
  elle est injoignable sans que rien ne le signale. L'éditeur écrit les trois
  sous l'export et coche ce qui est déjà fait. Le navigateur ne peut pas écrire
  dans le dépôt : le collage est manuel. Pour la retoucher ensuite, « Copier
  depuis » la recharge (aller-retour vérifié sans perte) dans une carte NEUVE
  de la bibliothèque. Détail complet dans `docs/tests.md`.
- **Avant tout test visuel : lire `docs/tests.md`.** On ne traverse pas le jeu
  pour vérifier un visuel, on fait une page de test.
