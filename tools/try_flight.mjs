// Fires all nine cannons in every way there is and prints how far he comes. `node tools/try_flight.mjs`
import { createRequire } from "node:module";
const Flight = createRequire(import.meta.url)("../public/js/flight.js");

function shot(gun, force, bursts) {
  const s = Flight.launch(gun, force);
  let left = bursts;
  while (!s.over && s.age < 60) {
    // A sensible player bursts on the way down, close to the road.
    if (left > 0 && s.vy < -200 && s.y < 170 && Flight.burst(s)) left -= 1;
    Flight.step(s);
  }
  return `${String(Flight.metres(s)).padStart(5)} m ${s.age.toFixed(1).padStart(5)} s`;
}

const ways = { "early, no burst": [0.8, 0], "good, no burst": [1.08, 0], "perfect, no burst": [1.4, 0], "perfect, 3 bursts": [1.4, 3] };
console.log("".padEnd(8) + Object.keys(ways).map((w) => w.padStart(20)).join(""));
for (const [name, gun] of Object.entries(Flight.GUNS)) {
  console.log(name.padEnd(8) + Object.values(ways).map(([force, bursts]) => shot(gun, force, bursts).padStart(20)).join(""));
}
