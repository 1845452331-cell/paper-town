// paper-town / pieces.js: THIS WORLD'S palette and its pieces (silhouettes + layered prints), all drawn from code with
// paperkit-2d. Nothing here is taken from the countryside example: every outline and every print is this town's own.
import * as P2 from 'papercraft/lib/paperkit-2d.js';

const PI = Math.PI, D = P2.draw2;
const bt = (r, a, b) => a + r() * (b - a);
const pick = (r, arr) => arr[Math.min(arr.length - 1, Math.floor(r() * arr.length))];
const sh = P2.shade, mx = P2.mix;

// ---- palette: derived from the brief (sunny spring-autumn matte grass, cream flagstones, blue-green stream, white
// picket fence, red polka-dot mushrooms, wooden signpost). Roles, not swatches (references/palettes.md section 1).
export const C = {
  // the printed ground (authored paler and greyer than the cards: the pieces carry the colour)
  ground: '#b9d7a6', washA: '#a6c694', washB: '#cbdcb0', washC: '#b3cf9e', turf: '#9cbd84', turfDark: '#86a870',
  path: '#f0e6ca', stone: '#e7d9b6', stoneB: '#dccba4', stoneGap: '#c3b08a', pathEdge: '#9cb076',
  water: '#62aaa3', waterDeep: '#3f8a88', waterRim: '#eae3c9', foam: '#f5efda',
  ballast: '#d0c6ae', tie: '#8f6240', rail: '#6e5c52', railLit: '#b9aa9a',
  bed: '#c4b391', bedDark: '#a8936e',
  // foliage: muted paper greens, never a video-game green
  leafA: '#6f9450', leafB: '#4f7a4c', leafC: '#8aa85a', leafD: '#5d8a62', pine: '#3f6a4e', pineB: '#4b7a55',
  birch: '#a9b85c', blossom: '#f0b4bc', blossomB: '#f7dcd6', cream: '#f5ecd6',
  autumnA: '#d9903a', autumnB: '#c8622f', autumnC: '#e0b04a', autumnD: '#a83a24',
  trunk: '#8a5a36', trunkB: '#6e4428', birchBark: '#efe6d2',
  // props
  fence: '#f3ecdb', fenceB: '#e2d8c2', shroomCap: '#c8402c', shroomDot: '#f6ecd4', shroomStem: '#efe3ca',
  wood: '#b58048', woodB: '#96643a', woodDark: '#7a4c2c', woodPale: '#cfa066',
  stoneRock: '#b9ad98', stoneRockB: '#9c917e',
  // buildings
  wall: '#f3e8cf', wallB: '#e6d7b6', roof: '#b8452f', roofB: '#8f3a2a', trim: '#2e6e78', trimB: '#245a62',
  window: '#ffcf70', postRed: '#c23a2c', postRedB: '#9c2f24',
  // people and creatures
  ink: '#3b2616', skin: '#f3dcbc', hair: '#6b3f22', coat: '#34597c', coatB: '#2a4868', cap: '#27405c', bag: '#a8683a',
  foxA: '#d9782f', foxB: '#b85a24', foxWhite: '#f6ecd4', foxDark: '#4a2c1c',
  // the hero (a student in a blue jacket and a red scarf: both read against the yellow-green ground)
  hJacket: '#3f74ad', hJacketB: '#335f92', hTrousers: '#2f4a66', hScarf: '#c8402c', hPack: '#d98a3a', hHair: '#5a3420', hShoe: '#4a2c1c',
  // flowers
  flowerA: '#e88a9a', flowerB: '#f6ecd4', flowerC: '#f0a85a', flowerD: '#d9624a', flowerE: '#f2c14a', stem: '#5f8a4a',
  iron: '#4a4038', lamp: '#ffd27a',
};

// ---- shared print helpers ---------------------------------------------------------------------------------------------
/** a soft two-tone sheet with the quiet fibre and a printed shade away from the key */
const sheet = (c, { lo = -0.14, hi = 0.12, ang = 0.7, felt = 0.8, shade = 0.32 } = {}) => (P) => {
  P.gradient(sh(c, hi), sh(c, lo), ang); P.felt(felt);
  if (shade) P.innerShade(sh(c, -0.6), { alpha: shade, blurPx: 10 });
};
/** planks as layers: n bands across the card, each its own cut layer with a pale lip and a darker gap */
const planks = (c, n, { vertical = false, lip = 0.7, depth = 0.75, grain = true } = {}) => (P) => {
  const { box } = P;
  P.gradient(sh(c, 0.1), sh(c, -0.12), 0.5); P.felt(0.9);
  P.layer((g) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = i % 2 ? sh(c, -0.08) : sh(c, 0.06);
      const f0 = i / n, f1 = (i + 1) / n, e = (vertical ? box.w : box.h) * 0.008;
      if (vertical) g.fillRect(box.x0 + box.w * f0 + e, box.y0 - 1, box.w * (f1 - f0) - 2 * e, box.h + 2);
      else g.fillRect(box.x0 - 1, box.y0 + box.h * f0 + e, box.w + 2, box.h * (f1 - f0) - 2 * e);
    }
  }, c, { lip, depth });
  if (grain) P.marks('hatch', { color: sh(c, -0.38), alpha: 0.28, size: 0.05, angle: vertical ? 1.45 : 0.06, density: 0.6 });
  P.innerShade(sh(c, -0.6), { alpha: 0.28, blurPx: 10 });
};
/** a fat almond at (x, y) growing along a */
const leaf = (g, x, y, L, a, wf = 0.32) => P2.fillLeaf(g, x, y, L, a, wf);

