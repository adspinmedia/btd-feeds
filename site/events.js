/* Beyond the Deed events feed for beyondthedeed.com
 * Loaded once from Divi > Theme Options > Integration ("BTD events feed" block):
 *   <script src="https://adspinmedia.github.io/btd-feeds/site/events.js" defer></script>
 * On any page with an element  <div data-btd-feed="vernon"></div>  it:
 *   1. rebuilds the slideshow (.btd-slides) from upcoming events that have a graphic + the evergreen slides,
 *   2. adds Event structured data (JSON-LD) for every upcoming event,
 *   3. fills [data-btd-feed-updated] with the date the feed was last checked.
 * The event LIST itself is the WordPress RSS block on the page (server-rendered, so Google reads it on first crawl).
 * If the feed can't load, the page keeps whatever was there.
 */
(function () {
  var BASE = "https://adspinmedia.github.io/btd-feeds/";
  var ET_OFFSET = "-05:00";

  function endOf(e) {
    var s = e.end || e.start;
    return new Date(s.indexOf("T") > -1 ? s : s + "T23:59:00" + ET_OFFSET);
  }
  function abs(u) { return !u ? u : /^https?:/.test(u) ? u : BASE + u; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function slideshow(root, slides) {
    if (!root || !slides.length) return;
    var fresh = document.createElement("div");
    fresh.className = root.className;
    fresh.id = root.id;
    fresh.setAttribute("aria-label", root.getAttribute("aria-label") || "What's on");
    fresh.innerHTML = '<ul class="btd-track">' + slides.map(function (s, i) {
      return '<li class="btd-slide"><img src="' + esc(abs(s.image)) + '" width="1600" height="900" alt="' + esc(s.alt || "") + '"' + (i ? ' loading="lazy"' : "") + ' decoding="async"></li>';
    }).join("") + "</ul>";
    // keep the original arrows/dots containers if the page had them
    ["btd-prev", "btd-next", "btd-dots"].forEach(function (c) {
      var el = root.querySelector("." + c);
      if (el) { var n = el.cloneNode(false); n.innerHTML = c === "btd-dots" ? "" : el.innerHTML; fresh.appendChild(n); }
    });
    root.parentNode.replaceChild(fresh, root);
    var t = fresh.querySelector(".btd-track"), n = t.children.length, d = fresh.querySelector(".btd-dots"), i = 0, timer;
    function go(k) { i = (k + n) % n; t.scrollTo({ left: i * t.clientWidth, behavior: "smooth" }); mark(); }
    function mark() { if (d) [].forEach.call(d.children, function (b, j) { b.setAttribute("aria-current", j === i ? "true" : "false"); }); }
    function restart() {
      clearInterval(timer);
      if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      timer = setInterval(function () { go(i + 1); }, 5000);
    }
    if (d) for (var k = 0; k < n; k++) (function (k) {
      var b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-label", "Slide " + (k + 1));
      b.onclick = function () { go(k); restart(); }; d.appendChild(b);
    })(k);
    t.addEventListener("scroll", function () { var j = Math.round(t.scrollLeft / t.clientWidth); if (j !== i) { i = j; mark(); } }, { passive: true });
    var p = fresh.querySelector(".btd-prev"), x = fresh.querySelector(".btd-next");
    if (p) p.onclick = function () { go(i - 1); restart(); };
    if (x) x.onclick = function () { go(i + 1); restart(); };
    mark(); restart();
  }

  function schema(feed, events) {
    var old = document.getElementById("btd-events-ld");
    if (old) old.remove();
    var ld = {
      "@context": "https://schema.org",
      "@graph": events.filter(function (e) { return !e.dateless; }).map(function (e) {
        return {
          "@type": "Event",
          "name": e.title,
          "startDate": e.start,
          "endDate": e.end || e.start,
          "eventStatus": "https://schema.org/EventScheduled",
          "eventAttendanceMode": "https://schema.org/OfflineEventAttendanceMode",
          "location": { "@type": "Place", "name": e.where, "address": { "@type": "PostalAddress", "addressLocality": "Vernon Township", "addressRegion": "NJ", "addressCountry": "US" } },
          "description": (e.about + " " + (e.ours || "")).trim(),
          "image": e.image ? [abs(e.image)] : undefined,
          "organizer": { "@type": "Organization", "name": e.source, "url": e.url },
          "url": e.url
        };
      })
    };
    var s = document.createElement("script");
    s.type = "application/ld+json"; s.id = "btd-events-ld"; s.textContent = JSON.stringify(ld);
    document.head.appendChild(s);
  }

  function run() {
    var host = document.querySelector("[data-btd-feed]");
    if (!host) return;
    var feed = host.getAttribute("data-btd-feed");
    var bust = Math.floor(Date.now() / 600000); // re-check every 10 minutes
    fetch(BASE + "events/" + feed + ".json?v=" + bust, { cache: "no-cache" })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        var now = new Date();
        var events = data.events.filter(function (e) { return endOf(e) >= now; });
        events.sort(function (a, b) { return (a.sort || a.start).localeCompare(b.sort || b.start); });
        var slides = events.filter(function (e) { return e.image; }).map(function (e) { return { image: e.image, alt: e.alt }; }).concat(data.evergreenSlides || []);
        slideshow(document.querySelector(".btd-slides"), slides);
        schema(feed, events);
        var u = document.querySelector("[data-btd-feed-updated]");
        if (u && data.updated) {
          var d = new Date(data.updated + "T12:00:00" + ET_OFFSET);
          u.textContent = d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
        }
        document.documentElement.setAttribute("data-btd-feed-ok", feed);
      })
      .catch(function () { /* keep the page as it is */ });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run); else run();
})();
