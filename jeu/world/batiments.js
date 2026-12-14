// POSER LES BÂTIMENTS ILLUSTRÉS sur une carte, et les faire passer derrière
// (ou devant) le héros.
//
// ── LE PRINCIPE : LA LIGNE DE BASE ──────────────────────────────────────────
// Dans un jeu vu de dessus, ce qui est plus BAS à l'écran est plus PRÈS, donc
// se dessine par-dessus. Un bâtiment n'a donc qu'un seul chiffre qui compte :
// sa LIGNE DE BASE, le bas de son image, là où les murs touchent le sol. Le
// héros dont les pieds sont plus bas que cette ligne passe devant ; plus haut,
// il passe derrière. C'est le même tri que pour les PNJ (`pieds`), et il est
// déjà en place dans jeu/principal.js — on se contente de lui fournir des
// entrées de plus.
//
// ── LES BÂTIMENTS À DEUX COUCHES ────────────────────────────────────────────
// Une forge avec sa cour, une porte d'arène avec son parvis : il y a un bout
// de SOL JOUABLE à l'intérieur du dessin, et un muret devant. Il faut donc
// deux entrées dans le tri :
//
//   la couche de FOND  → ligne de base = le HAUT de l'image
//                        (tout ce qui marche dans la cour passe devant elle)
//   la couche de DEVANT → ligne de base = le BAS de l'image
//                        (elle recouvre tout ce qui est plus haut qu'elle)
//
// Un héros dans la cour tombe ENTRE les deux : dessiné après le fond, avant le
// muret — le muret lui cache les jambes. Un héros dans la rue, plus bas, est
// dessiné après les deux : il passe devant tout.
//
// Un bâtiment d'un seul tenant n'a qu'une entrée, à sa ligne de base : on ne
// peut pas entrer dedans, il n'y a donc rien à trancher.
//
// ── CE QUI BLOQUE ───────────────────────────────────────────────────────────
// Rien ici. Les collisions sont dessinées dans le PLAN de la zone avec le
// caractère `B` (cf. jeu/data/tuiles.js) : une empreinte solide qui ne dessine
// que le sol, donc entièrement cachée par l'illustration. Le dessin et le
// blocage restent ainsi indépendants — on peut laisser marcher le joueur sous
// un auvent ou derrière un pilier sans retoucher l'image.

import { batimentDef } from "../data/batiments.js";

const TUILE = 32;

// ---- Chargement -------------------------------------------------------------
// Les images sont chargées une fois et gardées. Tant qu'une n'est pas arrivée,
// le bâtiment n'est pas dessiné : on voit le sol, rien ne clignote et rien ne
// casse (son empreinte `B` bloque déjà le passage).
const images = new Map();

function imageDe(chemin) {
  let e = images.get(chemin);
  if (e) return e;
  const img = new Image();
  let fini;
  e = { img, pret: false, promesse: new Promise((r) => { fini = r; }) };
  images.set(chemin, e);
  img.onload = () => { e.pret = true; fini(true); };
  img.onerror = () => { console.error("⛔ bâtiment introuvable :", chemin); fini(false); };
  img.src = chemin;
  return e;
}

// Le chemin de la couche de devant : `forge-cour.png` → `forge-cour-devant.png`.
function cheminDevant(fichier) {
  return fichier.replace(/\.png$/, "-devant.png");
}

// Met en file toutes les images dont une zone a besoin. À appeler au chargement
// de la zone ; renvoie une promesse (utile aux pages de test, qui attendent
// avant de capturer — le jeu, lui, dessine sans attendre).
export function prechargerBatiments(zone) {
  const attentes = [];
  for (const pose of zone?.batiments ?? []) {
    const def = batimentDef(pose.id);
    if (!def) { console.error("⛔ bâtiment inconnu dans le plan :", pose.id); continue; }
    attentes.push(imageDe(def.fichier).promesse);
    if (def.devant) attentes.push(imageDe(cheminDevant(def.fichier)).promesse);
  }
  return Promise.all(attentes);
}

// ---- Pose -------------------------------------------------------------------
// Renvoie les entrées `{ pieds, dessiner }` à verser dans le tri par profondeur
// de jeu/principal.js, exactement comme les PNJ.
//
// Dans le plan, `colonne` / `ligne` d'une pose désignent la case du COIN BAS
// GAUCHE du dessin : son bord gauche épouse le bord gauche de la colonne, et sa
// ligne de base le BAS de la rangée. Un bâtiment se place donc en montrant du
// doigt sa dernière rangée d'empreinte — celle contre laquelle on vient buter.
export function acteursBatiments(ctx, zone) {
  const acteurs = [];
  for (const pose of zone?.batiments ?? []) {
    const def = batimentDef(pose.id);
    if (!def) continue;
    const fond = imageDe(def.fichier);
    if (!fond.pret) continue;
    const x = pose.colonne * TUILE;
    const bas = (pose.ligne + 1) * TUILE;
    const haut = bas - fond.img.naturalHeight;

    if (!def.devant) {
      acteurs.push({ pieds: bas, dessiner: () => ctx.drawImage(fond.img, x, haut) });
      continue;
    }
    // Deux couches : le fond part tout au fond (ligne de base = son haut), la
    // couche de devant garde la vraie ligne de base du bâtiment.
    acteurs.push({ pieds: haut, dessiner: () => ctx.drawImage(fond.img, x, haut) });
    const devant = imageDe(cheminDevant(def.fichier));
    if (devant.pret) {
      acteurs.push({ pieds: bas, dessiner: () => ctx.drawImage(devant.img, x, haut) });
    }
  }
  return acteurs;
}
