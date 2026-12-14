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
  "banque":           { fichier: "images/batiments/banque.png" },
  // TROIS COUCHES. L'estrade de vente est jouable : le commissaire se poste
  // DERRIÈRE son pupitre, on vient lui parler DEVANT. Le pupitre doit donc se
  // trier ENTRE les deux — d'où une couche intermédiaire, `base: 335` (en
  // pixels de l'image, comptés depuis son haut). Le garde-corps, lui, passe
  // devant tout le monde (pas de `base` = le bas du dessin).
  // On monte sur l'estrade par l'escalier central.
  "hotel-ventes": {
    fichier: "images/batiments/hotel-ventes.png",
    couches: [
      { fichier: "images/batiments/hotel-ventes-pupitre.png", base: 335 },
      { fichier: "images/batiments/hotel-ventes-devant.png" },
    ],
  },

  // --- Culte ---------------------------------------------------------------
  "temple":           { fichier: "images/batiments/temple.png" },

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

  // --- Métiers -------------------------------------------------------------
  "forge":            { fichier: "images/batiments/forge.png" },
  "forge-cour":       { fichier: "images/batiments/forge-cour.png", devant: true },

  // --- Portes monumentales (elles se collent contre un bord de carte) -------
  "porte-arene":      { fichier: "images/batiments/porte-arene.png", devant: true },
  "porte-royale":     { fichier: "images/batiments/porte-royale.png" },
};

export function batimentDef(id) {
  return BATIMENTS[id] ?? null;
}
