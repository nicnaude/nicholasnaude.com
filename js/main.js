/* Loads shared HTML partials into placeholder elements. */
async function loadComponent(file, elementId) {
  const target = document.getElementById(elementId);
  if (!target) return;

  try {
    // Revalidate each time, so the partials never run ahead of or behind
    // the stylesheet that styles them.
    const response = await fetch(file, { cache: "no-cache" });
    if (response.ok) {
      target.innerHTML = await response.text();
    }
  } catch (error) {
    console.error("Error loading component:", file, error);
  }
}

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
      if (on) link.setAttribute("aria-current", "true");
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

  update();
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
}

/* Always open at the top: no jump to a #section left in the address by
   a nav click, and no restoring the last scroll position on reload. */
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
if (location.hash) {
  history.replaceState(null, "", location.pathname + location.search);
}
window.scrollTo({ top: 0, behavior: "instant" });

/* Fades each job in as it scrolls into view, once. Skipped entirely
   with reduced motion or without IntersectionObserver. */
function initJobReveal() {
  const list = document.querySelector(".job-list");
  if (!list || !("IntersectionObserver" in window)) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    { rootMargin: "0px 0px -10% 0px", threshold: 0.15 }
  );

  list.classList.add("is-revealing");
  list.querySelectorAll(".job").forEach((job) => observer.observe(job));
}

/* Opens the photo in the lightbox; any click on it closes it again. */
function initLightbox() {
  const trigger = document.querySelector("button.avatar");
  const dialog = document.querySelector(".lightbox");
  if (!trigger || !dialog || typeof dialog.showModal !== "function") return;

  trigger.addEventListener("click", () => dialog.showModal());
  dialog.addEventListener("click", () => dialog.close());
}

document.addEventListener("DOMContentLoaded", async () => {
  await Promise.all([
    loadComponent("header.html", "header-container"),
    loadComponent("footer.html", "footer-container"),
  ]);
  initPageNav();
  initLightbox();
});

initJobReveal();
