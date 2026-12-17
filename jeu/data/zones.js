// Les zones du jeu : chaque zone est un PLAN dessiné en caractères.
// Une ligne de texte = une rangée de tuiles de 32x32 pixels.
//
//   #  mur / roche (bloque le passage)
//   .  sol de la ville (dallage, aucune rencontre)
//   ,  sol des souterrains (roche brute — les monstres peuvent attaquer)
//   M  entrée de mine (point d'intérêt, plus tard : la Profondeur)
//   P  porte / passage entre deux zones, AVEC son repère au sol
//   p  idem, SANS repère : pour une porte vue de face, dont l'arche se voit
//   B  empreinte d'un BÂTIMENT ILLUSTRÉ : ça bloque, et ça ne dessine que le
//      sol — le dessin posé par-dessus la recouvre (voir `batiments` ci-dessous)
//
// `batiments` pose les grands dessins de images/batiments/ sur la zone :
//   { id, colonne, ligne }  avec id pris dans jeu/data/batiments.js, et
//   colonne/ligne = la case du COIN BAS GAUCHE du dessin (sa dernière rangée).
//   `echelle` (facultatif, 1 par défaut) pose le même dessin plus petit, de
//   0,1 à 1. ⚠ Pour une taille qu'on GARDE, le propre est de réimporter depuis
//   la source (outils/importer_batiment.py) : réduire à l'affichage adoucit
//   des pixels déjà réduits une fois. L'échelle sert à essayer, et aux décors
//   secondaires.
//   `couche` (facultatif, 0 par défaut) force le dessin devant ou derrière le
//   héros au lieu de le trier à la profondeur : négatif = toujours DERRIÈRE,
//   positif = toujours DEVANT. À réserver aux éléments PLATS (feuillage,
//   voiles, parapets, fond de paroi) — sur un bâtiment, ça supprime justement
//   ce qui lui donne du volume.
// Le dessin ne bloque RIEN par lui-même : c'est l'empreinte `B` du plan qui
// décide de ce qu'on peut traverser. Cf. jeu/world/batiments.js.
//
// `portails` relie chaque porte 'P' à sa destination :
//   { colonne, ligne } = la case de la porte
//   vers   = l'id de la zone d'arrivée (voir ZONES en bas)
//   entree = la case où le héros réapparaît dans la zone d'arrivée
//
// (Chaque ligne d'un plan doit garder exactement la même longueur.)
//
// `pnjs` : QUI HABITE LE QUARTIER. Un bonhomme par ligne, posé sur une case —
// comme on le lit sur le plan, et comme l'éditeur de carte le pose à la souris.
//   modele  = son id dans data/pnj.js ("marchand", "garde", "forgeron"…)
//   colonne / ligne = la case qu'il occupe (il est centré dessus, pieds au bas)
//   sortie  = POUR UN GARDE DE PORTE seulement : vers quel bord mène la porte
//             qu'il garde ("nord" | "sud" | "est" | "ouest"). Il lui tourne
//             alors le DOS — il surveille ce qui arrive, pas le mur.
//   regard  = vers où il REGARDE quand il ne fait rien ("bas" | "haut" |
//             "gauche" | "droite"). Se règle aux flèches du clavier dans
//             l'éditeur, outil Habitants. Absent = le regard par défaut de son
//             modèle (`regardRepos` dans data/pnj.js). L'emporte sur `sortie`.
//   errance = s'il FLÂNE : { colonnes: [de, à], lignes: [de, à], halte }, en
//             cases elles aussi. `halte` = { colonne, ligne, chance, pause }.
//   trajet  = s'il fait une TOURNÉE ÉCRITE (une ronde, un va-et-vient) :
//             { mode: "aller-retour" | "boucle", etapes: [ … ] }, chaque étape
//             étant { colonne, ligne, pause?, anim? }. `pause` est un nombre de
//             secondes ou DEUX (un intervalle tiré au hasard — préférable dès
//             qu'il y a plusieurs PNJ, sinon les rondes se synchronisent et la
//             garnison marche au pas). `anim` joue une animation du modèle à
//             l'arrivée sur l'étape (le moine qui prie). Cf. entities/pnj.js.
//             ⚠ Trajet ET errance sur le même PNJ : c'est le trajet qui gagne.
//             Un bonhomme ne peut pas à la fois suivre sa ronde et flâner.
// Les positions étaient écrites en PIXELS dans principal.js jusqu'au
// 16/12/2026 (`x: 17 * TUILE - 36`) : invisibles pour l'éditeur de carte, et
// impossibles à déplacer sans recalculer des décalages de sprite à la main.
// La conversion en pixels se fait une seule fois, dans entities/pnj.js.
// ⚠ Ce qui n'est PAS ici : à qui on parle et ce que ça ouvre (principal.js),
// le dessin et le comportement (data/pnj.js). Ici, seulement OÙ ils sont.

// `monstres` : les IDS de monstres qui peuvent surgir dans la zone (cf.
// data/ennemis.js). La composition d'un groupe (taille + types) est tirée par
// composerGroupe(). Une zone sans `monstres` est sûre (aucune rencontre).

