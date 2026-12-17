// Sleepy Owl Latte — a deterministic, code-drawn 1024x1024 PNG.
// No assets, no randomness, no clock: every run writes identical bytes.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

const W = 1024, H = 1024;
const px = new Uint8Array(W * H * 3);
type RGB = [number, number, number];
const C = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

function blend(x: number, y: number, c: RGB, a: number) {
  if (x < 0 || y < 0 || x >= W || y >= H || a <= 0) return;
  const i = (y * W + x) * 3;
  px[i] += (c[0] - px[i]) * a; px[i + 1] += (c[1] - px[i + 1]) * a; px[i + 2] += (c[2] - px[i + 2]) * a;
}
// Fill a shape defined by a point test, 2x2 supersampled for soft edges.
function fill(test: (x: number, y: number) => boolean, box: number[], c: RGB, a = 1) {
  const [x0, y0, x1, y1] = box.map(Math.floor);
  for (let y = Math.max(0, y0); y < Math.min(H, y1); y++)
    for (let x = Math.max(0, x0); x < Math.min(W, x1); x++) {
      let n = 0;
      for (const dy of [0.25, 0.75]) for (const dx of [0.25, 0.75]) if (test(x + dx, y + dy)) n++;
      if (n) blend(x, y, c, a * n / 4);
    }
}
const ell = (cx: number, cy: number, rx: number, ry: number, c: RGB, a = 1, rot = 0) => {
  const co = Math.cos(rot), si = Math.sin(rot), r = Math.max(rx, ry) + 2;
  fill((x, y) => { const dx = x - cx, dy = y - cy, u = dx * co + dy * si, v = -dx * si + dy * co; return (u / rx) ** 2 + (v / ry) ** 2 <= 1; },
    [cx - r, cy - r, cx + r, cy + r], c, a);
};
type Pt = [number, number];
const poly = (pts: Pt[], c: RGB, a = 1) => {
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  fill((x, y) => { let inside = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside; } return inside; },
    [Math.min(...xs) - 2, Math.min(...ys) - 2, Math.max(...xs) + 2, Math.max(...ys) + 2], c, a);
};
const rrect = (x: number, y: number, w: number, h: number, r: number, c: RGB, a = 1) =>
  fill((pxx, pyy) => { const dx = Math.max(x + r - pxx, 0, pxx - (x + w - r)), dy = Math.max(y + r - pyy, 0, pyy - (y + h - r)); return dx * dx + dy * dy <= r * r && pxx >= x && pxx <= x + w && pyy >= y && pyy <= y + h; },
    [x, y, x + w, y + h], c, a);
// Thick round-capped stroke through points (also used for curves / arcs).
function stroke(pts: Pt[], w: number, c: RGB, a = 1) {
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), r = w / 2 + 2;
  fill((x, y) => { for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1], dx = bx - ax, dy = by - ay;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
      if ((x - ax - dx * t) ** 2 + (y - ay - dy * t) ** 2 <= (w / 2) ** 2) return true; } return false; },
    [Math.min(...xs) - r, Math.min(...ys) - r, Math.max(...xs) + r, Math.max(...ys) + r], c, a);
}
const curve = (p: Pt[], w: number, c: RGB, a = 1) => { // cubic Bezier, 4 points
  const pts: Pt[] = [];
  for (let i = 0; i <= 40; i++) { const t = i / 40, u = 1 - t;
    pts.push([u ** 3 * p[0][0] + 3 * u * u * t * p[1][0] + 3 * u * t * t * p[2][0] + t ** 3 * p[3][0],
              u ** 3 * p[0][1] + 3 * u * u * t * p[1][1] + 3 * u * t * t * p[2][1] + t ** 3 * p[3][1]]); }
  stroke(pts, w, c, a);
};
const arc = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, w: number, c: RGB, alpha = 1) => {
  const pts: Pt[] = [];
  for (let i = 0; i <= 36; i++) { const t = a0 + (a1 - a0) * i / 36; pts.push([cx + rx * Math.cos(t), cy + ry * Math.sin(t)]); }
  stroke(pts, w, c, alpha);
};

