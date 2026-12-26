// The page itself: the way that is left to Momma, the colour of the bar, entrances, the trailer, the clips and the pause button.
"use strict";
(() => {
  const html = document.documentElement;
  const one = (what) => document.querySelector(what);
  const all = (what) => [...document.querySelectorAll(what)];
  html.classList.add("ready");

  /* Pause motion: everything that moves by itself stops */

  const button = one(".bar-still");
  const quiet = matchMedia("(prefers-reduced-motion: reduce)");
  const isStill = () => html.classList.contains("still");
  function setStill(on) {
    html.classList.toggle("still", on);
    html.classList.toggle("moving", !on);
    one(".bar-still-word").textContent = on ? "Play motion" : "Pause motion";
    nextClip();
  }
  button.addEventListener("click", () => setStill(!isStill()));
  quiet.addEventListener("change", () => setStill(quiet.matches));

  /* The bar: metres to go, and the colour of the chapter behind it */

  const ROAD = 15000;
  const bar = one(".bar");
  const count = one(".bar-count");
  const end = one(".end");
  const tint = one('meta[name="theme-color"]');
  const grounds = all("[data-ground]");
  const stacked = matchMedia("(max-width: 640px)");
  let ground = "sky";
  let asked = false;

  function look() {
    asked = false;
    const way = Math.max(1, html.scrollHeight - innerHeight);
    const left = Math.max(0, Math.round(((1 - scrollY / way) * ROAD) / 10) * 10);
    count.textContent = left.toLocaleString("en-GB");
    end.classList.toggle("home", left <= 60);
    bar.classList.toggle("away", scrollY > innerHeight * 0.5);
    let now = grounds[0];
    for (const spot of grounds) {
      if (spot.classList.contains("field") && !stacked.matches) continue;
      if (spot.getBoundingClientRect().top <= bar.offsetHeight / 2) now = spot;
    }
    if (now.dataset.ground === ground) return;
    bar.classList.replace(`on-${ground}`, `on-${now.dataset.ground}`);
    ground = now.dataset.ground;
    tint.content = getComputedStyle(html).getPropertyValue(`--${ground}`).trim();
  }
  function lookSoon() {
    if (!asked) requestAnimationFrame(look);
    asked = true;
  }
  addEventListener("scroll", lookSoon, { passive: true });
  addEventListener("resize", lookSoon);

  /* Entrances: what comes into view together comes in one after the other */

  const entrances = new IntersectionObserver(
    (hits) => {
      let next = 0;
      for (const { target, isIntersecting, boundingClientRect: at } of hits) {
        if (!isIntersecting) continue;
        target.style.setProperty("--wait", `${at.bottom > 0 ? next++ * 80 : 0}ms`);
        target.classList.add("in");
        entrances.unobserve(target);
      }
    },
    // Everything above the picture counts as seen, however fast somebody scrolls past it.
    { rootMargin: "99999px 0px -8% 0px" },
  );
  all("[data-in]").forEach((el) => entrances.observe(el));

  /* The trailer */

  const film = one(".film-video");
  const frame = one(".film-frame");
  all("[data-play]").forEach((b) =>
    b.addEventListener("click", (e) => {
      e.preventDefault();
      frame.scrollIntoView({ block: "center", behavior: isStill() ? "auto" : "smooth" });
      film.play().then(
        () => film.focus({ preventScroll: true }),
        () => {
          onAir(true);
          film.focus();
        },
      );
    }),
  );
  // At rest it is a picture with one button. The player's own buttons come with the first second of film.
  function onAir(on) {
    film.controls = on;
    frame.classList.toggle("on", on);
  }
  onAir(false);
  film.addEventListener("play", () => onAir(true));
  film.addEventListener("ended", () => {
    const watching = document.activeElement === film;
    onAir(false);
    film.load();
    if (watching) one(".film-play").focus({ preventScroll: true });
  });

  /* The four clips take turns. On a phone the one in view starts again. */

  const clips = all(".clip");
  const inView = new Set();
  let turn = -1;

  function playClip(i) {
    if (turn >= 0 && turn !== i) clips[turn].load();
    turn = i;
    if (i >= 0) clips[i].play().catch(() => {});
  }
  function nextClip() {
    if (!clips.length) return;
    if (isStill() || !inView.size) {
      playClip(-1);
      return;
    }
    for (let k = 1; k <= clips.length; k += 1) {
      const i = (turn + k + clips.length) % clips.length;
      if (inView.has(clips[i])) {
        playClip(i);
        return;
      }
    }
  }
  const watch = new IntersectionObserver(
    (hits) => {
      for (const hit of hits) inView[hit.isIntersecting ? "add" : "delete"](hit.target);
      if (turn < 0 || !inView.has(clips[turn])) nextClip();
    },
    { threshold: 0.55 },
  );
  clips.forEach((clip, i) => {
    watch.observe(clip);
    clip.addEventListener("ended", nextClip);
    clip.closest(".field").addEventListener("pointerenter", (e) => {
      if (e.pointerType === "mouse" && !isStill() && turn !== i) playClip(i);
    });
  });

  /* Whoever leans on the word in the last line lets go of more than a word */

  const word = one(".throttle");
  function fullThrottle() {
    if (one(".full")) return;
    const show = document.createElement("div");
    show.className = isStill() ? "full calm" : "full";
    show.setAttribute("role", "status");
    show.innerHTML = `
      <div class="full-lane"><div class="full-run">
        <div class="full-band"><div class="full-say">
          <p class="full-words"><span>“Watch me go</span> <span>full throttle”</span></p>
          <p class="full-who">Claude</p>
        </div></div>
        <img class="full-him" src="/art/wide_baby.webp" width="1824" height="816" alt="">
      </div></div>`;
    show.addEventListener("animationend", (e) => {
      if (e.target === show || e.target.matches(".full-run")) show.remove();
    });
    // The cannons have the sounds, and they know whether anybody wants to hear them.
    show.querySelector("img").decode().catch(() => {}).then(() => {
      document.body.append(show);
      dispatchEvent(new Event("throttle"));
    });
  }
  word.addEventListener("pointerup", (e) => {
    if (e.button === 0) fullThrottle();
  });
  word.addEventListener("contextmenu", (e) => e.preventDefault());
  word.addEventListener("click", (e) => {
    if (e.detail === 0) fullThrottle();
  });

  setStill(quiet.matches);
  look();
})();
