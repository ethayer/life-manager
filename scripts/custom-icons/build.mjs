// Turns the centre lines in icons.mjs into filled outlines in all six
// Phosphor weights, and writes apps/web/src/lib/customIcons.json.
//
//   npm i --no-save pathkit-wasm fit-curve && node scripts/custom-icons/build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { icons } from './icons.mjs';

const require = createRequire(import.meta.url);
const kit = await require('pathkit-wasm/bin/pathkit.js')({
  wasmBinary: readFileSync(require.resolve('pathkit-wasm/bin/pathkit.wasm')),
});
const fitCurve = require('fit-curve');
const lib = new URL('../../apps/web/src/lib/', import.meta.url);

/** Line width and dot radius, measured from Phosphor 2.1.1. */
const WEIGHTS = {
  thin: { line: 8, eye: 8 },
  light: { line: 12, eye: 10 },
  regular: { line: 16, eye: 12 },
  bold: { line: 24, eye: 16 },
  fill: { line: 16, eye: 12 },
  duotone: { line: 16, eye: 12 },
};

const parse = (d) => {
  const p = kit.FromSVGString(d);
  if (!p) throw new Error(`Can't read path: ${d}`);
  return p;
};
const union = (paths) =>
  paths.reduce((all, p) => {
    if (!all.op(p, kit.PathOp.UNION)) throw new Error('Union failed');
    return all;
  }, kit.NewPath());
const stroke = (d, width) =>
  parse(d).stroke({
    width,
    join: kit.StrokeJoin.ROUND,
    cap: kit.StrokeCap.ROUND,
  });
const dot = ([x, y], r) =>
  parse(
    `M${x - r},${y}a${r},${r},0,1,1,${2 * r},0a${r},${r},0,1,1,${-2 * r},0Z`,
  );
const closed = (d) => (d.endsWith('Z') ? d : `${d}Z`);

const num = (n) => String(Number(n.toFixed(1)));
const pair = ([x, y]) => `${num(x)},${num(y)}`;

/** One coordinate (k: 0 for x, 1 for y) of a curve, t of the way along. */
function curveAt(verb, p0, c, k, t) {
  const u = 1 - t;
  const [p1, p2, p3] = [c[k], c[k + 2], c[k + 4]];
  if (verb === kit.CUBIC_VERB)
    return u ** 3 * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t ** 3 * p3;
  const w = verb === kit.CONIC_VERB ? c[4] : 1;
  const mid = 2 * u * t * w;
  return (u * u * p0 + mid * p1 + t * t * p2) / (u * u + mid + t * t);
}

/**
 * The outline as SVG, redrawn with far fewer curves, never more than a
 * fraction of a unit off: the stroker leaves hundreds of tiny ones.
 */
