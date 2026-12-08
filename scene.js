// paper-town / scene.js: 纸上小镇 · 四六级英语漫游 — step 1: the whole world's ground (grass, flagstone paths, the stream, the
// northern railway), the south-west post-garden in full, and the walking hero.
//
// PAPER SPEC (references/SKILL.md section 5)
//   BRIEF    an open papercraft town on a sunny spring-autumn day; step 1 shows the terrain and the post garden.
//   SUBJECT  a student (the hero) walking from the post kiosk over the wooden bridge towards the railway.
//   STOCK    warm cream cardstock; every piece a flat sheet with thickness, dead matte.
//   PALETTE  muted paper greens on a pale yellow-green ground; cream flagstones; blue-green water; red accents
//            (mushrooms, postbox, roofs); the hero in mustard and denim so he reads on the grass (pieces.js: C).
//   LIGHT    one low warm key from the left, a frontal fill, warm amber shadows (light.leak).
//   LENS     26 degree long lens, 47 degrees down, tilt-shift band across the middle, blurred foreground flowers.
//   GROUND   one printed sheet: watercolour washes, torn regions (paths, water, ballast, beds), marks in drifts.
//   LAYOUT   the stream is the leading line (top left to bottom right); the path crosses it ONCE, on the bridge;
//            the railway runs along the north; the post garden sits in the south-west corner.
//   MOTION   hinges with springy overshoot; the hero's limbs swing with the distance walked.
//   LIFE     falling petals, a flock of paper birds, butterflies at the flower beds, steam from the locomotive.
//   TYPES    crossed trees (6 species), layered bush stacks, facing cards, a box fold (kiosk), folded volumes (train),
//            built ground (the bridge).
//   SOUND    the harness's paper flaps and footsteps.
//   BANNED   gloss, grey shadows, zero thickness, edge-on slivers, even white edges, raised terrain, HUD panels.
//   QA       scripts/capture.py + scripts/measure.py; __papercraft.clips() for the hero.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, layeredCard, clusterLayout } from 'papercraft/lib/paperkit-3d.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { createHarness } from './harness.js';
import * as K from './pieces.js';
import { C } from './pieces.js';
import { woodBridge, postKiosk, steamTrain, cafeHouse, clockLibrary, steamStation, futureLab, greenHall } from './built.js';
import { createGame } from './game.js';

const D = P2.draw2, sh = P2.shade;
const HERO_SCALE = 1.45;   // the doll is drawn ~2.9 units tall; 4.2 on the page, 6-10 % of the frame's height
let rnd = P2.rng(101);
const between = (a, b) => a + rnd() * (b - a);

// ---- 1. the world's lines: the stream, the paths, the railway (one spec drives print and placement) ------------------
const streamLine = P2.pathLine([[-52, -46], [-36, -30], [-22, -17], [-9, -6], [1, 1], [13, 10], [27, 21], [44, 38]], { step: 0.5 });
const STREAM_HALF = 2.1;
const BRIDGE = { x: 1, z: 1, yaw: -0.628, span: 10.4, width: 3.2 };
const westPath = P2.pathLine([[-34, 15], [-24, 11.5], [-15, 8.6], [-7.5, 6.6], [-2.06, 5.2]], { step: 0.4 });
const eastPath = P2.pathLine([[4.06, -3.2], [9, -5.8], [13.5, -9.5], [16.4, -12.4], [18.0, -11.4]], { step: 0.4 });
const branchPath = P2.pathLine([[13.5, -9.5], [19, -8.5], [25, -5.5], [31, -1]], { step: 0.4 });
const cafePath = P2.pathLine([[13.5, -9.5], [11.2, -5.6], [9.8, -1.4], [10.4, 3.0], [12.2, 4.4]], { step: 0.4 });
const libraryPath = P2.pathLine([[4.06, -3.2], [1.6, -5.6], [-0.6, -6.8]], { step: 0.4 });
// the two hot-topic districts: the future lab north of the crossroads, the global forum hall on the east bank
const futurePath = P2.pathLine([[9, -5.8], [9.2, -7.4], [9.5, -10.2]], { step: 0.4 });
const greenPath = P2.pathLine([[17.6, -8.8], [19.3, -6.4], [19.6, -2.6], [19.8, 0.6], [20.6, 2.4]], { step: 0.4 });
// the flagstone aprons of the districts: the library courtyard, the cafe terrace, the station forecourt, the lab's yard, the hall's plaza
const APRONS = [
  { x0: -6.2, z0: -8.7, x1: 2.6, z1: -6.2, keep: (x, z) => streamLine.dist(x, z) > STREAM_HALF + 1.0 },
  { x0: 12, z0: 2.7, x1: 18.4, z1: 6.2 },
  { x0: 17.4, z0: -13.0, x1: 24.6, z1: -10.2 },
  { x0: 6.5, z0: -12.4, x1: 12.7, z1: -10.2 },
  { x0: 20.8, z0: 1.6, x1: 26.4, z1: 4.0 },
];
const inApron = (x, z, m = 0) => APRONS.some((a) => x > a.x0 - m && x < a.x1 + m && z > a.z0 - m && z < a.z1 + m);
const railLine = P2.pathLine([[-16, -18.3], [-6, -17.7], [4, -18.1], [16, -17.5], [30, -17.9], [50, -17.6]], { step: 0.4 });
const GARDEN = { x0: -26, x1: -10, z0: -4, z1: 8 };
const HERO_AT = [-11.6, 7.6];
const TRAIN_AT = [14, -17.7];

// phones and tablets: print at 0.6 (a third of the pixels), so the same world fits in their memory and builds sooner,
// and bring the lens closer on a tall frame, which would otherwise show half a screen of blurred foreground.
// ?full forces the desktop quality on a phone
const MOBILE = typeof matchMedia === 'function' && (matchMedia('(pointer: coarse)').matches || innerWidth < 700) && !new URLSearchParams(location.search).has('full');
const RES0 = MOBILE ? 0.6 : 1;

const H = createHarness({
  ground: C.ground, stock: '#f8f1e4',
  view: { pitch: 47, dist: 66, fov: 26, target: [0, 1.5, -5], follow: [9.3, -9], ...(MOBILE ? { closer: 1.6 } : {}) },
  testView: { dist: 38, target: [-10, 1.5, 2] },
  bounds: { x0: -64, x1: 64, z0: -62, z1: 38 },
  play: true, subject: HERO_AT, focus: [BRIDGE.x, 1.5, BRIDGE.z - 2], heroHeight: 4.2,
  walkArea: { x0: -22, x1: 28, z0: -17, z1: 10 },   // the walking camera follows him all over the town (no camBox)
  light: { leak: '#a8602a' },
  walk: { step: 1.4, radius: 0.7 },
  autoOpen: false,   // the world rises on a cue (and the cover opens it), so a click never folds it by accident
});
const { walk, flags } = H;
let RES = RES0;
const popup = (pts, paint, o = {}) => H.popup(pts, paint, { res: RES, ...o });

