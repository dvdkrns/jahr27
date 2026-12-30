(function () {
  "use strict";
  var S = window.SEITE, TAGE = window.TAGE, LETZTER = TAGE.length;
  var $ = function (id) { return document.getElementById(id); };
  var MONAT = ["Januar","Februar","März","April","Mai","Juni","Juli","August","September","Oktober","November","Dezember"][S.monat - 1];
  var lokal = location.protocol === "file:" || ["localhost", "127.0.0.1", "[::1]"].indexOf(location.hostname) >= 0;
  var suche = new URLSearchParams(location.search);
  var test = lokal && /^\d{4}-\d\d-\d\d$/.test(suche.get("datum") || "") ? suche.get("datum") : null;

  var cover = lokal && suche.has("cover") ? suche.get("cover") === "1" : S.coverZeigen;

  // Heutiges Datum in Berlin als JJJJ-MM-TT, egal wo das Handy gerade ist.
  function heute() {
    if (test) return test;
    var t = {};
    new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit" })
      .formatToParts(new Date()).forEach(function (p) { t[p.type] = p.value; });
    return t.year + "-" + t.month + "-" + t.day;
  }
  // 0 = noch nicht gestartet, 1 bis 31 = offene Tage; danach bleibt alles offen.
  function offenBis(datum) {
    var p = datum.split("-").map(Number), d = (p[0] - S.jahr) * 12 + (p[1] - S.monat);
    return d < 0 ? 0 : d > 0 ? LETZTER : Math.min(p[2], LETZTER);
  }
  function adresse(tag) {
    var q = [];
    if (tag) q.push("tag=" + tag);
    if (test) q.push("datum=" + test);
    if (lokal && suche.has("cover")) q.push("cover=" + (cover ? 1 : 0));
    return q.length ? "?" + q.join("&") : "./";
  }
  function el(art, klasse, text) {
    var e = document.createElement(art);
    if (klasse) e.className = klasse;
    if (text) e.textContent = text;
    return e;
  }
  function knopf(text, ziel, klasse) {
    var a = el("a", "knopf " + (klasse || ""), text);
    a.href = ziel;
    return a;
  }

  function offenerTag(t, box) {
    if (cover && t.cover) {
      var foto = el("div", "foto"), bild = el("img");
      bild.alt = "";
      bild.onerror = function () { foto.remove(); };
      bild.src = t.cover;
      foto.style.setProperty("--dreh", [-3, 2.5, -1.5, 3.5, -2.5, 1.5][t.tag % 6] + "deg");
      foto.append(bild);
      box.append(foto);
    }
    box.append(el("p", "datum", t.tag + ". " + MONAT), el("h1", "", t.titel), el("p", "interpret", t.interpret));
    if (t.impuls) box.append(el("p", "impuls", t.impuls));
    var platz = el("div", "player"), los = el("button", "knopf", "Song hier anhören");
    los.type = "button";
    // Erst nach dem Antippen wird eine Verbindung zu Spotify aufgebaut.
    los.onclick = function () {
      var f = el("iframe");
      f.src = "https://open.spotify.com/embed/track/" + t.spotify;
      f.title = "Spotify-Player: " + t.titel;
      f.allow = "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture";
      platz.replaceChildren(f);
    };
    platz.append(los);
    var link = knopf("In Spotify öffnen", "https://open.spotify.com/track/" + t.spotify, "zweit");
    link.target = "_blank"; link.rel = "noopener noreferrer";
    box.append(platz, link, el("p", "klein", "Hier läuft manchmal nur eine Hörprobe. In Spotify gibt es den ganzen Song."));
  }
  function gesperrterTag(tag, offen, box) {
    box.append(el("p", "datum", tag + ". " + MONAT), el("h1", "", "Dieser Song wartet noch"),
      el("p", "hinweis", "Am " + tag + ". " + MONAT + " ist er hier zu hören."));
    if (offen) box.append(knopf("Zum Song von heute", adresse(offen)));
  }

  var stand = null;
  function zeige() {
    var offen = offenBis(heute());
    if (offen === stand) return;
    stand = offen;
    var roh = suche.get("tag"), wunsch = /^\d{1,2}$/.test(roh || "") ? Number(roh) : 0;
    if (wunsch > LETZTER) wunsch = 0;
    var tag = wunsch || offen || 1, zu = tag > offen, box = $("inhalt");

    document.body.className = zu ? "zu" : "offen";
    document.body.style.setProperty("--weg", (tag - 1) / (LETZTER - 1));
    $("zahl").textContent = tag;
    $("name").textContent = S.titel;
    document.title = tag + ". " + MONAT + " · " + S.titel;
    box.replaceChildren();
    if (zu) gesperrterTag(tag, offen, box); else offenerTag(TAGE[tag - 1], box);

    $("tage").replaceChildren.apply($("tage"), TAGE.map(function (t) {
      var li = el("li"), a = el("a", t.tag > offen ? "wartet" : "", String(t.tag));
      a.href = adresse(t.tag);
      a.setAttribute("aria-label", t.tag + ". " + MONAT + (t.tag > offen ? ", noch gesperrt" : ""));
      if (t.tag === tag) a.setAttribute("aria-current", "page");
      li.append(a);
      return li;
    }));
  }
  zeige();
  // Um Mitternacht oder beim Zurückkehren auf die Seite neu prüfen.
  setInterval(zeige, 30000);
  document.addEventListener("visibilitychange", zeige);

  if (lokal) {
    $("vorschau").hidden = false;
    $("datum").value = heute();
    $("mitCover").checked = cover;
    $("mitCover").onchange = function () {
      suche.set("cover", this.checked ? "1" : "0");
      location.search = suche.toString();
    };
    $("datum").onchange = function () {
      if (!this.value) return;
      suche.set("datum", this.value);
      location.search = suche.toString();
    };
  }
})();
