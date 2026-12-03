// LUEURS : des halos de lumière peints sur le canvas du monde.
//
// Une lueur, c'est de la LUMIÈRE, pas de la peinture : elle s'AJOUTE au décor
// (`globalCompositeOperation = "lighter"`) au lieu de le recouvrir. C'est ce qui
// fait qu'un minerai brille au fond d'une mine sombre sans « tacher » la roche.
//
// Deux services ici :
//   · couleurLueur(hex) — transforme la couleur d'un minerai en couleur de
//     LUMIÈRE utilisable. Une PIERRE et sa LUEUR ne sont pas la même couleur :
//     on garde la TEINTE du minerai, mais on lui impose d'être claire et
//     franchement colorée. Deux défauts réels, vus à l'écran, que ça corrige :
//       · l'onyx (#1a1a22) ajouté à du noir reste noir — il ne brillait pas ;
//       · le titane, le mithril, l'argent (des gris à peine teintés) donnaient
//         un halo GRIS, qu'on prend pour une saleté de brouillard, pas pour une
//         lumière. Un minerai doit se reconnaître à la couleur de sa lueur.
//   · dessinerLueur(...) — le halo lui-même, avec son cœur plus dense.
//   · dessinerEclat(...) — un petit scintillement blanc en étoile à 4 branches,
//     celui qui « pop » sur une facette de gemme et s'éteint aussitôt.
//
// Et une petite horloge partagée (avancerLueurs/pulsation) pour que tout ce qui
// brille dans le jeu respire à la MÊME cadence : deux lueurs côte à côte qui
// battent chacune dans son coin, ça fait du scintillement, pas de la lumière.

const CLARTE_MINI = 0.62;    // une lumière plus sombre que ça n'éclaire rien (0..1)
const CLARTE_MAXI = 0.78;     // … et plus claire que ça, elle part en blanc sans teinte
const SATUR_MINI = 0.50;      // en-dessous, le halo paraît gris : on force de la couleur

let horloge = 0;

// À appeler une fois par image, avec le dt du jeu (donc figée en pause).
export function avancerLueurs(dt) {
  horloge += dt;
}

// Battement lent commun à toutes les lueurs : 1 = plein, 0 = creux.
// `periode` en secondes, `decalage` pour désynchroniser deux familles de lueurs.
export function pulsation(periode, decalage = 0) {
  return 0.5 + 0.5 * Math.sin(((horloge / periode) + decalage) * Math.PI * 2);
}

// L'horloge brute, en secondes. Sert à ce qui a besoin de savoir OÙ on en est
// dans un cycle (un éclat qui change de place à chaque fois), pas seulement de
// la valeur d'une oscillation.
export function tempsLueurs() {
  return horloge;
}

// Couleur de minerai (« #e8c54f ») → couleur de LUMIÈRE (« 232, 197, 79 »),
// prête à coller dans un rgba(). Le résultat est mis en cache : c'est appelé
// pour chaque veine visible, à chaque image.
const cache = new Map();

export function couleurLueur(hex) {
  const vu = cache.get(hex);
  if (vu) return vu;
  const [r0, g0, b0] = versRgb(hex);
  const [h, s, l] = versTsl(r0, g0, b0);
  const [r, g, b] = depuisTsl(h, Math.max(s, SATUR_MINI),
                              Math.min(Math.max(l, CLARTE_MINI), CLARTE_MAXI));
  const sortie = `${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}`;
  cache.set(hex, sortie);
  return sortie;
}

