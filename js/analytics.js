/* Analytics with consent. Google Analytics (GA4, via Google tag container
   GTM-PZ8NLQPX) loads only after the visitor presses Accept. Until then no
   Google script loads and no cookie is set. The choice is kept in
   localStorage under "analytics-consent" ("granted" or "denied"). The footer
   "Cookie settings" button clears the choice and shows the banner again. */

(function () {
  const CONTAINER_ID = "GTM-PZ8NLQPX";
  const KEY = "analytics-consent";

  function readChoice() {
    try {
      return localStorage.getItem(KEY);
    } catch {
      return null;
    }
  }

  function saveChoice(value) {
    try {
      if (value) localStorage.setItem(KEY, value);
      else localStorage.removeItem(KEY);
    } catch {
      /* Storage blocked: the choice lasts for this page view only. */
    }
  }

  function loadTag() {
    if (window.__gaLoaded) return;
    window.__gaLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () {
      window.dataLayer.push(arguments);
    };
    window.gtag("js", new Date());
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtm.js?id=" + CONTAINER_ID;
    document.head.appendChild(script);
  }

  function removeAnalyticsCookies() {
    const host = location.hostname;
    const domains = [host, "." + host, "." + host.split(".").slice(-2).join(".")];
    document.cookie.split(";").forEach((cookie) => {
      const name = cookie.split("=")[0].trim();
      if (name === "_ga" || name.startsWith("_ga_") || name === "_gid") {
        domains.forEach((domain) => {
          document.cookie = name + "=; Max-Age=0; path=/; domain=" + domain;
        });
        document.cookie = name + "=; Max-Age=0; path=/";
      }
    });
  }

  function showBanner() {
    if (document.querySelector(".analytics-prompt")) return;
    const banner = document.createElement("div");
    banner.className = "analytics-prompt";
    banner.setAttribute("role", "dialog");
    banner.setAttribute("aria-label", "Cookie consent");
    banner.innerHTML =
      '<p class="analytics-prompt-text">I use Google Analytics to see how many people visit this site. It sets cookies only if you accept.</p>' +
      '<div class="analytics-prompt-actions">' +
      '<button class="analytics-prompt-button" type="button" data-choice="denied">Decline</button>' +
      '<button class="analytics-prompt-button" type="button" data-choice="granted">Accept</button>' +
      "</div>";
    banner.addEventListener("click", (event) => {
      const button = event.target.closest("[data-choice]");
      if (!button) return;
      const choice = button.dataset.choice;
      saveChoice(choice);
      if (choice === "granted") loadTag();
      banner.remove();
    });
    document.body.appendChild(banner);
  }

  document.addEventListener("DOMContentLoaded", () => {
    const choice = readChoice();
    if (choice === "granted") loadTag();
    else if (choice !== "denied") showBanner();

    /* Footer is injected after load, so listen on the document. */
    document.addEventListener("click", (event) => {
      if (!event.target.closest("[data-analytics-settings]")) return;
      saveChoice(null);
      removeAnalyticsCookies();
      showBanner();
    });
  });
})();
