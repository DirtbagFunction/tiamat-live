// Press-and-hold checks, so harvesting and copying bots never see what is behind them.
//  - button.mailhold[data-u][data-d]: the contact address; the page holds only its two halves, reversed.
//  - button.gatehold inside div.holdgate[data-g]: page content kept as base64 (UTF-8 HTML) in data-g;
//    one hold reveals every gated block on the page.
// No network, no cookies, no innerHTML.
(function () {
  "use strict";
  var HOLD_MS = 1200;
  function rev(s) { return s.split("").reverse().join(""); }

  function showEmail(btn) {
    var addr = rev(btn.getAttribute("data-u") || "") + "@" + rev(btn.getAttribute("data-d") || "");
    var a = document.createElement("a");
    a.setAttribute("href", "mailto:" + addr);
    a.textContent = addr;
    btn.parentNode.replaceChild(a, btn);
  }

  function showGates() {
    var gates = document.querySelectorAll("div.holdgate[data-g]");
    for (var i = 0; i < gates.length; i++) {
      var g = gates[i], bin = atob(g.getAttribute("data-g") || ""), bytes = new Uint8Array(bin.length);
      for (var j = 0; j < bin.length; j++) { bytes[j] = bin.charCodeAt(j); }
      var doc = new DOMParser().parseFromString(new TextDecoder("utf-8").decode(bytes), "text/html");
      var frag = document.createDocumentFragment();
      while (doc.body.firstChild) { frag.appendChild(document.importNode(doc.body.firstChild, true)); doc.body.removeChild(doc.body.firstChild); }
      g.parentNode.replaceChild(frag, g);
    }
  }

  function wire(btn, onDone) {
    var label = btn.querySelector(".mh-label") || btn;
    var idle = label.textContent;
    var fill = btn.querySelector(".mh-fill");
    var start = 0, timer = null;
    function reset() {
      if (timer) { clearInterval(timer); timer = null; }
      if (fill) { fill.style.width = "0"; }
    }
    function down(e) {
      if (timer) { return; }
      if (e && e.preventDefault) { e.preventDefault(); }
      start = Date.now();
      label.textContent = "Keep holding…";
      timer = setInterval(function () {
        var held = Date.now() - start;
        if (fill) { fill.style.width = Math.min(100, held / HOLD_MS * 100) + "%"; }
        if (held >= HOLD_MS) { reset(); onDone(btn); }
      }, 30);
    }
    function up() {
      if (!timer) { return; }
      reset();
      label.textContent = idle;
    }
    btn.addEventListener("pointerdown", down);
    ["pointerup", "pointerleave", "pointercancel"].forEach(function (t) { btn.addEventListener(t, up); });
    btn.addEventListener("keydown", function (e) {
      if ((e.key === " " || e.key === "Enter") && !e.repeat) { down(e); }
    });
    btn.addEventListener("keyup", function (e) { if (e.key === " " || e.key === "Enter") { up(); } });
    btn.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  }

  var i, mail = document.querySelectorAll("button.mailhold"), gate = document.querySelectorAll("button.gatehold");
  for (i = 0; i < mail.length; i++) { wire(mail[i], showEmail); }
  for (i = 0; i < gate.length; i++) { wire(gate[i], showGates); }
})();