// ═══════════════════════════════════════════════════════════════════════════
// LA CITÉ EST UN CARRÉ DE QUATRE QUARTIERS (16/12/2026, décision de Brioche).
//
//        ┌───────────────┬───────────────┐
//        │   BAS-FONDS   │  HAUTE VILLE  │   ← adossés à la PAROI ROCHEUSE
//        │   (l'arène)   │  (le palais)  │
//        ├───────────────┼───────────────┤
//        │    FORGES     │   GRAND-RUE   │ ──→ souterrains de l'Est
//        └───────────────┴───────────────┘
//
// RÈGLE : deux quartiers voisins se touchent par UN SEUL couple de portes, et
// ces deux portes sont sur des BORDS OPPOSÉS. On sort de la Grand-Rue par le
// haut, on arrive en Haute Ville par le bas. On sort des Forges par la droite,
// on arrive en Grand-Rue par la gauche. Sans ça, la cité n'a pas de carte
// mentale : on finit par ne plus savoir où l'on est.
//
// Les DIAGONALES ne se touchent pas : des Bas-Fonds on ne tombe pas dans la
// Grand-Rue, il faut passer par la Haute Ville ou par les Forges.
//
// LES DEUX QUARTIERS DU HAUT sont ADOSSÉS À LA ROCHE : leur bord nord n'est
// pas un mur de ville mais la falaise (`#`), et c'est dedans que sont taillés
// la porte du palais et celle de l'arène. Son bord est dentelé par blocs de
// six colonnes — à la règle, ça se lit comme une bordure de carte, pas comme
// une paroi.
// ═══════════════════════════════════════════════════════════════════════════

