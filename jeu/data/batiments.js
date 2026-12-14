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
  "hotel-ventes":     { fichier: "images/batiments/hotel-ventes.png" },

  // --- Culte ---------------------------------------------------------------
  "temple":           { fichier: "images/batiments/temple.png" },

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
