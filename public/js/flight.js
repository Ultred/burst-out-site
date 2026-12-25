// The rules of a shot, taken from the game: how long somebody swells, how good the moment was, and how far that carries him.
// Nothing in here draws anything or looks at a clock, so `node tools/try_flight.mjs` can fire a thousand shots.
"use strict";
const Flight = (() => {
  const STEP = 1 / 120;
  const METRE = 27;
  // Where the first wall stands, in metres. The best shot there is ends at 700.
  const WALL = 1000;
  const SWELL = 0.95;
  const PULL = 1200;
  const FALL = 1250;
  const RADIUS = 34;
  const AIM = Math.tan((50 * Math.PI) / 180);

  // speed: how hard they fire. heart: how long they take. high: how tall they are. foot: how far above the street they are to be found.
  // mouth: where he comes out, for the one whose mouth is not at the top.
  const GUNS = {
    kevin: { speed: 780, heart: 1, high: 205, foot: 0 },
    brad: { speed: 900, heart: 0.86, high: 210, foot: 0 },
    gert: { speed: 890, heart: 1.12, high: 185, foot: 0 },
    hank: { speed: 970, heart: 0.8, high: 205, foot: 0 },
    bella: { speed: 1065, heart: 0.94, high: 225, foot: 0 },
    tiny: { speed: 1215, heart: 1.2, high: 230, foot: 0 },
    cosmo: { speed: 1370, heart: 0.78, high: 220, foot: 0 },
    skye: { speed: 1350, heart: 0.86, high: 200, foot: 150 },
    moon: { speed: 3100, heart: 1, high: 420, foot: 60, mouth: [100, 165] },
  };
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const swell = (gun) => SWELL * gun.heart;
  // Whoever holds on for this long after the beat gets a sneeze.
  const LIMIT = 0.62;

  function grade(gun, held) {
    const off = held - swell(gun);
    if (off >= LIMIT) return { how: "sneeze", force: 0.8 };
    if (off >= -0.05 && off <= 0.13) return { how: "perfect", force: 1.4 };
    if (off >= -0.15 && off <= 0.34) return { how: "good", force: 1.08 };
    if (off > 0) return { how: "late", force: 0.8 };
    return { how: "early", force: 0.72 + 0.28 * clamp(held / swell(gun), 0, 1) };
  }

  function launch(gun, force) {
    const v = gun.speed * force;
    const more = Math.max(0, v / 900 - 1);
    const loft = Math.max(0.85, 1.5 * Math.pow(1 + more, -0.8));
    const drive = v / Math.sqrt(1 + (AIM / loft) ** 2);
    const [x, y] = gun.mouth || [34, gun.high * 0.86];
    return { x, y: gun.foot + y, vx: drive, vy: drive * AIM, layer: 3, lock: 0.2, age: 0, hit: 0, over: false };
  }

  // One step on. `hit` is how hard he touched the road in it, 0 for not at all.
  function step(s) {
    if (s.over) return s;
    s.age += STEP;
    s.lock = Math.max(0, s.lock - STEP);
    s.hit = 0;
    s.vy = Math.max(-FALL, s.vy - PULL * STEP);
    s.vx -= s.vx * 0.1 * STEP;
    s.x += s.vx * STEP;
    s.y += s.vy * STEP;
    if (s.y > RADIUS) return s;
    s.y = RADIUS;
    s.hit = -s.vy;
    if (s.hit > 200) {
      s.vy = s.hit * 0.5;
      s.vx *= 0.7;
      return s;
    }
    s.vy = 0;
    s.vx = Math.max(0, s.vx - 420 * STEP * 3);
    s.over = s.vx <= 1;
    return s;
  }

  // Out of one body and up in the next.
  function burst(s) {
    if (s.over || s.lock > 0 || s.layer < 1) return false;
    const push = s.vx > 1270 ? 0.54 : 1;
    s.vx = Math.max(430, s.vx) + (85 + 8 * s.layer) * push;
    s.vy = 800 + clamp(-s.vy * 0.19, 0, 200) + clamp(s.vy * 0.55, 0, 900);
    s.layer -= 1;
    s.lock = 0.136;
    return true;
  }

  return { STEP, METRE, WALL, RADIUS, LIMIT, GUNS, clamp, swell, grade, launch, step, burst, metres: (s) => Math.round(s.x / METRE) };
})();
if (typeof module !== "undefined") module.exports = Flight;