// ----- La Grand-Rue — quartier d'arrivée (cité naine, sûre) ----------------
export const CITY = {
  nom: "Brütàl — the City",
  musique: "ambiance-city",
  // `ville: true` : c'est un QUARTIER de la cité, pas un souterrain. C'est ce
  // drapeau qui décide qu'on y dessine les PNJ et les bâtiments illustrés, et
  // qu'on n'y croise pas de monstres. La ville en comptera plusieurs, reliés
  // par des portes.
  ville: true,
  depart: { colonne: 47, ligne: 15 },
  // Aucun `monstres` : la ville est un havre, pas de combat.
  // Murs en `H` (pierre taillée grise claire) — distincts de la roche brute `#`
  // des mines. Les `##` intérieurs sont des bâtiments/blocs décoratifs.
  //
  // Les `=` sont les RUES PAVÉES (cf. `route` dans data/tuiles.js). Elles ne
  // changent RIEN au jeu — on y marche comme sur le reste du sol : elles
  // donnent sa forme à la ville. Le tracé : une GRANDE AVENUE d'est en ouest
  // qui part de la porte (ligne 13), un axe nord-sud au centre, et un anneau
  // qui fait le tour du quartier central en passant devant les boutiques.
  plan: [
    "HHHHHHHHHHHHHHHHHHHHHHHHHHHBBBBBBBBBHHHHHHHHHHHHHHHH",
    "H.BBBBBBBBBB=...........=..BBBBBBBBB.....=.........H",
    "H.BBBBBBBBBB=...........=..BBBBBBBBB.....=.........H",
    "H.BBBBBBBBBB=...........=..BBBBBBBBB.....=.........H",
    "H.BBBBBBBBBB=BBBBBBBBBB.=..BBBBBBBBB.....=.........H",
    "H.BBBBBBBBBB=BBBBBBBBBB.=..BBBpppBBB.....=.........H",
    "H.BBBBBBBBBB=BBBBBBBBBB.=................=.........H",
    "H.BBBBBBBBBB=BBBBBBBBBB.=BBBBBBBBBBBBBBBB=.........H",
    "H...........=...........=................=.........H",
    "H...........=...........=................=.........H",
    "H.BBBBBBBBBB=BBBBBBBBBB.=BBBBBBBBBBBBBBBB=.........H",
    "H.BBBBBBBBBB=BBBBBBBBBB.=BBBBBBBBBBBBBBBB=.......BBB",
    "H.BBBBBBBBBB=BBBBBBBBBB.=BBBBBBBBBBBBBBBB=.......BBB",
    "H.BBBBBBBBBB=BBBBBBBBBB.=BBBBBBBBBBBBBBBB=.......BBB",
    "H================================================PBB",
    "H...........=...........=................=.......PBB",
    "BBBB........=...........=................=.......BBB",
    "BBBB........=...........=................=BBBBBBBBBH",
    "BBBB........=...........=................=BBBBBBBBBH",
    "BBBP........=...........=................=BBBBBBBBBH",
    "BBBPBBBBBB..=...........=................=BBBBBBBBBH",
    "BBBBBBBBBB..=...........=................=BBBBBBBBBH",
    "H....BBBBB..=...........=................=BBBBBBBBBH",
    "H....BBBBB..=...........=................=BBBBBBBBBH",
    "H....BBBBB..=BBBBBBBBBB.=................=.........H",
    "H...........=BBBBBBBBBB.=................=.........H",
    "H...........=BBBBBBBBBB.=................=BBBBBBBBBH",
    "H....BBBBB..=BBBBBBBBBB.=................=BBBBBBBBBH",
    "H....BBBBB..=BBBBBBBBBB.=................=BBBBBBBBBH",
    "H....BBBBB..=BBBBBBBBBB.=................=BBBBBBBBBH",
    "H....BBBBB..=...........=................=BBBBBBBBBH",
    "HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH",
  
  ],
  // ───────────────────────────────────── QUI HABITE ICI (cf. `pnjs` plus bas)
  pnjs: [
    // Renaud tient le MAGASIN GÉNÉRAL, en bas de la Grand-Rue. Chaque marchand
    // se tient DEVANT LE SIÈGE DE SON MÉTIER (15/12/2026) : c'est ce qui
    // transforme une rangée de bonshommes en une ville où l'on sait où aller.
    { modele: "marchand", colonne: 17, ligne: 30 },
    // LE CLOCHARD, au pied de la porte des Forges — la place d'un mendiant.
    // ⚠ Il a glissé de trois cases le 16/12 : son coin nord-ouest d'origine
    // est devenu cette porte, et il se serait retrouvé assis dans la maçonnerie.
    { modele: "clochard", colonne: 5, ligne: 16 },
    // LES GARDES DES PORTES. `sortie` = vers quel bord mène la porte ; le garde
    // lui tourne le DOS (il surveille ce qui arrive, pas le mur qu'il garde).
    // Toujours du même côté, pour que l'œil s'y habitue : à GAUCHE d'un passage
    // vertical, AU-DESSUS d'un passage horizontal.
    { modele: "garde", colonne: 48, ligne: 13, sortie: "est" },    // porte des souterrains
    { modele: "garde", colonne: 4, ligne: 18, sortie: "ouest" },   // porte des Forges
    { modele: "garde", colonne: 29, ligne: 6, sortie: "nord" },    // porte de la Haute Ville
  ],
  portails: [
    // LES DEUX PORTES SONT AU BORD DE LA CARTE. Un corps de garde planté au
    // milieu d'une place n'a pas de sens : on sort par le bord.
    //
    // LA PORTE DE LA CITÉ, bord EST, vue DE PROFIL : son dessin ne montre
    // aucune ouverture (de côté, le passage s'enfonce dans l'écran), c'est le
    // SEUIL au sol qui dit qu'on sort par là. Même règle que la porte du bas :
    // DEUX seuils, sur sa PREMIÈRE COLONNE visible, descendus d'une case pour
    // tomber pile dans l'axe du passage. Posés à côté, ils avaient l'air de
    // deux dalles perdues ; une case plus haut, ils mordaient sur le toit.
    { colonne: 49, ligne: 14, vers: "eastern-under-tunnels", entree: { colonne: 2, ligne: 13 } },
    { colonne: 49, ligne: 15, vers: "eastern-under-tunnels", entree: { colonne: 2, ligne: 13 } },
    // LA PORTE DES FORGES, bord SUD, vue DE DESSUS. Elle porte l'emblème du
    // quartier où elle MÈNE (le marteau et l'enclume) : on sait où l'on va
    // avant d'y entrer. Elle sort du cadre par le bas — il n'en reste que
    // deux ou trois rangées de toiture — et ses seuils sont DEVANT elle. On
    // descend dessus, on sort. ⚠ On n'entre JAMAIS par l'arrière d'une porte :
    // la vue de dessus est celle d'un bâtiment situé EN BAS de l'écran.
    // DEUX seuils, CENTRÉS sur le dessin et posés sur sa PREMIÈRE RANGÉE :
    // trois débordaient du passage, et un cran plus haut ils flottaient
    // devant la porte au lieu d'être dedans.
    // LA PORTE DES FORGES, bord OUEST, vue de PROFIL. Elle était au bord SUD :
    // elle a changé de côté le 16/12 pour que la cité tienne debout comme un
    // CARRÉ DE QUATRE QUARTIERS (cf. l'en-tête de ce fichier).
    { colonne: 3, ligne: 19, vers: "forges", entree: { colonne: 36, ligne: 19 } },
    { colonne: 3, ligne: 20, vers: "forges", entree: { colonne: 36, ligne: 19 } },
    // LA PORTE DE LA HAUTE VILLE, bord NORD, vue DE FACE : son arche est
    // visible, on monte dedans et on passe. Pas de seuil au sol (tuile `p`) —
    // quand on voit l'ouverture, l'indice fait doublon. Les Bas-Fonds ne
    // touchent PAS la Grand-Rue : ils sont en diagonale, on y va par la Haute
    // Ville ou par les Forges.
    { colonne: 30, ligne: 5, vers: "haute-ville", entree: { colonne: 41, ligne: 42 } },
    { colonne: 31, ligne: 5, vers: "haute-ville", entree: { colonne: 41, ligne: 42 } },
    { colonne: 32, ligne: 5, vers: "haute-ville", entree: { colonne: 41, ligne: 42 } },
  ],
  batiments: [
    { id: "maison",          colonne: 2,  ligne: 13 },
    { id: "drapier",         colonne: 13, ligne: 13 },
    { id: "marche-couvert",  colonne: 25, ligne: 13 },
    { id: "porte-grand-rue-flanc-g", colonne: 49, ligne: 16 },
    { id: "echoppe-auvent",  colonne: 5,  ligne: 30 },
    // MONTÉ D'UNE RANGÉE (15/12) : posé en 30 il touchait le mur du bas, et
    // Renaud n'avait pas une case où se tenir DEVANT sa boutique.
    { id: "magasin-general", colonne: 13, ligne: 29 },
    { id: "porte-haute-ville", colonne: 27, ligne: 5 },
    { id: "porte-forges-flanc-d", colonne: -1, ligne: 21 },
    { id: "poste-garde",     colonne: 42, ligne: 30 },
  ],
};