// Un halo centré sur (cx, cy), en pixels du MONDE.
//   rayon  : jusqu'où la lumière porte
//   force  : opacité au centre (0..1)
//   coeur  : petit noyau plus dense au milieu (0 = aucun)
export function dessinerLueur(ctx, cx, cy, rayon, couleur, force, coeur = 0) {
  if (force <= 0 || rayon <= 0) return;
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rayon);
  g.addColorStop(0, `rgba(${couleur}, ${force.toFixed(3)})`);
  g.addColorStop(0.38, `rgba(${couleur}, ${(force * 0.40).toFixed(3)})`);
  g.addColorStop(1, `rgba(${couleur}, 0)`);
  const melange = ctx.globalCompositeOperation;
  ctx.globalCompositeOperation = "lighter";   // la lumière S'AJOUTE au décor
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, rayon, 0, Math.PI * 2);
  ctx.fill();
  if (coeur > 0) {
    // Noyau : ce qui donne l'impression que la pierre brille ELLE-MÊME, et pas
    // seulement qu'une lampe est posée dessus.
    const n = ctx.createRadialGradient(cx, cy, 0, cx, cy, rayon * 0.3);
    n.addColorStop(0, `rgba(255, 255, 245, ${(coeur * 0.55).toFixed(3)})`);
    n.addColorStop(1, `rgba(${couleur}, 0)`);
    ctx.fillStyle = n;
    ctx.beginPath();
    ctx.arc(cx, cy, rayon * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalCompositeOperation = melange;
}

// Un ÉCLAT : l'étoile blanche à 4 branches qui apparaît une fraction de seconde
// sur une facette, puis s'éteint. Dessinée en petits rectangles (pas en traits
// fins) pour rester dans le grain pixel du jeu : un trait anti-crénelé de 1 px
// ferait une bavure grise au milieu des pixels nets.
//   taille : longueur d'une branche, en pixels du monde
//   alpha  : 0 (éteint) → 1 (plein éclat)
export function dessinerEclat(ctx, cx, cy, taille, alpha, couleur = "255, 255, 248") {
  if (alpha <= 0.01 || taille < 0.5) return;
  const x = Math.round(cx), y = Math.round(cy), b = Math.max(1, Math.round(taille));
  const melange = ctx.globalCompositeOperation;
  ctx.globalCompositeOperation = "lighter";
  // Les branches, un peu plus discrètes que le cœur.
  ctx.fillStyle = `rgba(${couleur}, ${(alpha * 0.72).toFixed(3)})`;
  ctx.fillRect(x - b, y, b * 2 + 1, 1);
  ctx.fillRect(x, y - b, 1, b * 2 + 1);
  // Le cœur : c'est lui qu'on voit vraiment « flasher ».
  ctx.fillStyle = `rgba(${couleur}, ${alpha.toFixed(3)})`;
  ctx.fillRect(x, y, 1, 1);
  if (b >= 3) {           // sur un gros éclat, un cœur de 2 px tient mieux
    ctx.fillRect(x - 1, y, 1, 1);
    ctx.fillRect(x, y - 1, 1, 1);
  }
  ctx.globalCompositeOperation = melange;
}

// ---- petites conversions de couleur -----------------------------------------

function versRgb(hex) {
  const h = String(hex).replace("#", "");
  const n = h.length === 3
    ? h.split("").map((c) => c + c).join("")
    : h.padEnd(6, "0").slice(0, 6);
  return [parseInt(n.slice(0, 2), 16), parseInt(n.slice(2, 4), 16), parseInt(n.slice(4, 6), 16)];
}

// Teinte / saturation / clarté (0..1 chacune) d'une couleur RGB (0..255).
function versTsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  const l = (max + min) / 2;
  if (d === 0) return [0, 0, l];
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
  else if (max === g) h = ((b - r) / d + 2) / 6;
  else h = ((r - g) / d + 4) / 6;
  return [h, s, l];
}

function depuisTsl(h, s, l) {
  if (s === 0) return [l * 255, l * 255, l * 255];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [canal(p, q, h + 1 / 3) * 255, canal(p, q, h) * 255, canal(p, q, h - 1 / 3) * 255];
}

function canal(p, q, t) {
  if (t < 0) t += 1;
  if (t > 1) t -= 1;
  if (t < 1 / 6) return p + (q - p) * 6 * t;
  if (t < 1 / 2) return q;
  if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
  return p;
}
