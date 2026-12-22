// Search, topic filter and activity map on top of the article links already in the page.
// The full list (articles.json) is only fetched when the archive is close to the screen.
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); }, PAGE = 24, A = [], q = "", tag = "", day = "", shown = PAGE, timer;
  var MON = ["Jan", "Feb", "Mar", "Apr", "May"];
  function fmt(d) { var p = d.split("-"); return MON[p[1] - 1] + " " + Number(p[2]); }
  function el(name, cls, text) { var e = document.createElement(name); if (cls) { e.className = cls; } if (text) { e.textContent = text; } return e; }

  function card(a) {
    var c = el("article", "art"), m = el("p"), h = el("h3");
    m.append(el("span", "d", fmt(a.d) + ", 2026"), " ");
    a.g.slice(0, 3).forEach(function (t) { m.append(el("span", "t", "#" + t), " "); });
    if (a.gone) { h.textContent = a.t; m.appendChild(el("span", "t", "no longer on dev.to")); }
    else { var l = el("a", "", a.t); l.href = a.u; h.appendChild(l); }
    c.appendChild(m); c.appendChild(h); return c;
  }
  function match(a) {
    return (!tag || a.g.indexOf(tag) >= 0) && (!day || a.d === day) &&
      q.split(/\s+/).every(function (w) { return a.s.indexOf(w) >= 0; });
  }
  function render() {
    var hits = A.filter(match), list = $("list"), st = $("status"), f = [];
    list.replaceChildren.apply(list, hits.slice(0, shown).map(card));
    $("moreBtn").hidden = hits.length <= shown;
    $("moreBtn").textContent = "Show more (" + (hits.length - shown) + " left)";
    if (q) { f.push("“" + q + "”"); } if (tag) { f.push("#" + tag); } if (day) { f.push(fmt(day)); }
    st.textContent = f.length ? hits.length + " of " + A.length + " articles: " + f.join(", ") + " " : A.length + " articles, newest first";
    if (f.length) { var b = el("button", "", "clear"); b.type = "button"; b.onclick = function () { q = tag = day = $("q").value = ""; reset(); $("q").focus(); }; st.appendChild(b); }
    document.querySelectorAll(".chip").forEach(function (c) { var on = c.dataset.t === tag; c.classList.toggle("on", on); c.setAttribute("aria-pressed", on); });
    document.querySelectorAll("button.cell").forEach(function (c) { var on = c.dataset.d === day; c.classList.toggle("on", on); c.setAttribute("aria-pressed", on); });
  }
  function reset() { shown = PAGE; render(); }

  function build() {
    var tc = {}, per = {}, t, iso, n, k, c, end = Date.UTC(2026, 4, 3);
    A.forEach(function (a) {
      a.s = (a.t + " " + a.x + " " + a.g.join(" ")).toLowerCase(); per[a.d] = (per[a.d] || 0) + 1;
      a.g.forEach(function (g) { tc[g] = (tc[g] || 0) + 1; });
    });
    Object.keys(tc).sort(function (a, b) { return tc[b] - tc[a]; }).slice(0, 12).forEach(function (g) {
      c = el("button", "chip", "#" + g); c.type = "button"; c.dataset.t = g; c.appendChild(el("small", "", String(tc[g]))); $("chips").appendChild(c);
    });
    for (t = Date.UTC(2026, 2, 2); t <= end; t += 864e5) {
      iso = new Date(t).toISOString().slice(0, 10); n = per[iso] || 0;
      if (iso < "2026-03-06" || iso > "2026-04-30") { $("heat").appendChild(el("span", "cell out")); continue; }
      k = Math.log(n + 1) / Math.log(202);   // log scale: one huge day should not flatten the rest
      c = el("button", "cell" + (n ? k >= .8 ? " l4" : k >= .55 ? " l3" : k >= .3 ? " l2" : " l1" : "")); c.type = "button"; c.dataset.d = iso;
      c.title = fmt(iso) + ": " + n + (n === 1 ? " article" : " articles"); c.setAttribute("aria-label", c.title); $("heat").appendChild(c);
    }
    $("months").appendChild(el("span", "", "March")); $("months").appendChild(el("span", "", "April"));
    $("chips").addEventListener("click", function (e) { var b = e.target.closest(".chip"); if (b) { tag = tag === b.dataset.t ? "" : b.dataset.t; reset(); } });
    $("heat").addEventListener("click", function (e) { var b = e.target.closest("button.cell"); if (b) { day = day === b.dataset.d ? "" : b.dataset.d; reset(); } });
    $("q").addEventListener("input", function () { clearTimeout(timer); timer = setTimeout(function () { q = $("q").value.trim().toLowerCase(); reset(); }, 120); });
    $("moreBtn").addEventListener("click", function () { shown += PAGE; render(); });
    $("tools").hidden = false; render();
  }
  function load() {
    fetch("assets/articles.json").then(function (r) { if (!r.ok) { throw new Error(r.status); } return r.json(); })
      .then(function (d) { A = d; build(); }).catch(function () { /* the links in the page still work */ });
  }
  if (!("IntersectionObserver" in window)) { load(); return; }
  var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); load(); } }, { rootMargin: "900px" });
  io.observe($("archive"));
})();
