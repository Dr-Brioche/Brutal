// EFFETS DESSINÉS SUR LA CARTE (par opposition à jeu/ui/effets.js, qui pose des
// voiles HTML par-dessus tout l'écran).
//
// Ceux-ci vivent dans le MONDE : ils suivent la caméra, passent derrière les
// fenêtres d'interface, et s'arrêtent quand le jeu est en pause. Deux choses
// pour l'instant, toutes deux au service du soin du moine :
//   · une AURE de lumière qui enfle autour d'un personnage, avec ses étincelles ;
//   · un TEXTE FLOTTANT qui monte et s'efface.
//
// Tout est rangé dans une seule liste : on avance l'horloge avec majEffetsCarte()
// une fois par image, on dessine avec dessinerEffetsCarte() au bon moment dans
// l'empilement. Rien d'autre à brancher.

import { police } from "../core/texte.js";

let effets = [];

const DUREE_AURE = 1.15;      // secondes
const DUREE_TEXTE = 1.35;
const MONTEE_TEXTE = 26;      // de combien le texte monte, en pixels du monde

// Une aure de soin centrée sur (cx, cy), en pixels du MONDE.
export function lancerAureSoin(cx, cy, couleur = "120, 240, 150") {
  effets.push({ type: "aure", cx, cy, couleur, t: 0, duree: DUREE_AURE,
                // Étincelles tirées une fois pour toutes : elles doivent monter
                // en ligne droite, pas clignoter au hasard à chaque image.
                grains: Array.from({ length: 14 }, () => ({
                  a: Math.random() * Math.PI * 2,
                  r: 6 + Math.random() * 16,
                  v: 18 + Math.random() * 26,
                  d: 0.1 + Math.random() * 0.45,
                })) });
}

// Un texte qui monte au-dessus de (cx, cy) et s'efface.
export function lancerTexteFlottant(cx, cy, texte, couleur = "#8ef29a") {
  effets.push({ type: "texte", cx, cy, texte, couleur, t: 0, duree: DUREE_TEXTE });
}

export function majEffetsCarte(dt) {
  if (!effets.length) return;
  for (const e of effets) e.t += dt;
  effets = effets.filter((e) => e.t < e.duree);
}

export function effetsCarteEnCours() {
  return effets.length > 0;
}

export function viderEffetsCarte() {
  effets = [];
}

export function dessinerEffetsCarte(ctx) {
  if (!effets.length) return;
  ctx.save();
  for (const e of effets) {
    const k = e.t / e.duree;                       // 0 → 1
    if (e.type === "aure") dessinerAure(ctx, e, k);
    else dessinerTexte(ctx, e, k);
  }
  ctx.restore();
}

function dessinerAure(ctx, e, k) {
  // Enfle vite, s'éteint lentement : une lumière qui « prend » puis retombe.
  const enfle = Math.min(1, k / 0.35);
  const reste = 1 - Math.max(0, (k - 0.35) / 0.65);
  const r = 14 + enfle * 30;
  const g = ctx.createRadialGradient(e.cx, e.cy, 0, e.cx, e.cy, r);
  g.addColorStop(0, `rgba(${e.couleur}, ${(0.46 * reste).toFixed(3)})`);
  g.addColorStop(0.55, `rgba(${e.couleur}, ${(0.20 * reste).toFixed(3)})`);
  g.addColorStop(1, `rgba(${e.couleur}, 0)`);
  ctx.globalCompositeOperation = "lighter";        // la lumière S'AJOUTE au décor
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(e.cx, e.cy, r, 0, Math.PI * 2);
  ctx.fill();
  // Étincelles : elles montent en tournant un peu, et s'effacent à la fin.
  for (const p of e.grains) {
    const kp = Math.max(0, (k - p.d) / (1 - p.d));
    if (kp <= 0) continue;
    const x = e.cx + Math.cos(p.a + kp * 0.8) * p.r;
    const y = e.cy - kp * p.v;
    ctx.fillStyle = `rgba(${e.couleur}, ${(0.85 * (1 - kp)).toFixed(3)})`;
    ctx.fillRect(Math.round(x), Math.round(y), 2, 2);
  }
  ctx.globalCompositeOperation = "source-over";
}

function dessinerTexte(ctx, e, k) {
  // Monte en ralentissant, puis s'efface sur le dernier tiers.
  const y = e.cy - MONTEE_TEXTE * (1 - (1 - k) * (1 - k));
  const alpha = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
  ctx.globalAlpha = alpha;
  ctx.font = police(11);
  ctx.textAlign = "center";
  ctx.textBaseline = "bottom";
  // Liseré sombre : le texte doit rester lisible sur un sol clair comme sur un
  // sol foncé, sans fond opaque qui ferait tache sur la carte.
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(8, 10, 8, 0.85)";
  ctx.strokeText(e.texte, e.cx, y);
  ctx.fillStyle = e.couleur;
  ctx.fillText(e.texte, e.cx, y);
  ctx.globalAlpha = 1;
}
