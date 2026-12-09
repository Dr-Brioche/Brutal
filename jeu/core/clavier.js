// Le clavier : on retient à chaque instant quelles touches sont enfoncées,
// et DANS QUEL ORDRE les touches de direction l'ont été.
//
// Astuce importante : e.code désigne la POSITION PHYSIQUE de la touche
// (nommée d'après un clavier qwerty). Donc "KeyW" = la touche Z d'un
// clavier français. Résultat : ZQSD (azerty), WASD (qwerty) et les
// flèches fonctionnent tous, sans réglage.
//
// POURQUOI L'ORDRE : le jeu est en 4 DIRECTIONS, pas 8 (décision de Brioche —
// les personnages n'ont pas de dessin en oblique et n'en auront pas). Quand on
// tient deux directions à la fois, il faut donc en choisir UNE. La bonne règle
// est « la dernière enfoncée gagne » : on court vers la droite, on appuie sur
// haut, on part vers le haut — et on repart à droite en relâchant haut, puisque
// droite est toujours tenue. Trancher par un axe fixe (« l'horizontale gagne
// toujours ») donnerait un héros qui refuse de monter tant qu'on n'a pas lâché
// la touche de côté.

const enfoncees = new Set();

// À quel AXE appartient chaque touche de direction.
const AXE = {
  ArrowLeft: "x", KeyA: "x", ArrowRight: "x", KeyD: "x",
  ArrowUp: "y", KeyW: "y", ArrowDown: "y", KeyS: "y",
};

const ordre = [];   // touches de direction encore tenues, de la plus ancienne à la plus récente

window.addEventListener("keydown", (e) => {
  if (enfoncees.has(e.code)) return;   // auto-répétition du clavier : ne pas réempiler
  enfoncees.add(e.code);
  if (AXE[e.code]) ordre.push(e.code);
});

window.addEventListener("keyup", (e) => {
  enfoncees.delete(e.code);
  const i = ordre.indexOf(e.code);
  if (i >= 0) ordre.splice(i, 1);
});

export const clavier = {
  gauche: () => enfoncees.has("ArrowLeft") || enfoncees.has("KeyA"),
  droite: () => enfoncees.has("ArrowRight") || enfoncees.has("KeyD"),
  haut: () => enfoncees.has("ArrowUp") || enfoncees.has("KeyW"),
  bas: () => enfoncees.has("ArrowDown") || enfoncees.has("KeyS"),
  // L'axe de la DERNIÈRE touche de direction encore tenue : "x", "y" ou null.
  axe: () => {
    for (let i = ordre.length - 1; i >= 0; i--) {
      if (AXE[ordre[i]]) return AXE[ordre[i]];
    }
    return null;
  },
};