// ----- Le quartier des Forges (cité, sûr) ----------------------------------
// Le premier quartier à part entière : on y accède par la porte ouest de la
// Grand-Rue, et c'est là que travaille le forgeron.
//
// Les trois bâtiments sont des ILLUSTRATIONS (images/batiments/), pas des murs
// en tuiles : leur dessin est posé par `batiments`, et ce qui BLOQUE est écrit
// ici en `B`. Les deux ne coïncident pas exprès — la COUR DE LA FORGE est
// jouable, on y entre par l'ouverture de son muret, et quand on longe le muret
// il nous cache les jambes. C'est là que travaille le forgeron.
export const FORGES = {
  nom: "The Forge Quarter",
  musique: "ambiance-city",
  ville: true,
  depart: { colonne: 13, ligne: 5 },
  // Aucun `monstres` : on est en ville.
  // ⚠ L'EMPREINTE NE COUVRE PAS TOUTE LA BOÎTE DU DESSIN. Seul le SOCLE bloque
  // — le bas du bâtiment, là où les murs touchent le sol. Deux rangées
  // au-dessus restent PRATICABLES : on passe DERRIÈRE le bâtiment, il nous
  // cache, et c'est ça qui donne de la profondeur à la ville (décision Brioche,
  // 14/12). Au-dessus encore, c'est solide à nouveau — sinon on se promènerait
  // invisible dans dix rangées de toiture, ce qui n'est plus de la profondeur
  // mais un trou dans le décor.
  //
  // S'ajoutent les intérieurs réellement jouables : ici la cour de la forge
  // (rangées 28-29, colonnes 14-17) et l'ouverture de son muret (rangées
  // 30-31, colonnes 15-16).
  plan: [
    "HHHHHHHHHBBBBBBBBBHHHHHHHHHHHHHHHHHHHHHH",
    "H........BBBBBBBBB...=............=....H",
    "H........BBBBBBBBB...=............=....H",
    "H........BBBBBBBBB...=............=....H",
    "H........BBBpppBBB...=............=....H",
    "H....................=...BBBBBBBBB=....H",
    "H....................=...BBBBBBBBB=....H",
    "H....................=...BBBBBBBBB=....H",
    "HBBBBBBBBBBBBBBBBB...=...BBBBBBBBB=....H",
    "HBBBBBBBBBBBBBBBBB...=...BBBBBBBBB=....H",
    "HBBBBBBBBBBBBBBBBB...=...BBBBBBBBB=....H",
    "HBBBBBBBBBBBBBBBBB...=...BBBBBBBBB=....H",
    "HBBBBBBBBBBBBBBBBB...=............=....H",
    "H....................=............=....H",
    "H....................=...BBBBBBBBB=....H",
    "HBBBBBBBBBBBBBBBBB...=...BBBBBBBBB=....H",
    "HBBBBBBBBBBBBBBBBB...=...BBBBBBBBB=..BBB",
    "HBBBBBBBBBBBBBBBBB...=...BBBBBBBBB=..BBB",
    "HBBBBBBBBBBBBBBBBB...=...BBBBBBBBB=..BBB",
    "H====================================PBB",
    "H....................=............=..PBB",
    "H....BBBBBBBBBBBBBBBB=............=..BBB",
    "H....BBBBBBBBBBBBBBBB=..BBBBBBBBBB=....H",
    "H....BBBBBBBBBBBBBBBB=..BBBBBBBBBB=....H",
    "H....BBBBBBBBBBBBBBBB=..BBBBBBBBBB=....H",
    "H....BBBBBBBBBBBBBBBB=..BBBBBBBBBB=....H",
    "H....BBBBBBBBBBBBBBBB=............=....H",
    "H....BBBBBBBBBBBBBBBB=............=....H",
    "H....BBBBBBBBB....BBB=..BBBBBBBBBB=....H",
    "H....BBBBBBBBB....BBB=..BBBBBBBBBB=....H",
    "H....BBBBBBBBBB..BBBB=..BBBBBBBBBB=....H",
    "H....BBBBBBBBBB..BBBB=..BBBBBBBBBB=....H",
    "H======================================H",
    "HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH",
  
  ],
  batiments: [
    // LA PORTE vers la Grand-Rue, au bord NORD. On la voit DE DOS — son toit
    // et sa muraille — parce qu'on l'aborde par-derrière. Aucune arche
    // visible : c'est le SEUIL au sol, par-dessus le dessin, qui dit qu'on
    // sort par là.
    { id: "porte-bas-fonds", colonne: 9,  ligne: 4 },
    { id: "porte-grand-rue-flanc-g", colonne: 37, ligne: 21 },
    { id: "guilde",              colonne: 1,  ligne: 18 },
    { id: "poste-garde",         colonne: 25, ligne: 18 },
    { id: "forge-cour",          colonne: 5,  ligne: 31 },
    { id: "entrepot",            colonne: 24, ligne: 31 },
  ],
  pnjs: [
    // Ferran le forgeron, AU MILIEU DE SA COUR — entre l'enclume et le feu, là
    // où un forgeron se tient. Lui parler ouvre la Forge.
    { modele: "forgeron", colonne: 16, ligne: 28 },
    // Les gardes des deux portes du quartier.
    { modele: "garde", colonne: 11, ligne: 5, sortie: "nord" },   // vers les Bas-Fonds
    { modele: "garde", colonne: 36, ligne: 18, sortie: "est" },   // vers la Grand-Rue
    // ----- LA GARNISON DU POSTE DE GARDE, sur l'esplanade de l'avenue -------
    // Rien à voir avec les factionnaires des portes : ceux-là tiennent leur
    // caserne. Deux plantés de part et d'autre, un troisième qui FAIT LES CENT
    // PAS entre eux — c'est lui qui rend le coin vivant, deux factionnaires
    // immobiles font un décor, un qui marche fait une garnison.
    { modele: "garde", colonne: 34, ligne: 20 },
    { modele: "garde", colonne: 24, ligne: 20 },
    {
      modele: "garde", colonne: 29, ligne: 20,
      errance: {
        // L'esplanade entre la guilde et la tour : large, dégagée, et elle
        // laisse de la marge autour des deux gardes plantés — un flâneur qui
        // démarre dans le corps d'un autre PNJ reste coincé, c'est le piège
        // payé avec le moine en décembre.
        colonnes: [27, 31], lignes: [20, 20],
        // Sa HALTE : il revient se planter face à la porte et la surveille.
        halte: { colonne: 29, ligne: 20, chance: 0.25, pause: [3, 8] },
      },
    },
  ],
  portails: [
    // Bord NORD, vue DE FACE : vers les BAS-FONDS, qui sont juste au-dessus.
    { colonne: 12, ligne: 4, vers: "bas-fonds", entree: { colonne: 23, ligne: 30 } },
    { colonne: 13, ligne: 4, vers: "bas-fonds", entree: { colonne: 23, ligne: 30 } },
    { colonne: 14, ligne: 4, vers: "bas-fonds", entree: { colonne: 23, ligne: 30 } },
    // Bord EST, vue DE PROFIL : vers la GRAND-RUE, qui est juste à côté.
    { colonne: 37, ligne: 19, vers: "city", entree: { colonne: 4, ligne: 19 } },
    { colonne: 37, ligne: 20, vers: "city", entree: { colonne: 4, ligne: 19 } },
  ],
};