// ---- trees: every one a slotted cross (two printed planes at 90 degrees) --------------------------------------------
/** the crown of a broadleaf tree on a fat tapered trunk, as a cut outline */
function crownPts(r, { w, h, lobes = 7, depth = 0.17, trunkW, canopy = 0.74 }) {
  const ry = (h * canopy) / 2, cy = h - ry;
  return P2.roughen(P2.shape.radial(r, { cx: 0, cy, rx: w / 2, ry, lobes, depth, stalk: { w: trunkW, base: 0 } }), r);
}
/** crown sheet -> branch tree -> big fat leaves in two accents -> fruit or blossom -> printed shade */
function paintCrown({ base, leafA, leafB, fruit = null, trunk, trunkW, cy, rx, ry, r, limbs = 6, leaves = 20, fruitN = 6, fruitR = 0.1, bark = null }) {
  return (P) => {
    P.gradient(sh(base, 0.14), sh(base, -0.16), 0.7); P.felt(0.8);
    const tips = [];
    P.layer((g) => {
      g.fillStyle = trunk;
      P2.fillLimb(g, 0, 0, rx * 0.05, cy * 0.5, 0, cy, trunkW, trunkW * 0.55);
      for (let i = 0; i < limbs; i++) {
        const a = PI / 2 + (i - (limbs - 1) / 2) * (2.5 / limbs) + (r() - 0.5) * 0.22;
        const L = Math.min(rx, ry) * bt(r, 0.62, 0.9), y0 = cy * bt(r, 0.7, 0.95);
        const x1 = Math.cos(a) * L, y1 = y0 + Math.sin(a) * L * 0.92;
        P2.fillLimb(g, 0, y0, Math.cos(a) * L * 0.3, y0 + Math.sin(a) * L * 0.6, x1, y1, trunkW * 0.42, trunkW * 0.15);
        tips.push([x1, y1, a]);
      }
    }, trunk, { lip: 0.6, shadow: 0.9, depth: 0.8 });
    if (bark) P.marks('tick', { color: bark, alpha: 0.5, size: 0.05, angle: 0.2, region: { x0: -trunkW * 0.4, x1: trunkW * 0.4, y0: 0, y1: cy * 0.8 } });
    const L = Math.min(rx, ry) * 0.46, list = [];
    for (const [x, y, a] of tips) list.push({ x, y, a: a + (r() - 0.5) * 0.9, L: L * bt(r, 0.85, 1.15) });
    for (let i = 0; i < leaves - tips.length; i++) {
      const t = r() * PI * 2, k = 0.3 + 0.68 * Math.sqrt(r());
      list.push({ x: Math.cos(t) * rx * k * 0.9, y: cy + Math.sin(t) * ry * k * 0.9, a: t + (r() - 0.5) * 1.3, L: L * bt(r, 0.7, 1.1) });
    }
    const nA = Math.round(list.length * 0.62);
    P.layer((g) => { list.slice(0, nA).forEach((q, i) => { g.fillStyle = i % 3 ? leafA : sh(leafA, 0.1); leaf(g, q.x, q.y, q.L, q.a); }); }, leafA, { lip: 0.8, shadow: 0.9 });
    P.layer((g) => { list.slice(nA).forEach((q) => { g.fillStyle = leafB; leaf(g, q.x, q.y, q.L * 0.92, q.a); }); }, leafB, { lip: 0.9, shadow: 1 });
    if (fruit) {
      const fr = [];
      for (let i = 0; i < fruitN; i++) { const t = r() * PI * 2, k = 0.25 + 0.6 * Math.sqrt(r()); fr.push([Math.cos(t) * rx * k, cy + Math.sin(t) * ry * k, fruitR * bt(r, 0.8, 1.25)]); }
      P.layer((g) => { g.fillStyle = fruit; for (const [x, y, rad] of fr) D.ell(g, x, y, rad, rad); }, fruit, { lip: 1, shadow: 1, depth: 0.8 });
    }
    P.innerShade(sh(base, -0.62), { alpha: 0.34, blurPx: 12 });
  };
}
/** 1. round broadleaf (three leaf families) */
export function treeRound(r, { h = 8, w = h * 0.82, fam = 0 } = {}) {
  const fam3 = [['#6f9450', '#4f7a4c', '#8aa85a'], ['#5d8a62', '#3f6a4e', '#7fa06a'], ['#7d9a52', '#55783f', '#a3b85e']][fam % 3];
  const trunkW = w * 0.2, cy = h * 0.63, rx = w / 2, ry = h * 0.37;
  return [crownPts(r, { w, h, lobes: 6 + Math.floor(r() * 3), depth: 0.17, trunkW }),
    paintCrown({ base: fam3[0], leafA: fam3[2], leafB: fam3[1], trunk: C.trunk, trunkW, cy, rx, ry, r, fruit: fam === 1 ? '#f2c14a' : null, fruitN: 6 })];
}
/** 2. columnar poplar */
export function treePoplar(r, { h = 9.5, w = h * 0.4 } = {}) {
  const trunkW = w * 0.3, cy = h * 0.56, rx = w / 2, ry = h * 0.44;
  return [crownPts(r, { w, h, lobes: 9, depth: 0.09, trunkW, canopy: 0.88 }),
    paintCrown({ base: '#5d8a62', leafA: '#86a85c', leafB: '#3f6a4e', trunk: C.trunkB, trunkW, cy, rx, ry, r, limbs: 7, leaves: 22 })];
}
/** 3. blossom tree: green crown, big pink blossoms, cream buds */
export function treeBlossom(r, { h = 7.4, w = h * 0.86 } = {}) {
  const trunkW = w * 0.19, cy = h * 0.62, rx = w / 2, ry = h * 0.38;
  const paint = paintCrown({ base: '#7fa05a', leafA: '#a3b85e', leafB: '#55783f', trunk: C.trunk, trunkW, cy, rx, ry, r, leaves: 14, fruit: null });
  return [crownPts(r, { w, h, lobes: 7, depth: 0.18, trunkW }), (P) => {
    paint(P);
    const fl = [];
    for (let i = 0; i < 11; i++) { const t = r() * PI * 2, k = 0.15 + 0.7 * Math.sqrt(r()); fl.push([Math.cos(t) * rx * k, cy + Math.sin(t) * ry * k, rx * bt(r, 0.13, 0.18)]); }
    P.layer((g) => { g.fillStyle = C.blossom; for (const [x, y, rad] of fl) for (let k = 0; k < 5; k++) { const a = k / 5 * PI * 2 + 0.3; D.ell(g, x + Math.cos(a) * rad * 0.55, y + Math.sin(a) * rad * 0.55, rad * 0.5, rad * 0.5); } }, C.blossom, { lip: 1, shadow: 1, depth: 0.85 });
    P.layer((g) => { g.fillStyle = C.flowerC; for (const [x, y, rad] of fl) D.ell(g, x, y, rad * 0.3, rad * 0.3); }, C.flowerC, { lip: 0.8, shadow: 0.7, depth: 0.6 });
    for (let i = 0; i < 8; i++) { const t = r() * PI * 2, k = 0.3 + 0.6 * r(); P.draw((g) => { g.fillStyle = C.blossomB; D.ell(g, Math.cos(t) * rx * k, cy + Math.sin(t) * ry * k, rx * 0.05, rx * 0.05); }); }
  }];
}
/** 4. autumn maple: an orange crown, deep red and olive leaves */
export function treeMaple(r, { h = 8.2, w = h * 0.84 } = {}) {
  const trunkW = w * 0.2, cy = h * 0.63, rx = w / 2, ry = h * 0.37;
  return [crownPts(r, { w, h, lobes: 6, depth: 0.2, trunkW }),
    paintCrown({ base: C.autumnA, leafA: C.autumnC, leafB: C.autumnD, trunk: C.trunkB, trunkW, cy, rx, ry, r, leaves: 22 })];
}
/** 5. birch: a pale bark with dark ticks, a yellow-green crown */
export function treeBirch(r, { h = 8.6, w = h * 0.56 } = {}) {
  const trunkW = w * 0.26, cy = h * 0.6, rx = w / 2, ry = h * 0.4;
  return [crownPts(r, { w, h, lobes: 8, depth: 0.13, trunkW, canopy: 0.82 }),
    paintCrown({ base: C.birch, leafA: '#c9c96a', leafB: '#7d9a52', trunk: C.birchBark, trunkW, cy, rx, ry, r, limbs: 5, leaves: 16, bark: C.ink })];
}
/** 6. conifer: stacked tiers, each a layer with an even pale cut edge, laid from the bottom up */
export function treePine(r, { h = 9, w = h * 0.56, tiers = 4 } = {}) {
  const pts = P2.fromDrawing((g) => {
    D.rect(g, -w * 0.09, 0, w * 0.18, h * 0.2);
    for (let k = 0; k < tiers; k++) {
      const y0 = h * 0.12 + (h * 0.88 * k) / tiers, y1 = Math.min(h, y0 + ((h * 0.88) / tiers) * 1.55), hw = (w / 2) * (1 - (k / tiers) * 0.76);
      D.poly(g, [[-hw, y0], [hw, y0], [hw * 0.18, y1], [-hw * 0.18, y1]]);
      for (let i = -3; i <= 3; i++) D.ell(g, (i * hw) / 3.3, y0, hw / 6.6, h * 0.028);
    }
  }, { w: w * 1.05, h: h * 1.02, name: 'pine' });
  const paint = (P) => {
    P.gradient(sh(C.pine, 0.12), sh(C.pine, -0.14), 0.6); P.felt(0.8);
    P.layer((g) => { g.fillStyle = C.trunkB; g.fillRect(-w * 0.09, -0.1, w * 0.18, h * 0.22); }, C.trunkB, { lip: 0.6 });
    for (let k = 0; k < tiers; k++) {
      const y0 = h * 0.12 + (h * 0.88 * k) / tiers, y1 = Math.min(h, y0 + ((h * 0.88) / tiers) * 1.55), hw = (w / 2) * (1 - (k / tiers) * 0.76);
      P.layer((g) => {
        g.beginPath(); g.moveTo(-hw, y0);
        for (let i = 0; i < 6; i++) { const x0 = -hw + (i * hw) / 3, x1 = x0 + hw / 3; g.quadraticCurveTo((x0 + x1) / 2, y0 - h * 0.05, x1, y0); }
        g.lineTo(hw * 0.18, y1); g.lineTo(-hw * 0.18, y1); g.closePath(); g.fill();
      }, k % 2 ? sh(C.pine, -0.09) : C.pine, { rim: 0.85, lip: 0.6, shadow: 1, depth: 0.9 });
    }
    P.marks('tick', { color: sh(C.pine, -0.45), alpha: 0.38, size: 0.045, angle: 0.5 });
    P.marks('tick', { color: sh(C.pine, 0.45), alpha: 0.3, size: 0.04, angle: -0.5 });
    P.innerShade(sh(C.pine, -0.6), { alpha: 0.34, blurPx: 10 });
  };
  return [P2.roughen(pts, r), paint];
}

