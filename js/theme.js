/* Light or dark, chosen by the visitor. Runs in the <head>, right after
   the stylesheet, so the page is drawn in the chosen theme from the first
   frame. The site's dark mode is written as @media (prefers-color-scheme:
   dark) rules; a chosen theme rewrites those conditions so they always
   match (dark) or never match (light). With no choice saved, the CSS
   follows the system as before. The choice is kept in localStorage under
   "theme" ("light" or "dark"). */
(function () {
  const KEY = "theme";
  const DARK = /\(\s*prefers-color-scheme:\s*dark\s*\)/g;
  const system = matchMedia("(prefers-color-scheme: dark)");
  let memory = null; // used when storage is blocked

  function saved() {
    try {
      const value = localStorage.getItem(KEY);
      return value === "light" || value === "dark" ? value : memory;
    } catch {
      return memory;
    }
  }

  // Every @media rule that mentions the dark scheme, in every sheet,
  // @import-ed sheets and nested rules included.
  function darkRules(list, found) {
    for (const rule of list) {
      try {
        if (rule.styleSheet) darkRules(rule.styleSheet.cssRules, found);
        if (rule.media && rule.cssRules && /prefers-color-scheme:\s*dark/.test(rule.media.mediaText)) {
          found.push({ rule, text: rule.media.mediaText });
        }
        if (rule.cssRules) darkRules(rule.cssRules, found);
      } catch {
        /* A sheet from another origin can't be read: skip it. */
      }
    }
    return found;
  }

  // Collected once, with each rule's original condition, so it can be
  // rewritten either way and put back.
  let rules = null;

  function apply(theme) {
    if (!rules) {
      rules = [];
      for (const sheet of document.styleSheets) {
        try {
          darkRules(sheet.cssRules, rules);
        } catch {
          /* Unreadable sheet: skip. */
        }
      }
    }
    const match = theme === "dark" ? "(min-width: 0px)" : "(max-width: 0px)";
    for (const { rule, text } of rules) {
      rule.media.mediaText = theme ? text.replace(DARK, match) : text;
    }
    const root = document.documentElement;
    root.style.colorScheme = theme || "";
    if (theme) root.dataset.theme = theme;
    else delete root.dataset.theme;
    // Browser chrome colour follows the page.
    document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
      if (!meta.dataset.media) meta.dataset.media = meta.getAttribute("media") || "";
      const forDark = meta.dataset.media.includes("dark");
      meta.setAttribute("media", theme ? (forDark === (theme === "dark") ? "all" : "not all") : meta.dataset.media);
    });
  }

  function current() {
    return saved() || (system.matches ? "dark" : "light");
  }

  function set(theme) {
    memory = theme;
    try {
      localStorage.setItem(KEY, theme);
    } catch {
      /* Storage blocked: the choice lasts for this page view only. */
    }
    apply(theme);
    document.dispatchEvent(new CustomEvent("themechange", { detail: theme }));
  }

  window.siteTheme = { current, set };
  system.addEventListener("change", () => {
    if (!saved()) document.dispatchEvent(new CustomEvent("themechange", { detail: current() }));
  });

  const choice = saved();
  if (choice) apply(choice);
})();