function tidy(path) {
  const outlines = [];
  let pts;
  const add = (p) => {
    const last = pts.at(-1);
    if (Math.hypot(p[0] - last[0], p[1] - last[1]) <= 0.05) return false;
    pts.push(p);
    return true;
  };
  for (const [verb, ...c] of path.toCmds()) {
    if (verb === kit.MOVE_VERB) outlines.push((pts = [c]));
    else if (verb === kit.LINE_VERB) {
      if (add(c)) pts.at(-1).straight = true;
    } else if (verb !== kit.CLOSE_VERB) {
      const from = pts.at(-1);
      const steps = verb === kit.QUAD_VERB ? 8 : 16;
      for (let i = 1; i <= steps; i++)
        add([0, 1].map((k) => curveAt(verb, from[k], c, k, i / steps)));
    }
  }
  return outlines
    .map((ring) => {
      const [a, z] = [ring[0], ring.at(-1)];
      // Closing draws a line, unless the outline already ends where it began.
      if (Math.hypot(a[0] - z[0], a[1] - z[1]) < 0.05) ring.pop();
      a.straight = ring.at(-1) === z || z.straight;
      const n = ring.length;
      if (n < 3) return '';
      const at = (i) => ring[(i + n) % n];
      // Whether a straight line of any length runs up to a point.
      const line = (i) =>
        at(i).straight &&
        Math.hypot(at(i)[0] - at(i - 1)[0], at(i)[1] - at(i - 1)[1]) > 1;
      const turn = (i) => {
        const [p, q, r] = [at(i - 1), at(i), at(i + 1)];
        const d =
          Math.atan2(r[1] - q[1], r[0] - q[0]) -
          Math.atan2(q[1] - p[1], q[0] - p[0]);
        return Math.abs(Math.atan2(Math.sin(d), Math.cos(d)));
      };
      // Curves run between corners and the ends of straight lines.
      const stops = [];
      for (let i = 0; i < n; i++)
        if (turn(i) > 0.35 || line(i) || line(i + 1)) stops.push(i);
      if (!stops.length) stops.push(0);
      let d = `M${pair(at(stops[0]))}`;
      stops.forEach((from, k) => {
        const to = k + 1 < stops.length ? stops[k + 1] : stops[0] + n;
        if (to - from === 1 && at(to).straight) {
          d += `L${pair(at(to))}`;
          return;
        }
        const run = [];
        for (let i = from; i <= to; i++) run.push(at(i));
        for (const [, p, q, r] of fitCurve(run, 0.02))
          d += `C${pair(p)},${pair(q)},${pair(r)}`;
      });
      return `${d}Z`;
    })
    .join('');
}

const out = (path) => {
  path.simplify();
  // Phosphor keeps 8 clear all round, and its bold cow reaches out to 4.
  const b = path.computeTightBounds();
  if (Math.min(b.fLeft, b.fTop) < 3.9 || Math.max(b.fRight, b.fBottom) > 252.1)
    throw new Error(`Too close to the edge: ${JSON.stringify(b)}`);
  return tidy(path);
};
const tag = (path, extra = '') =>
  `<path d="${out(path)}" fill-rule="evenodd"${extra}/>`;

function draw(icon, weight) {
  const { line, eye } = WEIGHTS[weight];
  const {
    lines,
    body,
    tint,
    eyes = [],
    eyeSize,
    cuts = [],
  } = {
    ...icon,
    ...(weight === 'bold' && icon.bold),
  };
  const strokes = lines.map((d) => stroke(d, line));
  const dots = eyes.map((e) => dot(e, eyeSize ?? eye));
  if (weight === 'fill') {
    const solid = union([
      ...lines.filter((d) => !cuts.includes(d)).map((d) => stroke(d, line)),
      ...body.flatMap((d) => [parse(closed(d)), stroke(closed(d), line)]),
    ]);
    const holes = [...dots, ...cuts.map((d) => stroke(d, line))];
    if (holes.length) solid.op(union(holes), kit.PathOp.DIFFERENCE);
    return tag(solid);
  }
  const outline = tag(union([...strokes, ...dots]));
  if (weight !== 'duotone') return outline;
  const shade = union((tint ?? body).map((d) => parse(closed(d))));
  return tag(shade, ' opacity="0.2"') + outline;
}

const phosphor = JSON.parse(
  readFileSync(new URL('phosphor/regular.json', lib)),
);
const result = { tags: {}, bodies: {} };
for (const [name, icon] of Object.entries(icons)) {
  if (phosphor[name]) throw new Error(`Phosphor already has ${name}`);
  result.tags[name] = icon.tags;
}
for (const weight of Object.keys(WEIGHTS))
  result.bodies[weight] = Object.fromEntries(
    Object.entries(icons).map(([name, icon]) => [name, draw(icon, weight)]),
  );
const text = `${JSON.stringify(result, null, 2)}\n`;
writeFileSync(new URL('customIcons.json', lib), text);
console.log(`${Object.keys(icons).length} icons, ${text.length} bytes`);
