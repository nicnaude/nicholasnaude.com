/* Marks the nav link for the section in view with aria-current, which
   the CSS styles as the current item. A section counts as current once
   its top passes the upper third of the viewport. */
function initPageNav() {
  const links = [...document.querySelectorAll(".page-nav-link")];
  const sections = links
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);
  if (!sections.length) return;

  function update() {
    const line = window.innerHeight / 3;
    let current = sections[0];
    for (const section of sections) {
      if (section.getBoundingClientRect().top <= line) current = section;
    }
    // At the very bottom, the last section is current even if it is short.
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
      current = sections[sections.length - 1];
    }
    links.forEach((link) => {
      const on = link.getAttribute("href") === "#" + current.id;
      if (on) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }

  // About is the first section, so it takes you to the very top of the
  // page, masthead included, rather than to the section's own edge.
  const about = links.find((link) => link.getAttribute("href") === "#about");
  about?.addEventListener("click", (event) => {
    event.preventDefault();
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "instant" : "smooth" });
  });

  // The name in the pill at the top also takes you back to the top.
  document.querySelector(".logo-link")?.addEventListener("click", (event) => {
    event.preventDefault();
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "instant" : "smooth" });
  });

  update();
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
}

/* Narrow screens: the section links collapse behind a menu button that
   opens them as a small panel. A link, a tap outside, or Escape closes
   it; Escape also returns focus to the button. Without JS the links stay
   a pill, since .is-collapsible is only added here. */
function initNavMenu() {
  const nav = document.querySelector(".page-nav");
  const toggle = nav?.querySelector(".page-nav-toggle");
  const list = nav?.querySelector(".page-nav-list");
  if (!nav || !toggle || !list) return;

  const narrow = matchMedia("(max-width: 29.9375em)");
  const bar = nav.querySelector(".page-nav-bar") || nav;
  const buttons = [...nav.querySelectorAll(".page-nav-call")];
  const room = 16; // keep at least this much air between the two groups

  /* Does the full nav (links pill plus the contact buttons) fit the bar?
     Measured with the links laid out as a row, then put back, with
     transitions off so nothing flickers. */
  function fullNavFits() {
    const wasCollapsed = nav.classList.contains("is-collapsible");
    nav.classList.add("is-measuring");
    nav.classList.remove("is-collapsible");
    const gap = parseFloat(getComputedStyle(bar).columnGap) || 0;
    const shown = buttons.filter((b) => b.offsetWidth > 0);
    const needed =
      list.offsetWidth +
      shown.reduce((sum, b) => sum + b.offsetWidth + gap, 0) +
      room;
    const fits = needed <= bar.clientWidth;
    nav.classList.toggle("is-collapsible", wasCollapsed);
    void nav.offsetWidth; // apply the restored state before transitions return
    nav.classList.remove("is-measuring");
    return fits;
  }

  function setOpen(open) {
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
  }

  function sync() {
    const collapse = narrow.matches || !fullNavFits();
    if (toggle.hidden === collapse) toggle.hidden = !collapse;
    nav.classList.toggle("is-collapsible", collapse);
    if (!collapse) setOpen(false);
  }

  toggle.addEventListener("click", () => {
    setOpen(!nav.classList.contains("is-open"));
  });

  list.addEventListener("click", (event) => {
    if (event.target.closest("a")) setOpen(false);
  });

  document.addEventListener("click", (event) => {
    if (nav.classList.contains("is-open") && !nav.contains(event.target)) setOpen(false);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("is-open")) {
      setOpen(false);
      toggle.focus();
    }
  });

  narrow.addEventListener("change", sync);
  new ResizeObserver(sync).observe(bar);
  document.fonts?.ready.then(sync); // the links' width depends on the web font
  sync();
}

initNavMenu();

/* Always open at the top: no jump to a #section left in the address by
   a nav click, and no restoring the last scroll position on reload. */
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
if (location.hash) {
  history.replaceState(null, "", location.pathname + location.search);
}
window.scrollTo({ top: 0, behavior: "instant" });

/* Opens the photo in the lightbox. The close button, any click, or
   Escape (native) closes it again. */
function initLightbox() {
  const trigger = document.querySelector("button.avatar");
  const dialog = document.querySelector(".lightbox");
  if (!trigger || !dialog || typeof dialog.showModal !== "function") return;

  trigger.addEventListener("click", () => dialog.showModal());
  // The close button and any click on the backdrop or photo all close it.
  dialog.addEventListener("click", () => dialog.close());
}

/* Copy buttons in the contact list: copies the value, shows a checkmark
   for 1.6s and announces "Copied" through a live region. Hidden where
   the Clipboard API isn't available (an insecure origin). */
function initCopyButtons() {
  const buttons = document.querySelectorAll(".copy-button");
  const status = document.getElementById("copy-status");

  if (!navigator.clipboard?.writeText) {
    buttons.forEach((button) => (button.hidden = true));
    return;
  }

  buttons.forEach((button) => {
    let timer;
    button.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(button.dataset.copy);
      } catch {
        return;
      }
      button.classList.add("is-copied");
      if (status) status.textContent = "Copied";
      clearTimeout(timer);
      timer = setTimeout(() => {
        button.classList.remove("is-copied");
        if (status) status.textContent = "";
      }, 1600);
    });
  });
}

/* Light or dark switch: appears once the page has scrolled 500px and
   hides again above that. Shows a moon in light mode (switch to dark) and
   a sun in dark mode (switch to light). The theme itself is applied by
   js/theme.js. */
function initThemeToggle() {
  const button = document.querySelector(".theme-toggle");
  const icon = button?.querySelector(".icon");
  if (!button || !icon || !window.siteTheme) return;

  function render() {
    const dark = window.siteTheme.current() === "dark";
    icon.classList.toggle("icon-sun", dark);
    icon.classList.toggle("icon-moon", !dark);
    button.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
  }

  function onScroll() {
    const show = window.scrollY > 500;
    if (!show && button.contains(document.activeElement)) button.blur();
    button.classList.toggle("is-visible", show);
  }

  button.addEventListener("click", () => {
    window.siteTheme.set(window.siteTheme.current() === "dark" ? "light" : "dark");
  });
  document.addEventListener("themechange", render);

  button.hidden = false;
  render();
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
}

document.addEventListener("DOMContentLoaded", () => {
  initPageNav();
  initLightbox();
  initCopyButtons();
  initThemeToggle();
});