// ---- 2. the printed ground ------------------------------------------------------------------------------------------
const samples = (line, step) => {                     // points every `step` along a polyline, with the tangent angle
  const out = []; let need = 0;
  for (let i = 0; i < line.pts.length - 1; i++) {
    const [ax, az] = line.pts[i], [bx, bz] = line.pts[i + 1], L = Math.hypot(bx - ax, bz - az), ang = Math.atan2(bz - az, bx - ax);
    for (let t = need; t < L; t += step) out.push([ax + ((bx - ax) * t) / L, az + ((bz - az) * t) / L, ang]);
    need = (need - L) % step; if (need < 0) need += step;
  }
  return out;
};
const offsetLine = (pts, d) => pts.map(([x, z], i) => { const [ax, az] = pts[Math.max(0, i - 1)], [bx, bz] = pts[Math.min(pts.length - 1, i + 1)], tx = bx - ax, tz = bz - az, n = Math.hypot(tx, tz) || 1; return [x - (tz / n) * d, z + (tx / n) * d]; });
H.printGround(({ g, ppu, X, Z, rnd: r2, washes, torn, bandOf, line, drifts, water }) => {
  const G = H.bounds;
  washes([C.washA, C.washB, C.washC, C.washA, C.washB]);
  // darker turf patches (torn paper, never an airbrushed band)
  for (const [x, z, w, d, a] of [[-30, -8, 12, 7, 0.3], [18, -14, 10, 6, -0.2], [22, 6, 12, 7, 0.15], [-6, 16, 11, 6, -0.1], [-18, -22, 12, 6, 0.1]]) {
    const ca = Math.cos(a), sa = Math.sin(a), corner = ([u, v]) => [x + u * ca - v * sa, z + u * sa + v * ca];
    torn([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(corner), P2.rgba(C.turf, 0.55));
  }
  // the stream: a pale torn bank, blue-green water, a deeper channel, ripples along the flow
  water(bandOf(streamLine.pts, STREAM_HALF), { colors: [C.water, C.waterDeep], rim: C.waterRim, rimPts: bandOf(streamLine.pts, STREAM_HALF + 0.55), deepPts: bandOf(streamLine.pts, STREAM_HALF * 0.45), markColor: P2.rgba(C.foam, 0.85), flow: 0.63, density: 1.4 });
  // the railway: ballast, sleepers, two rails
  torn(bandOf(railLine.pts, 1.5), C.ballast);
  for (const [x, z, a] of samples(railLine, 0.9)) {
    g.save(); g.translate(X(x), Z(z)); g.rotate(a);
    g.fillStyle = C.tie; g.beginPath(); g.roundRect(-0.2 * ppu, -1.2 * ppu, 0.4 * ppu, 2.4 * ppu, 0.06 * ppu); g.fill();
    g.fillStyle = P2.rgba(sh(C.tie, -0.35), 0.6); g.fillRect(-0.2 * ppu, -1.2 * ppu, 0.07 * ppu, 2.4 * ppu);
    g.restore();
  }
  for (const d of [-0.68, 0.68]) { line(offsetLine(railLine.pts, d), 0.2, C.rail); line(offsetLine(railLine.pts, d - 0.04), 0.06, C.railLit); }
  // the flagstone paths: a mortar bed, then irregular slabs in three tones
  const slab = (x, z, a, w, d, col) => { g.save(); g.translate(X(x), Z(z)); g.rotate(a); g.fillStyle = col; g.beginPath(); g.roundRect((-w / 2) * ppu, (-d / 2) * ppu, w * ppu, d * ppu, 0.16 * ppu); g.fill(); g.strokeStyle = P2.rgba('#fff8e6', 0.5); g.lineWidth = 0.05 * ppu; g.stroke(); g.restore(); };
  const tones = [C.path, C.stone, C.stoneB, C.path, C.stone];
  for (const a of APRONS) torn([[a.x0, a.z0], [a.x1, a.z0], [a.x1, a.z1], [a.x0, a.z1]], C.stoneGap);   // the beds first, so the slabs never erase a path
  for (const [ln, half] of [[westPath, 1.55], [eastPath, 1.55], [branchPath, 1.35], [cafePath, 1.2], [libraryPath, 1.2], [futurePath, 1.2], [greenPath, 1.0]]) {
    torn(bandOf(ln.pts, half), C.stoneGap);
    for (const [x, z, a] of samples(ln, 1.12)) {
      const nx = -Math.sin(a), nz = Math.cos(a), split = (r2() - 0.5) * 0.5;
      for (const [o0, o1] of [[-half + 0.12, split - 0.07], [split + 0.07, half - 0.12]]) {
        const mid = (o0 + o1) / 2, w = (o1 - o0) * (0.94 + r2() * 0.06), d = 0.96 + r2() * 0.12;
        slab(x + nx * mid + (r2() - 0.5) * 0.08, z + nz * mid + (r2() - 0.5) * 0.08, a + (r2() - 0.5) * 0.06, d, w, tones[Math.floor(r2() * tones.length)]);
      }
    }
    for (const sd of [-1, 1]) line(offsetLine(ln.pts, sd * (half + 0.2)), 0.34, P2.rgba(sh(C.turfDark, -0.1), 0.24));   // a darker fringe just outside
  }
  // the aprons of the three new districts
  for (const a of APRONS) {
    const nx = Math.max(1, Math.round((a.x1 - a.x0) / 1.5)), nz = Math.max(1, Math.round((a.z1 - a.z0) / 1.1)), w = (a.x1 - a.x0) / nx, d = (a.z1 - a.z0) / nz;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const x = a.x0 + (i + 0.5) * w + (r2() - 0.5) * 0.08, z = a.z0 + (j + 0.5) * d + (r2() - 0.5) * 0.08;
      if (a.keep && !a.keep(x, z)) continue;
      slab(x, z, (r2() - 0.5) * 0.06, w - 0.12, d - 0.12, tones[Math.floor(r2() * tones.length)]);
    }
  }
  // the kiosk's forecourt: a flagstone apron between the kiosk and the path
  torn([[-23, 2.4], [-12.4, 2.6], [-12.2, 7.4], [-22.8, 7.6]], C.stoneGap);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) {
    const w = 1.6, d = 1.15, x = -22.2 + i * w + (j % 2) * 0.4 + (r2() - 0.5) * 0.1, z = 3.1 + j * d + (r2() - 0.5) * 0.08;
    if (x > -12.9) continue;
    slab(x, z, (r2() - 0.5) * 0.08, w - 0.12, d - 0.12, tones[Math.floor(r2() * tones.length)]);
  }
  // the garden's flower beds: torn soil patches
  for (const [x, z, w, d] of [[-24.5, 0.2, 3.2, 4.6], [-13.6, 0.4, 3.4, 4.2], [-18, -2.2, 8, 2.2]]) torn([[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]], P2.rgba(C.bed, 0.85), P2.rgba(C.bedDark, 0.5));
  // grass ticks and small flowers, gathered in drifts, never on the water, the paths or the track
  drifts((x, y) => {
    const wx = x / ppu + G.x0, wz = y / ppu + G.z0;
    if (streamLine.dist(wx, wz) < STREAM_HALF + 0.9 || westPath.dist(wx, wz) < 1.9 || eastPath.dist(wx, wz) < 1.9 || branchPath.dist(wx, wz) < 1.7 || cafePath.dist(wx, wz) < 1.5 || libraryPath.dist(wx, wz) < 1.5 || railLine.dist(wx, wz) < 1.9) return;
    if (futurePath.dist(wx, wz) < 1.5 || greenPath.dist(wx, wz) < 1.3) return;
    if (wx > -23 && wx < -12.3 && wz > 2.3 && wz < 7.7) return;
    if (inApron(wx, wz, 0.2)) return;
    if (r2() < 0.72) { g.strokeStyle = P2.rgba(r2() < 0.5 ? '#7d9a52' : '#96aa66', 0.7); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r2() - 0.5) * 3, y - 4 - r2() * 5); g.stroke(); }
    else { g.fillStyle = r2() < 0.5 ? C.cream : r2() < 0.5 ? C.flowerA : C.flowerC; for (let q = 0; q < 5; q++) { const t = (q / 5) * 6.283; g.beginPath(); g.arc(x + Math.cos(t) * 2.2, y + Math.sin(t) * 2.2, 1.6, 0, 7); g.fill(); } }
  });
});