// ---- cafe backdrop -------------------------------------------------------
for (let y = 0; y < H; y++) { // warm morning wall gradient
  const t = y / H, top = C("#f9e7c8"), bot = C("#eec493");
  const c: RGB = [top[0] + (bot[0] - top[0]) * t, top[1] + (bot[1] - top[1]) * t, top[2] + (bot[2] - top[2]) * t];
  for (let x = 0; x < W; x++) blend(x, y, c, 1);
}
ell(512, 430, 560, 430, C("#fff3d9"), 0.55);                 // soft glow
// arched window, left
poly([[62, 560], [62, 240], [90, 150], [160, 92], [250, 92], [320, 150], [348, 240], [348, 560]], C("#8a5a3b"));
poly([[82, 545], [82, 248], [106, 168], [166, 114], [244, 114], [304, 168], [328, 248], [328, 545]], C("#bfe0e8"));
ell(150, 205, 52, 52, C("#ffd76e")); ell(150, 205, 78, 78, C("#ffe9a8"), 0.45);
ell(255, 190, 58, 26, C("#ffffff"), 0.9); ell(215, 205, 44, 20, C("#ffffff"), 0.9);
poly([[82, 545], [82, 455], [150, 405], [230, 450], [328, 400], [328, 545]], C("#9fc48f"));
stroke([[205, 112], [205, 545]], 14, C("#8a5a3b")); stroke([[82, 330], [328, 330]], 14, C("#8a5a3b"));
rrect(48, 545, 314, 26, 10, C("#a06a42"));
// shelf with jars, right
rrect(688, 286, 300, 20, 8, C("#8a5a3b"));
for (const [jx, jw, jh, jc] of [[712, 52, 78, "#c96f4a"], [782, 44, 62, "#5f8f7b"], [844, 56, 86, "#d9a441"], [918, 42, 58, "#7d9bb3"]] as const) {
  rrect(jx, 286 - jh, jw, jh, 12, C(jc)); rrect(jx + 6, 286 - jh - 14, jw - 12, 16, 6, C("#6e452a"));
  ell(jx + jw / 2, 286 - jh / 2, jw * 0.28, jh * 0.24, C("#fff6e3"), 0.85);
}
// hanging lamp
stroke([[862, 0], [862, 92]], 7, C("#6e452a"));
poly([[800, 168], [924, 168], [892, 92], [832, 92]], C("#c96f4a"));
ell(862, 176, 34, 20, C("#ffd76e")); ell(862, 205, 120, 70, C("#ffdf9e"), 0.28);
// bunting
curve([[360, 58], [520, 130], [660, 130], [800, 52]], 5, C("#a06a42"));
for (let i = 0; i < 7; i++) { const t = i / 6, x = 385 + t * 390, y = 74 + Math.sin(t * Math.PI) * 42;
  poly([[x - 24, y], [x + 24, y], [x, y + 52]], C(["#c96f4a", "#5f8f7b", "#d9a441"][i % 3])); }
// counter
rrect(-20, 786, 1064, 258, 18, C("#9c6640"));
rrect(-20, 786, 1064, 34, 16, C("#b57e50"));
for (let i = 0; i < 5; i++) stroke([[0, 852 + i * 42], [1024, 842 + i * 42]], 5, C("#7d4f2c"), 0.55);
ell(430, 800, 250, 34, C("#5d3a20"), 0.28);                  // owl shadow
ell(735, 952, 235, 30, C("#5d3a20"), 0.32);                  // mug shadow

// ---- the owl -------------------------------------------------------------
const brown = C("#8a5a3b"), dark = C("#6e452a"), cream = C("#f7e3c2");
// ruffled ear tufts
poly([[262, 268], [228, 138], [292, 196], [306, 112], [352, 208], [392, 238], [320, 292]], brown);
poly([[560, 238], [600, 118], [632, 204], [688, 140], [662, 272], [590, 296]], brown);
poly([[278, 240], [258, 168], [306, 210], [322, 156], [352, 228]], C("#a8744c"));
poly([[578, 224], [602, 152], [624, 212], [656, 168], [640, 252]], C("#a8744c"));
// body (slightly tilted, sleepy slump)
ell(438, 505, 238, 292, brown, 1, -0.06);
ell(438, 505, 238, 292, C("#96633f"), 0.35, -0.06);
// speckled feathers on the shoulders
for (const [sx, sy] of [[268, 430], [292, 486], [262, 545], [612, 430], [596, 492], [622, 548], [330, 330], [552, 322]] as const)
  arc(sx, sy, 22, 15, 0.15 * Math.PI, 0.85 * Math.PI, 7, dark, 0.5);