// ----- La Haute Ville — le quartier des notables (cité, sûr) ---------------
// On y monte par la porte NORD de la Grand-Rue. C'est le quartier de l'argent
// et du culte : la BANQUE (Grimbrück), l'HÔTEL DES VENTES (Baldrik au pied des
// marches, Magnar derrière son pupitre) et le TEMPLE (le fanatique). La PORTE
// ROYALE qui ferme le nord est un DÉCOR : la citadelle n'est pas ouverte, son
// empreinte est pleine et on ne la traverse pas.
export const HAUTE_VILLE = {
  nom: "High Town",
  musique: "ambiance-city",
  ville: true,
  depart: { colonne: 41, ligne: 42 },
  // LE QUARTIER EST BÂTI AUTOUR D'UN CARREFOUR (15/12). La STATUE DU
  // ROI-FORGERON se dresse au milieu du croisement, dans l'axe exact de la
  // porte royale, et les rues en font le tour comme d'un rond-point : un
  // anneau et quatre bras (nord vers la porte, sud vers la banque, est et
  // ouest vers les deux grands commerces). C'est ce qui fait de la Haute Ville
  // un quartier qui s'organise autour de quelque chose, et pas une rangée de
  // façades le long d'une avenue.
  //
  // ⚠ LA STATUE NE BLOQUE QUE SON SOCLE (huit rangées). Les cinq du haut — le
  // buste et les marteaux levés — se traversent : on passe DERRIÈRE le
  // monument en disparaissant à moitié. Une statue qu'on ne peut que
  // contourner reste un mur peint.
  //
  // ⚠ L'ESTRADE DE L'HÔTEL DES VENTES EST JOUABLE. Son empreinte garde un
  // COULOIR CENTRAL ouvert (colonnes 6-10, rangées 31-34) : c'est l'escalier.
  // On monte dessus, et le pupitre — une couche triée à part — passe entre le
  // commissaire et nous. Sans ce couloir, Magnar serait injoignable.
  plan: [
    "########################################################",
    "########################################################",
    "########################################################",
    "H.BBBB##################.BBBBB######BB....##############",
    "H.BBBBBBBBBB######BBBB...BBBBBBBBBBBBB..........######.H",
    "H.BBBBBBBBBBBBBBBBBBBB...BBBBBBBBBBBBB.................H",
    "H.BBBBBBBBBBBBBBBBBBBB...BBBBBBBBBBBBB.................H",
    "H.BBBBBBBBBBBBBBBBBBBB.................................H",
    "H......................................................H",
    "H........................BBBBBBBBBBBBB.................H",
    "H.BBBBBBBBBBBBBBBBBBBB...BBBBBBBBBBBBB.................H",
    "H.BBBBBBBBBBBBBBBBBBBB...BBBBBBBBBBBBB.................H",
    "H.BBBBBBBBBBBBBBBBBBBB...BBBBBBBBBBBBB.................H",
    "H.BBBBBBBBBBBBBBBBBBBB...BBBBBBBBBBBBB.................H",
    "H.BBBBBBBBBBBBBBBBBBBB.................................H",
    "H.............................===......................H",
    "H........................=============.................H",
    "H........................=============.................H",
    "H........................==.........==.................H",
    "H........................==.........==.................H",
    "H........................==.........==.................H",
    "H.BBBBBBBBBBBBB..........==.........==...BBBBBBBBBBBBB.H",
    "H.BBBBBBBBBBBBB..........==.........==...BBBBBBBBBBBBB.H",
    "H.BBBBBBBBBBBBB============BBBBBBBBB=====BBBBBBBBBBBBB.H",
    "H.BBBBBBBBBBBBB============BBBBBBBBB=====BBBBBBBBBBBBB.H",
    "H.BBBBBBBBBBBBB============BBBBBBBBB=====BBBBBBBBBBBBB.H",
    "H.BBBBBBBBBBBBB..........==BBBBBBBBB==...BBBBBBBBBBBBB.H",
    "H.BBBBBBBBBBBBB..........==BBBBBBBBB==.................H",
    "H........................==BBBBBBBBB==.................H",
    "H........................==BBBBBBBBB==...BBBBBBBBBBBBB.H",
    "H.BBBBBBBBBBBBB..........==BBBBBBBBB==...BBBBBBBBBBBBB.H",
    "H.BBBB.....BBBB..........=============...BBBBBBBBBBBBB.H",
    "H.BBBB.....BBBB..........=============...BBBBBBBBBBBBB.H",
    "H.BBBB.....BBBB...............===........BBBBBBBBBBBBB.H",
    "H.BBBB.....BBBB...............===......................H",
    "H.................BBBBBBBBBBBBBBBB.....................H",
    "H.................BBBBBBBBBBBBBBBB.....................H",
    "H.................BBBBBBBBBBBBBBBB.....................H",
    "H.................BBBBBBBBBBBBBBBB.....................H",
    "BBBB..............BBBBBBBBBBBBBBBB.....................H",
    "BBBB..............BBBBBBBBBBBBBBBB.....................H",
    "BBBP..............BBBBBBBBBBBBBBBB.....................H",
    "BBBP..............BBBBBBBBBBBBBBBB.....................H",
    "BBBB..................................BBBPPBBB.........H",
    "BBBB..................................BBBBBBBB.........H",
    "HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHBBBBBBBBHHHHHHHHHH",
  
  ],
  pnjs: [
    // Baldrik le courtier garde le PIED DES MARCHES de l'hôtel des ventes :
    // sans le titre de citoyen, il ne laisse pas monter. Il est donc planté là
    // où l'on monte, pas sur une place au hasard.
    { modele: "courtier", colonne: 8, ligne: 35 },
    // Magnar le commissaire-priseur, DERRIÈRE SON PUPITRE sur l'estrade.
    // ⚠ SA RANGÉE EST PRISE EN ÉTAU, et 30 est la seule qui marche : au-dessus
    // de la base du pupitre (sinon il passerait DEVANT), et assez bas pour
    // qu'on l'atteigne depuis le haut de l'escalier. C'est ce besoin-là qui a
    // fait passer la portée de parole verticale de 40 à 52 px.
    { modele: "commissaire", colonne: 8, ligne: 30 },
    // Grimbrück le banquier, devant le perron de la banque.
    { modele: "banquier", colonne: 26, ligne: 43 },
    // Luc l'hérétique FLÂNE sur le parvis du temple.
    {
      modele: "fanatique", colonne: 11, ligne: 17,
      errance: {
        // ⚠ SA RANGÉE LA PLUS HAUTE EST 16, pas 15 : sa boîte de pieds déborde
        // d'une dizaine de pixels sur la rangée du dessus, et en 15 elle
        // mordait sur le socle du temple — il serait resté coincé dès la
        // création (le piège déjà payé avec le garde).
        colonnes: [5, 17], lignes: [16, 19],
        // Sa HALTE : il revient se planter au pied des marches et contemple le
        // temple — un fanatique qui guette sa porte.
        halte: { colonne: 11, ligne: 16, chance: 0.22, pause: [4, 9] },
      },
    },
    // Les gardes des deux portes du quartier.
    { modele: "garde", colonne: 40, ligne: 42, sortie: "sud" },    // vers la Grand-Rue
    { modele: "garde", colonne: 4, ligne: 40, sortie: "ouest" },   // vers les Bas-Fonds
    // ----- LA PORTE ROYALE : LA SEULE À ESCORTE ----------------------------
    // Quatre gardes en ligne sur son parvis, posés SYMÉTRIQUEMENT de part et
    // d'autre de son arche. C'est ce qui dit d'un coup d'œil que la citadelle
    // n'est pas une porte de quartier de plus. Elle ne s'ouvre pas — raison de
    // plus pour qu'on voie qu'elle est tenue.
    // ⚠ L'AXE DU DESSIN EST LE MILIEU DE LA COLONNE 31, pas la ligne entre deux
    // colonnes. Posés « symétriquement autour de 31,5 », les quatre penchaient
    // d'une demi-case vers la droite, et ça se voyait. 27/29/33/35 les centre
    // exactement, et laisse libres les colonnes 30-32 : le bras nord du
    // carrefour passe entre eux pour monter à l'arche.
    { modele: "garde", colonne: 27, ligne: 14, sortie: "nord" },
    { modele: "garde", colonne: 29, ligne: 14, sortie: "nord" },
    { modele: "garde", colonne: 33, ligne: 14, sortie: "nord" },
    { modele: "garde", colonne: 35, ligne: 14, sortie: "nord" },
  ],
  portails: [
    // Retour vers la Grand-Rue, bord SUD, vue de dessus : deux seuils devant.
    { colonne: 41, ligne: 43, vers: "city", entree: { colonne: 31, ligne: 6 } },
    { colonne: 42, ligne: 43, vers: "city", entree: { colonne: 31, ligne: 6 } },
    // Bord OUEST, vue DE PROFIL : vers les BAS-FONDS, qui sont juste à côté.
    { colonne: 3, ligne: 41, vers: "bas-fonds", entree: { colonne: 40, ligne: 31 } },
    { colonne: 3, ligne: 42, vers: "bas-fonds", entree: { colonne: 40, ligne: 31 } },
  ],
  batiments: [
    { id: "temple",        colonne: 2,  ligne: 14 },
    // L'axe du dessin tombe en colonne 31 : la statue et les quatre gardes
    // royaux sont alignés dessus.
    { id: "porte-royale",  colonne: 25, ligne: 13 },
    { id: "statue-roi",    colonne: 27, ligne: 30 },
    { id: "hotel-ventes",  colonne: 2,  ligne: 34 },
    { id: "comptoir-tour", colonne: 41, ligne: 33 },
    { id: "banque",        colonne: 18, ligne: 42 },
    { id: "porte-grand-rue-dos", colonne: 38, ligne: 48 },
    { id: "porte-bas-fonds-flanc-d", colonne: -1, ligne: 44 },
  ],
};