// ---- 3. the hero: a small 3D paper model (a student in a mustard jacket), built like a paper doll -------------------
function heroDoll() {
  const g = new H.THREE.Group(), body = new H.THREE.Group(); g.add(body);
  const PROFILE = -Math.PI / 2;                                     // a profile card: its +x points forward (+z)
  const T = 0.05, GAP = 0.03, SIDE = 0.01;                          // card thickness; air between layers; beside each other
  const card = ([pts, paint], seed, { x = 0, y = 0, z = 0, ry = 0, parent = body, back = 'mirror', name = '', cut = null } = {}) => {
    const m = makeCard(pts, { paint, paper: H.paper, thickness: T, edgeWidth: 0.04, pxPerUnit: 64, seed, back, folds: [], geomPts: cut });
    m.position.set(x, y, z); m.rotation.y = ry; m.name = name; parent.add(m); return m;
  };
  const ext = ([pts]) => pts.reduce((e, [px, py]) => ({ x0: Math.min(e.x0, px), x1: Math.max(e.x1, px), y0: Math.min(e.y0, py), y1: Math.max(e.y1, py) }), { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity });
  const behind = (piece, z0) => z0 - T / 2 - GAP - ext(piece).x1;    // a profile card's z so its front edge stays behind a front card at z0
  const band = (pts, lo, hi, k = 1) => [[lo, 1], [hi, -1]].reduce((poly, [v, s]) => {
    const out = [], ok = (p) => s * (p[k] - v) >= 0;
    poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length]; if (ok(a)) out.push(a); if (ok(a) !== ok(b)) { const t = (v - a[k]) / (b[k] - a[k]); out.push(k ? [a[0] + (b[0] - a[0]) * t, v] : [v, a[1] + (b[1] - a[1]) * t]); } });
    return out;
  }, pts);
  const plain = (c) => (P) => { P.gradient(sh(c, 0.08), sh(c, -0.1), 0.5); P.felt(); P.innerShade(sh(c, -0.5), { alpha: 0.25, blurPx: 8 }); };
  const Z = { hair: 0.16, face: 0.08, jacket: 0, legs: -0.16 };      // the layers, front to back
  // the torso: the jacket front (scarf, buttons, a pocket, a hem band) with its side behind it
  const jacketFront = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(C.hJacket); D.rect(gg, -0.38, 0, 0.76, 1.28, 0.2);
    gg.fillStyle = ink(C.hJacketB); D.rect(gg, -0.38, 0, 0.76, 0.16);
    gg.fillStyle = ink(C.hScarf); D.poly(gg, [[-0.3, 1.28], [0.3, 1.28], [0.16, 1.0], [-0.16, 1.0]]); D.rect(gg, 0.06, 0.72, 0.18, 0.42, 0.05);
    gg.fillStyle = ink(C.cream, 'print'); D.rect(gg, -0.06, 1.16, 0.12, 0.06);
    gg.fillStyle = ink(C.hPack, 'print'); D.rect(gg, -0.35, 0.3, 0.09, 0.86, 0.03); D.rect(gg, 0.26, 0.3, 0.09, 0.86, 0.03);     // the backpack's straps
    gg.fillStyle = ink(C.hJacketB, 'print'); D.rect(gg, -0.3, 0.3, 0.22, 0.2, 0.04); D.rect(gg, -0.38, 0.62, 0.76, 0.035);
    gg.fillStyle = ink(sh(C.hJacket, 0.22), 'print'); D.rect(gg, 0.005, 0.18, 0.03, 0.78);                                       // the zip
    gg.fillStyle = ink(C.cream, 'print'); D.ell(gg, 0.02, 0.9, 0.035, 0.035); D.ell(gg, 0.02, 0.5, 0.035, 0.035);
    gg.fillStyle = ink(C.hJacketB); D.poly(gg, [[-0.37, 1.28], [-0.13, 1.28], [-0.27, 1.03]]); D.poly(gg, [[0.37, 1.28], [0.13, 1.28], [0.27, 1.03]]);   // the collar
  }, { w: 0.85, h: 1.3, name: 'jacket' });
  const jacketY = 0.78, jx = ext(jacketFront), jacketTop = jacketY + jx.y1;
  card(jacketFront, 301, { y: jacketY, z: Z.jacket, back: plain(sh(C.hJacket, -0.06)), name: 'jacket' });
  const jacketSidePiece = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(C.hJacketB); D.rect(gg, -0.24, 0, 0.48, 1.24, 0.18);
    gg.fillStyle = ink(sh(C.hJacketB, -0.22), 'print'); D.rect(gg, -0.02, 0.05, 0.04, 1.1); D.rect(gg, 0.06, 0.24, 0.14, 0.16, 0.03);
  }, { w: 0.55, h: 1.3, name: 'jacket side' });
  const TORSO = 0.32;
  const jacketSideZ = behind(jacketSidePiece, Z.jacket), jacketBack = Z.jacket - T / 2 - GAP - TORSO;
  card(jacketSidePiece, 302, { y: 0.8, z: jacketSideZ, ry: PROFILE, name: 'jacket side', cut: band(jacketSidePiece[0], jacketBack - jacketSideZ, 9, 0) });
  // legs: a frontal and a profile card each, from hip pivots set apart, on a layer behind the jacket
  const legFront = (i) => P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(C.hTrousers); D.rect(gg, -0.1, 0.18, 0.2, 0.8, 0.05); gg.fillStyle = ink(C.hShoe); D.rect(gg, -0.12, 0, 0.24, 0.22, 0.07); }, { w: 0.3, h: 1.0, name: `leg ${i}` });
  const legSide = (i) => P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(sh(C.hTrousers, -0.08)); D.rect(gg, -0.1, 0.18, 0.2, 0.8, 0.05); gg.fillStyle = ink(C.hShoe); D.rect(gg, -0.1, 0, 0.3, 0.22, 0.08); }, { w: 0.45, h: 1.0, name: `leg ${i} side` });
  const hipX = ext(legFront(0)).x1 + T / 2 + SIDE;
  const legs = [-hipX, hipX].map((x, i) => {
    const hip = new H.THREE.Group(); hip.position.set(x, 0.95, Z.legs); body.add(hip);
    const side = legSide(i);
    card(legFront(i), 310 + i, { y: -0.97, parent: hip, name: `leg ${i}` });
    card(side, 320 + i, { y: -0.97, z: behind(side, 0), ry: PROFILE, parent: hip, name: `leg ${i} side` });
    return hip;
  });
  // the head: its own group turning on the neck, so it can nod and look about; a face in front of the jacket, its profile
  // behind it, trimmed between the collar and the hair
  const headY = 1.86, hairY = 2.36;
  const head = new H.THREE.Group(); head.position.set(0, headY, 0); body.add(head);
  // three expressions on one cut outline (ears, brows, blush, nose); only one of the three cards shows at a time
  const faceArt = (mode) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(C.skin); D.ell(gg, 0, 0.38, 0.36, 0.38); D.ell(gg, -0.33, 0.35, 0.08, 0.1); D.ell(gg, 0.33, 0.35, 0.08, 0.1);
    gg.fillStyle = ink('#e0a888', 'print'); D.ell(gg, -0.33, 0.35, 0.04, 0.055); D.ell(gg, 0.33, 0.35, 0.04, 0.055);
    gg.fillStyle = ink('#f0b3a2', 'print'); D.ell(gg, -0.21, 0.26, 0.07, 0.042); D.ell(gg, 0.21, 0.26, 0.07, 0.042);
    gg.fillStyle = ink('#d8a07c', 'print'); D.ell(gg, 0, 0.3, 0.024, 0.03);
    gg.fillStyle = ink(C.hHair, 'print'); D.rect(gg, -0.2, 0.465, 0.14, 0.026, 0.013); D.rect(gg, 0.06, 0.465, 0.14, 0.026, 0.013);
    if (mode === 'open') {
      gg.fillStyle = ink('#2a1608', 'print'); D.ell(gg, -0.13, 0.37, 0.045, 0.055); D.ell(gg, 0.13, 0.37, 0.045, 0.055);
      gg.fillStyle = ink('#fff8ea', 'print'); D.ell(gg, -0.115, 0.392, 0.016, 0.018); D.ell(gg, 0.145, 0.392, 0.016, 0.018);
      gg.fillStyle = ink('#a8442c', 'print'); D.rect(gg, -0.07, 0.17, 0.14, 0.035, 0.017);
    } else if (mode === 'blink') {
      gg.fillStyle = ink('#2a1608', 'print'); D.rect(gg, -0.185, 0.35, 0.11, 0.024, 0.012); D.rect(gg, 0.075, 0.35, 0.11, 0.024, 0.012);
      gg.fillStyle = ink('#a8442c', 'print'); D.rect(gg, -0.07, 0.17, 0.14, 0.035, 0.017);
    } else {
      gg.fillStyle = ink('#2a1608', 'print');
      D.poly(gg, [[-0.19, 0.34], [-0.13, 0.4], [-0.07, 0.34], [-0.07, 0.365], [-0.13, 0.425], [-0.19, 0.365]]); D.poly(gg, [[0.07, 0.34], [0.13, 0.4], [0.19, 0.34], [0.19, 0.365], [0.13, 0.425], [0.07, 0.365]]);
      gg.fillStyle = ink('#8a2f22', 'print'); D.poly(gg, [[-0.1, 0.215], [0.1, 0.215], [0.06, 0.13], [-0.06, 0.13]]);
      gg.fillStyle = ink('#e88a7a', 'print'); D.ell(gg, 0, 0.145, 0.04, 0.022);
    }
  }, { w: 0.9, h: 0.8, name: `face ${mode}` });
  const faces = {};
  for (const mode of ['open', 'blink', 'happy']) faces[mode] = card(faceArt(mode), 304, { y: 1.88 - headY, z: Z.face, back: plain(C.hHair), parent: head, name: `face ${mode}` });
  faces.blink.visible = false; faces.happy.visible = false;
  const headSide = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(sh(C.skin, -0.04)); D.ell(gg, 0, 0.38, 0.28, 0.38);
    gg.fillStyle = ink(C.hHair); D.ell(gg, -0.06, 0.42, 0.24, 0.3);
    gg.fillStyle = ink('#e0b896', 'print'); D.ell(gg, 0.02, 0.36, 0.06, 0.08);
    gg.fillStyle = ink('#2a1608', 'print'); D.ell(gg, 0.19, 0.36, 0.03, 0.045);
  }, { w: 0.7, h: 0.8, name: 'head side' });
  const headSideZ = behind(headSide, Z.face), headBack = headSideZ + ext(headSide).x0;
  card(headSide, 305, { y: 0, z: headSideZ, ry: PROFILE, parent: head, name: 'head side', cut: band(headSide[0], jacketTop + GAP - headY, 0.42) });
  // the hair: a fringe cap in front of the face, its profile behind it, and a tuft that sticks up at the front
  const hairPiece = (c) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(c); D.poly(gg, [[-0.4, 0], [0.4, 0], [0.36, 0.34], [0.16, 0.52], [-0.16, 0.52], [-0.36, 0.34]]);
    gg.fillStyle = ink(sh(c, 0.16), 'print'); D.poly(gg, [[-0.3, 0.08], [-0.1, 0.08], [-0.16, 0.4], [-0.3, 0.3]]);
  }, { w: 0.9, h: 0.6, name: 'hair' });
  card(hairPiece(C.hHair), 306, { y: hairY - headY, z: Z.hair, parent: head, name: 'hair' });
  // (no profile card for the fringe: seen edge-on from the front and standing behind the face, it poked up over the
  // fringe like an antenna under the 47 degree lens; the head's own profile card carries the hair from the side)
  const tuft = P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(sh(C.hHair, 0.12)); D.poly(gg, [[-0.16, 0], [0.14, 0], [0.24, 0.16], [0.08, 0.1], [-0.02, 0.22], [-0.12, 0.08]]); }, { w: 0.5, h: 0.4, name: 'tuft' });
  card(tuft, 308, { x: 0.04, y: hairY - headY + 0.36, z: Z.hair + 0.09, parent: head, name: 'tuft' });
  // arms: a frontal and a profile card each, from shoulder pivots just outside the jacket
  const armArt = (c, name) => P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(c); D.rect(gg, -0.1, 0.14, 0.2, 0.66, 0.09); gg.fillStyle = ink(C.hScarf); D.rect(gg, -0.1, 0.12, 0.2, 0.09, 0.04); gg.fillStyle = ink(C.skin); D.ell(gg, 0, 0.08, 0.09, 0.08); }, { w: 0.3, h: 0.85, name });
  const shoulderX = jx.x1 + ext(armArt(C.hJacket, 'arm')).x1 + SIDE;
  const arms = [-shoulderX, shoulderX].map((x, i) => {
    const shd = new H.THREE.Group(); shd.position.set(x, 1.98, Z.jacket); body.add(shd);
    const side = armArt(C.hJacketB, `arm ${i} side`);
    card(armArt(C.hJacket, `arm ${i}`), 330 + i, { y: -0.8, parent: shd, name: `arm ${i}` });
    card(side, 340 + i, { y: -0.8, z: behind(side, 0), ry: PROFILE, parent: shd, name: `arm ${i} side` });
    return shd;
  });
  // the backpack on the back: its side card right behind the torso's, its own card behind both
  const pack = (side) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(side ? sh(C.hPack, -0.08) : C.hPack); D.rect(gg, side ? -0.2 : -0.3, 0, side ? 0.4 : 0.6, 0.9, 0.12);
    gg.fillStyle = ink(C.hScarf, 'print'); D.rect(gg, side ? -0.2 : -0.3, 0.16, side ? 0.4 : 0.6, 0.08);
    gg.fillStyle = ink(C.cream, 'print'); D.rect(gg, side ? -0.08 : -0.16, 0.34, side ? 0.16 : 0.32, 0.2, 0.04);
  }, { w: 0.75, h: 1.0, name: 'pack' });
  const packSide = pack(true), ps = ext(packSide), packY = 0.86, DEPTH = 0.24;
  const packSideZ = jacketBack - GAP - ps.x1, packZ = packSideZ + ps.x1 - DEPTH - GAP - T / 2;
  card(packSide, 361, { x: T + SIDE, y: packY, z: packSideZ, ry: PROFILE, name: 'pack side', cut: band(packSide[0], ps.x1 - DEPTH, 9, 0) });
  card(pack(false), 360, { y: packY, z: Math.min(packZ, headBack - T / 2 - GAP), name: 'pack' });
  // the stride: the phase runs with the distance walked; arms swing opposite the legs; the body bobs twice per stride
  const legLen = 0.97 * HERO_SCALE, stepLen = 1.4, R = stepLen / (2 * legLen);
  const leg = (ph, gait) => { const u = (ph / Math.PI) % 2, A = gait * R; if (u >= 1) return A * (3 - 2 * u); const e = u * u * (3 - 2 * u); return A * (2 * e - 1); };
  let walkedNow = 0, gaitNow = 0, clockT = 0, blinkT = 2.2, blink = 0, happyT = 0, cheerT = 0, cheerLen = 0.9;
  const pose = (walked, gait) => {
    walkedNow = walked; gaitNow = gait;
    const ph = (walked / stepLen) * Math.PI, l0 = leg(ph, gait), l1 = leg(ph + Math.PI, gait);
    legs[0].rotation.x = -l0; legs[1].rotation.x = -l1;
    const up = cheerT > 0 ? Math.sin(Math.PI * Math.min(1, cheerT / cheerLen)) : 0;      // both arms go up and come down again
    arms[0].rotation.x = l0 * 0.7; arms[1].rotation.x = l1 * 0.7;
    arms[0].rotation.z = -2.2 * up; arms[1].rotation.z = 2.2 * up;
    body.position.y = Math.abs(Math.sin(ph)) * 0.05 * gait + (cheerT > 0 ? Math.abs(Math.sin(cheerT * 9)) * 0.16 * up : 0);
    const idle = 1 - Math.min(1, gait * 1.6);                                            // standing still: breathe and look about
    body.scale.y = 1 + Math.sin(clockT * 2.1) * 0.012 * idle;
    head.rotation.y = Math.sin(clockT * 0.8) * 0.07 * idle;
    head.rotation.z = Math.sin(clockT * 1.3) * 0.03 * idle - 0.08 * up;
  };
  g.userData.stride = pose;
  // the moods: blinking (open -> blink -> open), a happy face for a while, and a cheer (arms up, a little hop)
  g.userData.tick = (t, dt) => {
    clockT = t;
    blinkT -= dt; if (blinkT <= 0) { blinkT = 2.4 + ((t * 7.31) % 1) * 2.6; blink = 0.12; }
    if (blink > 0) blink -= dt;
    if (happyT > 0) happyT -= dt;
    if (cheerT > 0) cheerT = Math.max(0, cheerT - dt);
    const mode = happyT > 0 ? 'happy' : blink > 0 ? 'blink' : 'open';
    faces.open.visible = mode === 'open'; faces.blink.visible = mode === 'blink'; faces.happy.visible = mode === 'happy';
    pose(walkedNow, gaitNow);
  };
  g.userData.happy = (sec = 2.4) => { happyT = sec; };
  g.userData.cheer = (sec = 0.9) => { cheerT = cheerLen = sec; happyT = Math.max(happyT, sec + 1.2); };
  return g;
}