// ---- low dressing: single cards facing the camera --------------------------------------------------------------------
/** a wide lobed mound on a flat base (bushes, flower beds, rocks) */
export const mound = (r, w, h, lobes = 7, depth = 0.18) => P2.roughen(P2.shape.mound(r, { w, h, lobes, depth }), r);
/** grass tuft: rounded blades */
export function tuft(r, { w = 3.2, h = 2.2 } = {}) {
  const pts = P2.roughen(P2.shape.mound(r, { w, h, lobes: 6 + Math.floor(r() * 3), depth: 0.42 }), r);
  return [pts, (P) => {
    const c = pick(r, ['#8aa85a', '#7d9a52', '#9cb46a']);
    P.gradient(sh(c, 0.14), sh(c, -0.16), 0.6); P.felt(0.8);
    P.layer((g) => {
      const n = 7;
      for (let i = 0; i < n; i++) {
        const x = -w * 0.4 + (i / (n - 1)) * w * 0.8, a = PI / 2 + (i - (n - 1) / 2) * 0.16, L = h * bt(r, 0.55, 0.85);
        g.fillStyle = i % 2 ? sh(c, -0.14) : sh(c, 0.1);
        leaf(g, x, 0.05, L, a, 0.2);
      }
    }, c, { lip: 0.9, shadow: 0.9 });
    P.innerShade(sh(c, -0.6), { alpha: 0.3, blurPx: 8 });
  }];
}
/** reeds at the water: tall blades with cattail heads */
export function reeds(r, { w = 2.8, h = 3.6 } = {}) {
  const pts = P2.roughen(P2.shape.mound(r, { w, h, lobes: 8, depth: 0.38 }), r);
  return [pts, (P) => {
    const c = '#7d9a52';
    P.gradient(sh(c, 0.12), sh(c, -0.16), 0.6); P.felt(0.8);
    P.layer((g) => { for (let i = 0; i < 6; i++) { const x = -w * 0.36 + (i / 5) * w * 0.72, a = PI / 2 + (i - 2.5) * 0.1; g.fillStyle = i % 2 ? sh(c, -0.14) : sh(c, 0.1); leaf(g, x, 0.05, h * bt(r, 0.6, 0.86), a, 0.17); } }, c, { lip: 0.9 });
    P.layer((g) => { g.fillStyle = C.trunk; for (const [x, y] of [[-w * 0.14, h * 0.62], [w * 0.1, h * 0.72], [w * 0.24, h * 0.5]]) D.rect(g, x, y, 0.16, h * 0.2, 0.08); }, C.trunk, { lip: 0.9 });
    P.innerShade(sh(c, -0.6), { alpha: 0.3, blurPx: 8 });
  }];
}
/** a boulder: a dome with a darker facet turned from the key and a paler lit facet */
export function rock(r, { w = 4, h = w * 0.56 } = {}) {
  const pts = P2.roughen(P2.shape.mound(r, { w, h, lobes: 4, depth: 0.1 }), r);
  return [pts, (P) => {
    const { box } = P, c = C.stoneRock;
    P.gradient(sh(c, 0.12), sh(c, -0.14), 0.5); P.felt(0.9);
    P.layer((g) => { g.fillStyle = sh(c, -0.22); g.beginPath(); g.moveTo(box.x0 + box.w * 0.56, box.y0); g.lineTo(box.x1 + 0.2, box.y0); g.lineTo(box.x1 + 0.2, box.y1); g.lineTo(box.x0 + box.w * 0.42, box.y1); g.closePath(); g.fill(); }, sh(c, -0.22), { lip: 0.7 });
    P.layer((g) => { g.fillStyle = sh(c, 0.16); g.beginPath(); g.moveTo(box.x0 - 0.2, box.y0); g.lineTo(box.x0 + box.w * 0.3, box.y0); g.lineTo(box.x0 + box.w * 0.22, box.y1); g.lineTo(box.x0 - 0.2, box.y1); g.closePath(); g.fill(); }, sh(c, 0.16), { lip: 0.8 });
    P.marks('dot', { color: sh(c, -0.45), alpha: 0.35, size: 0.03, density: 0.6 });
    P.marks('dot', { color: '#fff6e2', alpha: 0.3, size: 0.025, density: 0.4 });
    P.innerShade(sh(c, -0.6), { alpha: 0.36, blurPx: 9 });
  }];
}
/** red polka-dot mushroom (the brief's) */
export function mushroom(r, { s = 1 } = {}) {
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.shroomStem); D.rect(g, -0.27 * s, 0, 0.54 * s, 0.98 * s, 0.14 * s);
    g.fillStyle = ink(sh(C.shroomStem, -0.14)); D.rect(g, -0.3 * s, 0.56 * s, 0.6 * s, 0.14 * s, 0.05 * s);
    g.fillStyle = ink(sh(C.shroomStem, -0.06)); D.ell(g, 0, 0.86 * s, 0.96 * s, 0.17 * s);
    g.fillStyle = ink(C.shroomCap); g.beginPath(); g.ellipse(0, 0.86 * s, 1.0 * s, 0.92 * s, 0, 0, PI); g.closePath(); g.fill();
    g.fillStyle = ink(sh(C.shroomCap, -0.2), 'print'); g.beginPath(); g.ellipse(0.12 * s, 0.9 * s, 0.8 * s, 0.6 * s, 0, 0.1, PI - 0.2); g.closePath(); g.fill();
    g.fillStyle = ink(C.shroomDot);
    for (const [x, y, rad] of [[-0.5, 1.22, 0.15], [0.05, 1.5, 0.17], [0.52, 1.2, 0.14], [-0.12, 1.08, 0.12], [0.32, 1.56, 0.1], [-0.62, 0.98, 0.09], [0.7, 0.98, 0.09]]) D.ell(g, x * s, y * s, rad * s, rad * s);
  }, { w: 2.2 * s, h: 1.9 * s, name: 'mushroom' });
}
/** white picket fence: fat pickets with pointed tops on two rails; the gaps between the rails are cut as holes */
export function fence(r, { w = 5.4, h = 2.0, pickets = 5 } = {}) {
  const pw = w / (pickets * 1.9), step = (w - pw) / (pickets - 1), r1 = h * 0.2, r2 = h * 0.6, rh = h * 0.14, holes = [];
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.fenceB); D.rect(g, -w / 2, r1, w, rh); D.rect(g, -w / 2, r2, w, rh);
    for (let i = 0; i < pickets; i++) {
      const x = -w / 2 + (i * step);
      g.fillStyle = ink(i % 2 ? C.fence : sh(C.fence, -0.05));
      D.rect(g, x, 0, pw, h * 0.86, 0.05); D.poly(g, [[x, h * 0.84], [x + pw / 2, h], [x + pw, h * 0.84]]);
      if (i < pickets - 1) holes.push([[x + pw, r1 + rh], [x + step, r1 + rh], [x + step, r2], [x + pw, r2]]);
    }
  }, { w: w * 1.02, h: h * 1.04, name: 'fence' });
  return [pts, paint, holes];
}
/** wooden cross signpost (the brief's): a post with two arrow boards */
export function signpost() {
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.woodB); D.rect(g, -0.17, 0, 0.34, 3.0, 0.07);
    g.fillStyle = ink(C.wood); D.poly(g, [[-1.3, 2.08], [0.95, 2.08], [1.35, 2.42], [0.95, 2.76], [-1.3, 2.76]]);
    g.fillStyle = ink(sh(C.wood, 0.09)); D.poly(g, [[-0.95, 1.28], [1.25, 1.28], [1.25, 1.62], [-0.95, 1.62], [-1.35, 1.45]]);
    g.fillStyle = ink(C.woodDark); D.ell(g, 0, 3.02, 0.24, 0.22);
    g.fillStyle = ink(C.ink, 'print');
    D.rect(g, -1.05, 2.5, 1.5, 0.09); D.rect(g, -1.05, 2.28, 1.05, 0.09);
    D.rect(g, -0.6, 1.5, 1.5, 0.09); D.rect(g, -0.6, 1.36, 0.9, 0.09);
    g.fillStyle = ink(C.postRed, 'print'); D.ell(g, 0, 1.86, 0.11, 0.11);
  }, { w: 3.0, h: 3.4, name: 'signpost' });
}
/** a red pillar postbox */
export function postbox() {
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.postRed); D.rect(g, -0.5, 0.2, 1.0, 1.85, 0.1);
    g.fillStyle = ink(C.postRedB); D.rect(g, -0.62, 0, 1.24, 0.3, 0.08);
    g.fillStyle = ink(C.cream); D.rect(g, -0.5, 1.22, 1.0, 0.32);
    g.fillStyle = ink(sh(C.postRed, -0.18)); D.rect(g, -0.66, 1.98, 1.32, 0.32, 0.15);
    g.fillStyle = ink(C.ink, 'print'); D.rect(g, -0.32, 1.64, 0.64, 0.11, 0.05);
    g.fillStyle = ink(C.ink, 'print'); D.rect(g, -0.22, 1.32, 0.44, 0.07); D.rect(g, -0.14, 1.2, 0.28, 0.05);
  }, { w: 1.5, h: 2.4, name: 'postbox' });
}
/** a park bench: fat planks, chunky legs */
export function bench() {
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.woodDark); D.rect(g, -1.0, 0, 0.24, 0.9, 0.06); D.rect(g, 0.76, 0, 0.24, 0.9, 0.06);
    g.fillStyle = ink(C.wood); D.rect(g, -1.2, 0.82, 2.4, 0.26, 0.08);
    g.fillStyle = ink(sh(C.wood, 0.08)); D.rect(g, -1.15, 1.32, 2.3, 0.24, 0.08); D.rect(g, -1.15, 1.62, 2.3, 0.22, 0.08);
    g.fillStyle = ink(C.woodDark); D.rect(g, -1.05, 1.08, 0.2, 0.6, 0.05); D.rect(g, 0.85, 1.08, 0.2, 0.6, 0.05);
  }, { w: 2.6, h: 2.0, name: 'bench' });
}
/** a street lamp: an iron post with a lit lantern */
export function lampPost() {
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.iron); D.rect(g, -0.3, 0, 0.6, 0.2, 0.06); D.rect(g, -0.1, 0.1, 0.2, 2.3, 0.06);
    g.fillStyle = ink(C.iron); D.rect(g, -0.36, 2.34, 0.72, 0.16, 0.06); D.poly(g, [[-0.42, 3.0], [0, 3.34], [0.42, 3.0]]);
    g.fillStyle = ink(C.lamp); D.rect(g, -0.3, 2.48, 0.6, 0.54, 0.06);
  }, { w: 1.0, h: 3.5, name: 'lamp' });
  const glow = paint;
  return [pts, (P) => { glow(P); P.glow((g) => { g.fillStyle = '#fff'; g.fillRect(-0.3, 2.48, 0.6, 0.54); }); }];
}
/** the warm halo a courtyard lamp throws once it is lit: a scalloped paper rosette that pops up behind the lantern */
export function lampHalo(r = 1.0) {
  const pts = [];
  for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2, rr = (i % 2 ? 0.82 : 1) * r; pts.push([Math.cos(a) * rr, r + Math.sin(a) * rr]); }
  return [pts, (P) => {
    P.gradient('#fff6cf', '#f2b944', 0.6);
    P.draw((g) => {                                   // pale cut-paper rays, like a sunburst
      g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 0.08; g.lineCap = 'round';
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2; g.beginPath(); g.moveTo(Math.cos(a) * r * 0.32, r + Math.sin(a) * r * 0.32); g.lineTo(Math.cos(a) * r * 0.7, r + Math.sin(a) * r * 0.7); g.stroke(); }
    });
    P.glow((g) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(0, r, r * 0.98, 0, Math.PI * 2); g.fill(); });
  }];
}
/** a parcel crate: planks, a pale label, a string */
export function crate(r, { w = 1.8, h = 1.5 } = {}) {
  const pts = P2.roughen(P2.shape.roundedRect(w, h, 0.14), r);
  return [pts, (P) => {
    const { box } = P, c = C.woodPale;
    P.gradient(sh(c, 0.1), sh(c, -0.12), 0.5); P.felt(0.9);
    P.layer((g) => { for (let i = 0; i < 3; i++) { g.fillStyle = i % 2 ? sh(c, -0.08) : sh(c, 0.05); g.fillRect(box.x0 - 1, box.y0 + (box.h * i) / 3 + 0.02, box.w + 2, box.h / 3 - 0.04); } }, c, { lip: 0.8 });
    P.layer((g) => { g.fillStyle = C.cream; D.rect(g, -w * 0.22, h * 0.36, w * 0.44, h * 0.3, 0.05); }, C.cream, { lip: 0.9 });
    P.draw((g) => { g.fillStyle = C.ink; D.rect(g, -w * 0.15, h * 0.52, w * 0.3, 0.05); D.rect(g, -w * 0.15, h * 0.42, w * 0.2, 0.05); });
    P.draw((g) => { g.fillStyle = C.postRed; g.fillRect(-0.04, box.y0 - 1, 0.08, box.h + 2); });
    P.innerShade(sh(c, -0.6), { alpha: 0.3, blurPx: 8 });
  }];
}
/** a flower clump: a mound of leaves with big five-petal flowers (the brief's garden beds) */
export function flowerBed(r, { w = 6, h = 2.1, tone = C.flowerA, tone2 = C.flowerB } = {}) {
  const pts = P2.roughen(P2.shape.mound(r, { w, h, lobes: 9, depth: 0.24 }), r);
  return [pts, (P) => {
    const c = '#6f9450';
    P.gradient(sh(c, 0.14), sh(c, -0.16), 0.6); P.felt(0.8);
    P.layer((g) => { for (let i = 0; i < 9; i++) { const x = -w * 0.42 + (i / 8) * w * 0.84; g.fillStyle = i % 2 ? sh(c, -0.12) : sh(c, 0.1); leaf(g, x, 0.05, h * bt(r, 0.5, 0.8), PI / 2 + (i - 4) * 0.14, 0.24); } }, c, { lip: 0.9 });
    const fl = [];
    for (let i = 0; i < 7; i++) fl.push([-w * 0.36 + (i / 6) * w * 0.72 + bt(r, -0.2, 0.2), h * bt(r, 0.4, 0.78), h * bt(r, 0.16, 0.22), i % 2 ? tone : tone2]);
    P.layer((g) => { for (const [x, y, rad, t] of fl) { g.fillStyle = t; for (let k = 0; k < 5; k++) { const a = k / 5 * PI * 2 + x; D.ell(g, x + Math.cos(a) * rad * 0.55, y + Math.sin(a) * rad * 0.55, rad * 0.5, rad * 0.5); } } }, tone, { lip: 1, shadow: 1, depth: 0.85 });
    P.layer((g) => { g.fillStyle = C.flowerC; for (const [x, y, rad] of fl) D.ell(g, x, y, rad * 0.3, rad * 0.3); }, C.flowerC, { lip: 0.7, shadow: 0.6, depth: 0.6 });
    P.innerShade(sh(c, -0.6), { alpha: 0.3, blurPx: 8 });
  }];
}
/** a big origami flower for the blurred foreground: angular petals, each with a darker folded facet */
export function origamiFlower(r, { h = 5, petal = C.flowerA, core = C.flowerC } = {}) {
  return P2.drawnPiece((g, ink) => {
    const R = h * 0.34, cx = 0, cy = h * 0.76;
    g.fillStyle = ink(C.stem); D.rect(g, -0.15, 0, 0.3, h * 0.74, 0.1);
    g.fillStyle = ink(sh(C.stem, -0.14)); D.poly(g, [[0.1, h * 0.24], [1.0, h * 0.44], [0.14, h * 0.4]]);
    g.fillStyle = ink(sh(C.stem, 0.08)); D.poly(g, [[-0.1, h * 0.14], [-0.95, h * 0.3], [-0.14, h * 0.28]]);
    const N = 7;
    for (let k = 0; k < N; k++) {
      const a = (k / N) * PI * 2 + 0.25, tip = [cx + Math.cos(a) * R, cy + Math.sin(a) * R];
      const l = [cx + Math.cos(a - 0.45) * R * 0.58, cy + Math.sin(a - 0.45) * R * 0.58], rr = [cx + Math.cos(a + 0.45) * R * 0.58, cy + Math.sin(a + 0.45) * R * 0.58];
      g.fillStyle = ink(k % 2 ? petal : sh(petal, 0.12)); D.poly(g, [[cx, cy], l, tip, rr]);
      g.fillStyle = ink(sh(petal, -0.2)); D.poly(g, [[cx, cy], tip, rr]);
    }
    g.fillStyle = ink(core); D.ell(g, cx, cy, R * 0.3, R * 0.3);
    g.fillStyle = ink(sh(core, -0.2), 'print'); D.ell(g, cx + R * 0.06, cy - R * 0.06, R * 0.16, R * 0.16);
  }, { w: h * 0.92, h: h * 1.16, name: 'origami flower' });
}

