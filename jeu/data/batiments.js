// Catalogue des BÂTIMENTS ILLUSTRÉS — les grands dessins qu'on pose sur la
// carte, par opposition aux murs en tuiles qui se recomposent case par case.
//
// Un bâtiment N'EST PAS une tuile : c'est une IMAGE ENTIÈRE, posée par-dessus
// le sol, et TRIÉE PAR PROFONDEUR avec le héros et les PNJ — on peut donc
// passer derrière lui. Sa « profondeur », c'est sa LIGNE DE BASE : le bas de
// son image, là où les murs touchent le sol.
//
// Ce fichier ne dit QUE ce qu'est chaque bâtiment. Où il se trouve est écrit
// dans `batiments` de la zone (jeu/data/zones.js), et ce qui BLOQUE le passage
// est dessiné dans le plan de la zone avec le caractère `B` (empreinte).
// Les trois sont séparés exprès : un même bâtiment peut servir deux fois, à
// deux endroits, avec deux empreintes différentes.
//
// Propriétés :
//   fichier : l'image à la taille du jeu (images/batiments/…). Sa taille en
//             pixels fait foi — on ne la redit pas ici, elle ne peut donc pas
//             diverger du fichier.
//   devant  : true = le bâtiment a une DEUXIÈME COUCHE, `<nom>-devant.png`,
//             qui passe PAR-DESSUS le héros (le muret d'une cour, un parapet).
//             Le jeu dessine alors : le fond, puis les personnages triés par
//             profondeur, puis cette couche. Voir images/batiments/LISEZMOI.md.
//
// Les tailles en cases et la méthode de calage sont relevées dans
// images/batiments/LISEZMOI.md.

