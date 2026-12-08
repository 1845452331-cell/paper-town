// paper-town / built.js: the constructions of this town that are BUILT (what is walked on or read as a volume):
// the wooden bridge over the stream, the post kiosk (a box fold) and the little steam train on the northern railway.
import * as THREE from 'three';
import { makeCard, boxFold, prismFold, crossCard, hinge } from 'papercraft/lib/paperkit-3d.js';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { C, deckPlanks, bridgeSide, wallPrint, roofPrint, windowLayer, doorLayer, locoSide, coachSide, clockFace } from './pieces.js';

const sh = P2.shade, D = P2.draw2;
const smooth01 = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const EDGE = 0.12;   // walk surfaces reach this far past their edges, so abutting decks connect

/** Printed lettering on a card (the print's y axis points up, so the text is flipped back). */
export const lettering = (P, str, x, y, size, color, { font = "Georgia, 'Times New Roman', serif", weight = 'bold' } = {}) =>
  P.draw((g) => { g.save(); g.translate(x, y); g.scale(1, -1); g.fillStyle = color; g.font = `${weight} ${size}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(str, 0, 0); g.restore(); });

// ---- the wooden bridge: two ramps on the banks, a crown panel, leaning side cards with a rail, newel posts ---------
/**
 * Frame: centre of the span on the page, span along local z (bank to bank), width along local x.
 * Put it on a hinge with { flat: 0, rest: 0 } (popup's `self: true`): it animates itself. userData.walk.heightAt(x, z).
 */
export function woodBridge({ span = 10, width = 3.2, rampAngle = 24, crownAngle = 7, rampShare = 0.55, railH = 1.15, lean = 16, paper, seed = 1, thickness = 0.08, edgeWidth = 0.06, print = {} } = {}) {
  const g = new THREE.Group(), hs = span / 2, hw = width / 2, D2R = Math.PI / 180;
  const A1 = rampAngle * D2R, A2 = crownAngle * D2R;
  const L1 = (rampShare * hs) / Math.cos(A1), z1 = hs - L1 * Math.cos(A1), h1 = L1 * Math.sin(A1), L2 = z1 / Math.cos(A2) + thickness;
  const deckH = (u) => { u = Math.abs(u); return u >= hs ? 0 : u >= z1 ? (hs - u) * Math.tan(A1) : h1 + (z1 - u) * Math.tan(A2); };
  const base = { paper, thickness, edgeWidth, pxPerUnit: print.pxPerUnit ?? 64, effects: print.effects ?? 1 };
  const wood = C.wood, deckPaint = (n) => deckPlanks(wood, n);
  const ramps = [];
  for (const s of [1, -1]) {
    const F = new THREE.Group(); F.position.set(0, 0.012, s * hs); F.rotation.y = s > 0 ? 0 : Math.PI;
    const rp = new THREE.Group(); F.add(rp);
    rp.add(makeCard(P2.shape.rect(width, L1), { ...base, seed: seed + (s > 0 ? 1 : 2), paint: deckPaint(Math.max(3, Math.round(L1 / 0.55))), folds: ['bottom', 'top'], back: 'kraft' }));
    const cp = new THREE.Group(); cp.position.set(0, L1, thickness * 0.6); rp.add(cp);
    cp.add(makeCard(P2.shape.rect(width, L2), { ...base, seed: seed + (s > 0 ? 3 : 4), paint: deckPaint(Math.max(2, Math.round(L2 / 0.55))), folds: ['bottom'], back: 'kraft' }));
    g.add(F); ramps.push({ rp, cp });
  }
  // the sides: a girder band that follows the deck line, feet on the banks, a rail above; nothing under it but water
  const sideOutline = (top, under) => {
    const ext = hs * 1.05, pts = [[-ext, 0]];
    for (let i = 0; i <= 24; i++) { const x = -hs * 0.96 + (1.92 * hs * i) / 24; pts.push([x, Math.max(0.02, deckH(x) - under)]); }
    pts.push([ext, 0]);
    for (let i = 0; i <= 24; i++) { const x = ext - (2 * ext * i) / 24; pts.push([x, deckH(x) + top * (Math.abs(x) > hs ? 0.85 : 1)]); }
    return pts;
  };
  const sideCards = [];
  for (const sg of [1, -1]) {
    for (const outer of [false, true]) {
      const F = new THREE.Group(); F.position.set(sg * (hw + 0.1 + (outer ? 0.26 : 0)), 0, 0); F.rotation.y = sg > 0 ? -Math.PI / 2 : Math.PI / 2;
      const pv = new THREE.Group(); F.add(pv);
      const card = makeCard(sideOutline(outer ? railH * 0.6 : railH, outer ? 0.22 : 0.4), { ...base, seed: seed + 10 + (sg > 0 ? 0 : 5) + (outer ? 2 : 0), paint: bridgeSide(outer ? sh(wood, -0.12) : wood, deckH), back: 'mirror', folds: ['bottom'] });
      if (outer) for (const m of [].concat(card.material)) m.color.multiplyScalar(0.82);
      pv.add(card);
      if (!outer) for (const ex of [-hs * 1.05, hs * 1.05]) {   // newel posts at both ends, facing along the span
        const post = makeCard(P2.shape.rect(0.5, railH * 1.3), { ...base, seed: seed + 30, paint: (P) => { deckPlanks(sh(wood, -0.06), 1)(P); P.layer((gg) => { gg.fillStyle = C.woodPale; gg.fillRect(P.box.x0 - 1, P.box.y1 - P.box.h * 0.16, P.box.w + 2, P.box.h * 0.16 + 1); }, C.woodPale, { lip: 0.8 }); }, folds: ['bottom'] });
        const pg = new THREE.Group(); pg.position.set(ex, 0, -0.25); pg.rotation.y = ex > 0 ? Math.PI / 2 : -Math.PI / 2; pg.add(post); pv.add(pg);
      }
      g.add(F); sideCards.push({ pv });
    }
  }
  g.userData.follow = (p) => {
    const kr = smooth01(0, 0.6, p), ks = smooth01(0.35, 1, p);
    for (const { rp, cp } of ramps) { rp.rotation.x = -Math.PI / 2 + A1 * kr; cp.rotation.x = -(A1 - A2) * kr; }
    for (const { pv } of sideCards) pv.rotation.x = -Math.PI / 2 + 0.01 + (Math.PI / 2 - 0.01 - lean * D2R) * ks;
  };
  g.userData.follow(1);
  g.userData.walk = { heightAt: (x, z) => (Math.abs(x) <= hw - 0.12 && Math.abs(z) <= hs + EDGE ? deckH(z) + thickness : null), halfSpan: hs, halfWidth: hw, deckH };
  return g;
}

// ---- the post kiosk: a box fold with this town's prints -------------------------------------------------------------
export function postKiosk({ w = 5.2, d = 4.2, wallH = 3.4, roofH = 2.3, paper, seed = 1, print = {} } = {}) {
  const front = (P) => {
    const { box } = P;
    wallPrint(C.wall)(P);
    P.layer((g) => { g.fillStyle = C.postRed; g.fillRect(box.x0 - 1, box.y0 + box.h * 0.5, box.w + 2, box.h * 0.06); }, C.postRed, { lip: 0.7, depth: 0.6 });
    P.layer((g) => { g.fillStyle = C.trim; g.fillRect(-w * 0.36, wallH * 0.66, w * 0.72, wallH * 0.2, 0.06); }, C.trim, { lip: 0.9 });
    lettering(P, 'POST', 0, wallH * 0.76, 0.46, C.cream);
    doorLayer(P, -w * 0.34, 0, 1.1, 2.0, { door: C.trim });
    windowLayer(P, w * 0.06, 1.0, 1.5, 1.15, { frame: C.trim });
    P.layer((g) => { g.fillStyle = C.woodPale; g.fillRect(w * 0.02, 0.76, 1.7, 0.22, 0.05); }, C.woodPale, { lip: 0.8 });   // the counter under the window
    P.draw((g) => { g.fillStyle = C.cream; for (let i = 0; i < 3; i++) D.rect(g, w * 0.1 + i * 0.5, 1.0, 0.34, 0.2, 0.03); g.fillStyle = C.postRed; D.rect(g, w * 0.12, 1.06, 0.3, 0.05); });
  };
  const gable = (P) => {
    const { box } = P;
    wallPrint(C.wall)(P);
    P.layer((g) => { g.fillStyle = C.postRed; g.fillRect(box.x0 - 1, box.y0 + wallH * 0.62, box.w + 2, wallH * 0.06); }, C.postRed, { lip: 0.7, depth: 0.6 });
    windowLayer(P, box.x0 + box.w * 0.34, wallH * 0.72, box.w * 0.32, wallH * 0.3, { frame: C.trim });
  };
  const g = boxFold({ w, d, wallH, roofH, overhang: 0.16, paper, seed, print, paints: { front, gable, roof: roofPrint(C.roof, 4) } });
  // a little pennant on the ridge: its own hinge, riding the roof
  const flag = makeCard(P2.fromDrawing((gg) => { D.rect(gg, -0.07, 0, 0.14, 1.5, 0.04); D.poly(gg, [[0.05, 0.95], [0.95, 1.2], [0.05, 1.45]]); }, { w: 2.0, h: 1.7, name: 'flag' }),
    { paper, thickness: 0.06, edgeWidth: 0.05, pxPerUnit: print.pxPerUnit ?? 64, effects: 1, seed: seed + 41, back: 'mirror', folds: ['bottom'],
      paint: (P) => { P.fill(C.postRed); P.layer((gg) => { gg.fillStyle = C.cream; D.ell(gg, 0.36, 1.2, 0.16, 0.16); }, C.cream, { lip: 0.9 }); P.marks('hatch', { color: sh(C.postRed, -0.3), alpha: 0.25, size: 0.05, angle: 0.4 }); } });
  const fh = hinge(flag, { at: new THREE.Vector3(0, 0, 0), yaw: 0, open: 0, size: 0.2 });
  g.userData.ridge.add(fh.group);
  const pf = g.userData.follow;
  g.userData.follow = (p) => { pf(p); fh.reset(smooth01(0.7, 1, p)); };
  g.userData.follow(1);
  return g;
}

// ---- the steam train: three folded volumes on the northern railway ---------------------------------------------------
/** A locomotive, its tender and a coach, each a folded volume (prismFold) with its own wheels, standing on the page.
 *  Frame: the train runs along local x; the camera-facing side is +z. Returns a group with userData.follow. */
export function steamTrain({ paper, seed = 1, print = {} } = {}) {
  const g = new THREE.Group(), parts = [];
  const base = { paper, thickness: 0.08, edgeWidth: 0.06, pxPerUnit: print.pxPerUnit ?? 64, effects: print.effects ?? 1 };
  const add = (node) => { parts.push(node); g.add(node); return node; };
  const box = (L, Dp, h, paints, roof = 'flat', s = 1) => prismFold([[-L / 2, 0], [L / 2, 0], [L / 2, -Dp], [-L / 2, -Dp]], { h, roof, paper, seed: seed + s * 17, print, paints, center: true });
  const wheel = (r, c = C.postRed) => makeCard(P2.fromDrawing((gg) => { D.ell(gg, 0, r, r, r); D.rect(gg, -r * 0.5, 0, r, r * 0.6); }, { w: r * 2.1, h: r * 2.1, name: 'wheel' }),
    { ...base, seed: seed + 60 + Math.round(r * 10), back: 'mirror', folds: ['bottom'],
      paint: (P) => { P.fill(c); P.layer((gg) => { gg.fillStyle = sh(c, -0.3); D.ell(gg, 0, r, r * 0.72, r * 0.72); }, sh(c, -0.3), { lip: 0.8 }); P.layer((gg) => { gg.fillStyle = C.flowerE; D.ell(gg, 0, r, r * 0.26, r * 0.26); }, C.flowerE, { lip: 0.9 }); P.marks('tick', { color: sh(c, -0.5), alpha: 0.4, size: 0.05, angle: 0.8 }); } });
  const wheels = (node, xs, r, z) => { for (const x of xs) for (const s of [1, -1]) { const w = wheel(r); w.position.set(x, 0, z * s); node.add(w); } };
  // the locomotive: a red boiler, a dark cab, a chimney and a dome on the boiler's lid
  const lid = (c, coal = false) => (P) => {
    const { box } = P;
    P.gradient(sh(c, 0.14), sh(c, -0.12), 0.5); P.felt(0.9);
    P.marks('rivet', { color: sh(c, 0.45), alpha: 0.4, size: 0.05, density: 0.6 });
    if (coal) { P.layer((g) => { g.fillStyle = C.ink; for (let i = 0; i < 14; i++) D.ell(g, box.x0 + box.w * (0.1 + 0.8 * ((i * 7) % 10) / 10), box.y0 + box.h * (0.2 + 0.6 * ((i * 3) % 7) / 7), 0.26, 0.2); }, C.ink, { lip: 0.6, shadow: 0.5 }); }
    P.innerShade(sh(c, -0.6), { alpha: 0.3, blurPx: 10 });
  };
  const loco = add(box(4.6, 2.1, 1.9, { wall: [locoSide(C.roof, { band: C.flowerE }), locoSide(C.roof, { band: C.flowerE }), locoSide(sh(C.roof, -0.12), { band: C.flowerE }), locoSide(sh(C.roof, -0.12), { band: C.flowerE })], roof: lid('#6e6258') }, 'flat', 1));
  wheels(loco, [-1.5, 0, 1.5], 0.62, 1.1);
  const cab = add(box(1.9, 2.3, 2.9, { wall: [(P) => { locoSide(C.trim)(P); windowLayer(P, -0.55, 1.5, 1.1, 0.9, { frame: C.cream }); }], roof: lid('#6e6258') }, 'flat', 2));
  cab.position.x = -3.2;
  wheels(cab, [0], 0.62, 1.2);
  const stack = (pts, paint, x, z = 0, s = 3, top = 0) => {
    const node = crossCard(pts, { ...base, seed: seed + 70 + s, paint, back: 'mirror' });
    const h = hinge(node, { at: new THREE.Vector3(x, 0, z), yaw: 0, open: 0, size: 0.2 });
    loco.userData.top.add(h.group);
    parts.push({ userData: { follow: (p) => { h.reset(smooth01(0.6, 1, p)); node.userData.follow(smooth01(0.6, 1, p)); } } });
    if (top) g.userData.chimney = { object: node.children[0] || node, offset: [0, top, 0] };
  };
  const chimney = P2.fromDrawing((gg) => { D.rect(gg, -0.4, 0, 0.8, 1.5, 0.1); D.rect(gg, -0.62, 1.3, 1.24, 0.44, 0.12); }, { w: 1.4, h: 1.9, name: 'chimney' });
  stack(chimney, (P) => { P.gradient(sh(C.iron, 0.16), sh(C.iron, -0.1), 0.5); P.felt(0.9); P.layer((g) => { g.fillStyle = C.flowerE; g.fillRect(P.box.x0 - 1, 1.22, P.box.w + 2, 0.2); }, C.flowerE, { lip: 0.8 }); P.marks('rivet', { color: sh(C.iron, 0.4), alpha: 0.35, size: 0.05 }); }, 1.5, 0, 3, 1.75);
  const dome = P2.fromDrawing((gg) => { D.ell(gg, 0, 0.5, 0.5, 0.5); D.rect(gg, -0.5, 0, 1.0, 0.5); }, { w: 1.5, h: 1.4, name: 'dome' });
  stack(dome, (P) => { P.gradient(C.flowerE, sh(C.flowerE, -0.2), 0.6); P.felt(0.9); P.marks('rivet', { color: sh(C.flowerE, -0.4), alpha: 0.4, size: 0.05 }); }, 0.1, 0, 4);
  loco.userData.chimneyTop = [1.5, 1.9 + 1.5, 0];   // where the smoke rises from (in the train's frame)
  // the tender
  const tender = add(box(3.2, 2.0, 1.6, { wall: [locoSide(C.trim, { band: C.cream }), locoSide(C.trim, { band: C.cream }), locoSide(sh(C.trim, -0.12), { band: C.cream }), locoSide(sh(C.trim, -0.12), { band: C.cream })], roof: lid('#6e6258', true) }, 'flat', 5));
  tender.position.x = -6.2;
  wheels(tender, [-0.8, 0.8], 0.5, 1.05);
  // the coach
  const coach = add(box(5.4, 2.2, 2.4, { wall: [coachSide(C.cream), coachSide(C.cream), coachSide(sh(C.cream, -0.08)), coachSide(sh(C.cream, -0.08))], roof: roofPrint(C.trim, 3) }, 'flat', 6));
  coach.position.x = -11.0;
  wheels(coach, [-1.7, 1.7], 0.5, 1.15);
  g.userData.follow = (p) => { for (const n of parts) n.userData.follow?.(p); };
  g.userData.follow(1);
  return g;
}

// ---- the two hot-topic districts: the future lab and the global forum hall ------------------------------------------
/** The future lab: a flat-roofed prism (a white box with a teal band), a dish on the roof, a sign over the door. */
export function futureLab({ w = 6.2, d = 3.4, h = 3.8, paper, seed = 1, print = {} } = {}) {
  const base = { paper, thickness: 0.08, edgeWidth: 0.06, pxPerUnit: print.pxPerUnit ?? 64, effects: print.effects ?? 1 };
  const shell = '#eef2f0';
  const wall = (P) => {
    const { box } = P;
    wallPrint(shell, { plinth: C.stoneB })(P);
    P.layer((g) => { g.fillStyle = C.trim; g.fillRect(box.x0 - 1, box.y0 + box.h * 0.74, box.w + 2, box.h * 0.07); }, C.trim, { lip: 0.7, depth: 0.6 });
  };
  const front = (P) => {
    const { box } = P, cx = box.x0 + box.w / 2;          // a prism wall's print runs from the corner, so its middle is half a width in
    wall(P);
    P.layer((g) => { g.fillStyle = C.trim; D.rect(g, cx - 2.2, h * 0.8, 4.4, 0.6, 0.08); }, C.trim, { lip: 0.9 });
    lettering(P, 'FUTURE LAB', cx, h * 0.8 + 0.3, 0.36, C.cream);
    doorLayer(P, cx - 0.7, 0, 1.4, 2.2, { door: C.trim });
    windowLayer(P, cx - w * 0.45, 0.9, 1.25, 1.7, { frame: C.trim });
    windowLayer(P, cx + w * 0.45 - 1.25, 0.9, 1.25, 1.7, { frame: C.trim });
    P.draw((g) => { g.fillStyle = C.window; for (let i = 0; i < 3; i++) D.rect(g, cx - 0.45 + i * 0.34, 2.42, 0.2, 0.12, 0.03); });
  };
  const side = (P) => { wall(P); windowLayer(P, P.box.x0 + P.box.w * 0.3, 1.0, P.box.w * 0.4, 1.3, { frame: C.trim }); };
  const roof = (P) => { P.gradient(sh('#dfe6e4', 0.1), sh('#dfe6e4', -0.1), 0.5); P.felt(0.9); P.marks('rivet', { color: sh('#dfe6e4', -0.4), alpha: 0.3, size: 0.05 }); P.innerShade(sh('#dfe6e4', -0.6), { alpha: 0.28, blurPx: 10 }); };
  const g = prismFold([[-w / 2, 0], [w / 2, 0], [w / 2, -d], [-w / 2, -d]], { h, roof: 'flat', paper, seed, print, center: true, paints: { wall: [front, side, side, side], roof } });
  // a dish on the roof: its own hinge, riding the lid
  const dish = makeCard(P2.fromDrawing((gg) => { D.rect(gg, -0.07, 0, 0.14, 1.05, 0.03); D.poly(gg, [[-0.8, 1.5], [0.8, 1.5], [0.3, 0.95], [-0.3, 0.95]]); D.ell(gg, 0, 1.5, 0.8, 0.14); }, { w: 1.8, h: 1.8, name: 'dish' }),
    { ...base, seed: seed + 71, back: 'mirror', folds: ['bottom'], paint: (P) => { P.fill(C.cream); P.layer((gg) => { gg.fillStyle = C.trim; D.ell(gg, 0, 1.5, 0.5, 0.08); }, C.trim, { lip: 0.8 }); P.marks('rivet', { color: sh(C.cream, -0.4), alpha: 0.3, size: 0.05 }); } });
  const dh = hinge(dish, { at: new THREE.Vector3(w * 0.22, 0, -d * 0.15), yaw: 0, open: 0, size: 0.3 });
  g.userData.top.add(dh.group);
  const pf = g.userData.follow;
  g.userData.follow = (p) => { pf(p); dh.reset(smooth01(0.72, 1, p)); };
  g.userData.follow(1);
  return g;
}

/** The global forum hall: a box fold with a green roof, a sign over the door and a row of little flags under it. */
export function greenHall({ w = 5.6, d = 3.4, wallH = 3.6, roofH = 1.8, paper, seed = 1, print = {} } = {}) {
  const front = (P) => {
    const { box } = P;
    wallPrint(C.wall, { plinth: C.stoneB })(P);
    P.layer((g) => { g.fillStyle = C.leafD; g.fillRect(box.x0 - 1, box.y0 + box.h * 0.5, box.w + 2, box.h * 0.05); }, C.leafD, { lip: 0.7, depth: 0.6 });
    P.layer((g) => { g.fillStyle = C.leafB; D.rect(g, -2.1, wallH * 0.78, 4.2, 0.6, 0.08); }, C.leafB, { lip: 0.9 });
    lettering(P, 'GLOBAL FORUM', 0, wallH * 0.78 + 0.3, 0.32, C.cream);
    doorLayer(P, -0.7, 0, 1.4, 2.2, { door: C.leafB });
    windowLayer(P, -w * 0.45, 0.9, 1.2, 1.7, { frame: C.leafB });
    windowLayer(P, w * 0.45 - 1.2, 0.9, 1.2, 1.7, { frame: C.leafB });
    const cols = [C.postRed, C.flowerE, C.trim, C.leafC, C.postRed], fw = 0.34, gap = 0.14, x0 = -(cols.length * fw + (cols.length - 1) * gap) / 2;
    P.draw((g) => { g.fillStyle = C.ink; D.rect(g, x0 - 0.08, 2.58, cols.length * fw + (cols.length - 1) * gap + 0.16, 0.05); cols.forEach((c, i) => { g.fillStyle = c; D.rect(g, x0 + i * (fw + gap), 2.3, fw, 0.3, 0.03); }); });
  };
  const gable = (P) => { const { box } = P; wallPrint(C.wall, { plinth: C.stoneB })(P); windowLayer(P, box.x0 + box.w * 0.32, wallH * 0.62, box.w * 0.36, wallH * 0.26, { frame: C.leafB }); };
  const g = boxFold({ w, d, wallH, roofH, overhang: 0.2, paper, seed, print, paints: { front, gable, roof: roofPrint(C.leafD, 5) } });
  return g;
}

// ---- the three new districts: the corner cafe, the clock-tower library, the steam station ---------------------------
/** A box-fold cafe: a striped awning leaning out over the counter window, a sign over the door. userData.follow. */
export function cafeHouse({ w = 6.4, d = 4.4, wallH = 3.6, roofH = 2.2, paper, seed = 1, print = {} } = {}) {
  const base = { paper, thickness: 0.08, edgeWidth: 0.06, pxPerUnit: print.pxPerUnit ?? 64, effects: print.effects ?? 1 };
  const front = (P) => {
    const { box } = P;
    wallPrint(C.wall)(P);
    P.layer((g) => { g.fillStyle = C.trim; g.fillRect(box.x0 - 1, box.y0 + box.h * 0.2, box.w + 2, box.h * 0.05); }, C.trim, { lip: 0.7, depth: 0.6 });
    P.layer((g) => { g.fillStyle = C.trim; D.rect(g, -1.7, wallH * 0.69, 3.4, 0.56, 0.08); }, C.trim, { lip: 0.9 });
    lettering(P, 'CAFE', 0, wallH * 0.69 + 0.28, 0.42, C.cream);
    doorLayer(P, -w * 0.4, 0, 1.15, 2.05, { door: C.postRed });
    windowLayer(P, -w * 0.14, 1.05, w * 0.5, 1.4, { frame: C.trim });
    P.layer((g) => { g.fillStyle = C.woodPale; g.fillRect(-w * 0.16, 0.78, w * 0.54, 0.24, 0.05); }, C.woodPale, { lip: 0.8 });
    P.draw((g) => { g.fillStyle = C.cream; for (let i = 0; i < 3; i++) D.rect(g, -w * 0.1 + i * 0.62, 1.04, 0.32, 0.24, 0.04); g.fillStyle = C.postRed; for (let i = 0; i < 3; i++) D.rect(g, -w * 0.1 + i * 0.62, 1.12, 0.32, 0.05); });
    P.draw((g) => { g.fillStyle = C.ink; g.font = `bold 0.26px Georgia, 'Times New Roman', serif`; g.textAlign = 'center'; g.save(); g.translate(w * 0.11, 0.5); g.scale(1, -1); g.fillText('open 7 - 19', 0, 0); g.restore(); });
  };
  const gable = (P) => { const { box } = P; wallPrint(C.wall)(P); windowLayer(P, box.x0 + box.w * 0.3, wallH * 0.62, box.w * 0.4, wallH * 0.26, { frame: C.trim }); };
  const g = boxFold({ w, d, wallH, roofH, overhang: 0.18, paper, seed, print, paints: { front, gable, roof: roofPrint(C.autumnC, 4) } });
  // the awning: a striped card hinged on the wall above the counter, leaning out over the terrace
  const aw = makeCard(P2.shape.rect(w * 0.62, 0.95), { ...base, seed: seed + 61, back: 'mirror', folds: ['top'],
    paint: (P) => {
      P.gradient(C.cream, sh(C.cream, -0.1), 0.5); P.felt(0.9);
      P.layer((gg) => { for (let i = 0; i < 6; i++) { gg.fillStyle = i % 2 ? C.postRed : C.cream; gg.fillRect(P.box.x0 + (P.box.w * i) / 6, P.box.y0 - 1, P.box.w / 6, P.box.h + 2); } }, C.postRed, { lip: 0.6, depth: 0.5 });
      P.innerShade(sh(C.cream, -0.6), { alpha: 0.25, blurPx: 8 });
    } });
  aw.position.y = -0.95;
  const ah = new THREE.Group(); ah.position.set(w * 0.11, wallH * 0.66, 0.1); ah.add(aw); g.add(ah);
  const pf = g.userData.follow;
  g.userData.follow = (p) => { pf(p); const k = smooth01(0.72, 1, p); ah.rotation.x = -1.12 * k; ah.position.z = 0.1 + 0.06 * k; };
  g.userData.follow(1);
  return g;
}

/** The clock-tower library: a wide box-fold hall with a square tower (a pyramid-roofed prism) standing beside it. */
export function clockLibrary({ w = 7.5, d = 5, wallH = 4.2, roofH = 2.4, towerW = 2.5, towerH = 8.6, paper, seed = 1, print = {} } = {}) {
  const front = (P) => {
    const { box } = P;
    wallPrint(C.wall, { plinth: C.stoneB })(P);
    P.layer((g) => { g.fillStyle = C.postRed; g.fillRect(box.x0 - 1, box.y0 + box.h * 0.56, box.w + 2, box.h * 0.045); }, C.postRed, { lip: 0.7, depth: 0.6 });
    P.layer((g) => { g.fillStyle = C.stone; g.fillRect(-1.25, 0, 2.5, 0.3, 0.04); }, C.stone, { lip: 0.8 });
    doorLayer(P, -0.7, 0.3, 1.4, 2.25, { door: C.trim });
    windowLayer(P, -w * 0.44, 0.9, 1.35, 2.3, { frame: C.trim });
    windowLayer(P, w * 0.44 - 1.35, 0.9, 1.35, 2.3, { frame: C.trim });
    P.layer((g) => { g.fillStyle = C.trim; D.rect(g, -1.9, wallH * 0.74, 3.8, 0.62, 0.08); }, C.trim, { lip: 0.9 });
    lettering(P, 'LIBRARY', 0, wallH * 0.74 + 0.31, 0.42, C.cream);
  };
  const gable = (P) => { const { box } = P; wallPrint(C.wall, { plinth: C.stoneB })(P); windowLayer(P, box.x0 + box.w * 0.32, wallH * 0.7, box.w * 0.36, wallH * 0.26, { frame: C.trim }); };
  const hall = boxFold({ w, d, wallH, roofH, overhang: 0.2, paper, seed, print, paints: { front, gable, roof: roofPrint(C.trim, 5) } });
  const towerFront = (P) => {
    const { box } = P, cx = box.x0 + box.w / 2;          // a prism wall's print runs from the corner, so its middle is half a width in
    wallPrint(C.wall, { plinth: C.stoneB })(P);
    P.layer((g) => { g.fillStyle = C.postRed; g.fillRect(box.x0 - 1, box.y0 + box.h * 0.34, box.w + 2, box.h * 0.022); }, C.postRed, { lip: 0.7, depth: 0.6 });
    windowLayer(P, cx - 0.45, 1.3, 0.9, 1.5, { frame: C.trim });
    windowLayer(P, cx - 0.45, 3.7, 0.9, 1.2, { frame: C.trim });
    clockFace(P, cx, 6.7, 1.0);
  };
  const towerSide = (P) => { const { box } = P, cx = box.x0 + box.w / 2; wallPrint(C.wall, { plinth: C.stoneB })(P); windowLayer(P, cx - 0.4, 3.7, 0.8, 1.2, { frame: C.trim }); };
  const tower = prismFold([[-towerW / 2, 0], [towerW / 2, 0], [towerW / 2, -towerW], [-towerW / 2, -towerW]], { h: towerH, roof: 'pyramid', roofH: 2.6, paper, seed: seed + 40, print, center: true,
    paints: { wall: [towerFront, towerSide, towerSide, towerSide], roof: roofPrint(C.trimB, 3) } });
  const g = new THREE.Group();
  tower.position.set(-w / 2 - 0.15 - towerW / 2, 0, -(d - towerW / 2 + 0.15));   // set back beside the hall's left gable
  g.add(hall, tower);
  g.userData.follow = (p) => { hall.userData.follow(p); tower.userData.follow(p); };
  g.userData.follow(1);
  return g;
}

/** The steam station: a long low box fold with a ticket window, an arched door and a clock in the gable. */
export function steamStation({ w = 6.2, d = 3.0, wallH = 3.2, roofH = 1.6, paper, seed = 1, print = {} } = {}) {
  const front = (P) => {
    const { box } = P;
    wallPrint(C.wall)(P);
    P.layer((g) => { g.fillStyle = C.coat; g.fillRect(box.x0 - 1, box.y0 + box.h * 0.3, box.w + 2, box.h * 0.06); }, C.coat, { lip: 0.7, depth: 0.6 });
    P.layer((g) => { g.fillStyle = C.coat; D.rect(g, -1.9, wallH * 0.74, 3.8, 0.6, 0.08); }, C.coat, { lip: 0.9 });
    lettering(P, 'STATION', 0, wallH * 0.74 + 0.3, 0.4, C.cream);
    doorLayer(P, -0.75, 0, 1.5, 2.1, { door: C.coat });
    windowLayer(P, w * 0.2, 1.0, 1.5, 1.15, { frame: C.coat });
    P.layer((g) => { g.fillStyle = C.woodPale; g.fillRect(w * 0.18, 0.76, 1.7, 0.24, 0.05); }, C.woodPale, { lip: 0.8 });
    P.draw((g) => { g.fillStyle = C.cream; D.rect(g, w * 0.24, 1.04, 0.5, 0.3, 0.03); g.fillStyle = C.ink; D.rect(g, w * 0.26, 1.2, 0.3, 0.05); });
    P.layer((g) => { g.fillStyle = C.wood; D.rect(g, -w * 0.44, 0.4, 1.3, 0.2, 0.05); D.rect(g, -w * 0.44, 0.72, 1.3, 0.18, 0.05); }, C.wood, { lip: 0.8 });
    P.draw((g) => { g.fillStyle = C.woodDark; D.rect(g, -w * 0.42, 0, 0.12, 0.86); D.rect(g, -w * 0.44 + 1.14, 0, 0.12, 0.86); });
  };
  const gable = (P) => { const { box } = P; wallPrint(C.wall)(P); clockFace(P, box.x0 + box.w / 2, wallH + roofH * 0.36, 0.48, { ring: C.coat }); };
  const g = boxFold({ w, d, wallH, roofH, overhang: 0.22, paper, seed, print, paints: { front, gable, roof: roofPrint(C.coat, 4) } });
  // the gable clocks are edge-on from the front, so a station clock stands on the ridge on its own little hinge
  const base = { paper, thickness: 0.07, edgeWidth: 0.05, pxPerUnit: print.pxPerUnit ?? 64, effects: print.effects ?? 1 };
  const clock = makeCard(P2.fromDrawing((gg) => { D.rect(gg, -0.08, 0, 0.16, 1.05, 0.03); D.ell(gg, 0, 1.55, 0.66, 0.66); }, { w: 1.5, h: 2.3, name: 'station clock' }),
    { ...base, seed: seed + 71, back: 'mirror', folds: ['bottom'], paint: (P) => { P.fill(C.coat); clockFace(P, 0, 1.55, 0.62, { ring: C.coat }); } });
  const ch = hinge(clock, { at: new THREE.Vector3(0, 0, 0), yaw: 0, open: 0, size: 0.3 });
  g.userData.ridge.add(ch.group);
  const pf = g.userData.follow;
  g.userData.follow = (p) => { pf(p); ch.reset(smooth01(0.72, 1, p)); };
  g.userData.follow(1);
  return g;
}