/** the back card of a bush stack: a darker scalloped body */
export const bushBody = (c) => (P) => {
  P.gradient(sh(c, 0.1), sh(c, -0.16), 0.6); P.felt(0.9);
  P.marks('leaf', { color: sh(c, -0.3), alpha: 0.5, size: 0.09, density: 0.9 });
  P.marks('leaf', { color: sh(c, 0.28), alpha: 0.35, size: 0.08, density: 0.7 });
  P.innerShade(sh(c, -0.6), { alpha: 0.34, blurPx: 10 });
};
/** the front card of a bush stack: a paler inner mound carrying sprigs, berries or flowers and a grass fan at the foot */
export const bushInner = (c, { berry = C.postRed, flower = null, r = P2.rng(5) } = {}) => (P) => {
  const { box } = P;
  P.gradient(sh(c, 0.1), sh(c, -0.1), 0.6); P.felt(0.9);
  const sprigs = [];
  P.layer((g) => {
    for (let i = 0; i < 7; i++) {
      const x = box.x0 + box.w * (0.12 + 0.76 * (i / 6)), a = PI / 2 + (i - 3) * 0.22, L = box.h * bt(r, 0.55, 0.8);
      g.fillStyle = sh(c, -0.3);
      P2.fillLimb(g, x, 0, x + Math.cos(a) * L * 0.2, L * 0.5, x + Math.cos(a) * L * 0.5, L * 0.9, box.w * 0.03, box.w * 0.012);
      sprigs.push([x + Math.cos(a) * L * 0.5, L * 0.9, a]);
      g.fillStyle = i % 2 ? sh(c, -0.14) : sh(c, 0.12);
      for (const sd of [-1, 1]) leaf(g, x + Math.cos(a) * L * 0.3, L * 0.45, L * 0.3, a + sd * 0.9, 0.3);
    }
  }, c, { lip: 0.9, shadow: 0.9 });
  P.layer((g) => {
    g.fillStyle = flower || berry;
    for (const [x, y] of sprigs) {
      if (flower) for (let k = 0; k < 5; k++) { const a = k / 5 * PI * 2; D.ell(g, x + Math.cos(a) * box.h * 0.07, y + Math.sin(a) * box.h * 0.07, box.h * 0.065, box.h * 0.065); }
      else for (const [dx, dy] of [[0, 0], [0.07, -0.05], [-0.06, -0.04]]) D.ell(g, x + dx * box.h, y + dy * box.h, box.h * 0.06, box.h * 0.06);
    }
  }, flower || berry, { lip: 1, shadow: 1, depth: 0.85 });
  P.layer((g) => { for (let i = 0; i < 9; i++) { const x = box.x0 + box.w * (0.06 + 0.88 * (i / 8)); g.fillStyle = i % 2 ? sh(c, -0.2) : sh(c, 0.05); leaf(g, x, 0.02, box.h * bt(r, 0.22, 0.34), PI / 2 + (i - 4) * 0.12, 0.2); } }, c, { lip: 0.9 });
  P.innerShade(sh(c, -0.6), { alpha: 0.28, blurPx: 9 });
};