// ---- 4. ?test: the material on a few cards under the final light and lens -------------------------------------------
const LIFE = { smoke: [], flowers: [], creatures: [] };
const keepOut = [], mark = (x, z, r) => keepOut.push([x, z, r]);
const free = (x, z, m = 0) => streamLine.dist(x, z) > STREAM_HALF + 1.5 + m && westPath.dist(x, z) > 2.0 + m && eastPath.dist(x, z) > 2.0 + m
  && branchPath.dist(x, z) > 1.9 + m && cafePath.dist(x, z) > 1.6 + m && libraryPath.dist(x, z) > 1.6 + m && railLine.dist(x, z) > 2.6 + m && !inApron(x, z, 0.6 + m)
  && futurePath.dist(x, z) > 1.6 + m && greenPath.dist(x, z) > 1.4 + m
  && keepOut.every(([hx, hz, r]) => Math.hypot(x - hx, z - hz) > r + m);
const boxWalls = (x0, z0, x1, z1, name) => { for (const [ax, az, bx, bz] of [[x0, z0, x1, z0], [x1, z0, x1, z1], [x1, z1, x0, z1], [x0, z1, x0, z0]]) walk.wall(ax, az, bx, bz, { r: 0.3, name }); };
// what the game can talk to: the four townsfolk, the fox, three small things and the six word cards
const INTERACT = [], WORD_CARDS = [], LAMPS = [], HALOS = [], TRAIN = {};
if (flags.TEST) {
  const doll = heroDoll();
  H.setHero(popup(null, null, { node: doll, height: 3.1, x: -10, z: 2, sway: 0.2, scale: HERO_SCALE }), { stride: doll.userData.stride });
  H.hero.moods = doll.userData; H.onStep((t, dt) => doll.userData.tick(t, dt)); window.__moods = doll.userData;
  popup(...K.treeRound(rnd, { h: 8 }), { x: -15, z: -3, cross: true, sway: 0.8 });
  popup(...K.mushroom(rnd, { s: 1.1 }), { x: -6.5, z: 4.5, yaw: -0.2 });
  { const [pts, paint, holes] = K.fence(rnd, { w: 5.4, h: 2.0 }); popup(pts, paint, { x: -4.6, z: -1, holes }); }
  popup(...K.fox(), { x: -6, z: 1.5, yaw: 0.2, scale: 0.9 });
  const kiosk = popup(null, null, { node: postKiosk({ paper: H.paper, seed: 79, print: H.cardOpts(-18, 1.5) }), height: 5.7, x: -18, z: 1.5, yaw: 0.18 });
  H.glowing(kiosk.group);
} else buildWorld();