// ----- Les Bas-Fonds — le quartier pauvre (cité, sûr) ----------------------
// On y passe par la porte NORD-EST de la Grand-Rue. C'est le quartier de
// l'arène et de la misère : la PORTE DE L'ARÈNE (le maître d'arène se tient sur
// son parvis), la TAVERNE et ses taudis. La TANNERIE à vendre est ici — un
// métier qui pue ne s'installe pas sous les fenêtres des notables.
export const BAS_FONDS = {
  nom: "The Slums",
  musique: "ambiance-city",
  ville: true,
  depart: { colonne: 23, ligne: 30 },
  // ⚠ LA TERRASSE DE LA TAVERNE EST JOUABLE, comme l'estrade de l'hôtel des
  // ventes : son empreinte garde un escalier central (colonnes 9-13, rangées
  // 27-30). Le comptoir est une couche à part — un tenancier pourra s'y poster.
  // Une seule rue pavée, celle du parvis : un quartier pauvre ne se paie pas
  // des dalles, le reste est de la terre battue.
  plan: [
    "############################################",
    "############################################",
    "############################################",
    "H.....##################BBBBB.######BBBBBB##",
    "H...........######BBBBBBBBBBB..BBBBBBBBBBBBH",
    "H..............BBBBBBBBBBBBBB..BBBBBBBBBBBBH",
    "H..............BBBBBBBBBBBBBB..BBBBBBBBBBBBH",
    "H..........................................H",
    "H..........................................H",
    "H..............BBBBBBBBBBBBBB..BBBBBBBBBBBBH",
    "H..............BBBBBBBBBBBBBB..BBBBBBBBBBBBH",
    "H..............BBBBBBBBBBBBBB..BBBBBBBBBBBBH",
    "H..............BBBBBBBBBBBBBB..BBBBBBBBBBBBH",
    "H..............BBBBBBBBBBBBBB..BBBBBBBBBBBBH",
    "H..........................................H",
    "H==========================================H",
    "H.BBBBBBBBBBBBBBBBBBB......................H",
    "H.BBBBBBBBBBBBBBBBBBB......................H",
    "H.BBBBBBBBBBBBBBBBBBB.BBBBBBBBBB.BBBBBBBBBBH",
    "H.BBBBBBBBBBBBBBBBBBB.BBBBBBBBBB.BBBBBBBBBBH",
    "H.BBBBBBBBBBBBBBBBBBB.BBBBBBBBBB.BBBBBBBBBBH",
    "H.BBBBBBBBBBBBBBBBBBB.BBBBBBBBBB.BBBBBBBBBBH",
    "H.BBBBBBBBBBBBBBBBBBB......................H",
    "H.BBBBBBBBBBBBBBBBBBB......................H",
    "H.....................BBBBBBBBBB.BBBBBBBBBBH",
    "H.....................BBBBBBBBBB.BBBBBBBBBBH",
    "H.BBBBBBBBBBBBBBBBBBB.BBBBBBBBBB.BBBBBBBBBBH",
    "H.BBBBBBB.....BBBBBBB.BBBBBBBBBB.BBBBBBBBBBH",
    "H.BBBBBBB.....BBBBBBB.BBBBBBBBBB.BBBBBBBBBBH",
    "H.BBBBBBB.....BBBBBBB....................BBB",
    "H.BBBBBBB.....BBBBBBB....................BBB",
    "H...................BBBPPBBB.............PBB",
    "H...................BBBBBBBB.............PBB",
    "HHHHHHHHHHHHHHHHHHHHBBBBBBBBHHHHHHHHHHHHHBBB",
  
  ],
  pnjs: [
    // ⚠ Le Maître d'arène (PNJ de TEST) : sur le PARVIS DE LA PORTE DE L'ARÈNE.
    // Lui parler ouvre le simulateur de combat.
    { modele: "maitre-arene", colonne: 21, ligne: 14 },
    // Les gardes des deux portes du quartier.
    { modele: "garde", colonne: 22, ligne: 30, sortie: "sud" },   // vers les Forges
    { modele: "garde", colonne: 40, ligne: 30, sortie: "est" },   // vers la Haute Ville
  ],
  portails: [
    // Bord SUD, vue DE DESSUS : vers les FORGES, qui sont juste en dessous.
    { colonne: 23, ligne: 31, vers: "forges", entree: { colonne: 13, ligne: 5 } },
    { colonne: 24, ligne: 31, vers: "forges", entree: { colonne: 13, ligne: 5 } },
    // Bord EST, vue DE PROFIL : vers la HAUTE VILLE, qui est juste à côté.
    { colonne: 41, ligne: 31, vers: "haute-ville", entree: { colonne: 4, ligne: 41 } },
    { colonne: 41, ligne: 32, vers: "haute-ville", entree: { colonne: 4, ligne: 41 } },
  ],
  batiments: [
    { id: "porte-arene",     colonne: 15, ligne: 13 },
    { id: "maison-commerce", colonne: 31, ligne: 13 },
    { id: "taverne",         colonne: 2,  ligne: 30 },
    { id: "taudis",          colonne: 22, ligne: 28 },
    { id: "taudis",          colonne: 33, ligne: 28 },
    { id: "porte-forges-dos",          colonne: 20, ligne: 36 },
    { id: "porte-haute-ville-flanc-g", colonne: 41, ligne: 34 },
  ],
};