// ---- creatures and people: one drawnPiece each ------------------------------------------------------------------------
/** the little fox by the fence */
export function fox() {
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.foxB); D.poly(g, [[-0.7, 0.32], [-1.42, 0.66], [-1.4, 1.3], [-0.62, 0.96]]);
    g.fillStyle = ink(C.foxWhite); D.ell(g, -1.36, 1.14, 0.22, 0.24);
    g.fillStyle = ink(C.foxA); D.ell(g, -0.08, 0.56, 0.76, 0.42, 0.08);
    g.fillStyle = ink(C.foxB); D.ell(g, -0.36, 0.5, 0.38, 0.36);
    g.fillStyle = ink(C.foxDark); D.rect(g, -0.5, 0, 0.17, 0.42, 0.07); D.rect(g, 0.24, 0, 0.17, 0.42, 0.07);
    g.fillStyle = ink(C.foxA); D.ell(g, 0.66, 1.0, 0.42, 0.38);
    g.fillStyle = ink(C.foxB); D.poly(g, [[0.36, 1.2], [0.44, 1.74], [0.7, 1.3]]); D.poly(g, [[0.74, 1.3], [0.98, 1.74], [1.06, 1.16]]);
    g.fillStyle = ink(C.foxWhite); D.ell(g, 0.92, 0.9, 0.28, 0.18); D.ell(g, 0.5, 0.62, 0.2, 0.26);
    g.fillStyle = ink(C.ink, 'print'); D.ell(g, 1.12, 0.94, 0.06, 0.06); D.ell(g, 0.76, 1.06, 0.05, 0.06);
    g.fillStyle = ink('#c9845a', 'print'); D.ell(g, 0.62, 0.92, 0.08, 0.05);
  }, { w: 3.4, h: 1.9, name: 'fox' });
}
/** Arthur the postman: a navy coat, a peaked cap, a leather mail bag */
export function postman() {
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.coatB); D.rect(g, -0.36, 0, 0.3, 1.2, 0.08); D.rect(g, 0.06, 0, 0.3, 1.2, 0.08);
    g.fillStyle = ink(C.hShoe); D.rect(g, -0.4, 0, 0.36, 0.22, 0.07); D.rect(g, 0.04, 0, 0.36, 0.22, 0.07);
    g.fillStyle = ink(C.coat); D.poly(g, [[-0.52, 1.08], [0.52, 1.08], [0.44, 2.34], [-0.44, 2.34]]);
    g.fillStyle = ink(C.bag); D.rect(g, 0.26, 1.1, 0.66, 0.62, 0.1);
    g.fillStyle = ink(sh(C.bag, -0.2), 'print'); D.rect(g, 0.26, 1.52, 0.66, 0.08);
    g.fillStyle = ink(C.postRed); D.rect(g, -0.46, 1.74, 0.92, 0.11);
    g.fillStyle = ink(C.coat); D.rect(g, -0.76, 1.36, 0.28, 0.94, 0.11);
    g.fillStyle = ink(C.skin); D.ell(g, -0.62, 1.34, 0.13, 0.13);
    g.fillStyle = ink(C.skin); D.ell(g, 0, 2.74, 0.41, 0.43);
    g.fillStyle = ink(C.cap); D.poly(g, [[-0.46, 2.92], [0.46, 2.92], [0.4, 3.28], [-0.4, 3.28]]); D.rect(g, -0.52, 2.86, 1.04, 0.13, 0.05);
    g.fillStyle = ink(C.postRed, 'print'); D.rect(g, -0.4, 3.0, 0.8, 0.08);
    g.fillStyle = ink(C.ink, 'print'); D.ell(g, -0.15, 2.74, 0.045, 0.055); D.ell(g, 0.15, 2.74, 0.045, 0.055);
    g.fillStyle = ink('#b8643c', 'print'); D.rect(g, -0.1, 2.54, 0.2, 0.045, 0.02);
    g.fillStyle = ink('#e9b89a', 'print'); D.ell(g, -0.26, 2.62, 0.07, 0.05); D.ell(g, 0.26, 2.62, 0.07, 0.05);
    g.fillStyle = ink(C.cream, 'print'); D.ell(g, 0, 2.2, 0.1, 0.1);
  }, { w: 2.1, h: 3.5, name: 'postman' });
}

/** Mia the barista: a cream shirt, a mustard apron, a bun, a cup in her hand */
export function barista() {
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.hTrousers); D.rect(g, -0.36, 0, 0.3, 1.2, 0.08); D.rect(g, 0.06, 0, 0.3, 1.2, 0.08);
    g.fillStyle = ink(C.hShoe); D.rect(g, -0.4, 0, 0.36, 0.22, 0.07); D.rect(g, 0.04, 0, 0.36, 0.22, 0.07);
    g.fillStyle = ink(C.cream); D.poly(g, [[-0.52, 1.08], [0.52, 1.08], [0.44, 2.34], [-0.44, 2.34]]);
    g.fillStyle = ink(C.flowerE); D.poly(g, [[-0.42, 0.84], [0.42, 0.84], [0.34, 2.04], [-0.34, 2.04]]);
    g.fillStyle = ink(sh(C.flowerE, -0.2), 'print'); D.rect(g, -0.2, 1.16, 0.4, 0.36, 0.05);
    g.fillStyle = ink(C.cream); D.rect(g, -0.76, 1.36, 0.28, 0.94, 0.11);
    g.fillStyle = ink(C.skin); D.ell(g, -0.62, 1.34, 0.13, 0.13);
    g.fillStyle = ink(C.cream); D.rect(g, 0.48, 1.5, 0.28, 0.8, 0.11);
    g.fillStyle = ink(C.skin); D.ell(g, 0.62, 1.5, 0.13, 0.13);
    g.fillStyle = ink(C.cream); D.rect(g, 0.46, 1.62, 0.42, 0.38, 0.06);
    g.fillStyle = ink(C.postRed, 'print'); D.rect(g, 0.46, 1.72, 0.42, 0.08);
    g.fillStyle = ink(C.skin); D.ell(g, 0, 2.74, 0.41, 0.43);
    g.fillStyle = ink(C.hair); D.ell(g, 0, 3.0, 0.46, 0.34); D.ell(g, 0, 3.36, 0.24, 0.22);
    g.fillStyle = ink(C.ink, 'print'); D.ell(g, -0.15, 2.74, 0.045, 0.055); D.ell(g, 0.15, 2.74, 0.045, 0.055);
    g.fillStyle = ink('#b8643c', 'print'); D.rect(g, -0.1, 2.54, 0.2, 0.045, 0.02);
    g.fillStyle = ink('#e9b89a', 'print'); D.ell(g, -0.26, 2.62, 0.07, 0.05); D.ell(g, 0.26, 2.62, 0.07, 0.05);
    g.fillStyle = ink(C.flowerE, 'print'); D.rect(g, -0.34, 2.04, 0.68, 0.08);
  }, { w: 2.1, h: 3.7, name: 'barista' });
}
/** Clara the librarian: a long skirt, a cardigan, glasses, a book held to her chest */
export function librarian() {
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.hShoe); D.rect(g, -0.34, 0, 0.3, 0.22, 0.07); D.rect(g, 0.04, 0, 0.3, 0.22, 0.07);
    g.fillStyle = ink(C.trimB); D.poly(g, [[-0.58, 0.2], [0.58, 0.2], [0.46, 1.5], [-0.46, 1.5]]);
    g.fillStyle = ink('#b8825a'); D.poly(g, [[-0.52, 1.3], [0.52, 1.3], [0.44, 2.34], [-0.44, 2.34]]);
    g.fillStyle = ink(C.cream, 'print'); D.poly(g, [[-0.17, 2.34], [0.17, 2.34], [0.1, 1.72], [-0.1, 1.72]]);
    g.fillStyle = ink('#b8825a'); D.rect(g, -0.76, 1.36, 0.28, 0.94, 0.11); D.rect(g, 0.48, 1.36, 0.28, 0.94, 0.11);
    g.fillStyle = ink(C.skin); D.ell(g, -0.62, 1.34, 0.13, 0.13); D.ell(g, 0.62, 1.34, 0.13, 0.13);
    g.fillStyle = ink(C.postRed); D.rect(g, -0.32, 1.4, 0.64, 0.5, 0.05);
    g.fillStyle = ink(C.cream, 'print'); D.rect(g, -0.24, 1.72, 0.48, 0.06); D.rect(g, -0.24, 1.58, 0.34, 0.05);
    g.fillStyle = ink(C.skin); D.ell(g, 0, 2.74, 0.41, 0.43);
    g.fillStyle = ink('#8a7a6a'); D.ell(g, 0, 3.0, 0.46, 0.36); D.ell(g, 0, 3.34, 0.22, 0.2);
    g.fillStyle = ink(C.ink, 'print'); D.ell(g, -0.16, 2.74, 0.13, 0.13); D.ell(g, 0.16, 2.74, 0.13, 0.13); D.rect(g, -0.05, 2.72, 0.1, 0.04);
    g.fillStyle = ink(C.cream, 'print'); D.ell(g, -0.16, 2.74, 0.09, 0.09); D.ell(g, 0.16, 2.74, 0.09, 0.09);
    g.fillStyle = ink(C.ink, 'print'); D.ell(g, -0.16, 2.74, 0.035, 0.045); D.ell(g, 0.16, 2.74, 0.035, 0.045);
    g.fillStyle = ink('#b8643c', 'print'); D.rect(g, -0.1, 2.54, 0.2, 0.045, 0.02);
    g.fillStyle = ink('#e9b89a', 'print'); D.ell(g, -0.27, 2.62, 0.07, 0.05); D.ell(g, 0.27, 2.62, 0.07, 0.05);
  }, { w: 2.1, h: 3.7, name: 'librarian' });
}
/** Henry the stationmaster: a navy uniform, brass buttons, a peaked cap, a green signal flag */
export function stationmaster() {
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.coatB); D.rect(g, -0.36, 0, 0.3, 1.2, 0.08); D.rect(g, 0.06, 0, 0.3, 1.2, 0.08);
    g.fillStyle = ink(C.hShoe); D.rect(g, -0.4, 0, 0.36, 0.22, 0.07); D.rect(g, 0.04, 0, 0.36, 0.22, 0.07);
    g.fillStyle = ink(C.cap); D.poly(g, [[-0.54, 1.08], [0.54, 1.08], [0.46, 2.34], [-0.46, 2.34]]);
    g.fillStyle = ink(C.flowerE, 'print'); for (const y of [1.3, 1.6, 1.9]) D.ell(g, 0, y, 0.06, 0.06);
    g.fillStyle = ink(C.postRed); D.poly(g, [[-0.3, 2.34], [0.3, 2.34], [0.14, 2.0], [-0.14, 2.0]]);
    g.fillStyle = ink(C.cap); D.rect(g, -0.78, 1.36, 0.28, 0.94, 0.11);
    g.fillStyle = ink(C.skin); D.ell(g, -0.64, 1.34, 0.13, 0.13);
    g.fillStyle = ink(C.cap); D.rect(g, 0.48, 1.6, 0.28, 0.74, 0.11);
    g.fillStyle = ink(C.skin); D.ell(g, 0.62, 2.4, 0.13, 0.13);
    g.fillStyle = ink(C.woodDark); D.rect(g, 0.58, 2.3, 0.08, 1.3, 0.03);
    g.fillStyle = ink(C.leafC); D.poly(g, [[0.62, 3.56], [1.32, 3.36], [0.62, 3.16]]);
    g.fillStyle = ink(C.skin); D.ell(g, 0, 2.74, 0.41, 0.43);
    g.fillStyle = ink(C.cap); D.poly(g, [[-0.46, 2.92], [0.46, 2.92], [0.4, 3.28], [-0.4, 3.28]]); D.rect(g, -0.52, 2.86, 1.04, 0.13, 0.05);
    g.fillStyle = ink(C.flowerE, 'print'); D.rect(g, -0.4, 3.0, 0.8, 0.08);
    g.fillStyle = ink(C.ink, 'print'); D.ell(g, -0.15, 2.74, 0.045, 0.055); D.ell(g, 0.15, 2.74, 0.045, 0.055);
    g.fillStyle = ink('#8a7a6a'); D.rect(g, -0.3, 2.44, 0.6, 0.1, 0.04);
    g.fillStyle = ink('#e9b89a', 'print'); D.ell(g, -0.27, 2.62, 0.07, 0.05); D.ell(g, 0.27, 2.62, 0.07, 0.05);
  }, { w: 2.4, h: 3.8, name: 'stationmaster' });
}