// ---- 5. a living world: petals, birds, butterflies, steam, cloud shadows, a fox that watches the hero ---------------
let LIFE_SYS = null;
if (!flags.TEST) {
  const life = LIFE_SYS = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 41, wind: [0.94, 0.34] });
  life.fallers({ count: 55, cut: 'petal', colors: [C.blossom, C.blossomB, C.cream, C.autumnC], size: [0.16, 0.26], land: 9 });
  life.flock({ size: 5, height: 3.4, colors: ['#f6f1e6', '#ece4d4'] });
  life.flyers({ count: 8, colors: ['#fff6e0', C.flowerE, C.flowerD], anchors: LIFE.flowers.slice(0, 8), roam: 1.4 });
  if (LIFE.smoke.length) life.puffs({ at: LIFE.smoke, perEmitter: 4, life: 4.5, rise: 0.5, size: [0.24, 0.55], colors: ['#f5efdf', '#ebe3d0'] });
  life.cloudShadows({ count: 4 });
  for (const [h, behaviour, o] of LIFE.creatures) life.critter(h.group, { behaviour, hero: H.hero.group.position, walk: H.walk, roam: 1.0, ...(o || {}) });
  life.setNight({ night: 1, dusk: 0.5 }[flags.MOOD] ?? 0);
  life.reset(H.target);
  H.onStep((t, dt) => life.update(dt, H.target));
  H.onRestart(() => life.reset(H.target));
}

