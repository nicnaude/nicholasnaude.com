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
    banner.setAttribute("role", "region");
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
      document.documentElement.classList.remove("has-consent");
    });
    document.body.prepend(banner);
    document.documentElement.style.setProperty("--consent-h", banner.offsetHeight + 16 + "px");
    document.documentElement.classList.add("has-consent");
  }

  function clean(text) {
    return (text || "").replace(/\s+/g, " ").trim().slice(0, 80);
  }

  /* Visible text without the screen reader only parts, so "Corsearch
     (opens in new tab)" is just "Corsearch". */
  function visibleText(el) {
    const copy = el.cloneNode(true);
    copy.querySelectorAll(".visually-hidden").forEach((n) => n.remove());
    return clean(copy.textContent);
  }

  function nameFor(el, href) {
    /* mailto and tel links never use their text, which is the address or
       number itself. */
    const isContact = /^(mailto|tel):/i.test(href);
    let host = "";
    if (/^https?:/i.test(href)) host = el.hostname.replace(/^www\./, "");
    return (
      clean(el.dataset.track) ||
      clean(el.getAttribute("aria-label")) ||
      (isContact ? "" : visibleText(el)) ||
      (/^mailto:/i.test(href) ? "Email" : "") ||
      (/^tel:/i.test(href) ? "Phone" : "") ||
      clean(el.getAttribute("title")) ||
      clean((el.querySelector("img[alt]") || {}).alt) ||
      host ||
      clean(el.id) ||
      "unnamed"
    );
  }

  function sectionFor(el) {
    const s = el.closest("header, nav, main, footer, section, dialog");
    return s ? s.id || s.className.split(" ")[0] || s.tagName.toLowerCase() : "page";
  }

  /* One event, "button_click", for every button, link, role="button" and
     summary, plus a click on the photo lightbox that closes it. Left click,
     keyboard (Enter or Space) and middle click all count. The name comes
     from data-track, aria-label, then visible text. mailto and tel links
     send only their type, never the address or number. */
  function trackClick(event) {
    if (typeof window.gtag !== "function" || !window.__gaLoaded) return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    let el = target.closest("button, a, [role='button'], summary");
    let lightbox = false;
    if (!el) {
      /* A click on the photo or backdrop closes the lightbox. */
      el = target.closest("dialog.lightbox");
      lightbox = !!el;
    }
    if (!el || el.closest(".analytics-prompt")) return;

    const href = lightbox ? "" : el.getAttribute("href") || "";
    const params = {
      button_name: lightbox ? "Photo (click to close)" : nameFor(el, href),
      button_type: lightbox ? "dialog" : el.tagName.toLowerCase(),
      button_section: sectionFor(el),
      page_path: location.pathname,
    };
    if (/^mailto:/i.test(href)) params.link_kind = "email";
    else if (/^tel:/i.test(href)) params.link_kind = "phone";
    else if (/^https?:/i.test(href)) {
      params.link_kind = el.hostname === location.hostname ? "internal" : "outbound";
      params.link_url = el.origin;
    } else if (href.startsWith("#")) params.link_kind = "anchor";
    window.gtag("event", "button_click", params);
  }

  document.addEventListener("DOMContentLoaded", () => {
    /* Capture phase, so it still fires if a handler stops propagation. */
    document.addEventListener("click", trackClick, true);
    /* A middle click opens a link in a new tab and fires auxclick, not click. */
    document.addEventListener(
      "auxclick",
      (event) => {
        if (event.button === 1) trackClick(event);
      },
      true
    );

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
