const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
  const err = [];
  p.on('pageerror', e => err.push('PAGEERROR ' + e.message));
  p.on('console', m => { if (m.type()==='error') err.push(m.text()); });
  await p.goto('http://localhost:8900/outils/editeur-carte.html');
  await p.waitForTimeout(1500);

  // ── CAS 1 : une sauvegarde de la TOUTE PREMIÈRE version (une seule carte,
  //    pas de bibliothèque, sol en identifiants, pas de numéro de format)
  await p.evaluate(() => {
    const L = 12, H = 8;
    const sol = Array.from({length:H}, (_,l) => Array.from({length:L}, (_,c) =>
      (l===0||l===H-1||c===0||c===L-1) ? 'taille' : (l===4 ? 'rue' : 'dallage')));
    const bloque = Array.from({length:H}, (_,l) => Array.from({length:L}, (_,c) =>
      (l===0||l===H-1||c===0||c===L-1)));
    const porte = Array.from({length:H}, () => Array(L).fill(null));
    porte[0][6] = 'p';
    localStorage.setItem('brutal-editeur-carte', JSON.stringify({
      L, H, nom: 'Vieille carte', dc: 2, dl: 2, sol, bloque, porte,
      batiments: [{ id: 'maison', colonne: 2, ligne: 6 }],
      cibles: { '6,0': { vers: 'city', col: 3, lig: 4 } },
      unChampInconnu: 'à ne pas perdre',
    }));
  });
  await p.reload(); await p.waitForTimeout(2200);
  const r1 = await p.evaluate(() => {
    const t = JSON.parse(localStorage.getItem('brutal-editeur-carte'));
    const c = t.cartes[t.courante];
    return { format: t.format, nom: c.nom, taille: [c.L, c.H],
             sol0: c.sol[0].join(''), sol4: c.sol[4].join(''),
             bats: c.batiments.length, cibles: JSON.stringify(c.cibles),
             inconnu: c.unChampInconnu,
             // v2 → v3 : les cartes ont gagné leurs HABITANTS. Une carte
             // d'avant n'en a pas — elle doit ressortir avec une liste VIDE,
             // pas avec `undefined` (qui ferait planter la pose au premier
             // clic), et l'export doit contenir le bloc, vide lui aussi.
             pnjs: Array.isArray(c.pnjs) ? c.pnjs.length : 'MANQUE',
             blocPnjs: /\n  pnjs: \[/.test(document.querySelector('#sortie').value),
             plan: document.querySelector('#sortie').value.match(/^    "(.*)",$/gm).length };
  });
  console.log('v1 → aujourd\'hui :', JSON.stringify(r1));

  // ── CAS 2 : une sauvegarde d'un FUTUR format (numéro plus grand) : on ne
  //    doit pas planter, juste prévenir.
  await p.evaluate(() => {
    const t = JSON.parse(localStorage.getItem('brutal-editeur-carte'));
    t.format = 99; t.cartes[t.courante].champDuFutur = 42;
    localStorage.setItem('brutal-editeur-carte', JSON.stringify(t));
  });
  await p.reload(); await p.waitForTimeout(2200);
  const r2 = await p.evaluate(() => {
    const t = JSON.parse(localStorage.getItem('brutal-editeur-carte'));
    return { ouvert: !!document.querySelector('#sortie').value.length,
             futur: t.cartes[t.courante].champDuFutur };
  });
  console.log('format du futur  :', JSON.stringify(r2));

  // ── CAS 3 : une sauvegarde ABÎMÉE
  await p.evaluate(() => localStorage.setItem('brutal-editeur-carte', '{"cartes":{"x":{"nope":1}}'));
  await p.reload(); await p.waitForTimeout(2200);
  const r3 = await p.evaluate(() => ({
    vivant: !!document.querySelector('#sortie').value.length,
    cartes: document.querySelectorAll('#sel-carte option').length }));
  console.log('sauvegarde cassée:', JSON.stringify(r3));
  console.log('erreurs:', err.length ? err.slice(0,3) : 'aucune');
  await b.close();
})();