// ---- 6. the world: landmarks and built ground by hand, then the fill --------------------------------------------------
function buildWorld() {
  // the post garden (south-west): the kiosk, its forecourt, the fence, the beds
  const kiosk = popup(null, null, { node: postKiosk({ w: 5.2, d: 4.2, wallH: 3.4, roofH: 2.3, paper: H.paper, seed: 79, print: H.cardOpts(-18, 1.2) }), height: 5.7, x: -18, z: 1.2, yaw: 0.18, solid: 3.1, wx: -18.3, wz: -0.7 });
  H.glowing(kiosk.group); H.lamp(-17.6, 2.2, 2.6, 1, 11); mark(-18, -0.6, 4.4);
  H.spots.kiosk = [-18, 1.2]; H.spots.garden = [-16, 3.5];
  { const [pts, paint, holes] = K.fence(rnd, { w: 5.4, h: 2.0 }); for (const [x, z, yaw] of [[-24.2, -3.4, 0.06], [-18.8, -3.5, -0.04], [-13.4, -3.4, 0.05], [-11.4, -1.4, -0.5], [-10.2, 3.4, -0.62]]) { popup(pts, paint, { x, z, yaw, holes }); walk.wall(x - Math.cos(yaw) * 2.6, z + Math.sin(yaw) * 2.6, x + Math.cos(yaw) * 2.6, z - Math.sin(yaw) * 2.6, { r: 0.35, name: 'fence' }); mark(x, z, 2.4); } }
  for (const [x, z, o] of [[-24.4, 0.4, { w: 3.4, h: 2.2, tone: C.flowerA, tone2: C.flowerB }], [-13.4, 0.6, { w: 3.4, h: 2.2, tone: C.flowerD, tone2: C.flowerE }], [-21.5, -2.2, { w: 5.5, h: 2.0, tone: C.flowerB, tone2: C.flowerA }], [-15.5, -2.2, { w: 5, h: 1.9, tone: C.flowerE, tone2: C.flowerB }]]) {
    popup(...K.flowerBed(rnd, o), { x, z, yaw: (rnd() - 0.5) * 0.3, sway: 0.5 }); LIFE.flowers.push([x, z]); mark(x, z, 2.2);
  }
  for (const [x, z, s] of [[-13.4, 5.4, 1.0], [-14.6, 6.2, 0.8], [-24.6, 2.4, 0.9], [-25.4, 6.2, 0.75]]) { popup(...K.mushroom(rnd, { s }), { x, z, yaw: (rnd() - 0.5) * 0.5 }); mark(x, z, 1.1); }
  { const h = popup(...K.fox(), { x: -22.6, z: 4.4, yaw: 0.25, scale: 1.15, sway: 0.2 }); LIFE.creatures.push([h, 'graze', { roam: 0.4, notice: 3.6 }]); mark(-22.6, 4.4, 1.8); H.spots.fox = [-22.6, 4.4]; INTERACT.push({ id: 'fox', kind: 'fox', x: -22.6, z: 4.4, h }); }
  { popup(...K.postman(), { x: -15.4, z: 3.9, yaw: 0.12, scale: 1.2, sway: 0.15 }); mark(-15.4, 3.9, 1.2); INTERACT.push({ id: 'arthur', kind: 'npc', x: -15.4, z: 3.9 }); }
  { popup(...K.postbox(), { x: -12.6, z: 2.6, yaw: -0.15, solid: 0.5 }); mark(-12.6, 2.6, 1.1); INTERACT.push({ id: 'postbox', kind: 'thing', x: -12.6, z: 2.6 }); }
  { popup(...K.signpost(), { x: -5.4, z: 7.8, yaw: -0.2, solid: 0.4 }); mark(-5.4, 7.8, 1.2); H.spots.signpost = [-5.4, 7.8]; INTERACT.push({ id: 'signpost', kind: 'thing', x: -5.4, z: 7.8 }); }
  { popup(...K.bench(), { x: -20.2, z: 6.7, yaw: 0.2, solid: 0.9 }); mark(-20.2, 6.7, 1.6); }
  { popup(...K.lampPost(), { x: -9.8, z: 3.4, yaw: 0, solid: 0.35 }); H.lamp(-9.8, 3.2, 3.7, 0.7, 9); mark(-9.8, 3.4, 1.0); }
  for (const [x, z, o] of [[-20.2, 3.2, { w: 1.8, h: 1.5 }], [-19.0, 3.8, { w: 1.4, h: 1.2 }], [-20.0, 4.8, { w: 1.2, h: 1.0 }]]) { popup(...K.crate(rnd, o), { x, z, yaw: (rnd() - 0.5) * 0.6, solid: 0.6 }); mark(x, z, 1.0); }
  for (const [x, z, kind, o] of [[-26.2, -1.6, 'blossom', {}], [-11.6, -5.2, 'maple', {}], [-25.4, 5.6, 'birch', {}], [-17.2, -6.4, 'round', { fam: 1 }], [-28.5, 2.4, 'poplar', {}],
    [-27.5, -5.6, 'pine', {}], [-12.2, -15.4, 'poplar', {}], [-17.2, -15.6, 'birch', {}], [-14.8, -15.8, 'blossom', {}], [27.8, -3.6, 'maple', {}], [16.6, -4.8, 'maple', {}]]) {
    popup(...K[`tree${kind[0].toUpperCase()}${kind.slice(1)}`](rnd, o), { x, z, cross: true, sway: 0.7, solid: 0.7 }); mark(x, z, 2.6);
  }
  // the bridge: a BUILT construction (deck ramps and a crown, leaning side cards with a rail, newel posts)
  {
    const br = popup(null, null, { node: woodBridge({ span: BRIDGE.span, width: BRIDGE.width, paper: H.paper, seed: 91, print: H.cardOpts(BRIDGE.x, BRIDGE.z) }), height: 4, x: BRIDGE.x, z: BRIDGE.z, yaw: BRIDGE.yaw, self: true });
    br.pivot.children[0].name = 'bridge'; walk.add(br.pivot.children[0]);
    mark(BRIDGE.x, BRIDGE.z, BRIDGE.span / 2 + 1.4); H.spots.bridge = [BRIDGE.x, BRIDGE.z];
  }
  walk.block((x, z) => streamLine.dist(x, z) < STREAM_HALF + 0.35 || railLine.dist(x, z) < 1.7);
  for (const [x, z] of [[-6.5, 3.2], [6.2, -0.6], [-4.6, 8.4]]) { popup(...K.reeds(rnd, {}), { x, z, yaw: (rnd() - 0.5) * 0.6, sway: 0.7 }); mark(x, z, 1.4); }
  // the northern railway: a buffer stop at the west end and the steam train on the rails
  { const [x, z] = railLine.pts[0]; popup(...K.crate(rnd, { w: 1.6, h: 1.5 }), { x: x + 0.6, z, yaw: 0.1, scale: 1.1, solid: 0.8 }); mark(x, z, 1.6); }
  {
    const node = steamTrain({ paper: H.paper, seed: 131, print: H.cardOpts(TRAIN_AT[0] - 5, TRAIN_AT[1]) });
    const tr = popup(null, null, { node, height: 3.4, x: TRAIN_AT[0], z: TRAIN_AT[1], yaw: -0.012, solid: 0 });
    TRAIN.h = tr; TRAIN.node = node;
    H.glowing(node);
    if (node.userData.chimney) LIFE.smoke.push(node.userData.chimney);
    for (const dx of [-13.7, -8.3, -4.2, 0, 2.3]) walk.solid(TRAIN_AT[0] + dx, TRAIN_AT[1], 1.3);
    H.spots.train = [TRAIN_AT[0] - 5, TRAIN_AT[1]]; mark(TRAIN_AT[0] - 5.5, TRAIN_AT[1], 9);
  }
  // ---- the corner cafe at the crossroads: the house, its terrace, Mia, the tables and the parasol --------------------
  {
    const [cx, cz] = [15.2, 2.7];                                   // the centre of the front wall
    const node = cafeHouse({ w: 6.4, d: 4.4, wallH: 4.0, roofH: 2.2, paper: H.paper, seed: 211, print: H.cardOpts(cx, cz - 2) });
    popup(null, null, { node, height: 6.6, x: cx, z: cz, yaw: 0 });
    H.glowing(node); boxWalls(cx - 3.2, cz - 4.4, cx + 3.2, cz, 'cafe');
    H.spots.cafe = [cx, cz + 2.4]; mark(cx, cz - 2.2, 5.6);
    popup(...K.barista(), { x: 12.0, z: 4.2, yaw: -0.1, scale: 1.2, sway: 0.15 }); mark(12.0, 4.2, 1.2);
    INTERACT.push({ id: 'mia', kind: 'npc', x: 12.0, z: 4.2 });
    for (const [x, z] of [[15.5, 5.3], [17.5, 5.5]]) { popup(...K.cafeTable(), { x, z, yaw: (rnd() - 0.5) * 0.3, solid: 0.7 }); mark(x, z, 1.2); }
    popup(...K.parasol(), { x: 16.6, z: 4.1, yaw: 0.1, scale: 1.05, solid: 0.3 }); mark(16.6, 4.1, 1.5);
  }
  // ---- the clock-tower library on the north bank: the hall, its tower, the courtyard lamps, Clara and the board -------
  {
    const [lx, lz] = [-4, -8.7];
    const node = clockLibrary({ w: 7.5, d: 5, wallH: 4.2, roofH: 2.4, towerW: 2.5, towerH: 8.6, paper: H.paper, seed: 233, print: H.cardOpts(lx, lz - 2.5) });
    popup(null, null, { node, height: 11.6, x: lx, z: lz, yaw: 0 });
    H.glowing(node);
    boxWalls(lx - 3.75, lz - 5, lx + 3.75, lz, 'library');
    boxWalls(lx - 6.4, lz - 5.15, lx - 3.9, lz - 2.65, 'tower');
    H.spots.library = [lx, lz + 2.2]; H.spots.tower = [lx - 5.15, lz - 3.9]; mark(lx - 1.4, lz - 2.6, 6.8);
    popup(...K.librarian(), { x: -3.0, z: -7.5, yaw: 0.1, scale: 1.2, sway: 0.15 }); mark(-3.0, -7.5, 1.2);
    INTERACT.push({ id: 'clara', kind: 'npc', x: -3.0, z: -7.5 });
    popup(...K.noticeBoard(), { x: 2.4, z: -7.8, yaw: -0.12, solid: 0.9 }); mark(2.4, -7.8, 1.8);
    INTERACT.push({ id: 'board', kind: 'thing', x: 2.4, z: -7.8 });
    for (const [x, z] of [[-5.6, -8.3], [-1.6, -8.3], [-4.4, -6.6], [0.6, -6.6]]) {
      LAMPS.push(popup(...K.lampPost(), { x, z, yaw: 0, scale: 0.9, solid: 0.35 })); mark(x, z, 1.0);
      // the halo behind the lantern: a plain card in the scene (not a hinge, so the world's rise never touches it) that
      // the game pops open when the lamp is lit
      const [pts, paint] = K.lampHalo(1.05);
      const card = makeCard(pts, { paint, paper: H.paper, seed: 9500 + HALOS.length, thickness: 0.08, edgeWidth: 0.08 / 0.9, pxPerUnit: 40 / 0.9, effects: 1 });
      const g = new H.THREE.Group(); g.position.set(x, 2.48 - 1.05 * 0.9, z - 0.22); g.scale.setScalar(0.001);
      card.scale.setScalar(0.9); g.add(card); H.scene.add(g); HALOS.push({ g, k: 0, to: 0 });
    }
  }
  // ---- the steam station at the east end of the line: the building, Henry, the luggage --------------------------------
  {
    const [sx, sz] = [22.4, -12.8];
    const node = steamStation({ w: 6.2, d: 3.0, wallH: 3.2, roofH: 1.6, paper: H.paper, seed: 251, print: H.cardOpts(sx, sz - 1.5) });
    popup(null, null, { node, height: 5.2, x: sx, z: sz, yaw: 0 });
    H.glowing(node); boxWalls(sx - 3.1, sz - 3.0, sx + 3.1, sz, 'station');
    H.spots.station = [sx - 1.4, sz + 2.2]; mark(sx, sz - 1.5, 5.4);
    // Henry is turned so his signal flag clears the station sign: the card is built with a mirrored back, so it reads from behind too
    const [hpts, hpaint] = K.stationmaster();
    const henry = makeCard(hpts, { paint: hpaint, paper: H.paper, seed: 9011, thickness: 0.08, edgeWidth: 0.08 / 1.2, pxPerUnit: 40 / 1.2, effects: 1, back: 'mirror' });
    popup(null, null, { node: henry, height: 3.8, x: 19.5, z: -11.5, yaw: Math.PI - 0.12, scale: 1.2, sway: 0.15 }); mark(19.5, -11.5, 1.2);
    INTERACT.push({ id: 'henry', kind: 'npc', x: 19.5, z: -11.5 });
    for (const [x, z, o] of [[24.4, -11.9, { w: 1.4, h: 1.2 }], [25.3, -11.3, { w: 1.1, h: 0.9 }]]) { popup(...K.crate(rnd, o), { x, z, yaw: (rnd() - 0.5) * 0.6, solid: 0.6 }); mark(x, z, 1.0); }
    popup(...K.lampPost(), { x: 18.6, z: -13.4, yaw: 0, solid: 0.35 }); H.lamp(18.6, -13.6, 3.7, 0.7, 9); mark(18.6, -13.4, 1.0);
  }
  // ---- the two hot-topic districts: the future lab and the global forum hall ------------------------------------------
  {
    const [fx, fz] = [9.6, -12.4];                                 // the centre of the front wall
    const node = futureLab({ w: 6.2, d: 3.4, h: 3.8, paper: H.paper, seed: 271, print: H.cardOpts(fx, fz - 1.7) });
    popup(null, null, { node, height: 4.8, x: fx, z: fz - 1.7, yaw: 0 });
    H.glowing(node); boxWalls(fx - 3.1, fz - 3.4, fx + 3.1, fz, 'future lab');
    H.spots.future = [fx, fz + 2.2]; mark(fx, fz - 1.7, 5.4);
    popup(...K.engineer(), { x: 8.4, z: -11.4, yaw: 0.1, scale: 1.2, sway: 0.15 }); mark(8.4, -11.4, 1.2);
    INTERACT.push({ id: 'nova', kind: 'npc', x: 8.4, z: -11.4 });
    popup(...K.robot(), { x: 11.2, z: -11.6, yaw: -0.12, scale: 1.0, sway: 0.1 }); mark(11.2, -11.6, 1.3);
    popup(...K.drone(), { x: 6.9, z: -11.0, yaw: 0.2, scale: 0.9, sway: 0.3 }); mark(6.9, -11.0, 1.2);
  }
  {
    const [gx, gz] = [23.6, 1.6];
    const node = greenHall({ w: 5.6, d: 3.4, wallH: 3.6, roofH: 1.8, paper: H.paper, seed: 291, print: H.cardOpts(gx, gz - 1.7) });
    popup(null, null, { node, height: 5.6, x: gx, z: gz, yaw: 0 });
    H.glowing(node); boxWalls(gx - 2.8, gz - 3.4, gx + 2.8, gz, 'global forum');
    H.spots.green = [gx, gz + 2.2]; mark(gx, gz - 1.7, 5.2);
    popup(...K.diplomat(), { x: 22.4, z: 2.9, yaw: -0.1, scale: 1.2, sway: 0.15 }); mark(22.4, 2.9, 1.2);
    INTERACT.push({ id: 'leo', kind: 'npc', x: 22.4, z: 2.9 });
    popup(...K.turbine(), { x: 25.6, z: 3.2, yaw: 0.15, scale: 0.9, sway: 0.25 }); mark(25.6, 3.2, 1.4);
    popup(...K.globe(), { x: 21.4, z: 3.6, yaw: 0.1, scale: 0.95, sway: 0.1 }); mark(21.4, 3.6, 1.3);
  }
  // ---- twelve folded word cards: they turn and glow, and walking up to one picks it up -------------------------------
  for (const [word, label, x, z] of [['sign', 'sign', -21.6, 0.6], ['parcel', 'parcel', -8.2, 8.6], ['library', 'library', -0.8, -7.2], ['coffee', 'coffee', 13.6, 5.6], ['platform', 'platform', 22.6, -10.8], ['bridge', 'bridge', 7.2, -8.8],
    ['embodied', 'embodied AI', 10.8, -11.3], ['humanoid', 'humanoid robot', 9.4, -8.4], ['fiveyear', 'the 15th Five-Year Plan', 5.9, -10.9],
    ['brics', 'BRICS', 24.9, 3.3], ['carbon', 'carbon neutrality', 19.7, -3.4], ['hormuz', 'the Strait of Hormuz', 22.9, 4.7]]) {
    const hot = ['embodied', 'humanoid', 'fiveyear', 'brics', 'carbon', 'hormuz'].includes(word);
    const h = popup(...K.wordCard(label, hot ? { tone: C.postRed } : {}), { x, z, yaw: 0, res: 2, scale: hot ? 1.35 : 1.15, order: 12 });
    h.pivot.children[0].traverse((m) => m.userData.setGlow?.(1.05));
    WORD_CARDS.push({ word, x, z, h }); mark(x, z, 1.4);
  }
  // the hero on the path by the garden gate
  const doll = heroDoll(), hero = popup(null, null, { node: doll, height: 3.1, x: HERO_AT[0], z: HERO_AT[1], sway: 0.2, scale: HERO_SCALE });
  H.setHero(hero, { stride: doll.userData.stride });
  H.hero.moods = doll.userData; H.onStep((t, dt) => doll.userData.tick(t, dt));
  mark(HERO_AT[0], HERO_AT[1], 2.2);

  // the fill: a slow noise decides woods (high), groups (middle) and clearings (low), only where the camera can see
  rnd = P2.rng(202);
  const cellSeed = (gx, gz, salt) => (Math.imul(Math.round(gx * 10), 73856093) ^ Math.imul(Math.round(gz * 10), 19349663) ^ Math.imul(salt, 83492791)) >>> 0;
  const ph = [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28, rnd() * 6.28];
  const lush = (x, z) => 0.5 + 0.24 * Math.sin(x * 0.12 + ph[0]) * Math.sin(z * 0.14 + ph[1]) + 0.16 * Math.sin(x * 0.21 + z * 0.15 + ph[2]) + 0.1 * Math.sin(x * 0.05 - z * 0.31 + ph[3]);
  const trees = [], placed = [];
  const [hx0, hz0] = [hero.group.position.x, hero.group.position.z];
  const corridor = (x, z) => (z > hz0 - 1 && z < hz0 + 16 && Math.abs(x - hx0) < 7 + (z - hz0) * 0.35) || (z > 8 && Math.abs(x - BRIDGE.x) < 7);
  const SPECIES = ['round', 'round', 'round', 'poplar', 'blossom', 'maple', 'birch', 'pine', 'pine', 'round'];
  const DRESS = ['bush', 'bush', 'flowerBed', 'flowerBed', 'rock', 'rock', 'tuft', 'tuft', 'mushroom', 'reeds'];
  const CAP = { mushroom: 4 }, used = { mushroom: 4 };
  const kindsFor = (n) => { const out = []; n = Math.min(n, [...new Set(DRESS)].filter((k) => (used[k] || 0) < (CAP[k] ?? Infinity)).length); while (out.length < n) { const k = DRESS[Math.floor(rnd() * DRESS.length)]; if (!out.includes(k) && (used[k] || 0) < (CAP[k] ?? Infinity)) { out.push(k); used[k] = (used[k] || 0) + 1; } } return out; };
  const tree = (x, z, kind) => {
    const o = kind === 'pine' ? { h: between(8.5, 10.5) } : kind === 'poplar' ? { h: between(8.5, 10) } : kind === 'birch' ? { h: between(7.5, 9) } : { h: between(7, 8.6), fam: Math.floor(rnd() * 3) };
    popup(...K[`tree${kind[0].toUpperCase()}${kind.slice(1)}`](rnd, o), { x, z, cross: true, sway: kind === 'pine' ? 0.5 : 0.8, solid: 0.7 });
  };
  const group = (x, z, kinds, size = 1) => {
    const rank = (k) => ['bush', 'flowerBed', 'rock', 'reeds', 'tuft', 'mushroom'].indexOf(k);
    kinds = kinds.slice().sort((a, b) => rank(a) - rank(b));
    clusterLayout(x, z, { n: kinds.length, size: size * 5.2, seed: Math.round(x * 13 + z * 7) & 1023 }).forEach((c, i) => {
      if (!free(c.x, c.z, 0.2)) return;
      if (kinds[i] === 'bush') { bushStack(c.x, c.z, { yaw: c.yaw, scale: c.scale * size }); return; }
      const [pts, paint] = kinds[i] === 'mushroom' ? K.mushroom(rnd, { s: between(0.7, 1.0) }) : K[kinds[i]](rnd, {});
      popup(pts, paint, { x: c.x, z: c.z, yaw: c.yaw, scale: c.scale * size, sway: ['flowerBed', 'tuft', 'reeds'].includes(kinds[i]) ? 0.6 : 0 });
      if (kinds[i] === 'flowerBed') LIFE.flowers.push([c.x, c.z]);
    });
  };
  function bushStack(x, z, { yaw = 0, scale = 1, sway = 0.6 } = {}) {
    const w = between(5.4, 7.2), col = rnd() < 0.5 ? C.leafB : C.leafD, inner = P2.mix(col, '#f2e6c4', 0.5);
    const node = layeredCard([
      { pts: K.mound(rnd, w, w * 0.42, 6, 0.2), paint: K.bushBody(sh(col, -0.1)), z: 0 },
      { pts: K.mound(rnd, w * 0.74, w * 0.3, 5, 0.14), paint: K.bushInner(inner, { flower: rnd() < 0.5 ? C.flowerB : null, r: P2.rng(Math.round(x * 7 + z * 3)) }), z: 0.4 },
    ], H.cardOpts(x, z, scale, null, RES));
    return popup(null, null, { node, height: w * 0.42, x, z, yaw, scale, sway });
  }
  const fillGroups = (see, step = 3.2) => {
    for (let gz = -46; gz <= 20; gz += step) for (let gx = -46; gx <= 46; gx += step) {
      rnd = P2.rng(cellSeed(gx, gz, 19));
      const x = gx + (rnd() - 0.5) * 2.6, z = gz + (rnd() - 0.5) * 2.6, l = lush(x, z);
      if (!see(x, z, 0.12, 4) || l < 0.24 || placed.some(([px, pz]) => Math.hypot(x - px, z - pz) < 3.0)) continue;
      placed.push([x, z]);
      if (l > 0.55 && free(x, z, 1.6) && !corridor(x, z) && trees.every(([tx, tz]) => Math.hypot(x - tx, z - tz) > 4.6)) {
        trees.push([x, z]);
        tree(x, z, SPECIES[Math.floor(rnd() * SPECIES.length)]);
      } else if (free(x, z, 1.0)) group(x, z, kindsFor(4 + Math.floor(rnd() * 3)), 1.1);
    }
  };
  fillGroups(H.inFrame);
  const fillSmall = (see, z0 = -30, x0 = 40, step = 2.6) => {
    for (let gz = z0; gz <= 12; gz += step) for (let gx = -x0; gx <= x0; gx += step) {
      rnd = P2.rng(cellSeed(gx, gz, 69));
      const x = gx + (rnd() - 0.5) * 2.0, z = gz + (rnd() - 0.5) * 2.0, l = lush(x, z);
      if (!see(x, z, 0.05, 1) || l < 0.3 || !free(x, z, 0.4) || placed.some(([px, pz]) => Math.hypot(x - px, z - pz) < 1.8)) continue;
      placed.push([x, z]);
      const k = ['tuft', 'flowerBed', 'rock', 'tuft'][Math.floor(rnd() * 4)];
      popup(...K[k](rnd, {}), { x, z, yaw: (rnd() - 0.5) * 0.7, scale: 0.6 + rnd() * 0.25, sway: k === 'tuft' || k === 'flowerBed' ? 0.6 : 0 });
    }
  };
  fillSmall(H.inFrame);
  // the two new yards were bare in the close-ups: a few clusters of planting in front of the lab and beside the hall
  for (const [x, z, kinds] of [[6.0, -8.4, ['bush', 'flowerBed', 'rock', 'tuft']], [5.2, -6.2, ['bush', 'reeds', 'mushroom']], [13.6, -6.2, ['bush', 'flowerBed', 'tuft']], [28.6, 0.4, ['bush', 'rock', 'flowerBed']]]) {
    rnd = P2.rng(Math.round(x * 31 + z * 17));
    group(x, z, kinds, 1.1);
  }
  // big, blurred origami flowers overlapping the bottom edge sell the miniature scale (left and right corners)
  rnd = P2.rng(303);
  for (const [sx, dz, s, tone] of [[-1.0, 2.6, 2.0, C.flowerA], [-0.4, 3.2, 1.6, C.flowerB], [0.95, 2.2, 2.1, C.flowerD], [0.5, 3.0, 1.8, C.flowerC], [0.1, 3.6, 1.5, C.flowerA]]) {
    const p = H.groundAt(sx, -1); if (!p) continue;
    popup(...K.origamiFlower(rnd, { h: 5, petal: tone, core: C.flowerE }), { x: p.x, z: p.z + dz, scale: s, yaw: (rnd() - 0.5) * 0.3, sway: 0.4 });
  }
  // the ring the walk can bring into view (after the overview, so the overview's own draws never change): a sparser,
  // coarser-print scatter than the overview's, since it is only ever seen beside the town, never in the hero's close view
  const ring = (x, z, m, y) => H.inReach(x, z, 0.02, y) && !H.inFrame(x, z, m, y);
  RES = Math.min(RES0, 0.6); fillGroups(ring, 4.4); fillSmall(ring, -36, 44, 3.6); RES = RES0;
}

// ---- 7. the game: the HUD, the four townsfolk's quizzes, the word cards (DOM over the canvas) ------------------------
H.cue(0.1, () => H.setOpen(true));   // the world rises by itself (and again after every restart, so captures replay it)
if (!flags.TEST) createGame(H, { interact: INTERACT, cards: WORD_CARDS, lamps: LAMPS, halos: HALOS, train: TRAIN, railLine, flags, life: LIFE_SYS,
  lines: { stream: streamLine, west: westPath, east: eastPath, branch: branchPath, cafe: cafePath, library: libraryPath, future: futurePath, green: greenPath, rail: railLine } });

H.start();
