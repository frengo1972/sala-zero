(() => {
  "use strict";

  const script = document.currentScript;
  const app = script.dataset.app;
  const key = "sb_publishable_aAWdgTZFYd6tsCqR0H8gtQ_XlDUm7Ez";
  if (!key || !app || !globalThis.crypto?.randomUUID || location.protocol !== "https:") return;

  const cookiePath = new URL("../", script.src).pathname;
  const api = "https://tgmwoabfbucvmbqtjilh.supabase.co/rest/v1/rpc/";
  const preference = "sala_zero_stats_v1";
  const identifier = "sala_zero_browser_v1";
  const secondsPerDay = 86400;
  const maxVisibleSeconds = 14400;
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  function readCookie(name) {
    return document.cookie.split(/;\s*/).find(item => item.startsWith(name + "="))?.slice(name.length + 1);
  }

  function writeCookie(name, value, maxAge) {
    document.cookie = name + "=" + value + "; Path=" + cookiePath +
      "; Max-Age=" + maxAge + "; SameSite=Lax; Secure";
  }

  function trafficSource() {
    if (!document.referrer) return "diretto-o-ignoto";
    const source = new URL(document.referrer);
    if (source.origin === location.origin && source.pathname.startsWith(cookiePath)) return "sala-zero";
    if (source.origin === location.origin && source.pathname.startsWith("/sala-zero-playtest/")) return "playtest";
    const host = source.hostname;
    const belongsTo = domains => domains.some(domain => host === domain || host.endsWith("." + domain));
    if (belongsTo(["google.com", "google.it", "bing.com", "duckduckgo.com", "yahoo.com",
      "ecosia.org", "search.brave.com"])) return "motore-di-ricerca";
    if (belongsTo(["instagram.com", "facebook.com", "tiktok.com", "youtube.com", "reddit.com",
      "x.com", "t.co", "threads.net", "linkedin.com", "discord.com", "t.me"])) return "social";
    return "altro-sito";
  }

  function send(method, data) {
    return fetch(api + method, {
      method: "POST",
      headers: { apikey: key, "Content-Type": "application/json" },
      credentials: "omit",
      referrerPolicy: "no-referrer",
      keepalive: true,
      body: JSON.stringify(data)
    });
  }

  function mount() {
    const source = trafficSource();
    const host = document.createElement("div");
    // Nei simulatori il pulsante Privacy sparisce con gli altri comandi; la richiesta di consenso resta visibile.
    host.id = "sala-zero-privacy";
    const hideStyle = document.createElement("style");
    hideStyle.textContent = ".senza-comandi #sala-zero-privacy{visibility:hidden}";
    document.head.append(hideStyle);
    // data-dove: contenitore in cui mettere il pulsante, al posto dell'angolo dello schermo.
    const place = script.dataset.dove && document.querySelector(script.dataset.dove);
    host.classList.toggle("inline", !!place);
    (place || document.body).append(host);
    const root = host.attachShadow({ mode: "open" });
    root.innerHTML = "<style>\n  [hidden]{display:none!important}\n  button{font:inherit;min-height:44px;padding:.45em .7em;border:1px solid #736587;border-radius:6px;background:#272239;color:#fff4e2;cursor:pointer}\n  button:focus-visible,a:focus-visible{outline:2px solid #8cecdf;outline-offset:3px}\n  .settings,dialog{position:fixed;z-index:2147483647;inset:auto max(12px,env(safe-area-inset-right)) max(12px,env(safe-area-inset-bottom)) auto;margin:0;font:15px/1.45 system-ui,sans-serif}\n  dialog{visibility:visible;width:min(30rem,calc(100vw - 24px));max-width:none;max-height:calc(100dvh - 24px);box-sizing:border-box;overflow:auto;background:#181525;color:#fff4e2;padding:1rem;border:1px solid #736587;border-radius:10px;box-shadow:0 6px 26px #0008}\n  h2{font-size:1.05rem;margin:0}.heading,.buttons{display:flex;align-items:center;gap:.45rem;flex-wrap:wrap}\n  .heading{justify-content:space-between}.buttons button{flex:1}\n  details{margin:.65rem 0}summary{cursor:pointer}\n  p{margin:.65rem 0}a{color:#8cecdf}.settings{min-height:44px;min-width:44px}\n  :host(.inline) .settings{position:static}.settings.playing{display:none}\n</style>\n<button class=\"settings\" type=\"button\" aria-label=\"Preferenze statistiche\">Privacy</button>\n<dialog aria-labelledby=\"title\">\n  <div class=\"heading\"><h2 id=\"title\">Statistiche facoltative</h2><button id=\"close\" type=\"button\" aria-label=\"Chiudi\">×</button></div>\n  <p>Se accetti, Sala Zero misura quali app apri, per quanto tempo restano visibili e, quando disponibili, il Paese approssimativo e il tipo di provenienza (ad esempio social o ricerca).</p>\n  <p>Un codice casuale in un cookie per 30 giorni distingue i browser. Un altro cookie ricorda la scelta per 180 giorni. I log vengono eliminati da Supabase dopo 30 giorni, con una pulizia giornaliera.</p>\n  <p>Il registro esclude nome, email, indirizzo IP, link di provenienza completi e contenuto delle partite. Hosting e fornitore del database possono trattare dati tecnici di connessione. Puoi usare tutte le app anche rifiutando.</p>\n  <details>\n    <summary>Informativa sulle statistiche</summary>\n    <p>Franco Olivieri, titolare del trattamento, usa queste statistiche per capire quali giochi vengono aperti e per quanto tempo. La base giuridica è il tuo consenso, che puoi revocare in ogni momento dal pulsante Privacy.</p>\n    <p>Il database è ospitato da Supabase. Il catalogo è pubblicato su GitHub Pages. Il codice del browser viene conservato nel registro sotto forma di hash. I riepiloghi sono accessibili al gestore del sito.</p>\n    <p>Per informazioni, per chiedere accesso, rettifica, cancellazione, limitazione o portabilità dei dati quando applicabile, scrivi a <a href=\"mailto:frengo1972@gmail.com\">frengo1972@gmail.com</a>. Puoi presentare un reclamo al <a href=\"https://www.garanteprivacy.it/\">Garante per la protezione dei dati personali</a>.</p>\n  </details>\n  <div class=\"buttons\"><button id=\"deny\" type=\"button\">Rifiuta</button><button id=\"allow\" type=\"button\">Accetto (ho almeno 14 anni)</button></div>\n  <p id=\"status\" role=\"status\"></p>\n</dialog>";
    const launcher = root.querySelector(".settings");
    const panel = root.querySelector("dialog");
    const allow = root.querySelector("#allow");
    const deny = root.querySelector("#deny");
    const status = root.querySelector("#status");
    let browserId;
    let visitId;
    let milliseconds = 0;
    let visibleSince = null;
    let lastSent = -1;
    let pending = new Set();

    function sendVisit(visibleSeconds) {
      const request = send("sala_zero_record_visit", {
        p_visit: visitId, p_browser: browserId, p_app: app,
        p_source: source, p_seconds: visibleSeconds
      });
      pending.add(request);
      const currentVisit = visitId;
      const retry = () => {
        if (visitId === currentVisit && lastSent === visibleSeconds) lastSent = -1;
      };
      request.then(response => { if (!response.ok) retry(); }, retry)
        .finally(() => pending.delete(request));
    }

    function checkpoint(forceHidden = false) {
      const now = performance.now();
      if (readCookie(preference) !== "yes" || browserId !== readCookie(identifier)) {
        browserId = null;
        visibleSince = null;
        return;
      }
      if (!browserId) return;
      if (visibleSince !== null) milliseconds += now - visibleSince;
      visibleSince = !forceHidden && !document.hidden ? now : null;
      if (!visitId) {
        if (visibleSince === null) return;
        visitId = crypto.randomUUID();
      }
      const elapsed = Math.min(maxVisibleSeconds, Math.floor(milliseconds / 1000));
      if (elapsed !== lastSent) {
        lastSent = elapsed;
        sendVisit(elapsed);
      }
    }

    function start() {
      if (readCookie(preference) !== "yes" || browserId) return;
      browserId = readCookie(identifier);
      if (!uuid.test(browserId || "")) {
        browserId = crypto.randomUUID();
        writeCookie(identifier, browserId, 30 * secondsPerDay);
      }
      visitId = null;
      milliseconds = 0;
      visibleSince = null;
      lastSent = -1;
      checkpoint();
    }

    function showPreferences() {
      const optedIn = readCookie(preference) === "yes";
      allow.hidden = optedIn;
      deny.textContent = optedIn || readCookie(identifier) ? "Disattiva e cancella" : "Rifiuta";
      launcher.hidden = true;
      if (!panel.open) panel.show();
    }

    launcher.addEventListener("click", showPreferences);
    panel.addEventListener("close", () => { launcher.hidden = false; });
    root.querySelector("#close").addEventListener("click", () => panel.close());
    allow.addEventListener("click", () => {
      writeCookie(preference, "yes", 180 * secondsPerDay);
      if (readCookie(preference) !== "yes") {
        status.textContent = "Il browser blocca il cookie. Le statistiche restano disattivate.";
        return;
      }
      panel.close();
      start();
    });
    deny.addEventListener("click", async () => {
      const revokeId = readCookie(identifier);
      writeCookie(preference, "no", 180 * secondsPerDay);
      browserId = null;
      visibleSince = null;
      if (!uuid.test(revokeId || "")) {
        panel.close();
        return;
      }
      deny.disabled = true;
      allow.hidden = true;
      status.textContent = "Cancellazione in corso…";
      try {
        await Promise.allSettled([...pending]);
        const response = await send("sala_zero_forget_browser", { p_browser: revokeId });
        if (!response.ok) throw new Error("Deletion unavailable");
        writeCookie(identifier, "", 0);
        status.textContent = "Statistiche disattivate e visite di questo browser cancellate.";
      } catch {
        status.textContent = "Statistiche disattivate. Premi di nuovo per riprovare la cancellazione.";
      } finally {
        deny.disabled = false;
      }
    });

    document.addEventListener("visibilitychange", () => checkpoint());
    window.addEventListener("pagehide", () => checkpoint(true));
    window.addEventListener("pageshow", () => { start(); checkpoint(); });
    window.setInterval(checkpoint, 30000);
    // data-durante: finché questo selettore trova qualcosa si sta giocando, e il pulsante Privacy non copre i comandi.
    if (script.dataset.durante) {
      const update = () => launcher.classList.toggle("playing", !!document.querySelector(script.dataset.durante));
      update();
      window.setInterval(update, 300);
    }
    if (!readCookie(preference)) showPreferences();
    start();
  }

  const gate = script.dataset.gate && document.getElementById(script.dataset.gate);
  if (!gate || gate.hidden) mount();
  else {
    const observer = new MutationObserver(() => {
      if (gate.hidden) {
        observer.disconnect();
        mount();
      }
    });
    observer.observe(gate, { attributes: true, attributeFilter: ["hidden"] });
  }
})();