/** Nova the engineer: a white lab coat, a yellow hard hat, a tablet in her hand */
export function engineer() {
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.hTrousers); D.rect(g, -0.36, 0, 0.3, 1.2, 0.08); D.rect(g, 0.06, 0, 0.3, 1.2, 0.08);
    g.fillStyle = ink(C.hShoe); D.rect(g, -0.4, 0, 0.36, 0.22, 0.07); D.rect(g, 0.04, 0, 0.36, 0.22, 0.07);
    g.fillStyle = ink('#f6f1e6'); D.poly(g, [[-0.56, 0.72], [0.56, 0.72], [0.46, 2.34], [-0.46, 2.34]]);
    g.fillStyle = ink(C.trim, 'print'); D.poly(g, [[-0.17, 2.34], [0.17, 2.34], [0.08, 1.5], [-0.08, 1.5]]);
    g.fillStyle = ink(sh('#f6f1e6', -0.14), 'print'); D.rect(g, -0.02, 0.72, 0.04, 1.6); D.rect(g, -0.34, 1.12, 0.26, 0.05);
    g.fillStyle = ink('#f6f1e6'); D.rect(g, -0.78, 1.36, 0.28, 0.94, 0.11);
    g.fillStyle = ink(C.skin); D.ell(g, -0.64, 1.34, 0.13, 0.13);
    g.fillStyle = ink('#f6f1e6'); D.rect(g, 0.48, 1.5, 0.28, 0.8, 0.11);
    g.fillStyle = ink(C.skin); D.ell(g, 0.62, 1.5, 0.13, 0.13);
    g.fillStyle = ink(C.trim); D.rect(g, 0.42, 1.3, 0.46, 0.6, 0.06);
    g.fillStyle = ink('#bfe3e6', 'print'); D.rect(g, 0.47, 1.36, 0.36, 0.44, 0.03);
    g.fillStyle = ink(C.skin); D.ell(g, 0, 2.74, 0.41, 0.43);
    g.fillStyle = ink(C.hair); D.ell(g, 0, 2.96, 0.46, 0.34);
    g.fillStyle = ink(C.flowerE); D.poly(g, [[-0.5, 2.9], [0.5, 2.9], [0.4, 3.3], [-0.4, 3.3]]); D.rect(g, -0.56, 2.84, 1.12, 0.14, 0.05);
    g.fillStyle = ink(sh(C.flowerE, -0.2), 'print'); D.rect(g, -0.05, 2.98, 0.1, 0.3);
    g.fillStyle = ink(C.ink, 'print'); D.ell(g, -0.15, 2.74, 0.045, 0.055); D.ell(g, 0.15, 2.74, 0.045, 0.055);
    g.fillStyle = ink('#b8643c', 'print'); D.rect(g, -0.1, 2.54, 0.2, 0.045, 0.02);
    g.fillStyle = ink('#e9b89a', 'print'); D.ell(g, -0.26, 2.62, 0.07, 0.05); D.ell(g, 0.26, 2.62, 0.07, 0.05);
  }, { w: 2.1, h: 3.6, name: 'engineer' });
}
/** Leo the diplomat: a dark suit, a red tie, a document in his hand */
export function diplomat() {
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.coatB); D.rect(g, -0.36, 0, 0.3, 1.2, 0.08); D.rect(g, 0.06, 0, 0.3, 1.2, 0.08);
    g.fillStyle = ink(C.hShoe); D.rect(g, -0.4, 0, 0.36, 0.22, 0.07); D.rect(g, 0.04, 0, 0.36, 0.22, 0.07);
    g.fillStyle = ink('#27364f'); D.poly(g, [[-0.54, 1.02], [0.54, 1.02], [0.46, 2.34], [-0.46, 2.34]]);
    g.fillStyle = ink(C.cream, 'print'); D.poly(g, [[-0.18, 2.34], [0.18, 2.34], [0.1, 1.6], [-0.1, 1.6]]);
    g.fillStyle = ink(C.postRed, 'print'); D.poly(g, [[-0.06, 2.3], [0.06, 2.3], [0.09, 1.72], [0, 1.6], [-0.09, 1.72]]);
    g.fillStyle = ink(C.flowerE, 'print'); D.ell(g, 0, 1.24, 0.06, 0.06);
    g.fillStyle = ink('#27364f'); D.rect(g, -0.78, 1.36, 0.28, 0.94, 0.11);
    g.fillStyle = ink(C.skin); D.ell(g, -0.64, 1.34, 0.13, 0.13);
    g.fillStyle = ink('#27364f'); D.rect(g, 0.48, 1.5, 0.28, 0.8, 0.11);
    g.fillStyle = ink(C.skin); D.ell(g, 0.62, 1.5, 0.13, 0.13);
    g.fillStyle = ink(C.cream); D.rect(g, 0.4, 1.2, 0.5, 0.66, 0.05);
    g.fillStyle = ink(C.ink, 'print'); for (const y of [1.66, 1.54, 1.42]) D.rect(g, 0.47, y, 0.34, 0.05);
    g.fillStyle = ink(C.postRed, 'print'); D.ell(g, 0.78, 1.28, 0.06, 0.06);
    g.fillStyle = ink(C.skin); D.ell(g, 0, 2.74, 0.41, 0.43);
    g.fillStyle = ink('#4a3a2c'); D.ell(g, 0, 3.02, 0.44, 0.3);
    g.fillStyle = ink(C.ink, 'print'); D.ell(g, -0.15, 2.74, 0.045, 0.055); D.ell(g, 0.15, 2.74, 0.045, 0.055);
    g.fillStyle = ink('#b8643c', 'print'); D.rect(g, -0.1, 2.54, 0.2, 0.045, 0.02);
    g.fillStyle = ink('#e9b89a', 'print'); D.ell(g, -0.26, 2.62, 0.07, 0.05); D.ell(g, 0.26, 2.62, 0.07, 0.05);
  }, { w: 2.1, h: 3.5, name: 'diplomat' });
}
/** a little service robot: a white body, a teal visor, an antenna */
export function robot() {
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.stoneRockB); D.rect(g, -0.5, 0, 0.36, 0.5, 0.1); D.rect(g, 0.14, 0, 0.36, 0.5, 0.1);
    g.fillStyle = ink(C.stone); D.rect(g, -0.3, 0.4, 0.24, 0.6, 0.06); D.rect(g, 0.06, 0.4, 0.24, 0.6, 0.06);
    g.fillStyle = ink('#e9eef0'); D.rect(g, -0.7, 0.9, 1.4, 1.5, 0.2);
    g.fillStyle = ink(C.trim); D.rect(g, -1.0, 1.0, 0.36, 1.1, 0.12); D.rect(g, 0.64, 1.0, 0.36, 1.1, 0.12);
    g.fillStyle = ink(C.stoneRockB); D.ell(g, -0.82, 0.98, 0.16, 0.16); D.ell(g, 0.82, 0.98, 0.16, 0.16);
    g.fillStyle = ink(C.stone); D.rect(g, -0.2, 2.3, 0.4, 0.3, 0.06);
    g.fillStyle = ink('#e9eef0'); D.rect(g, -0.6, 2.5, 1.2, 0.9, 0.2);
    g.fillStyle = ink(C.postRed); D.rect(g, -0.06, 3.3, 0.12, 0.3, 0.04); D.ell(g, 0, 3.66, 0.12, 0.12);
    g.fillStyle = ink(C.trim, 'print'); D.rect(g, -0.4, 2.72, 0.8, 0.4, 0.1);
    g.fillStyle = ink(C.window, 'print'); D.ell(g, -0.2, 2.92, 0.1, 0.1); D.ell(g, 0.2, 2.92, 0.1, 0.1);
    g.fillStyle = ink(C.window, 'print'); D.rect(g, -0.34, 1.5, 0.68, 0.5, 0.08);
    g.fillStyle = ink(C.postRed, 'print'); D.ell(g, 0, 1.75, 0.1, 0.1);
    g.fillStyle = ink(C.leafC, 'print'); D.rect(g, -0.26, 1.58, 0.2, 0.06);
  }, { w: 2.3, h: 3.9, name: 'robot' });
}
/** a delivery drone: two rotors on a bar, a body, a camera pod */
export function drone() {
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.stoneRockB); D.rect(g, -0.9, 0.9, 1.8, 0.16, 0.06);
    g.fillStyle = ink('#e9eef0'); D.rect(g, -0.42, 0.4, 0.84, 0.8, 0.2);
    g.fillStyle = ink(C.iron); D.rect(g, -1.1, 1.0, 0.5, 0.12, 0.05); D.rect(g, 0.6, 1.0, 0.5, 0.12, 0.05);
    g.fillStyle = ink(C.trim); D.rect(g, -1.3, 1.1, 0.9, 0.1, 0.05); D.rect(g, 0.4, 1.1, 0.9, 0.1, 0.05);
    g.fillStyle = ink(C.stone); D.rect(g, -0.3, 0.2, 0.6, 0.3, 0.1);
    g.fillStyle = ink(C.trim, 'print'); D.rect(g, -0.3, 0.72, 0.6, 0.26, 0.08);
    g.fillStyle = ink(C.window, 'print'); D.ell(g, 0, 0.34, 0.12, 0.12);
    g.fillStyle = ink(C.postRed, 'print'); D.ell(g, -0.26, 0.5, 0.05, 0.05); D.ell(g, 0.26, 0.5, 0.05, 0.05);
  }, { w: 2.9, h: 1.4, name: 'drone' });
}
/** a wind turbine: a mast, a hub and three blades */
export function turbine() {
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.stone); D.rect(g, -0.14, 0, 0.28, 4.4, 0.06);
    g.fillStyle = ink('#f6f1e6'); D.rect(g, -0.3, 4.2, 0.6, 0.5, 0.12);
    g.fillStyle = ink('#f6f1e6');
    for (const a of [1.5708, 3.6652, 5.7596]) {
      const c = Math.cos(a), s = Math.sin(a), w = 0.16;
      D.poly(g, [[-s * w, 4.45 + c * w], [s * w, 4.45 - c * w], [c * 2.3 + s * w * 0.4, 4.45 + s * 2.3 - c * w * 0.4], [c * 2.3 - s * w * 0.4, 4.45 + s * 2.3 + c * w * 0.4]]);
    }
    g.fillStyle = ink(C.postRed, 'print'); D.rect(g, -0.14, 0.4, 0.28, 0.2);
    g.fillStyle = ink(C.stoneRockB, 'print'); D.ell(g, 0, 4.45, 0.14, 0.14);
  }, { w: 5.4, h: 7.0, name: 'turbine' });
}
/** a globe on a wooden stand */
export function globe() {
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.woodDark); D.rect(g, -0.6, 0, 1.2, 0.2, 0.08); D.rect(g, -0.1, 0.1, 0.2, 0.9, 0.05);
    g.fillStyle = ink(C.wood); D.rect(g, -0.5, 0.7, 1.0, 0.16, 0.06);
    g.fillStyle = ink(C.water); D.ell(g, 0, 1.9, 1.0, 1.0);
    g.fillStyle = ink(C.leafC, 'print'); D.poly(g, [[-0.7, 2.2], [-0.3, 2.5], [0.1, 2.3], [0.0, 1.9], [-0.4, 1.7]]); D.poly(g, [[0.3, 1.9], [0.7, 1.7], [0.6, 1.3], [0.3, 1.4]]);
    g.fillStyle = ink(C.cream, 'print'); D.rect(g, -0.06, 0.9, 0.12, 2.0, 0.05);
  }, { w: 2.2, h: 3.1, name: 'globe' });
}

