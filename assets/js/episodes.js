/* The /interviews/ page: filters the server-rendered episode cards by show,
   search text and format, and sorts them by date, through their data-*
   attributes. The show panels in the header and the tabs in the filter bar
   are two views of the same choice. Filter state is mirrored in the URL
   (?show=bonus&q=hackfest) so a filtered view can be shared. No dependencies. */
(function () {
  "use strict";

  var form = document.querySelector("[data-ep-filters]");
  var grid = document.querySelector("[data-ep-grid]");
  if (!form || !grid) return;

  function all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  var items = all("[data-ep-item]", grid);
  var panels = all("[data-ep-show]");
  var tabs = all("[data-ep-tab]", form);
  var q = form.querySelector("[data-ep-q]");
  var format = form.querySelector("[data-ep-format]");
  var sort = form.querySelector("[data-ep-sort]");
  var count = form.querySelector("[data-ep-count]");
  var clear = form.querySelector("[data-ep-clear]");
  var empty = document.querySelector("[data-ep-empty]");
  var soons = all("[data-ep-soon]");

  // Lines like "SEASON 2 STARTS JANUARY 13" go away on that day, by the
  // visitor's own date, without a rebuild.
  var now = new Date();
  var today = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0")].join("-");
  all("[data-until]").forEach(function (el) {
    if (el.dataset.until <= today) el.parentNode.removeChild(el);
  });

  function show() {
    var on = tabs.filter(function (t) { return t.checked; })[0];
    return on ? on.value : "";
  }

  function setShow(key) {
    tabs.forEach(function (t) { t.checked = t.value === key; });
  }

  function apply() {
    var words = q.value.toLowerCase().split(/\s+/).filter(Boolean);
    var s = show();
    var fm = format ? format.value : "";

    // Order first, so the grid reads newest-first or oldest-first.
    var sorted = items.slice().sort(function (x, y) {
      var a = x.dataset.date, b = y.dataset.date;
      return sort.value === "oldest" ? (a < b ? -1 : a > b ? 1 : 0) : (a > b ? -1 : a < b ? 1 : 0);
    });
    sorted.forEach(function (el) { grid.appendChild(el); });

    var shown = 0;
    items.forEach(function (el) {
      var d = el.dataset;
      var match = (!s || d.show === s) &&
        (!fm || d.format === fm) &&
        words.every(function (w) { return d.search.indexOf(w) !== -1; });
      el.hidden = !match;
      if (match) shown++;
    });

    panels.forEach(function (p) {
      p.setAttribute("aria-pressed", p.dataset.epShow === s ? "true" : "false");
    });

    // A show with no episodes yet gets its own message, not "no matches".
    var showIsEmpty = s && !items.some(function (el) { return el.dataset.show === s; });
    soons.forEach(function (el) { el.hidden = !(showIsEmpty && el.dataset.epSoon === s); });
    empty.hidden = shown > 0 || showIsEmpty;
    grid.hidden = shown === 0;

    count.textContent = count.dataset.template
      .replace("{shown}", shown).replace("{total}", items.length);
    clear.hidden = !(s || fm || words.length || sort.value);

    syncUrl();
  }

  function syncUrl() {
    var params = new URLSearchParams();
    if (show()) params.set("show", show());
    if (q.value.trim()) params.set("q", q.value.trim());
    if (format && format.value) params.set("format", format.value);
    if (sort.value) params.set("sort", sort.value);
    var qs = params.toString();
    history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
  }

  function readUrl() {
    var params = new URLSearchParams(location.search);
    var s = params.get("show") || "";
    if (tabs.some(function (t) { return t.value === s; })) setShow(s);
    q.value = params.get("q") || "";
    [format, sort].forEach(function (sel) {
      if (!sel) return;
      var v = params.get(sel.name);
      if (v && all("option", sel).some(function (o) { return o.value === v; })) sel.value = v;
    });
  }

  // A header panel picks its show; picking the one already chosen goes back
  // to every show. Then bring the results into view on small screens, where
  // the panels stack and push the grid below the fold.
  panels.forEach(function (p) {
    p.addEventListener("click", function () {
      var key = p.dataset.epShow;
      setShow(show() === key ? "" : key);
      apply();
      var top = form.getBoundingClientRect().top;
      if (top > window.innerHeight * 0.6) {
        form.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  });

  var timer;
  q.addEventListener("input", function () {
    clearTimeout(timer);
    timer = setTimeout(apply, 120);
  });
  form.addEventListener("change", apply);
  form.addEventListener("submit", function (e) { e.preventDefault(); apply(); });
  // type="reset" clears the controls first; re-filter on the next tick.
  form.addEventListener("reset", function () {
    setTimeout(function () { setShow(""); apply(); q.focus(); }, 0);
  });

  readUrl();
  form.hidden = false;
  document.documentElement.classList.add("eps-js");
  apply();
})();