// cream face — two lobes, classic owl mask
ell(366, 392, 108, 118, cream, 1, 0.12);
ell(512, 386, 108, 118, cream, 1, -0.12);
ell(439, 452, 96, 82, cream);
for (const [sx, sy] of [[318, 486], [356, 502], [528, 496], [562, 478]] as const)
  arc(sx, sy, 17, 11, 0.1 * Math.PI, 0.9 * Math.PI, 6, C("#d9b98a"), 0.8);
// left eye: half-shut, heavy lid, lashes drooping
ell(368, 398, 40, 42, C("#ffffff"));
ell(372, 410, 25, 27, C("#38251a"));
ell(380, 400, 8, 9, C("#ffffff"));
ell(368, 366, 46, 36, C("#eed9b8")); // heavy cream lid, eye peeking under it
arc(368, 388, 45, 26, 0.05 * Math.PI, 0.95 * Math.PI, 8, C("#a8744c"));
arc(369, 392, 47, 34, 0.08 * Math.PI, 0.92 * Math.PI, 10, dark);
for (const dx of [-30, -8, 16, 36]) stroke([[369 + dx, 420], [363 + dx, 440]], 7, dark);
arc(368, 338, 44, 20, 1.15 * Math.PI, 1.85 * Math.PI, 9, dark, 0.75); // sleepy brow
// right eye: wide, staring down at the mug in concentration
ell(514, 392, 46, 50, C("#ffffff"));
ell(532, 408, 27, 30, C("#38251a"));
ell(541, 396, 9, 10, C("#ffffff")); ell(522, 420, 5, 5, C("#ffffff"), 0.9);
arc(514, 392, 50, 54, -0.15 * Math.PI, 1.05 * Math.PI, 7, dark, 0.55);
arc(516, 326, 46, 20, 1.2 * Math.PI, 1.95 * Math.PI, 9, dark, 0.75);
// blush + tiny open beak ("o" of effort)
ell(300, 462, 34, 20, C("#f2a18c"), 0.75, 0.3); ell(580, 454, 34, 20, C("#f2a18c"), 0.75, -0.3);
poly([[414, 448], [464, 448], [439, 486]], C("#e8912d"));
ell(439, 462, 13, 10, C("#8a4b1d"));
// sleepy Zzz drifting up-left
const zee = (x: number, y: number, s: number, a: number) =>
  stroke([[x, y], [x + s, y], [x, y + s], [x + s, y + s]], 9, C("#7d9bb3"), a);
zee(168, 318, 46, 0.95); zee(126, 242, 36, 0.75); zee(94, 182, 27, 0.55);

// apron over the belly
poly([[330, 560], [548, 556], [592, 792], [288, 796]], C("#5f8f7b"));
poly([[330, 560], [548, 556], [556, 612], [322, 616]], C("#4d7a66"));
stroke([[352, 566], [388, 516]], 18, C("#5f8f7b")); stroke([[528, 562], [494, 514]], 18, C("#5f8f7b"));
rrect(388, 676, 108, 86, 14, C("#4d7a66"));
rrect(388, 676, 108, 20, 9, C("#f7e3c2"));
ell(442, 728, 17, 15, C("#f2a18c")); // pocket heart (two lobes + point)
poly([[427, 730], [457, 730], [442, 756]], C("#f2a18c"));
ell(433, 722, 10, 9, C("#f2a18c")); ell(451, 722, 10, 9, C("#f2a18c"));
for (let i = 0; i < 4; i++) stroke([[306 + i * 8, 640 + i * 36], [576 - i * 8, 636 + i * 36]], 4, C("#ffffff"), 0.14);
// left wing resting on the counter, holding a towel
ell(238, 640, 62, 150, brown, 1, 0.42);
for (let i = 0; i < 3; i++) arc(222 + i * 26, 700 - i * 8, 20, 42, 0.1 * Math.PI, 0.95 * Math.PI, 7, dark, 0.55);
poly([[182, 716], [268, 704], [284, 812], [198, 830]], C("#f3ead8"));
for (let i = 0; i < 3; i++) stroke([[196, 738 + i * 24], [276, 726 + i * 24]], 7, C("#c96f4a"), 0.8);
// feet peeking under the apron
for (const fx of [352, 512]) for (const dx of [-26, 0, 26]) ell(fx + dx, 806, 17, 12, C("#e8912d"));