export const BATIMENTS = {
  // --- Commerces -----------------------------------------------------------
  "maison-commerce":  { fichier: "images/batiments/maison-commerce.png" },
  "echoppe-auvent":   { fichier: "images/batiments/echoppe-auvent.png" },
  "comptoir-tour":    { fichier: "images/batiments/comptoir-tour.png" },
  "marche-couvert":   { fichier: "images/batiments/marche-couvert.png" },
  "drapier":          { fichier: "images/batiments/drapier.png" },
  "entrepot":         { fichier: "images/batiments/entrepot.png" },
  "magasin-general":  { fichier: "images/batiments/magasin-general.png" },
  "guilde":           { fichier: "images/batiments/guilde.png" },
  // ADOSSÉE AU BORD SUD de la Haute Ville : rien derrière elle, et sa façade
  // monte d'un seul tenant. `sansPassage` empêche le calcul de collision d'y
  // creuser la bande praticable des bâtiments vus de trois quarts — elle
  // tombait en plein milieu du mur, et on traversait la façade à hauteur du
  // coffre (16/12/2026, dessin de Brioche).
  "banque":           { fichier: "images/batiments/banque.png", sansPassage: true },
  // TROIS COUCHES. L'estrade de vente est jouable : le commissaire se poste
  // DERRIÈRE son pupitre, on vient lui parler DEVANT. Le pupitre doit donc se
  // trier ENTRE les deux — d'où une couche intermédiaire, `base: 335` (en
  // pixels de l'image, comptés depuis son haut). Le garde-corps, lui, passe
  // devant tout le monde (pas de `base` = le bas du dessin).
  // On monte sur l'estrade par l'escalier central.
  "hotel-ventes": {
    fichier: "images/batiments/hotel-ventes.png",
    couches: [
      { fichier: "images/batiments/hotel-ventes-pupitre.png", base: 364 },
      { fichier: "images/batiments/hotel-ventes-devant.png" },
    ],
  },

  // --- Les deux commerces à revenus ----------------------------------------
  // LA SCIERIE (Forges) et LA TANNERIE (Bas-Fonds), 17/12/2026. Avant, elles
  // n'avaient pas de dessin à elles : la scierie empruntait l'ENTREPÔT du
  // quartier et la tannerie la MAISON DE COMMERCE. Brioche en a fourni deux
  // vrais, et les deux anciens bâtiments restent au catalogue comme décors.
  //
  // ⚠ DEUX COUCHES : le fond, puis la BARRIÈRE de cour (`-devant`), qui passe
  // devant le héros. Sans elle, on entre dans la cour en marchant par-dessus
  // la clôture, et la cour cesse d'être une cour. Découpées par
  // `outils/decouper_cour.py`.
  "scierie": {
    fichier: "images/batiments/scierie.png",
    couches: [{ fichier: "images/batiments/scierie-devant.png" }],
  },
  "tannerie": {
    fichier: "images/batiments/tannerie.png",
    couches: [{ fichier: "images/batiments/tannerie-devant.png" }],
  },

  // --- Habiter -------------------------------------------------------------
  // TROIS MAISONS ORDINAIRES (17/12/2026). Elles remplacent l'ancienne `maison`
  // et le `taudis`, retirés sur décision de Brioche : leurs dessins n'étaient
  // pas justes. Toutes les trois sont calées sur LEUR PORTE, comme la maison de
  // commerce — c'est ce qui garantit que deux bâtiments voisins sont à la même
  // échelle même s'ils sortent de deux générations différentes.
  //
  // ⚠ LA FUMÉE EST UN CALQUE À PART pour les deux maisons qui en ont une. Elle
  // est peinte dans le dessin, et une fumée IMMOBILE se remarque tout de suite
  // — bien plus qu'une flamme figée. Sortie en calque, le jeu la fait monter,
  // dériver et se dissiper (cf. `dessinerFumee`).
  "maison-terrasse": {
    fichier: "images/batiments/maison-terrasse.png",
  },
  "maison-longue": {
    fichier: "images/batiments/maison-longue.png",
    couches: [{ fichier: "images/batiments/maison-longue-fumee.png", fumee: true, base: 0 }],
  },
  "maison-fleurie": {
    fichier: "images/batiments/maison-fleurie.png",
    couches: [{ fichier: "images/batiments/maison-fleurie-fumee.png", fumee: true, base: 0 }],
  },

  // --- Boire ---------------------------------------------------------------
  // TROIS COUCHES, comme l'hôtel des ventes : la terrasse est jouable. Le
  // tenancier se tient DERRIÈRE ses tables, on vient boire DEVANT, et le
  // garde-corps passe encore devant nous. On monte sur la terrasse par
  // l'escalier central.
  "taverne": {
    fichier: "images/batiments/taverne.png",
    couches: [
      // La fumée de sa cheminée : elle monte et se dissipe (cf. world/batiments.js).
      { fichier: "images/batiments/taverne-fumee.png", fumee: true, base: 0 },
      // Le COMPTOIR : le tenancier se poste derrière, on vient boire devant.
      { fichier: "images/batiments/taverne-comptoir.png", base: 262 },
      { fichier: "images/batiments/taverne-devant.png" },
    ],
  },

  // --- Culte ---------------------------------------------------------------
  "temple":           { fichier: "images/batiments/temple.png" },

  // --- Les PORTES DE QUARTIER ----------------------------------------------
  // Le petit corps de garde qu'on traverse pour passer d'un quartier à l'autre.
  // Un par quartier, reconnaissable à son emblème : la balance pour la
  // Grand-Rue, le marteau et l'enclume pour les Forges, la couronne pour la
  // Haute Ville, la chope pour les Bas-Fonds.
  //
  // ⚠ SEULE LA VUE DE FACE EST UNE PORTE. Les trois autres vues de la planche
  // (`-flanc-g`, `-flanc-d`, `-dos`) ne montrent AUCUNE ouverture : de côté, le
  // passage s'enfonce dans l'écran, et de dos on voit le toit. Le joueur ne
  // devinerait pas qu'on peut y entrer. Elles servent donc de DÉCOR DE MURAILLE
  // — on les pose à côté de la porte pour habiller la muraille, pas pour la
  // traverser. En élévation stricte, toutes les façades regardent la caméra :
  // la vue de face convient donc à n'importe quel bord de carte.
  //
  // La porte n'a pas besoin d'être dans la muraille du bord : c'est un corps de
  // garde qui se pose où l'on veut, et c'est la tuile `P` du plan, sous son
  // arche, qui fait passer dans l'autre quartier.
  "porte-grand-rue":            { fichier: "images/batiments/porte-grand-rue.png" },
  "porte-grand-rue-flanc-g":    { fichier: "images/batiments/porte-grand-rue-flanc-g.png" },
  "porte-grand-rue-flanc-d":    { fichier: "images/batiments/porte-grand-rue-flanc-d.png" },
  "porte-grand-rue-dos":        { fichier: "images/batiments/porte-grand-rue-dos.png" },
  "porte-forges":               { fichier: "images/batiments/porte-forges.png" },
  "porte-forges-flanc-g":       { fichier: "images/batiments/porte-forges-flanc-g.png" },
  "porte-forges-flanc-d":       { fichier: "images/batiments/porte-forges-flanc-d.png" },
  "porte-forges-dos":           { fichier: "images/batiments/porte-forges-dos.png" },
  "porte-haute-ville":          { fichier: "images/batiments/porte-haute-ville.png" },
  "porte-haute-ville-flanc-g":  { fichier: "images/batiments/porte-haute-ville-flanc-g.png" },
  "porte-haute-ville-flanc-d":  { fichier: "images/batiments/porte-haute-ville-flanc-d.png" },
  "porte-haute-ville-dos":      { fichier: "images/batiments/porte-haute-ville-dos.png" },
  "porte-bas-fonds":            { fichier: "images/batiments/porte-bas-fonds.png" },
  "porte-bas-fonds-flanc-g":    { fichier: "images/batiments/porte-bas-fonds-flanc-g.png" },
  "porte-bas-fonds-flanc-d":    { fichier: "images/batiments/porte-bas-fonds-flanc-d.png" },
  "porte-bas-fonds-dos":        { fichier: "images/batiments/porte-bas-fonds-dos.png" },

  // --- Garde ---------------------------------------------------------------
  // LA MÊME TOUR, DESSINÉE SOUS QUATRE ANGLES. On choisit celui qui correspond
  // à l'endroit : contre le bord nord de la carte on voit sa FACE, contre le
  // bord sud son DOS, et sur un côté son profil. `-gauche` / `-droite` disent
  // de quel côté se trouve l'appentis (l'auvent, le râtelier, le brasero).
  // Ce ne sont pas des variantes à tirer au hasard : c'est une rotation.
  // Les quatre sont calés à la MÊME HAUTEUR en jeu (13,34 cases), pas à la même
  // largeur — une tour, l'œil la mesure en hauteur d'abord, et les quatre
  // dessins n'ont pas tout à fait la même largeur de tour.
  "poste-garde":         { fichier: "images/batiments/poste-garde.png" },
  "poste-garde-dos":     { fichier: "images/batiments/poste-garde-dos.png" },
  "poste-garde-gauche":  { fichier: "images/batiments/poste-garde-gauche.png" },
  "poste-garde-droite":  { fichier: "images/batiments/poste-garde-droite.png" },

  // --- Monuments -----------------------------------------------------------
  // LA STATUE DU ROI-FORGERON, plantée au carrefour devant la porte royale.
  // Ce n'est pas un bâtiment : on ne rentre pas dedans, on en fait le tour.
  // Son empreinte ne bloque donc QUE SON SOCLE (huit rangées) ; les cinq du
  // haut — le buste et les marteaux levés — se traversent, et l'on passe
  // DERRIÈRE le monument en disparaissant à moitié. C'est ce qui lui donne son
  // volume : une statue qu'on ne peut que contourner reste un mur peint.
  "statue-roi":       { fichier: "images/batiments/statue-roi.png" },

  // --- Métiers -------------------------------------------------------------
  "forge":            { fichier: "images/batiments/forge.png" },
  // LA FORGE À COUR (redessinée le 17/12 : plus grande, et une vraie cour où
  // circuler). TROIS COUCHES, comme l'hôtel des ventes :
  //   le fond — la maison, la coulée de lave, les râteliers, le dallage ;
  //   l'ENCLUME au milieu, derrière laquelle le forgeron se tient ;
  //   le MUR DE CLÔTURE, qui passe devant tout le monde.
  // ⚠ `lave: true` fait COULER la lave (cf. `FLUIDES` dans world/batiments.js).
  // Elle est peinte dans le dessin ; ce qui bouge, c'est la lumière qui court
  // dessus, de la cascade jusqu'au four. Une coulée immobile se remarque
  // autant qu'une fontaine figée.
  "forge-cour": {
    fichier: "images/batiments/forge-cour.png",
    lave: true,
    couches: [
      { fichier: "images/batiments/forge-cour-enclume.png", base: 345 },
      { fichier: "images/batiments/forge-cour-devant.png" },
    ],
  },

  // --- Portes monumentales (elles se collent contre un bord de carte) -------
  "porte-arene":      { fichier: "images/batiments/porte-arene.png", devant: true },
  "porte-royale":     { fichier: "images/batiments/porte-royale.png" },

  // --- MURAILLE : un jeu de construction -----------------------------------
  // Dix pièces qui se mettent bout à bout pour ceinturer un quartier. Ce ne
  // sont pas dix bâtiments, c'est UN bâtiment en kit — d'où les deux vues :
  //
  //   `-h…`  le mur qui court d'EST en OUEST : on voit sa FACE (sa hauteur,
  //          ses contreforts, ses créneaux de profil) ;
  //   `-v…`  le mur qui court du NORD au SUD : on voit son DESSUS (le chemin
  //          de ronde entre ses deux parapets).
  //
  // Même convention que les portes de quartier : la caméra ne tourne jamais,
  // c'est le dessin qui change selon le sens du mur.
  //
  // COMMENT ON LES POSE. Les deux « pans courants » (`muraille-h`,
  // `muraille-v`) sont faits pour être RÉPÉTÉS : ils tombent pile sur un
  // nombre entier de cases dans leur sens (15 cases de long, 14 cases de
  // haut). Les bouts (`-tour-g/-d/-h/-b`) ferment une muraille qui s'arrête,
  // les angles (`-angle-no/-ne/-so/-se`) la font tourner. Les pièces se
  // CHEVAUCHENT d'une dizaine de pixels au raccord : les dessins s'amincissent
  // sur leurs deux derniers pixels, les coller bord à bord laisserait un fil
  // de jour.
  //
  // ⚠ Elles ne bloquent rien toutes seules : comme tout bâtiment, c'est
  // l'empreinte `B` du plan de la zone qui ferme le passage. Un mur qu'on
  // traverse, c'est une empreinte oubliée.
  //
  // Montées par `outils/importer_muraille.py` (qui garantit les raccords).
  // LA FONTAINE. `eau: true` fait courir la lumière sur son eau (cf.
  // `dessinerEau` dans jeu/world/batiments.js) : les jets tombent, le bassin
  // ondule. Rien n'est repeint — l'eau est dans le dessin, c'est la lumière
  // par-dessus qui bouge. Le drapeau est NÉCESSAIRE : sans lui on irait
  // chercher du turquoise dans tous les dessins du jeu, et une enseigne bleue
  // se mettrait à onduler.
  // `enLAir: 44` : les 44 premiers pixels du dessin sont la COLONNE CENTRALE,
  // qui se dresse au milieu du bassin — elle recouvre du sol situé bien plus au
  // nord. Sans ce réglage on butait sur un mur invisible en passant derrière la
  // fontaine. 44 px, c'est la ligne où la silhouette s'élargit d'un coup : le
  // bord arrière du bassin (mesuré, cf. outils/calculer_collisions.py).
  "fontaine":           { fichier: "images/batiments/fontaine.png", eau: true, enLAir: 44 },

  // LES MURETS DE RUE — de quoi meubler une rue là où une vraie muraille
  // serait hors de propos : fermer un fond de cour, border un escalier,
  // séparer deux étals. Trois vus de FACE (`-h-`, un mur qui court d'est en
  // ouest) et trois vus de DESSUS (`-v-`, qui court du nord au sud), comme les
  // portes de quartier et la muraille.
  //
  // ⚠ UNE SEULE ÉCHELLE POUR LES SIX, relevée sur la planche entière
  // (`outils/importer_murets.py`) : un bloc du dessin = une case du jeu. Deux
  // murets voisins dont les blocs n'auraient pas la même taille se verraient
  // immédiatement, bien plus qu'un muret un peu trop long.
  //
  // Pas de `sansPassage` : un muret est BAS (deux assises, à hauteur de taille
  // du nain). Le calcul des collisions ne lui creuse de toute façon aucune
  // bande — elle n'est creusée qu'à partir de neuf rangées de haut.
  "muret-h-court":      { fichier: "images/batiments/muret-h-court.png" },
  "muret-h-long":       { fichier: "images/batiments/muret-h-long.png" },
  "muret-h-haut":       { fichier: "images/batiments/muret-h-haut.png" },
  "muret-v-court":      { fichier: "images/batiments/muret-v-court.png" },
  "muret-v-long":       { fichier: "images/batiments/muret-v-long.png" },
  "muret-v-moyen":      { fichier: "images/batiments/muret-v-moyen.png" },

  // LA PAROI ROCHEUSE — un mur de décor qu'on ne franchit pas, pour fermer un
  // quartier sans y mettre de la pierre taillée. Découpée dans un enclos entier
  // (`sources/paroi-cadre.webp`) par `outils/importer_paroi.py`.
  //
  // ⚠ CE DESSIN N'EST PAS PÉRIODIQUE, contrairement à la muraille : le rocher
  // est dessiné au hasard, et c'est tant mieux. Les coupes ne tombent donc pas
  // sur une période mais sur une CASSURE FRANCHE — un endroit où les deux
  // bords de la bande sont à leur hauteur médiane. C'est ce qui fait que
  // n'importe quelle pièce en suit n'importe quelle autre sans marche.
  //
  // ⚠ `sansPassage` comme la muraille : on ne marche pas derrière une falaise.
  // ⚠ QUATRE PANS, UN PAR CÔTÉ (19/12/2026). Il n'y en avait qu'un par sens,
  // en croyant les deux bords d'en face identiques. Ils ne le sont pas — et
  // ici ça compte double : le rocher n'est pas périodique, donc répéter le
  // même pan tout autour d'un enclos se voit du premier coup d'œil.
  "paroi-h":            { fichier: "images/batiments/paroi-h.png", sansPassage: true },
  "paroi-h-bas":        { fichier: "images/batiments/paroi-h-bas.png", sansPassage: true },
  "paroi-v":            { fichier: "images/batiments/paroi-v.png", sansPassage: true },
  "paroi-v-droite":     { fichier: "images/batiments/paroi-v-droite.png", sansPassage: true },
  "paroi-angle-no":     { fichier: "images/batiments/paroi-angle-no.png", sansPassage: true },
  "paroi-angle-ne":     { fichier: "images/batiments/paroi-angle-ne.png", sansPassage: true },
  "paroi-angle-so":     { fichier: "images/batiments/paroi-angle-so.png", sansPassage: true },
  "paroi-angle-se":     { fichier: "images/batiments/paroi-angle-se.png", sansPassage: true },

  "muraille-h":         { fichier: "images/batiments/muraille-h.png", sansPassage: true },
  // ⚠ LE PAN DU BAS EST UN AUTRE DESSIN que celui du haut : la bande du bas du
  // cadre est plus épaisse (186 px contre 176 dans la source) et ses blocs ne
  // tombent pas aux mêmes endroits. Mis l'un au-dessus de l'autre pour ceinturer
  // un quartier, un seul pan donnait deux fois le MÊME mur et ne raccordait pas
  // avec les angles du bas.
  "muraille-h-bas":     { fichier: "images/batiments/muraille-h-bas.png", sansPassage: true },
  "muraille-h-tour-g":  { fichier: "images/batiments/muraille-h-tour-g.png", sansPassage: true },
  "muraille-h-tour-d":  { fichier: "images/batiments/muraille-h-tour-d.png", sansPassage: true },
  // Le pan vertical a lui aussi ses deux versions (19/12/2026, signalé par
  // Brioche) : `muraille-v` pour le bord OUEST, `-v-droite` pour le bord EST.
  // Leur parement n'est pas le même, et leur largeur diffère de 2 px — assez
  // pour décaler le mur sous les angles de droite.
  "muraille-v":         { fichier: "images/batiments/muraille-v.png", sansPassage: true },
  "muraille-v-droite":  { fichier: "images/batiments/muraille-v-droite.png", sansPassage: true },
  "muraille-v-tour-h":  { fichier: "images/batiments/muraille-v-tour-h.png", sansPassage: true },
  "muraille-v-tour-b":  { fichier: "images/batiments/muraille-v-tour-b.png", sansPassage: true },
  "muraille-angle-no":  { fichier: "images/batiments/muraille-angle-no.png", sansPassage: true },
  "muraille-angle-ne":  { fichier: "images/batiments/muraille-angle-ne.png", sansPassage: true },
  "muraille-angle-so":  { fichier: "images/batiments/muraille-angle-so.png", sansPassage: true },
  "muraille-angle-se":  { fichier: "images/batiments/muraille-angle-se.png", sansPassage: true },
  // LA PORTE DE LA MURAILLE (17/12/2026), dans la pierre MAUVE du kit — les
  // quatre portes de quartier, elles, sont en pierre grise et ne se fondent
  // pas dedans. Les deux coexistent : les grises sont posées sur les cartes
  // existantes, et ce sont deux ouvrages différents.
  // Quelle vue poser dépend du bord (cf. images/batiments/LISEZMOI.md) :
  // NORD la face · SUD le dos · EST/OUEST un flanc.
  // ⚠ PAS de `sansPassage`, contrairement au reste du kit : une porte n'est
  // pas une courtine. Les quatre portes de quartier n'en ont pas non plus, et
  // c'est leur comportement qu'on veut ici. (En pratique le drapeau serait
  // sans effet à cette taille — la bande praticable n'est creusée qu'à partir
  // de 9 rangées et la porte en fait 6 — mais autant que le catalogue dise ce
  // qu'on veut, pas ce qui se trouve être sans conséquence.)
  "muraille-porte":         { fichier: "images/batiments/muraille-porte.png" },
  "muraille-porte-dos":     { fichier: "images/batiments/muraille-porte-dos.png" },
  "muraille-porte-flanc-g": { fichier: "images/batiments/muraille-porte-flanc-g.png" },
  "muraille-porte-flanc-d": { fichier: "images/batiments/muraille-porte-flanc-d.png" },

  // --- Caisses (17/12/2026, planche de Brioche) -----------------------------
  // De quoi meubler un entrepôt, un quai, un fond de boutique, une ruelle de
  // marchands. Seize morceaux à la MÊME échelle (cf. outils/importer_caisses.py) :
  // une caisse seule fait 40 px, soit la taille d'un nain à la ceinture.
  // Rien de spécial à déclarer — ce sont des décors ordinaires, triés à la
  // profondeur comme le reste, et leur contour sort de calculer_collisions.py.
  "caisse-croix":       { fichier: "images/batiments/caisse-croix.png" },
  "caisse-haute":       { fichier: "images/batiments/caisse-haute.png" },
  "caisse-large":       { fichier: "images/batiments/caisse-large.png" },
  "caisse-etroite":     { fichier: "images/batiments/caisse-etroite.png" },
  "caisse-ouverte":     { fichier: "images/batiments/caisse-ouverte.png" },
  "caisse-couvercle":   { fichier: "images/batiments/caisse-couvercle.png" },
  "coffre-sangles":     { fichier: "images/batiments/coffre-sangles.png" },
  "caisse-defoncee":    { fichier: "images/batiments/caisse-defoncee.png" },
  "caisses-empilees":   { fichier: "images/batiments/caisses-empilees.png" },
  "caisses-pyramide":   { fichier: "images/batiments/caisses-pyramide.png" },
  "caisses-travers":    { fichier: "images/batiments/caisses-travers.png" },
  "caisses-paire":      { fichier: "images/batiments/caisses-paire.png" },
  "caisses-tas":        { fichier: "images/batiments/caisses-tas.png" },
  "caisses-renversees": { fichier: "images/batiments/caisses-renversees.png" },
  "caisses-trio":       { fichier: "images/batiments/caisses-trio.png" },
  "caisses-eparses":    { fichier: "images/batiments/caisses-eparses.png" },

  // LE MONUMENT AU MARTEAU (18/12/2026) — un marteau de guerre planté dans
  // un socle de pierre éclatée. 4,7 × 6 cases : un vrai monument de place,
  // mais volontairement sous `statue-roi` (9 × 12,6), qui doit rester le
  // plus grand de la cité. Essayé à 4, 5, 6 et 7 cases contre lui.
  "statue-marteau-geant": { fichier: "images/batiments/statue-marteau-geant.png" },
  // LA PLACE DE L'ARBRE (18/12/2026) — une cour dallée de 18 cases, ceinte
  // d'un muret, avec l'arbre sacré au centre dans son enclos à bougies. Un
  // bâtiment À COUR comme la forge : on entre dedans, on en fait le tour.
  //   le fond    le dallage, les murets nord et latéraux, les liserés d'or ;
  //   l'ARBRE    trié au bas de son enclos — on passe derrière par le nord ;
  //   le DEVANT  le muret sud, qu'on longe par l'intérieur.
  // Échelle : 18 cases, choisie pour que ses dalles fassent 36 px, soit la
  // taille de celles du reste du jeu (32 px). À 14 cases l'allée ne laissait
  // pas passer le nain, à 22 les dalles juraient avec le sol de ville.
  "place-arbre": {
    fichier: "images/batiments/place-arbre.png",
    couches: [
      { fichier: "images/batiments/place-arbre-arbre.png", base: 413 },
      { fichier: "images/batiments/place-arbre-devant.png" },
    ],
  },

  // --- Coffres (18/12/2026) ---
  // Six matières, de la caisse ferrée au coffre d'or : de quoi marquer une
  // réserve, un trésor de guilde, un fond de boutique. Chacune en TROIS
  // vues — face, profil, dos.
  // ⚠ La planche en donne quatre, mais ses colonnes 2 et 4 sont le MÊME
  // profil au pixel près : l'importeur détoure les quatre pour ne pas
  // perdre le compte et n'en écrit que trois.
  // Échelle : 42 px, la hauteur d'une caisse.
  //
  // le bois sombre, ferrures de fer
  "coffre-bois":          { fichier: "images/batiments/coffre-bois.png" },
  "coffre-bois-profil":   { fichier: "images/batiments/coffre-bois-profil.png" },
  "coffre-bois-dos":      { fichier: "images/batiments/coffre-bois-dos.png" },
  // l'acajou à ferrures dorées
  "coffre-acajou":        { fichier: "images/batiments/coffre-acajou.png" },
  "coffre-acajou-profil": { fichier: "images/batiments/coffre-acajou-profil.png" },
  "coffre-acajou-dos":    { fichier: "images/batiments/coffre-acajou-dos.png" },
  // la pierre gravée d'entrelacs
  "coffre-pierre":        { fichier: "images/batiments/coffre-pierre.png" },
  "coffre-pierre-profil": { fichier: "images/batiments/coffre-pierre-profil.png" },
  "coffre-pierre-dos":    { fichier: "images/batiments/coffre-pierre-dos.png" },
  // le fer clouté
  "coffre-fer":           { fichier: "images/batiments/coffre-fer.png" },
  "coffre-fer-profil":    { fichier: "images/batiments/coffre-fer-profil.png" },
  "coffre-fer-dos":       { fichier: "images/batiments/coffre-fer-dos.png" },
  // le rouge et l'or, à nœuds
  "coffre-royal":         { fichier: "images/batiments/coffre-royal.png" },
  "coffre-royal-profil":  { fichier: "images/batiments/coffre-royal-profil.png" },
  "coffre-royal-dos":     { fichier: "images/batiments/coffre-royal-dos.png" },
  // l'or massif, marteaux croisés et rubis
  "coffre-or":            { fichier: "images/batiments/coffre-or.png" },
  "coffre-or-profil":     { fichier: "images/batiments/coffre-or-profil.png" },
  "coffre-or-dos":        { fichier: "images/batiments/coffre-or-dos.png" },

  // --- Caserne (18/12/2026) ---
  // La cour d'armes : râteliers, présentoir de boucliers, table d'armure,
  // carquois, mannequins d'entraînement, cibles, billot. Même trait et même
  // échelle que la déco de ville.
  "ratelier-epees":        { fichier: "images/batiments/ratelier-epees.png" },
  "ratelier-marteaux":     { fichier: "images/batiments/ratelier-marteaux.png" },
  "ratelier-haches":       { fichier: "images/batiments/ratelier-haches.png" },
  "ratelier-hallebardes":  { fichier: "images/batiments/ratelier-hallebardes.png" },
  "presentoir-boucliers":  { fichier: "images/batiments/presentoir-boucliers.png" },
  "table-armure":          { fichier: "images/batiments/table-armure.png" },
  "ratelier-arcs":         { fichier: "images/batiments/ratelier-arcs.png" },
  "carquois-bas":          { fichier: "images/batiments/carquois-bas.png" },
  "carquois-haut":         { fichier: "images/batiments/carquois-haut.png" },
  "mannequin-paille":      { fichier: "images/batiments/mannequin-paille.png" },
  "mannequin-bois":        { fichier: "images/batiments/mannequin-bois.png" },
  "cible-ronde":           { fichier: "images/batiments/cible-ronde.png" },
  "cible-longue":          { fichier: "images/batiments/cible-longue.png" },
  "ratelier-entrainement": { fichier: "images/batiments/ratelier-entrainement.png" },
  "enclume-marteau":       { fichier: "images/batiments/enclume-marteau.png" },
  "panneau-armes":         { fichier: "images/batiments/panneau-armes.png" },
  "billot":                { fichier: "images/batiments/billot.png" },

  // --- Caserne, de trois quarts ---
  // Huit de ces objets ont deux vues de biais. `-g` et `-d` : la pièce de
  // GAUCHE et celle de DROITE sur la planche.
  "ratelier-epees-g":       { fichier: "images/batiments/ratelier-epees-g.png" },
  "ratelier-epees-d":       { fichier: "images/batiments/ratelier-epees-d.png" },
  "ratelier-haches-g":      { fichier: "images/batiments/ratelier-haches-g.png" },
  "ratelier-haches-d":      { fichier: "images/batiments/ratelier-haches-d.png" },
  "presentoir-boucliers-g": { fichier: "images/batiments/presentoir-boucliers-g.png" },
  "presentoir-boucliers-d": { fichier: "images/batiments/presentoir-boucliers-d.png" },
  "ratelier-arcs-g":        { fichier: "images/batiments/ratelier-arcs-g.png" },
  "ratelier-arcs-d":        { fichier: "images/batiments/ratelier-arcs-d.png" },
  "mannequin-paille-g":     { fichier: "images/batiments/mannequin-paille-g.png" },
  "mannequin-paille-d":     { fichier: "images/batiments/mannequin-paille-d.png" },
  "mannequin-bois-g":       { fichier: "images/batiments/mannequin-bois-g.png" },
  "mannequin-bois-d":       { fichier: "images/batiments/mannequin-bois-d.png" },
  "cible-ronde-g":          { fichier: "images/batiments/cible-ronde-g.png" },
  "cible-ronde-d":          { fichier: "images/batiments/cible-ronde-d.png" },
  "cible-longue-g":         { fichier: "images/batiments/cible-longue-g.png" },
  "cible-longue-d":         { fichier: "images/batiments/cible-longue-d.png" },

  // --- Dévotion (18/12/2026) ---
  // De quoi meubler un temple, une chapelle, un coin de place : croix,
  // bannières, statues de nains en prière, autels, fonts, reliquaire.
  // Ce sont de PETITES statues (64 px, l'épaule du nain) — rien à voir
  // avec `statue-roi`, qui fait 12,6 cases à lui seul.
  "croix-pierre":       { fichier: "images/batiments/croix-pierre.png" },
  "croix-bois":         { fichier: "images/batiments/croix-bois.png" },
  "banniere-hampe":     { fichier: "images/batiments/banniere-hampe.png" },
  "bannieres-double":   { fichier: "images/batiments/bannieres-double.png" },
  "statue-marteau":     { fichier: "images/batiments/statue-marteau.png" },
  "statue-bouclier":    { fichier: "images/batiments/statue-bouclier.png" },
  "statue-moine-assis": { fichier: "images/batiments/statue-moine-assis.png" },
  "statue-moine":       { fichier: "images/batiments/statue-moine.png" },
  "autel-bougies":      { fichier: "images/batiments/autel-bougies.png" },
  "autel-livre":        { fichier: "images/batiments/autel-livre.png" },
  "niche-coupe":        { fichier: "images/batiments/niche-coupe.png" },
  "reliquaire":         { fichier: "images/batiments/reliquaire.png" },
  "banniere-murale":    { fichier: "images/batiments/banniere-murale.png" },
  "niche-bougies":      { fichier: "images/batiments/niche-bougies.png" },
  "fonts":              { fichier: "images/batiments/fonts.png" },
  "encensoir":          { fichier: "images/batiments/encensoir.png" },

  // --- Dévotion, de trois quarts ---
  // Huit de ces objets ont aussi deux vues de biais. `-g` et `-d` sont la
  // pièce de GAUCHE et celle de DROITE sur la planche : à l'usage on prend
  // celle qui tombe bien.
  "croix-pierre-g":       { fichier: "images/batiments/croix-pierre-g.png" },
  "croix-pierre-d":       { fichier: "images/batiments/croix-pierre-d.png" },
  "banniere-hampe-g":     { fichier: "images/batiments/banniere-hampe-g.png" },
  "banniere-hampe-d":     { fichier: "images/batiments/banniere-hampe-d.png" },
  "statue-marteau-g":     { fichier: "images/batiments/statue-marteau-g.png" },
  "statue-marteau-d":     { fichier: "images/batiments/statue-marteau-d.png" },
  "statue-moine-g":       { fichier: "images/batiments/statue-moine-g.png" },
  "statue-moine-d":       { fichier: "images/batiments/statue-moine-d.png" },
  "statue-moine-assis-g": { fichier: "images/batiments/statue-moine-assis-g.png" },
  "statue-moine-assis-d": { fichier: "images/batiments/statue-moine-assis-d.png" },
  "autel-bougies-g":      { fichier: "images/batiments/autel-bougies-g.png" },
  "autel-bougies-d":      { fichier: "images/batiments/autel-bougies-d.png" },
  "niche-coupe-g":        { fichier: "images/batiments/niche-coupe-g.png" },
  "niche-coupe-d":        { fichier: "images/batiments/niche-coupe-d.png" },
  "autel-livre-g":        { fichier: "images/batiments/autel-livre-g.png" },
  "autel-livre-d":        { fichier: "images/batiments/autel-livre-d.png" },

  // --- Déco de ville (18/12/2026) ---
  // Le mobilier d'une rue naine : borne à lanterne, brasero, banc, puits,
  // panneau d'affichage, râteliers d'outils, étal, baquet, champignons.
  "borne-lanterne":    { fichier: "images/batiments/borne-lanterne.png" },
  "brasero":           { fichier: "images/batiments/brasero.png" },
  "banc":              { fichier: "images/batiments/banc.png" },
  "puits":             { fichier: "images/batiments/puits.png" },
  "panneau-affichage": { fichier: "images/batiments/panneau-affichage.png" },
  "ratelier-pioches":  { fichier: "images/batiments/ratelier-pioches.png" },
  "ratelier-cordes":   { fichier: "images/batiments/ratelier-cordes.png" },
  "sacs-grain":        { fichier: "images/batiments/sacs-grain.png" },
  "wagonnet-minerai":  { fichier: "images/batiments/wagonnet-minerai.png" },
  "tas-buches":        { fichier: "images/batiments/tas-buches.png" },
  "pierre-outils":     { fichier: "images/batiments/pierre-outils.png" },
  "etal-marche":       { fichier: "images/batiments/etal-marche.png" },
  "autel-marteaux":    { fichier: "images/batiments/autel-marteaux.png" },
  "baquet":            { fichier: "images/batiments/baquet.png" },
  "champignons":       { fichier: "images/batiments/champignons.png" },
  "coffre-sac":        { fichier: "images/batiments/coffre-sac.png" },

  // --- Tonneaux (18/12/2026) ------------------------------------------------
  // Une taverne, une cave, un quai de chargement. Un tonneau debout fait 44 px
  // — un peu plus haut qu'une caisse, comme dans la vraie vie.
  "tonneau-petit":      { fichier: "images/batiments/tonneau-petit.png" },
  "tonneau-gros":       { fichier: "images/batiments/tonneau-gros.png" },
  "tonneau-ouvert":     { fichier: "images/batiments/tonneau-ouvert.png" },
  "tonneau-chope":      { fichier: "images/batiments/tonneau-chope.png" },
  "tonneau-ble":        { fichier: "images/batiments/tonneau-ble.png" },
  "tonneau-chevalet":   { fichier: "images/batiments/tonneau-chevalet.png" },
  "tonneau-couche":     { fichier: "images/batiments/tonneau-couche.png" },
  "tonneau-robinet":    { fichier: "images/batiments/tonneau-robinet.png" },
  "tonneau-blason":     { fichier: "images/batiments/tonneau-blason.png" },
  "tonneaux-paire":     { fichier: "images/batiments/tonneaux-paire.png" },
  "tonneaux-pyramide":  { fichier: "images/batiments/tonneaux-pyramide.png" },
  "tonneaux-rack":      { fichier: "images/batiments/tonneaux-rack.png" },
  "tonneaux-tas":       { fichier: "images/batiments/tonneaux-tas.png" },
  "tonneaux-trio":      { fichier: "images/batiments/tonneaux-trio.png" },
  "tonneaux-rangee":    { fichier: "images/batiments/tonneaux-rangee.png" },
  "tonneaux-couche":    { fichier: "images/batiments/tonneaux-couche.png" },

  // --- Pierre et roulage (18/12/2026) ---------------------------------------
  // Un chantier de taille, une carrière, un convoi. Un chariot arrive à
  // l'épaule du nain (60 px) ; les tas de pierre sont à la même échelle —
  // même planche, même chantier.
  "pierres-tas":        { fichier: "images/batiments/pierres-tas.png" },
  "pierres-rochers":    { fichier: "images/batiments/pierres-rochers.png" },
  "bloc-taille":        { fichier: "images/batiments/bloc-taille.png" },
  "blocs-tailles":      { fichier: "images/batiments/blocs-tailles.png" },
  "blocs-pile":         { fichier: "images/batiments/blocs-pile.png" },
  "dalles-palette":     { fichier: "images/batiments/dalles-palette.png" },
  "chariot-vivres":     { fichier: "images/batiments/chariot-vivres.png" },
  "chariot-minerai":    { fichier: "images/batiments/chariot-minerai.png" },
  "chariot-pierre":     { fichier: "images/batiments/chariot-pierre.png" },
  "chariot-fret":       { fichier: "images/batiments/chariot-fret.png" },
  "charrette-bois":     { fichier: "images/batiments/charrette-bois.png" },
  "charrette-vide":     { fichier: "images/batiments/charrette-vide.png" },
};