// ---- props of the three new districts ---------------------------------------------------------------------------------
/** a bistro table with two cups */
export function cafeTable() {
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.iron); D.rect(g, -0.3, 0, 0.6, 0.12, 0.05); D.rect(g, -0.06, 0.06, 0.12, 0.94, 0.04);
    g.fillStyle = ink(C.cream); D.rect(g, -0.86, 0.94, 1.72, 0.2, 0.09);
    g.fillStyle = ink(sh(C.cream, -0.16), 'print'); D.rect(g, -0.86, 0.94, 1.72, 0.07, 0.03);
    g.fillStyle = ink(C.cream); D.rect(g, -0.52, 1.14, 0.3, 0.26, 0.05); D.rect(g, 0.22, 1.14, 0.3, 0.26, 0.05);
    g.fillStyle = ink(C.postRed, 'print'); D.rect(g, -0.52, 1.22, 0.3, 0.06); D.rect(g, 0.22, 1.22, 0.3, 0.06);
  }, { w: 2.0, h: 1.6, name: 'cafe table' });
}
/** a striped parasol over the terrace */
export function parasol({ a = C.postRed, b = C.cream } = {}) {
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.woodDark); D.rect(g, -0.05, 0, 0.1, 2.5, 0.03);
    const N = 6, R = 1.5, y0 = 1.9;
    for (let i = 0; i < N; i++) {
      const x0 = -R + (2 * R * i) / N, x1 = x0 + (2 * R) / N;
      g.fillStyle = ink(i % 2 ? a : b);
      D.poly(g, [[x0, y0], [x1, y0], [0, y0 + 0.9]]);
    }
    g.fillStyle = ink(sh(a, -0.2)); D.poly(g, [[-R, y0], [R, y0], [R * 0.8, y0 - 0.16], [-R * 0.8, y0 - 0.16]]);
    g.fillStyle = ink(C.flowerE); D.ell(g, 0, y0 + 0.92, 0.1, 0.1);
  }, { w: 3.2, h: 3.0, name: 'parasol' });
}
/** the library's grammar notice board: two posts, a board, pinned sheets */
export function noticeBoard() {
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.woodB); D.rect(g, -1.1, 0, 0.2, 2.5, 0.05); D.rect(g, 0.9, 0, 0.2, 2.5, 0.05);
    g.fillStyle = ink(C.wood); D.rect(g, -1.25, 0.9, 2.5, 1.6, 0.08);
    g.fillStyle = ink(C.woodDark); D.rect(g, -1.35, 2.44, 2.7, 0.18, 0.06);
    g.fillStyle = ink(C.cream, 'print'); D.rect(g, -1.1, 1.1, 0.9, 1.2, 0.03); D.rect(g, -0.1, 1.3, 1.2, 0.95, 0.03);
    g.fillStyle = ink(C.ink, 'print'); for (const [x, y, w] of [[-0.95, 2.0, 0.6], [-0.95, 1.8, 0.45], [-0.95, 1.6, 0.55], [0.05, 2.0, 0.8], [0.05, 1.75, 0.6], [0.05, 1.5, 0.7]]) D.rect(g, x, y, w, 0.06);
    g.fillStyle = ink(C.postRed, 'print'); D.ell(g, -0.65, 2.2, 0.07, 0.07); D.ell(g, 0.5, 2.15, 0.07, 0.07);
    g.fillStyle = ink(C.trim, 'print'); D.rect(g, -0.95, 1.2, 0.6, 0.12);
  }, { w: 2.9, h: 2.8, name: 'notice board' });
}
/** a folded origami word card: a cream tag with a coloured band and the word; the face glows (it is picked up by walking) */
export function wordCard(word, { tone = C.flowerE } = {}) {
  // a long term is set on two lines, broken at the space nearest the middle
  const gaps = [...word].map((c, i) => (c === ' ' ? i : -1)).filter((i) => i > 0);
  const lines = word.length > 10 && gaps.length ? (() => { const mid = word.length / 2, i = gaps.reduce((a, b) => (Math.abs(b - mid) < Math.abs(a - mid) ? b : a)); return [word.slice(0, i), word.slice(i + 1)]; })() : [word];
  const size = Math.min(0.34, 1.36 / (Math.max(...lines.map((l) => l.length)) * 0.56));
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.cream); D.rect(g, -0.8, 0, 1.6, 1.2, 0.1);
    g.fillStyle = ink(tone); D.rect(g, -0.8, 0.86, 1.6, 0.34, 0.1);
    g.fillStyle = ink(sh(tone, -0.22), 'print'); D.poly(g, [[0.46, 1.2], [0.8, 0.86], [0.8, 1.2]]);
    g.fillStyle = ink(C.ink, 'print');
    g.font = `bold ${size}px Georgia, 'Times New Roman', serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach((l, i) => { g.save(); g.translate(0, lines.length === 1 ? 0.46 : 0.56 - i * size * 1.3); g.scale(1, -1); g.fillText(l, 0, 0); g.restore(); });
    g.fillStyle = ink(C.postRed, 'print'); D.ell(g, -0.62, 1.03, 0.06, 0.06);
  }, { w: 1.8, h: 1.3, name: 'word card' });
  return [pts, (P) => { paint(P); P.glow((g) => { g.fillStyle = '#fff'; D.rect(g, -0.72, 0.08, 1.44, 1.04, 0.08); }); }];
}
/** a clock face printed on a wall: a ring, a cream dial, twelve marks and two hands */
export const clockFace = (P, x, y, r, { ring = C.ink, face = C.cream, hand = C.ink } = {}) => {
  P.layer((g) => { g.fillStyle = ring; D.ell(g, x, y, r, r); }, ring, { lip: 0.9 });
  P.layer((g) => { g.fillStyle = face; D.ell(g, x, y, r * 0.84, r * 0.84); }, face, { lip: 0.6 });
  P.draw((g) => {
    g.fillStyle = hand;
    for (let k = 0; k < 12; k++) { const a = (k / 12) * PI * 2; D.ell(g, x + Math.cos(a) * r * 0.68, y + Math.sin(a) * r * 0.68, r * 0.05, r * 0.05); }
    D.rect(g, x - r * 0.04, y, r * 0.08, r * 0.52, r * 0.03);
    g.save(); g.translate(x, y); g.rotate(-1.05); D.rect(g, -r * 0.04, 0, r * 0.08, r * 0.38, r * 0.03); g.restore();
  });
  P.glow((g) => { g.fillStyle = '#fff'; D.ell(g, x, y, r * 0.84, r * 0.84); });
};

// ---- prints for the built constructions (bridge, kiosk, train) --------------------------------------------------------
/** planks across a walking surface: n bands, each its own layer with a darker gap and nail dots */
export const deckPlanks = (c, n) => planks(c, n, { vertical: false, lip: 0.75, depth: 0.8 });
/** a wooden bridge side: the face, the rail above the deck line, an X of braces printed under it */
export const bridgeSide = (c, deckH) => (P) => {
  const { box, U } = P;
  P.gradient(sh(c, 0.1), sh(c, -0.14), 0.5); P.felt(0.9);
  P.layer((g) => {
    g.beginPath();
    for (let i = 0; i <= 48; i++) { const x = box.x0 + (box.w * i) / 48; (i ? g.lineTo : g.moveTo).call(g, x, deckH(x) + U * 0.08); }
    g.lineTo(box.x1 + 1, box.y1 + 1); g.lineTo(box.x0 - 1, box.y1 + 1); g.closePath(); g.fill();
  }, sh(c, 0.09), { rim: 0.9, lip: 0.8 });
  P.layer((g) => { for (let i = 0; i < 6; i++) { const x = box.x0 + (box.w * (i + 0.5)) / 6; g.fillStyle = i % 2 ? sh(c, -0.1) : sh(c, 0.04); g.fillRect(x - box.w * 0.06, box.y0 - 1, box.w * 0.12, Math.max(0.2, deckH(x) * 0.92)); } }, c, { lip: 0.7, depth: 0.7 });
  P.innerShade(sh(c, -0.6), { alpha: 0.3, blurPx: 10 });
};
/** a wall with plaster flecks, a plinth band and a trim; the openings are printed by the caller */
export const wallPrint = (c, { plinth = C.wallB, fleck = C.wallB } = {}) => (P) => {
  const { box } = P;
  P.gradient(sh(c, 0.08), sh(c, -0.1), 0.6); P.felt(0.9);
  P.marks('dab', { color: fleck, alpha: 0.45, size: 0.07, density: 0.5 });
  P.marks('dot', { color: sh(c, -0.4), alpha: 0.25, size: 0.02, density: 0.5 });
  P.layer((g) => { g.fillStyle = plinth; g.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.16 + 1); }, plinth, { lip: 0.8, depth: 0.7 });
  P.innerShade(sh(c, -0.6), { alpha: 0.28, blurPx: 12 });
};
/** a lit window: frame, two panes, a sill */
export const windowLayer = (P, x, y, w, h, { frame = C.trim, pane = C.window } = {}) => {
  P.layer((g) => { g.fillStyle = frame; D.rect(g, x, y, w, h, 0.06); }, frame, { lip: 0.9 });
  P.layer((g) => { g.fillStyle = pane; D.rect(g, x + w * 0.12, y + h * 0.12, w * 0.34, h * 0.72, 0.03); D.rect(g, x + w * 0.54, y + h * 0.12, w * 0.34, h * 0.72, 0.03); }, pane, { lip: 0, shadow: 0.7 });
  P.draw((g) => { g.fillStyle = '#fff6dc'; D.rect(g, x + w * 0.16, y + h * 0.56, w * 0.12, h * 0.22); });
  P.glow((g) => { g.fillStyle = '#fff'; D.rect(g, x + w * 0.12, y + h * 0.12, w * 0.34, h * 0.72); D.rect(g, x + w * 0.54, y + h * 0.12, w * 0.34, h * 0.72); });
  P.layer((g) => { g.fillStyle = sh(frame, 0.15); D.rect(g, x - w * 0.06, y - h * 0.1, w * 1.12, h * 0.1, 0.03); }, frame, { lip: 0.7 });
};
/** an arched plank door */
export const doorLayer = (P, x, y, w, h, { door = C.trim, knob = C.flowerE } = {}) => {
  P.layer((g) => { g.fillStyle = sh(door, -0.2); D.rect(g, x - w * 0.08, y, w * 1.16, h * 1.02, 0.08); }, door, { lip: 0.8 });
  P.layer((g) => { g.fillStyle = door; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + h * 0.72); g.quadraticCurveTo(x + w / 2, y + h * 1.06, x + w, y + h * 0.72); g.lineTo(x + w, y); g.closePath(); g.fill(); }, door, { lip: 1, rim: 0.5 });
  P.draw((g) => { g.fillStyle = sh(door, -0.3); D.rect(g, x + w * 0.3, y, w * 0.05, h * 0.9); D.rect(g, x + w * 0.65, y, w * 0.05, h * 0.9); g.fillStyle = knob; D.ell(g, x + w * 0.82, y + h * 0.44, w * 0.07, w * 0.07); });
};
/** roof shingles: scalloped rows laid from the eave up */
export const roofPrint = (c, rows = 4) => (P) => {
  const { box } = P;
  P.gradient(sh(c, 0.1), sh(c, -0.14), 0.5); P.felt(0.9);
  P2.scallopTiles(P, box, { color: c, rows });
  P.innerShade(sh(c, -0.6), { alpha: 0.3, blurPx: 10 });
};
/** a locomotive's painted side: boiler bands, rivets, a cab window */
export const locoSide = (c, { band = C.flowerE, win = C.window } = {}) => (P) => {
  const { box } = P;
  P.gradient(sh(c, 0.12), sh(c, -0.14), 0.6); P.felt(0.9);
  P.marks('rivet', { color: sh(c, -0.5), alpha: 0.5, size: 0.05, density: 0.5 });
  P.layer((g) => { g.fillStyle = band; g.fillRect(box.x0 - 1, box.y0 + box.h * 0.62, box.w + 2, box.h * 0.1); }, band, { lip: 0.8, depth: 0.7 });
  P.layer((g) => { g.fillStyle = sh(c, -0.25); g.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.2 + 1); }, sh(c, -0.25), { lip: 0.7 });
  P.innerShade(sh(c, -0.6), { alpha: 0.3, blurPx: 10 });
};
export const coachSide = (c, { win = C.window, band = C.cream } = {}) => (P) => {
  const { box } = P;
  P.gradient(sh(c, 0.1), sh(c, -0.14), 0.6); P.felt(0.9);
  P.layer((g) => { g.fillStyle = band; g.fillRect(box.x0 - 1, box.y0 + box.h * 0.2, box.w + 2, box.h * 0.1); }, band, { lip: 0.8 });
  const n = 4, ww = box.w / (n * 1.7);
  for (let i = 0; i < n; i++) windowLayer(P, box.x0 + box.w * 0.08 + i * (box.w * 0.84) / n, box.y0 + box.h * 0.42, ww, box.h * 0.38, { frame: sh(c, -0.3), pane: win });
  P.innerShade(sh(c, -0.6), { alpha: 0.3, blurPx: 10 });
};