// ---- mug, crooked heart, pitcher ----------------------------------------
// handle behind the mug body
arc(918, 800, 74, 92, -0.55 * Math.PI, 0.55 * Math.PI, 34, C("#b85c38"));
// mug body
poly([[552, 706], [912, 706], [884, 918], [580, 918]], C("#c96f4a"));
ell(732, 918, 152, 26, C("#c96f4a"));
poly([[552, 706], [640, 706], [628, 918], [580, 918]], C("#d9825c")); // highlight side
for (let i = 0; i < 3; i++) arc(732, 790 + i * 44, 150 - i * 8, 30, 0.12 * Math.PI, 0.88 * Math.PI, 8, C("#a84f2e"), 0.55);
// coffee surface
ell(732, 706, 186, 60, C("#f3ead8"));
ell(732, 706, 168, 51, C("#4a2f1a"));
ell(732, 706, 150, 44, C("#5d3a20"));
// the hilariously crooked heart: one huge lobe, one tiny, leaning hard
{
  const pts: Pt[] = [], cx = 712, cy = 700, rot = -0.22, co = Math.cos(rot), si = Math.sin(rot);
  for (let i = 0; i <= 72; i++) { const t = i / 72 * Math.PI * 2;
    let x = 16 * Math.sin(t) ** 3, y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    x *= x < 0 ? 5.4 : 2.6; y *= -3.5;                       // one huge lobe, one tiny
    pts.push([cx + x * co - y * si * 0.62, cy + (x * si + y * co) * 0.62]); }
  poly(pts, C("#fffaf0"));
  curve([[806, 730], [850, 740], [862, 718], [840, 708]], 10, C("#fffaf0")); // stray swirl tail
  ell(648, 688, 13, 6, C("#fffaf0")); ell(822, 688, 9, 5, C("#fffaf0"));   // splashes
}
// right wing reaching out, gripping the pitcher
ell(644, 556, 126, 54, C("#a8744c"), 1, -0.5);
for (let i = 0; i < 3; i++) arc(668 + i * 22, 528 - i * 14, 26, 13, 1.05 * Math.PI, 1.95 * Math.PI, 7, dark, 0.55);
// milk pitcher, tilted mid-pour
poly([[668, 470], [776, 428], [806, 540], [700, 586]], C("#b9c4c9"));
poly([[668, 470], [712, 452], [736, 570], [700, 586]], C("#d7dee2"));
poly([[776, 428], [824, 452], [792, 486]], C("#9fb0b8"));    // spout
arc(682, 512, 34, 52, 0.45 * Math.PI, 1.55 * Math.PI, 16, C("#8fa1ab")); // handle
ell(724, 448, 56, 17, C("#e8eef1"), 1, -0.36);
ell(724, 448, 44, 12, C("#ffffff"), 1, -0.36);
// the pour itself — a wobbly stream landing off-centre (hence the heart)
curve([[814, 464], [798, 556], [766, 618], [750, 682]], 14, C("#ffffff"));
curve([[814, 464], [798, 556], [766, 618], [750, 682]], 7, C("#f3ead8"));
ell(750, 686, 18, 8, C("#fffaf0"));
// steam curls
for (const [sx, a] of [[612, 0.7], [866, 0.75]] as const)
  curve([[sx, 650], [sx - 24, 600], [sx + 24, 560], [sx - 6, 516]], 11, C("#ffffff"), a);
// scattered beans + spoon on the counter
for (const [bx, by, r] of [[150, 892, 0.4], [206, 922, -0.5], [478, 908, 0.9], [540, 880, 0.2]] as const) {
  ell(bx, by, 21, 14, C("#5d3a20"), 1, r); arc(bx, by, 15, 8, 0, Math.PI, 4, C("#38251a"), 0.8);
}
stroke([[92, 952], [238, 918]], 12, C("#b9c4c9")); ell(262, 912, 30, 17, C("#d7dee2"), 1, -0.25);

// ---- PNG encode ----------------------------------------------------------
const crcTable = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc = (buf: Buffer) => { let c = -1; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ -1) >>> 0; };
function chunk(type: string, data: Buffer) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const tail = Buffer.alloc(4); tail.writeUInt32BE(crc(body));
  return Buffer.concat([len, body, tail]);
}
const raw = Buffer.alloc(H * (1 + W * 3));
for (let y = 0; y < H; y++) Buffer.from(px.buffer, y * W * 3, W * 3).copy(raw, y * (1 + W * 3) + 1);
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2;
const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
if (png.length > 1048576) throw new Error(`entry.png too large: ${png.length}`);
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.png"), png);
console.log(`wrote entry.png ${W}x${H} ${png.length} bytes`);