export function batimentDef(id) {
  return BATIMENTS[id] ?? null;
}

// --- RANGEMENT : les mêmes bâtiments, groupés par FAMILLE -------------------
//
// À quoi ça sert : la palette de l'éditeur de cartes (outils/editeur-carte.html)
// affichait une seule liste de cinquante vignettes, où l'on cherchait son angle
// de muraille à l'œil. Elle affiche maintenant un titre par famille.
//
// On n'a PAS mis la famille sur chaque bâtiment : ça aurait fait cinquante
// lignes de plus dans le catalogue, et le rangement n'est pas une propriété du
// bâtiment — c'est une vue par-dessus. L'ordre ci-dessous est celui des
// sections du fichier, pour qu'on retrouve dans la palette ce qu'on lit ici.
//
// ⚠ Un bâtiment oublié ici n'est PAS perdu : `famillesRangees()` ramasse les
// restes dans « Divers ». Si « Divers » se remplit, c'est qu'on a ajouté un
// bâtiment sans le ranger.
// ───────────────── LES DALLES ORNÉES (16/12/2026, dessins de Brioche) ───────
//
// Des dalles de sol gravées — entrelacs, rosaces, blasons au marteau — qu'on
// pose À L'UNITÉ pour marquer un seuil, le centre d'une place, le sol d'une
// guilde. Elles ne sont PAS des tuiles de sol : un sol se peint au pinceau sur
// de grandes surfaces, une dalle ornée se place une par une, là où elle veut
// dire quelque chose.
//
// ⚠ ELLES SONT PLATES : `coucheDefaut: -2` les met TOUJOURS derrière le héros,
// au lieu de les trier à la profondeur comme un bâtiment. Sans ça, marcher sur
// une dalle ferait passer le dessin par-dessus les pieds du nain, puisque sa
// ligne de base est au bas de sa case.
// ⚠ ET ELLES N'ARRÊTENT PERSONNE : `sansCollision` coupe le contour calculé
// depuis le dessin (cf. outils/calculer_collisions.py), qui prendrait une dalle
// pleine pour un bloc de pierre et murerait la place.
const DALLES_ORNEES = {
  "dalle-01": { fichier: "images/dalles/dalle-01.png", coucheDefaut: -2, sansCollision: true },
  "dalle-02": { fichier: "images/dalles/dalle-02.png", coucheDefaut: -2, sansCollision: true },
  "dalle-03": { fichier: "images/dalles/dalle-03.png", coucheDefaut: -2, sansCollision: true },
  "dalle-04": { fichier: "images/dalles/dalle-04.png", coucheDefaut: -2, sansCollision: true },
  "dalle-05": { fichier: "images/dalles/dalle-05.png", coucheDefaut: -2, sansCollision: true },
  "dalle-06": { fichier: "images/dalles/dalle-06.png", coucheDefaut: -2, sansCollision: true },
  "dalle-07": { fichier: "images/dalles/dalle-07.png", coucheDefaut: -2, sansCollision: true },
  "dalle-08": { fichier: "images/dalles/dalle-08.png", coucheDefaut: -2, sansCollision: true },
  "dalle-09": { fichier: "images/dalles/dalle-09.png", coucheDefaut: -2, sansCollision: true },
  "dalle-10": { fichier: "images/dalles/dalle-10.png", coucheDefaut: -2, sansCollision: true },
  "dalle-11": { fichier: "images/dalles/dalle-11.png", coucheDefaut: -2, sansCollision: true },
  "dalle-12": { fichier: "images/dalles/dalle-12.png", coucheDefaut: -2, sansCollision: true },
  "dalle-13": { fichier: "images/dalles/dalle-13.png", coucheDefaut: -2, sansCollision: true },
  "dalle-14": { fichier: "images/dalles/dalle-14.png", coucheDefaut: -2, sansCollision: true },
  "dalle-15": { fichier: "images/dalles/dalle-15.png", coucheDefaut: -2, sansCollision: true },
  "dalle-16": { fichier: "images/dalles/dalle-16.png", coucheDefaut: -2, sansCollision: true },
};
Object.assign(BATIMENTS, DALLES_ORNEES);

