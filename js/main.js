/* Loads shared HTML partials into placeholder elements. */
async function loadComponent(file, elementId) {
  const target = document.getElementById(elementId);
  if (!target) return;

  try {
    const response = await fetch(file);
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

document.addEventListener("DOMContentLoaded", async () => {
  await Promise.all([
    loadComponent("header.html", "header-container"),
    loadComponent("footer.html", "footer-container"),
  ]);
  initPageNav();
});
