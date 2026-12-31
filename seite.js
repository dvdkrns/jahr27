(function () {
  "use strict";
  var S, TAGE, LETZTER, MONAT, cover;
  var $ = function (id) { return document.getElementById(id); };
  var lokal = location.protocol === "file:" || ["localhost", "127.0.0.1", "[::1]"].indexOf(location.hostname) >= 0;
  var suche = new URLSearchParams(location.search);
  var test = lokal && /^\d{4}-\d\d-\d\d$/.test(suche.get("datum") || "") ? suche.get("datum") : null;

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

  // Cover mit breitem leeren Rand: So stark wird das Bild im Fotorahmen vergrößert.
  // Nach einem Songtausch an einem dieser Tage die Zeile anpassen.
  var ZOOM = { 24: 2, 26: 1.07, 28: 1.07 };

  function offenerTag(t, box) {
    if (cover && t.cover) {
      var foto = el("div", "foto"), rahmen = el("div", "ausschnitt"), bild = el("img"), zoom = ZOOM[t.tag] || 1;
      bild.alt = "";
      bild.onerror = function () { foto.remove(); };
      // Stark vergrößerte Cover in der 640-Pixel-Fassung laden, damit sie scharf bleiben.
      bild.src = zoom >= 1.5 ? t.cover.replace("ab67616d00001e02", "ab67616d0000b273") : t.cover;
      bild.style.transform = "scale(" + zoom + ")";
      foto.style.setProperty("--dreh", [-3, 2.5, -1.5, 3.5, -2.5, 1.5][t.tag % 6] + "deg");
      rahmen.append(bild);
      foto.append(rahmen);
      box.append(foto);
    }
    box.append(el("p", "datum", t.tag + ". " + MONAT), el("h1", "", t.titel), el("p", "interpret", t.interpret));
    if (t.impuls) box.append(el("p", "impuls", t.impuls));
    (t.links || []).forEach(function (l) {
      var a = el("a", "verweis", l.text);
      a.href = l.url; a.target = "_blank"; a.rel = "noopener noreferrer";
      box.append(a);
    });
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

  function start(inhalt) {
    S = inhalt.SEITE; TAGE = inhalt.TAGE; LETZTER = TAGE.length;
    MONAT = ["Januar","Februar","März","April","Mai","Juni","Juli","August","September","Oktober","November","Dezember"][S.monat - 1];
    cover = lokal && suche.has("cover") ? suche.get("cover") === "1" : S.coverZeigen;
    document.querySelector("nav").hidden = false;
    zeige();
    // Um Mitternacht oder beim Zurückkehren auf die Seite neu prüfen.
    setInterval(zeige, 30000);
    document.addEventListener("visibilitychange", zeige);
    if (lokal) vorschau();
  }
  function vorschau() {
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

  // Der Inhalt liegt verschlüsselt in geheim.js (AES-256-CBC, danach HMAC-SHA-256).
  // Gemerkt wird auf dem Gerät nur der abgeleitete Schlüssel, nicht das Passwort.
  var G = window.GEHEIM, MERKER = "jahr27-schluessel";
  function bytes(b64) { return Uint8Array.from(atob(b64), function (z) { return z.charCodeAt(0); }); }
  function merke(wert) { try { wert ? localStorage.setItem(MERKER, wert) : localStorage.removeItem(MERKER); } catch (e) {} }
  function gemerkt() { try { return localStorage.getItem(MERKER); } catch (e) { return null; } }

  async function ableiten(passwort) {
    var k = await crypto.subtle.importKey("raw", new TextEncoder().encode(passwort.trim().normalize("NFC")), "PBKDF2", false, ["deriveBits"]);
    var b = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: bytes(G.salz), iterations: G.runden }, k, 512);
    return btoa(String.fromCharCode.apply(null, new Uint8Array(b)));
  }
  // Liefert den Inhalt oder null, wenn der Schlüssel nicht passt.
  async function oeffne(schluessel) {
    var k = bytes(schluessel), iv = bytes(G.iv), daten = bytes(G.daten), alles = new Uint8Array(iv.length + daten.length);
    alles.set(iv); alles.set(daten, iv.length);
    var pruef = await crypto.subtle.importKey("raw", k.slice(32), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
    if (!await crypto.subtle.verify("HMAC", pruef, bytes(G.siegel), alles)) return null;
    var aes = await crypto.subtle.importKey("raw", k.slice(0, 32), "AES-CBC", false, ["decrypt"]);
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-CBC", iv: iv }, aes, daten)));
  }
  function frage() {
    var box = $("inhalt"), form = el("form", "tor"), label = el("label", "hinweis", "Bitte gib das Passwort ein."),
      feld = el("input"), los = el("button", "knopf", "Öffnen"), fehler = el("p", "fehler");
    document.body.className = "zu";
    $("name").textContent = document.title;
    label.htmlFor = feld.id = "passwort";
    feld.type = "password"; feld.required = true; feld.autocomplete = "current-password";
    fehler.setAttribute("role", "alert");
    form.append(el("h1", "", "Schön, dass du da bist"), label, feld, fehler, los,
      el("p", "klein", "Dieses Gerät merkt sich den Zugang."));
    form.onsubmit = async function (e) {
      e.preventDefault();
      los.disabled = true; fehler.textContent = "";
      try {
        var k = await ableiten(feld.value), inhalt = await oeffne(k);
        if (inhalt) { merke(k); return start(inhalt); }
        fehler.textContent = "Das Passwort passt nicht. Versuch es noch einmal.";
      } catch (x) {
        fehler.textContent = "Das hat nicht geklappt. Bitte lade die Seite neu.";
      }
      los.disabled = false; feld.select();
    };
    box.replaceChildren(form);
  }
  (async function () {
    var k = gemerkt(), inhalt = null;
    if (k) { try { inhalt = await oeffne(k); } catch (e) {} if (!inhalt) merke(null); }
    inhalt ? start(inhalt) : frage();
  })();
})();