export const FAMILLES = {
  "Commerces":           ["maison-commerce", "echoppe-auvent", "comptoir-tour", "marche-couvert",
                          "drapier", "entrepot", "magasin-general", "guilde", "banque", "hotel-ventes"],
  "À revenus":           ["scierie", "tannerie"],
  "Habiter":             ["maison-terrasse", "maison-longue", "maison-fleurie"],
  "Boire":               ["taverne"],
  "Culte":               ["temple"],
  "Portes de quartier":  ["porte-grand-rue", "porte-grand-rue-flanc-g", "porte-grand-rue-flanc-d",
                          "porte-grand-rue-dos", "porte-forges", "porte-forges-flanc-g",
                          "porte-forges-flanc-d", "porte-forges-dos", "porte-haute-ville",
                          "porte-haute-ville-flanc-g", "porte-haute-ville-flanc-d",
                          "porte-haute-ville-dos", "porte-bas-fonds", "porte-bas-fonds-flanc-g",
                          "porte-bas-fonds-flanc-d", "porte-bas-fonds-dos"],
  "Garde":               ["poste-garde", "poste-garde-dos", "poste-garde-gauche", "poste-garde-droite"],
  "Monuments":           ["statue-roi", "fontaine", "statue-marteau-geant", "place-arbre"],
  "Métiers":             ["forge", "forge-cour"],
  "Portes monumentales": ["porte-arene", "porte-royale"],
  "Dalles ornées":       [...Array.from({ length: 16 },
                           (_, i) => `dalle-${String(i + 1).padStart(2, "0")}`)],
  "Murets de rue":       ["muret-h-court", "muret-h-long", "muret-h-haut",
                          "muret-v-court", "muret-v-long", "muret-v-moyen"],
  "Paroi rocheuse":      ["paroi-h", "paroi-h-bas", "paroi-v", "paroi-v-droite",
                          "paroi-angle-no", "paroi-angle-ne",
                          "paroi-angle-so", "paroi-angle-se"],
  "Muraille":            ["muraille-h", "muraille-h-bas", "muraille-h-tour-g", "muraille-h-tour-d",
                          "muraille-v", "muraille-v-droite",
                          "muraille-v-tour-h", "muraille-v-tour-b",
                          "muraille-angle-no", "muraille-angle-ne",
                          "muraille-angle-so", "muraille-angle-se",
                          "muraille-porte", "muraille-porte-dos",
                          "muraille-porte-flanc-g", "muraille-porte-flanc-d"],
  // Les quatre caisses SEULES d'abord, puis les piles et les tas : on cherche
  // d'abord « une caisse », et seulement ensuite « de quoi remplir un coin ».
  "Caisses":             ["caisse-croix", "caisse-haute", "caisse-large", "caisse-etroite",
                          "caisse-ouverte", "caisse-couvercle", "coffre-sangles",
                          "caisse-defoncee", "caisses-empilees", "caisses-pyramide",
                          "caisses-travers", "caisses-paire", "caisses-tas",
                          "caisses-renversees", "caisses-trio", "caisses-eparses"],
  // Même rangement que les caisses : les tonneaux SEULS d'abord, puis les
  // groupes — on cherche d'abord « un tonneau », ensuite « de quoi remplir ».
  "Tonneaux":            ["tonneau-petit", "tonneau-gros", "tonneau-ouvert",
                          "tonneau-chope", "tonneau-ble", "tonneau-chevalet",
                          "tonneau-couche", "tonneau-robinet", "tonneau-blason",
                          "tonneaux-paire", "tonneaux-pyramide", "tonneaux-rack",
                          "tonneaux-tas", "tonneaux-trio", "tonneaux-rangee",
                          "tonneaux-couche"],
  "Coffres":             ["coffre-bois", "coffre-bois-profil", "coffre-bois-dos", "coffre-acajou", "coffre-acajou-profil", "coffre-acajou-dos", "coffre-pierre", "coffre-pierre-profil", "coffre-pierre-dos", "coffre-fer", "coffre-fer-profil", "coffre-fer-dos", "coffre-royal", "coffre-royal-profil", "coffre-royal-dos", "coffre-or", "coffre-or-profil", "coffre-or-dos"],
  "Caserne":             ["ratelier-epees", "ratelier-marteaux", "ratelier-haches", "ratelier-hallebardes", "presentoir-boucliers", "table-armure", "ratelier-arcs", "carquois-bas", "carquois-haut", "mannequin-paille", "mannequin-bois", "cible-ronde", "cible-longue", "ratelier-entrainement", "enclume-marteau", "panneau-armes", "billot"],
  "Caserne de biais":    ["ratelier-epees-g", "ratelier-epees-d", "ratelier-haches-g", "ratelier-haches-d", "presentoir-boucliers-g", "presentoir-boucliers-d", "ratelier-arcs-g", "ratelier-arcs-d", "mannequin-paille-g", "mannequin-paille-d", "mannequin-bois-g", "mannequin-bois-d", "cible-ronde-g", "cible-ronde-d", "cible-longue-g", "cible-longue-d"],
  "Dévotion":            ["croix-pierre", "croix-bois", "banniere-hampe", "bannieres-double", "statue-marteau", "statue-bouclier", "statue-moine-assis", "statue-moine", "autel-bougies", "autel-livre", "niche-coupe", "reliquaire", "banniere-murale", "niche-bougies", "fonts", "encensoir"],
  // Les vues de biais à part : on choisit d'abord un objet, ensuite son angle.
  "Dévotion de biais":   ["croix-pierre-g", "croix-pierre-d", "banniere-hampe-g", "banniere-hampe-d", "statue-marteau-g", "statue-marteau-d", "statue-moine-g", "statue-moine-d", "statue-moine-assis-g", "statue-moine-assis-d", "autel-bougies-g", "autel-bougies-d", "niche-coupe-g", "niche-coupe-d", "autel-livre-g", "autel-livre-d"],
  "Déco de ville":       ["borne-lanterne", "brasero", "banc", "puits", "panneau-affichage", "ratelier-pioches", "ratelier-cordes", "sacs-grain", "wagonnet-minerai", "tas-buches", "pierre-outils", "etal-marche", "autel-marteaux", "baquet", "champignons", "coffre-sac"],
  "Pierre et roulage":   ["pierres-tas", "pierres-rochers", "bloc-taille",
                          "blocs-tailles", "blocs-pile", "dalles-palette",
                          "chariot-vivres", "chariot-minerai", "chariot-pierre",
                          "chariot-fret", "charrette-bois", "charrette-vide"],
};

/** Les familles à afficher : celles ci-dessus, purgées des bâtiments
 *  disparus, plus un « Divers » qui ramasse ceux qu'on a oublié de ranger. */
export function famillesRangees() {
  const vu = new Set();
  const sortie = [];
  for (const [nom, ids] of Object.entries(FAMILLES)) {
    const vivants = ids.filter((id) => BATIMENTS[id]);
    for (const id of vivants) vu.add(id);
    if (vivants.length) sortie.push([nom, vivants]);
  }
  const restes = Object.keys(BATIMENTS).filter((id) => !vu.has(id));
  if (restes.length) sortie.push(["Divers", restes]);
  return sortie;
}
