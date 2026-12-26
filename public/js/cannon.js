// The one thing to play with: pick somebody, fill them up, let go on the beat. The rules are in flight.js, this draws them.
"use strict";
(() => {
  const F = Flight;
  const view = document.querySelector(".stage-view");
  const pen = view.getContext("2d");
  const holdButton = document.querySelector(".hold");
  const soundButton = document.querySelector(".sound");
  const verdict = document.querySelector(".verdict");
  const guns = [...document.querySelectorAll(".gun")];
  const isStill = () => document.documentElement.classList.contains("still");
  const css = getComputedStyle(document.documentElement);
  const paint = (name) => css.getPropertyValue(`--${name}`).trim();
  const INK = paint("ink");
  const LIME = paint("lime");
  const CREAM = paint("cream");
  const SKY = paint("sky");
  const STREET = paint("street");
  const YELLOW = paint("yellow");
  const PINK = paint("pink");
  const TAU = Math.PI * 2;

  // Where each pose is on its sheet: left, top, width, height, and where the feet are. `k` is units for a pixel, `belly` his place inside.
  const CAST = {
    kevin: { k: 0.3428, belly: [0.72, 0.6], idle: [0, 0, 303, 653, 131], gulp: [309, 0, 317, 618, 182], swell: [632, 0, 433, 608, 254], fire: [1071, 0, 451, 616, 289], done: [1528, 0, 606, 292, 395] },
    brad: { k: 0.3358, belly: [0.73, 0.61], idle: [0, 0, 456, 624, 211], gulp: [462, 0, 315, 638, 174], swell: [783, 0, 474, 636, 283], fire: [1263, 0, 502, 638, 286], done: [1771, 0, 650, 264, 428] },
    gert: { k: 0.2916, belly: [0.71, 0.63], idle: [0, 0, 374, 620, 187], gulp: [380, 0, 367, 644, 207], swell: [753, 0, 443, 645, 246], fire: [1202, 0, 490, 655, 267], done: [1698, 0, 660, 316, 426] },
    hank: { k: 0.3384, belly: [0.72, 0.62], idle: [0, 0, 382, 595, 179], gulp: [388, 0, 347, 611, 193], swell: [741, 0, 450, 616, 239], fire: [1197, 0, 474, 637, 254], done: [1677, 0, 645, 281, 415] },
    bella: { k: 0.3829, belly: [0.64, 0.66], idle: [0, 0, 450, 611, 174], gulp: [456, 0, 324, 589, 176], swell: [786, 0, 507, 598, 266], fire: [1299, 0, 577, 610, 287], done: [1882, 0, 593, 294, 268] },
    tiny: { k: 0.4086, belly: [0.6, 0.53], idle: [0, 0, 439, 545, 190], gulp: [445, 0, 355, 552, 168], swell: [806, 0, 502, 573, 217], fire: [1314, 0, 489, 586, 203], done: [1809, 0, 640, 214, 316] },
    cosmo: { k: 0.3454, belly: [0.61, 0.58], idle: [0, 0, 385, 645, 183], gulp: [391, 0, 352, 642, 182], swell: [749, 0, 488, 647, 232], fire: [1243, 0, 489, 641, 184], done: [1738, 0, 656, 300, 353] },
    skye: { k: 0.3157, belly: [0.62, 0.63], idle: [0, 0, 711, 382, 263], gulp: [717, 0, 597, 552, 341], swell: [1320, 0, 621, 612, 368], fire: [1947, 0, 630, 637, 469], done: [2583, 0, 703, 393, 507] },
    moon: { k: 0.7164, belly: [0.75, 0.53], idle: [0, 0, 529, 624, 234], gulp: [535, 0, 560, 547, 262], swell: [1101, 0, 556, 597, 247], fire: [1663, 0, 664, 693, 494], done: [2333, 0, 615, 567, 377] },
  };
  // His bodies on their two sheets, from the innermost to the one he starts with, and the colour each leaves behind.
  const FLY = [[0, 0, 312, 214], [318, 0, 342, 237], [666, 0, 343, 235], [1015, 0, 334, 241]];
  const STAND = [[0, 0, 308, 223], [314, 0, 314, 249], [634, 0, 326, 242], [966, 0, 318, 249]];
  const GOO = ["#b5e61d", "#f6679a", "#f47b32", "#efe3c0"];
  const SIZE = 0.34;

  /* Pictures and sounds, each fetched when it is first needed */

  const pictures = new Map();
  function picture(name) {
    if (!pictures.has(name)) {
      const img = new Image();
      img.src = `/art/${name}.webp`;
      img.decode().then(wake, () => {});
      pictures.set(name, img);
    }
    return pictures.get(name);
  }
  const ready = (img) => img.complete && img.naturalWidth > 0;

  const SOUNDS = ["beat", "gulp", "launch", "launch_big", "launch_weak", "perfect", "burst_1", "burst_2", "burst_3", "land", "splat", "moon", "yay"];
  let audio = null;
  let loud = false;
  const waves = new Map();
  function play(name, volume = 1) {
    if (!loud || !waves.has(name)) return;
    const source = audio.createBufferSource();
    const gain = audio.createGain();
    source.buffer = waves.get(name);
    gain.gain.value = volume;
    source.connect(gain).connect(audio.destination);
    source.start();
  }
  soundButton.addEventListener("click", async () => {
    loud = !loud;
    soundButton.textContent = loud ? "Turn sound off" : "Turn sound on";
    if (!loud || audio) return;
    audio = new AudioContext();
    await Promise.all(
      SOUNDS.map(async (name) => {
        const answer = await fetch(`/media/${name}.m4a`);
        waves.set(name, await audio.decodeAudioData(await answer.arrayBuffer()));
      }),
    ).catch(() => {});
    play("beat");
  });

  addEventListener("throttle", () => play("launch_big"));

  /* What is going on: ready, hop (into the mouth), fill, fly, rest */

  const FOOT = 74;
  const HOP = 0.3;
  const TAP = 180;
  const best = {};
  let who = "kevin";
  let nameOf = "Kevin";
  let state = "ready";
  let since = 0;
  let held = 0;
  let beats = 0;
  let alone = false;
  let letGo = false;
  let shot = null;
  let result = null;
  let clock = 0;
  let spare = 0;
  let turn = 0;
  let bits = [];
  let trail = [];
  let word = null;
  const cam = { x: 0, y: 0, z: 1 };

  const gun = () => F.GUNS[who];
  function become(next) {
    state = next;
    since = 0;
    say();
    wake();
  }
  function say() {
    const over = held - F.swell(gun());
    const text = {
      ready: `Hold to fill ${nameOf} up`,
      hop: "Keep holding",
      fill: alone ? "Watch" : over < -0.05 ? "Not yet" : "Let go!",
      fly: shot && shot.layer > 0 ? "Burst out!" : "Whee!",
      rest: "Again",
    }[state];
    if (holdButton.textContent !== text) holdButton.textContent = text;
    holdButton.dataset.now = state === "fill" && over >= -0.05 && !alone ? "ripe" : state;
  }

  function press() {
    if (state === "fly") {
      jump();
    } else if (state === "ready" || state === "rest") {
      if (!ready(picture(who))) return;
      shot = null;
      trail = [];
      held = 0;
      beats = 0;
      alone = false;
      letGo = false;
      play("gulp");
      become("hop");
    }
  }
  function release() {
    if (state === "hop") letGo = true;
    if (state === "fill" && !alone) fire();
  }
  // A tap is no hold, so it gets to see how it goes.
  function show() {
    if (state === "ready" || state === "rest") press();
    if (state === "hop" || state === "fill") alone = true;
  }

  function fire() {
    result = F.grade(gun(), held);
    shot = F.launch(gun(), result.force);
    turn = 0;
    const mouth = { x: shot.x, y: shot.y };
    play(who === "moon" ? "moon" : result.how === "early" ? "launch_weak" : gun().speed * result.force > 1250 ? "launch_big" : "launch");
    if (result.how === "perfect") play("perfect", 0.8);
    const words = { perfect: "Perfect!", good: "Good one!", early: "Too soon!", late: "Too late!", sneeze: "Achoo!" };
    word = { text: words[result.how], age: 0, tint: result.how === "perfect" ? YELLOW : result.how === "good" ? LIME : CREAM };
    splash(mouth.x, mouth.y, GOO[0], result.how === "early" ? 7 : 14, 520, 0.9);
    for (let i = 0; i < 7; i += 1) puff(mouth.x + 10, mouth.y, 0.5 + i * 0.12);
    become("fly");
  }

  function jump() {
    if (!F.burst(shot)) return;
    play(`burst_${3 - shot.layer}`);
    splash(shot.x, shot.y, GOO[shot.layer + 1], 13, 460, TAU);
    say();
  }

  function landed() {
    const metres = F.metres(shot);
    word = { text: `${metres} m`, x: shot.x, y: 150, age: 0, tint: CREAM, stays: true };
    become("rest");
    if (alone) {
      play("splat", 0.8);
      verdict.textContent = "That is how it goes. Now you: hold on, and let go when the ring sits on the belly.";
      return;
    }
    const first = { perfect: "Right on the beat. ", good: "", early: "A bit early. ", late: "A bit late. ", sneeze: "That was a sneeze. " }[result.how];
    const record = metres > (best[who] || 0);
    const next = record ? `Only ${F.WALL - metres} m to the first wall.` : `Your best from ${nameOf} is ${best[who]} m.`;
    const text = `${first}${nameOf} got you ${metres} m. ${next}`;
    verdict.textContent = text[0].toUpperCase() + text.slice(1);
    if (record) {
      best[who] = metres;
      guns.find((b) => b.dataset.gun === who).querySelector(".gun-best").textContent = `${metres} m`;
    }
    play(record && result.how === "perfect" ? "yay" : "splat", 0.8);
  }

  function splash(x, y, tint, n, force, wide) {
    if (isStill()) n = Math.ceil(n / 3);
    for (let i = 0; i < n; i += 1) {
      const way = (wide === TAU ? 0 : 0.87) + (Math.random() - 0.5) * wide;
      const push = force * (0.4 + Math.random() * 0.8);
      bits.push({ x, y, vx: Math.cos(way) * push, vy: Math.sin(way) * push + 120, r: 6 + Math.random() * 10, tint, age: 0, life: 0.7 + Math.random() * 0.5 });
    }
  }
  function puff(x, y, push) {
    bits.push({ x, y, vx: push * 260, vy: push * 300 * Math.random(), r: 20 + Math.random() * 22, tint: CREAM, age: 0, life: 0.5 + Math.random() * 0.3, air: true });
  }

  /* One step on */

  function tick(dt) {
    clock += dt;
    since += dt;
    if (state === "hop" && since >= HOP) {
      if (letGo && !alone) alone = true;
      become("fill");
    } else if (state === "fill") {
      held += dt;
      const beat = Math.floor((held / F.swell(gun())) * 3 + 0.04);
      if (beat > beats && beat <= 3) play("beat", 0.6 + beat * 0.13);
      beats = Math.max(beats, beat);
      say();
      if ((alone && held >= F.swell(gun()) + 0.03) || held >= F.swell(gun()) + F.LIMIT) fire();
    } else if (state === "fly") {
      spare += dt;
      while (spare >= F.STEP && !shot.over) {
        F.step(shot);
        spare -= F.STEP;
        if (shot.hit > 200) {
          splash(shot.x, 20, GOO[shot.layer], 7, 330, 2.4);
          play("land", Math.min(1, shot.hit / 1100));
        }
      }
      turn += dt * (shot.vy > 0 ? 2.2 : 3.4);
      trail.push({ x: shot.x, y: shot.y, age: 0 });
      if (alone && shot.layer > 0 && shot.vy < -200 && shot.y < 170) jump();
      if (shot.over) landed();
    }
    for (const b of bits) {
      b.age += dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.air) {
        b.vx *= 1 - 3 * dt;
        b.vy *= 1 - 3 * dt;
        b.r += 40 * dt;
      } else {
        b.vy -= 1400 * dt;
      }
    }
    bits = bits.filter((b) => b.age < b.life && b.y > -20);
    for (const p of trail) p.age += dt;
    trail = trail.filter((p) => p.age < 0.42);
    if (word) {
      word.age += dt;
      if (!word.stays && word.age > 1.1) word = null;
    }
    follow(dt);
  }

  // As close as it gets: so that whoever is up stands half as tall as the picture, or fits in.
  const usual = () => Math.min((view.clientHeight * 0.52) / 215, view.clientWidth / 410);
  const closeUp = () => Math.min(usual(), (view.clientHeight * 0.74) / (gun().foot + gun().high));

  // Calm on purpose: it glides to where he is going and never shakes.
  function follow(dt) {
    const wide = view.clientWidth;
    const high = view.clientHeight;
    const near = closeUp();
    const want = { x: (-wide * 0.27) / near, y: 0, z: near };
    if (state === "fly" || (state === "rest" && shot)) {
      want.z = Math.max(usual() * 0.56, Math.min(near * 0.86, (high * 0.84) / (shot.y + 190)));
      want.x = shot.x - (wide * 0.34) / want.z;
      want.y = Math.max(0, shot.y - (high * 0.62) / want.z);
    }
    const pull = 1 - Math.exp(-dt * (state === "fly" ? 5 : 3.2));
    cam.z += (want.z - cam.z) * pull;
    cam.y += (want.y - cam.y) * pull;
    cam.x += (want.x - cam.x) * (state === "fly" ? 1 - Math.exp(-dt * 9) : pull);
    // He never leaves the picture, however hard somebody fires.
    if (state === "fly") cam.y = Math.max(cam.y, shot.y - (high - FOOT - 48) / cam.z);
  }

  /* Drawing. Units go up from the street, pixels go down. */

  const px = (x) => (x - cam.x) * cam.z;
  const py = (y) => view.clientHeight - FOOT - (y - cam.y) * cam.z;

  function pose(name, x, y, sx, sy, lean = 0) {
    const row = CAST[who];
    const [left, top, w, h, feet] = row[name];
    const k = row.k * cam.z;
    pen.save();
    pen.translate(px(x), py(y));
    pen.rotate(lean);
    pen.scale(sx, sy);
    pen.drawImage(picture(who), left, top, w, h, -feet * k, -h * k, w * k, h * k);
    pen.restore();
  }
  function gutsy(sheet, layer, x, y, lean, sx = 1, sy = 1) {
    const [left, top, w, h] = (sheet === "gutsy_fly" ? FLY : STAND)[layer];
    const k = SIZE * cam.z;
    pen.save();
    pen.translate(px(x), py(y));
    pen.rotate(lean);
    pen.scale(sx, sy);
    pen.drawImage(picture(sheet), left, top, w, h, (-w * k) / 2, -h * k * (sheet === "gutsy_fly" ? 0.5 : 1), w * k, h * k);
    pen.restore();
  }
  function blob(x, y, r, tint, line) {
    pen.beginPath();
    pen.arc(px(x), py(y), Math.max(1, r * cam.z), 0, TAU);
    pen.fillStyle = tint;
    pen.fill();
    pen.lineWidth = line * cam.z;
    pen.strokeStyle = INK;
    pen.stroke();
  }
  function shout(text, x, y, size, tint, lean, side = "center") {
    pen.save();
    pen.translate(x, y);
    pen.rotate(lean);
    pen.font = `400 ${size}px "Titan One", "Arial Black", sans-serif`;
    pen.textAlign = side;
    pen.textBaseline = "middle";
    pen.lineJoin = "round";
    pen.lineWidth = size * 0.26;
    pen.strokeStyle = INK;
    pen.strokeText(text, 0, 0);
    pen.fillStyle = tint;
    pen.fillText(text, 0, 0);
    pen.restore();
  }

  function street(wide, high) {
    pen.fillStyle = SKY;
    pen.fillRect(0, 0, wide, high);
    const cloud = picture("wide_cloud_a");
    if (ready(cloud)) {
      const round = 520 * Math.ceil((wide + 260) / 520 + 0.5);
      for (let i = 0; i * 520 < round; i += 1) {
        const x = ((((i * 520 + 60 - cam.x * cam.z * 0.22) % round) + round) % round) - 260;
        const w = i % 2 ? 190 : 260;
        pen.drawImage(cloud, x, high * (i % 2 ? 0.1 : 0.24) + cam.y * cam.z * 0.12, w, (w * 269) / 592);
      }
    }
    const ground = py(0);
    const back = ground - 26 * cam.z - 14;
    const houses = picture("houses");
    if (ready(houses)) {
      const w = 960 * (0.55 + 0.55 * cam.z);
      const h = (w * 147) / 960;
      // Every other piece is the mirror image, so that the ends always meet.
      const far = cam.x * cam.z * 0.45 + 40;
      for (let i = Math.floor(far / w); i * w - far < wide; i += 1) {
        pen.save();
        pen.translate(i * w - far + (i % 2 ? w : 0), back - h + 1);
        pen.scale(i % 2 ? -1 : 1, 1);
        pen.drawImage(houses, -0.5, 0, w + 1, h);
        pen.restore();
      }
    }
    pen.fillStyle = STREET;
    pen.fillRect(0, back, wide, Math.max(0, high - back));
    // Every fifty metres somebody has painted the distance on the road.
    pen.fillStyle = CREAM;
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    const first = Math.max(1, Math.floor((cam.x / F.METRE) / 50));
    const last = Math.ceil((cam.x + wide / cam.z) / F.METRE / 50);
    for (let i = first; i <= last; i += 1) {
      pen.save();
      pen.translate(px(i * 50 * F.METRE), ground + 34);
      pen.scale(1, 0.82);
      pen.font = '400 34px "Titan One", "Arial Black", sans-serif';
      pen.fillText(`${i * 50} m`, 0, 0);
      pen.restore();
    }
  }

  function person() {
    const g = gun();
    if (!ready(picture(who))) return;
    const calm = isStill() ? 0 : 1;
    const breath = 1 + 0.012 * Math.sin(clock * 2.4) * calm;
    if (who === "skye") {
      const cloud = picture("wide_cloud_a");
      if (ready(cloud)) pen.drawImage(cloud, px(-190), py(g.foot + 34), 400 * cam.z, ((400 * 269) / 592) * cam.z);
    }
    if (state === "ready") pose("idle", 0, g.foot, 2 - breath, breath);
    else if (state === "hop") pose("gulp", 0, g.foot, 1, 1 + 0.05 * Math.sin((since / HOP) * Math.PI));
    else if (state === "fill") {
      const full = F.clamp(held / F.swell(g), 0, 1);
      const beat = Math.exp(-6 * (((held / F.swell(g)) * 3) % 1));
      const over = Math.max(0, held - F.swell(g));
      const size = 0.84 + 0.2 * full * full * (3 - 2 * full) + 0.06 * beat;
      pose("swell", over > 0.13 ? 3 * Math.sin(clock * 60) * calm : 0, g.foot, size, 0.92 + 0.08 * size);
    } else if (state === "fly" || state === "rest") {
      const gone = state === "rest" ? 9 : since;
      if (gone < 0.42) pose("fire", 0, g.foot, 1 + 0.12 * Math.exp(-9 * gone), 1 - 0.1 * Math.exp(-9 * gone));
      else pose("done", 0, g.foot, 1, 1);
    }
  }

  function ring() {
    if (state !== "fill") return;
    const row = CAST[who];
    const [, , w, h, feet] = row.swell;
    const x = (row.belly[0] * w - feet) * row.k;
    const y = gun().foot + (1 - row.belly[1]) * h * row.k;
    const k = held / F.swell(gun());
    const ripe = held >= F.swell(gun()) - 0.05;
    const r = 0.27 * w * row.k * (1 + 1.7 * Math.max(0, 1 - k));
    pen.beginPath();
    pen.arc(px(x), py(y), r * cam.z, 0, TAU);
    pen.lineWidth = 15 * cam.z;
    pen.strokeStyle = INK;
    pen.stroke();
    pen.lineWidth = 8 * cam.z;
    pen.strokeStyle = ripe ? (held > F.swell(gun()) + 0.13 ? PINK : YELLOW) : CREAM;
    pen.stroke();
  }

  function him() {
    const calm = isStill() ? 0 : 1;
    if (!ready(picture("gutsy_stand")) || !ready(picture("gutsy_fly"))) return;
    const g = gun();
    const wait = { x: who === "moon" ? 250 : 170, y: 0 };
    if (state === "ready") {
      const hop = Math.max(0, Math.sin(clock * 2.6)) ** 6 * calm;
      gutsy("gutsy_stand", 3, wait.x, wait.y + 26 * hop, 0, -1 - 0.03 * hop, 1 + 0.05 * hop);
    } else if (state === "hop") {
      const k = since / HOP;
      const size = 1 - 0.72 * k * k;
      const top = g.foot + g.high * 0.8;
      gutsy("gutsy_fly", 3, wait.x + (24 - wait.x) * k, 30 + (top - 30) * k + 120 * Math.sin(k * Math.PI), -0.5 - k * 2.4, -size, size);
    } else if (state === "fly") {
      if (trail.length > 1) {
        for (const [thick, tint] of [[34, INK], [22, GOO[Math.max(0, shot.layer)]]]) {
          pen.lineCap = "round";
          pen.strokeStyle = tint;
          for (let i = 1; i < trail.length; i += 1) {
            pen.lineWidth = Math.max(0.5, thick * cam.z * (1 - trail[i].age / 0.42));
            pen.beginPath();
            pen.moveTo(px(trail[i - 1].x), py(trail[i - 1].y));
            pen.lineTo(px(trail[i].x), py(trail[i].y));
            pen.stroke();
          }
        }
      }
      const fast = F.clamp(Math.hypot(shot.vx, shot.vy) / 2600, 0, 0.16);
      gutsy("gutsy_fly", shot.layer, shot.x, shot.y, -Math.atan2(shot.vy, Math.max(200, shot.vx)) * 0.8, 1 + fast, 1 - fast);
    } else if (state === "rest" && shot) {
      const squash = 0.3 * Math.exp(-7 * since) * Math.cos(since * 22);
      gutsy("gutsy_stand", shot.layer, shot.x, 0, 0, 1 + squash, 1 - squash);
    }
  }

  function draw() {
    const wide = view.clientWidth;
    const high = view.clientHeight;
    const dense = Math.min(2, devicePixelRatio || 1);
    if (view.width !== Math.round(wide * dense) || view.height !== Math.round(high * dense)) {
      view.width = Math.round(wide * dense);
      view.height = Math.round(high * dense);
    }
    pen.setTransform(dense, 0, 0, dense, 0, 0);
    street(wide, high);
    person();
    ring();
    him();
    for (const b of bits) blob(b.x, b.y, b.r * (b.air ? 1 - (b.age / b.life) ** 3 : 1 - 0.6 * (b.age / b.life)), b.tint, b.air ? 5 : 3.5);
    const size = Math.max(30, Math.min(60, wide * 0.085));
    if (state === "fly") shout(`${Math.max(0, F.metres(shot))} m`, wide - 20, 18 + size * 0.8, size * 0.8, CREAM, 0, "right");
    if (word) {
      const grown = size * (1 - Math.exp(-14 * word.age));
      if (word.stays) shout(word.text, F.clamp(px(word.x), wide * 0.2, wide * 0.8), Math.max(48, py(word.y)), grown, word.tint, -0.07);
      else shout(word.text, 20 + size * 2.9, 18 + size, grown, word.tint, -0.07);
    }
  }

  /* The loop runs only while there is something to see */

  let last = 0;
  let running = false;
  let inView = false;
  const busy = () => state !== "ready" || bits.length > 0;
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    tick(dt);
    draw();
    running = inView && (busy() || !isStill());
    if (running) requestAnimationFrame(loop);
  }
  function wake() {
    if (running || !inView) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(loop);
  }
  function settle() {
    cam.z = closeUp();
    cam.x = (-view.clientWidth * 0.27) / cam.z;
    cam.y = 0;
  }

  new IntersectionObserver(
    ([hit]) => {
      inView = hit.isIntersecting;
      if (!inView) return;
      ["houses", "wide_cloud_a", "gutsy_stand", "gutsy_fly", who].forEach(picture);
      wake();
    },
    { rootMargin: "300px" },
  ).observe(view);
  document.querySelector(".bar-still").addEventListener("click", wake);

  /* Fingers, mice and keys */

  let down = 0;
  function hold(el) {
    el.addEventListener("pointerdown", (e) => {
      if (e.button) return;
      down = performance.now();
      press();
    });
    el.addEventListener("pointercancel", () => {
      down = 0;
      if (state === "hop" || state === "fill") {
        shot = null;
        become("ready");
      }
    });
    el.addEventListener("contextmenu", (e) => e.preventDefault());
  }
  hold(holdButton);
  hold(view);
  addEventListener("pointerup", () => {
    if (!down) return;
    if (performance.now() - down < TAP) show();
    else release();
    down = 0;
  });
  holdButton.addEventListener("keydown", (e) => {
    if (e.key !== " " && e.key !== "Enter") return;
    e.preventDefault();
    if (e.repeat) return;
    down = performance.now();
    press();
  });
  holdButton.addEventListener("keyup", (e) => {
    if ((e.key !== " " && e.key !== "Enter") || !down) return;
    e.preventDefault();
    if (performance.now() - down < TAP) show();
    else release();
    down = 0;
  });
  // Screen readers and voice control only click.
  holdButton.addEventListener("click", (e) => {
    if (e.detail === 0 && state !== "hop" && state !== "fill") {
      if (state === "fly") jump();
      else show();
    }
  });

  guns.forEach((b) =>
    b.addEventListener("click", () => {
      guns.forEach((other) => other.setAttribute("aria-pressed", String(other === b)));
      who = b.dataset.gun;
      nameOf = b.querySelector(".gun-name").textContent.replace("The Moon", "the Moon");
      picture(who);
      shot = null;
      word = null;
      trail = [];
      bits = [];
      become("ready");
      settle();
      view.setAttribute("aria-label", `A quiet street. ${b.querySelector(".gun-name").textContent} is ready, and Gutsy waits beside them.`);
    }),
  );
  settle();
  document.fonts.ready.then(wake);
})();
