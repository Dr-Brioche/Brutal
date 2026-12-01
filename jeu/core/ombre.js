// L'OMBRE PORTÉE des personnages — le détail qui les POSE au sol.
//
// En vue de dessus, un sprite sans ombre FLOTTE : rien ne dit où ses pieds
// touchent le décor. C'est d'autant plus visible depuis que le sol est une vraie
// texture (images/tuiles/) : l'œil cherche le contact et ne le trouve pas.
//
// Une seule fonction, partagée par le héros ET les PNJ : c'est ce qui garantit
// qu'ils sont éclairés pareil. Changer la lumière de tout le jeu = changer les
// trois constantes ci-dessous.

// Noirceur au centre de l'ombre (0 = invisible, 1 = noir).
const OPACITE = 0.55;
// Hauteur de l'ellipse, en proportion de sa largeur. Plus c'est bas, plus la
// lumière paraît venir de haut (soleil au zénith → ombre écrasée sous les pieds).
const APLATISSEMENT = 0.34;
// De combien l'ombre déborde l'empreinte des pieds (en px de monde).
const DEBORD = 3;

// `cx`      : milieu des pieds, en pixels du monde
// `sol`     : la ligne de contact (le bas des pieds)
// `largeur` : l'empreinte des pieds (cf. les constantes dans heros.js / pnj.js)
export function dessinerOmbre(ctx, cx, sol, largeur) {
  const rx = largeur / 2 + DEBORD;
  const ry = rx * APLATISSEMENT;
  // Dégradé : net sous les pieds, fondu sur les bords — une ellipse pleine ferait
  // une tache de peinture, pas une ombre.
  const g = ctx.createRadialGradient(cx, sol, 0, cx, sol, rx);
  g.addColorStop(0, `rgba(0,0,0,${OPACITE})`);
  g.addColorStop(0.62, `rgba(0,0,0,${(OPACITE * 0.70).toFixed(3)})`);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.save();
  ctx.translate(cx, sol);
  ctx.scale(1, ry / rx);          // le dégradé est rond : on l'écrase en ellipse
  ctx.translate(-cx, -sol);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, sol, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