// ----- Eastern Under-tunnels — souterrains à l'est de Brütàl (dangers) ------
export const EASTERN_UNDER_TUNNELS = {
  nom: "Eastern Under-tunnels",
  musique: "ambiance-eastern-under-tunnels", // ambiance d'exploration (pool aléatoire)
  depart: { colonne: 2, ligne: 13 },
  // Le repaire des gobelins : les 3 variantes (chaman "range" → groupes de 3+)
  // + l'ogre masqué (brute de niveau 3, pic de difficulté).
  monstres: ["gobelin", "gobelin-vif", "gobelin-chaman", "ogre-masque"],
  // Monstres de PROFONDEUR : orcs, blobs et molosses. Ils N'apparaissent QUE dans la
  // MINE (descentes `>`), à partir d'un certain étage — jamais dans cette zone de
  // surface (« eastern door »). Cf. poolMonstresMine() dans principal.js.
  monstresProfonds: [
    "orc-rodeur", "orc-guerrier", "orc-guerriere", "orc-brute", "orc-chamane",
    "blob-vert", "blob-jaune", "blob-rouge", "blob-bleu",
    "molosse", "molosse-feu", "molosse-sombre",
    "bear", "bones-bear", "armor-bear", // les ours : même meute que les molosses
    // Le peuple champignon (clan homogène : ils n'apparaissent qu'entre eux).
    "warrior-mushroom1", "warrior-mushroom2", "white-katana-mushroom",
    "black-mushroom-specialist", "mage-mushroom", "king-mushroom",
    // Le peuple de la CIRE (kobolds mineurs, niveaux 6-11) : autre clan homogène,
    // il prend le relais des champignons dans les étages profonds. Les deux
    // porte-cire ne sont PAS listés : ils n'arrivent qu'escortant le Roi.
    "kobolds-miner", "kobolds-miner-2", "kobolds-poison",
    "big-kobolds-miner", "fat-kobolds", "kobolds-king",
  ],
  niveauMobs: [1, 3], // fourchette de niveau des monstres de la zone (affichée au HUD)
  plan: [
    "############################################",
    "#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#",
    "#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#",
    "#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#",
    "#,,,,,,,##,,,,,,,,,,,,,,,,##,,,,,,,,,,,,,,,#",
    "#,,,,,,,##,,,,,,,,,,,,,,,,##,,,,,,,,,,,,##,#",
    "#,,,,,,,,,,,,,,,##,,,,,,,,,,,,,,,,,,,,,,##,#",
    "#,,,,,,,,,,,,,,,##,,,,,,,,,,,,,,,,,,,,,,,,,#",
    "#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,##,,,,,,,#",
    "#,,,,,,,,,,,,,,,,,##,,,,,,,,##,,,,##,,,,,,,#",
    "#,,,,,,,,,##,,,,,,##,,,,,,,,##,,,,,,,,,,,,,#",
    "#,,,,,,,,,##,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#",
    "#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#",
    "#P,,,,M,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#",
    "#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#",
    "#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,##,,,,,,,,#",
    "#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,##,,,,,,,,#",
    "#,,,,,##,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,##,,,#",
    "#,,,,,##,,,,,,,,,,,,,,##,,,,,,,,,,,,,,##,,,#",
    "#,,,,,,,,,,,,,,,,,,,,,##,,,,,,,,,,,,,,,,,,,#",
    "#,,,,,,,,,,,,,##,,,,,,,,,,,,,,,,,,,,,,,,,,,#",
    "#,,,,,,,,,,,,,##,,,,,,,,,,,,,,##,,,,,,,,,,,#",
    "#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,##,,,,,,,,,,,#",
    "#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#",
    "#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#",
    "############################################",
  ],
  portails: [
    { colonne: 1, ligne: 13, vers: "city", entree: { colonne: 48, ligne: 14 } },
  ],
};

// Toutes les zones, accessibles par leur id (utilisé par les portails)
export const ZONES = {
  city: CITY,
  forges: FORGES,
  "haute-ville": HAUTE_VILLE,
  "bas-fonds": BAS_FONDS,
  "eastern-under-tunnels": EASTERN_UNDER_TUNNELS,
};
