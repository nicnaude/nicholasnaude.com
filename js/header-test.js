/* Header test. Scroll drives one value, p (0 to 1). The photo travels from
   the middle of the hero to the header avatar, the chips fade, the header
   text arrives. At p = 1 the page matches the current header exactly. */
(() => {
  const hero = document.querySelector(".hero");
  const fly = document.querySelector(".photo-fly");
  const avatar = document.querySelector("button.avatar");
  const heroName = document.querySelector(".hero-name");
  if (!hero || !fly || !avatar) return;

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const root = document.documentElement;

  let start, target, size, dist;

  function measure() {
    const heroH = hero.offsetHeight;
    size = Math.round(clamp(Math.min(innerWidth, heroH) * 0.34, 176, 320));
    fly.style.setProperty("--fly-size", size + "px");

    const cx = innerWidth / 2;
    const cy = heroH * 0.44;
    start = { x: cx - size / 2, y: cy - size / 2 };

    const r = avatar.getBoundingClientRect();
    target = { x: r.left + scrollX, y: r.top + scrollY, s: r.width };

    heroName.style.top = cy + size / 2 + 28 + "px";
    dist = heroH * 0.7;
    update();
  }

  function update() {
    const p = clamp(scrollY / dist);
    const e = ease(p);
    const x = start.x + (target.x - start.x) * e;
    const y = start.y + (target.y - start.y) * e;
    const s = 1 + (target.s / size - 1) * e;
    fly.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
    root.style.setProperty("--chips-fade", clamp(p / 0.35).toFixed(3));
    root.style.setProperty("--identity-o", clamp((p - 0.7) / 0.3).toFixed(3));
    heroName.style.opacity = 1 - clamp(p / 0.3);
  }

  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", measure);
  // Fonts change the header height; measure again once they are in.
  document.fonts?.ready.then(measure);
  measure();

  /* ---------- Cursor ---------- */
  const cursor = document.querySelector(".cursor");
  const chips = [...document.querySelectorAll(".chip")];
  if (!cursor || !chips.length) return;

  const order = [1, 5, 7, 2, 9, 3, 6, 0, 4, 8].map((i) => chips[i]).filter(Boolean);
  const place = (chip) => {
    const h = hero.getBoundingClientRect();
    const c = chip.getBoundingClientRect();
    return { x: c.left - h.left + c.width * 0.62, y: c.top - h.top + c.height * 0.55 };
  };
  const set = (pt, ms) => {
    cursor.style.transition = ms ? `transform ${ms}ms cubic-bezier(0.45, 0, 0.2, 1)` : "none";
    cursor.style.transform = `translate(${pt.x}px, ${pt.y}px)`;
  };

  if (reduce) {
    set(place(order[0]), 0);
    order[0].classList.add("is-active");
    return;
  }

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  let i = 0;
  set({ x: hero.offsetWidth * 0.5, y: hero.offsetHeight * 0.1 }, 0);

  async function loop() {
    await wait(900);
    while (true) {
      // Skip the walk while the hero is out of view.
      if (scrollY > hero.offsetHeight * 0.6) { await wait(400); continue; }
      const chip = order[i++ % order.length];
      const ms = 900 + Math.random() * 400;
      set(place(chip), ms);
      await wait(ms);
      cursor.classList.add("is-click");
      chip.classList.add("is-active");
      await wait(1100);
      cursor.classList.remove("is-click");
      chip.classList.remove("is-active");
      await wait(120);
    }
  }
  loop();
})();
