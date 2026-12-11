// ======================================================================
//  Familien-Kochbuch – blättern wie in einem Buch
// ======================================================================

function repoErmitteln() {
  if (KOCHBUCH.repo) return KOCHBUCH.repo;
  // Automatisch aus der Adresse ableiten: name.github.io/repo  ->  name/repo
  const h = location.hostname;
  if (h.endsWith(".github.io")) {
    const nutzer = h.replace(".github.io", "");
    const ordner = location.pathname.split("/").filter(Boolean)[0];
    return ordner && !ordner.includes(".") ? `${nutzer}/${ordner}` : `${nutzer}/${h}`;
  }
  return "";
}

const oben = document.getElementById("seite-oben");
const unten = document.getElementById("seite-unten");
const knopfZurueck = document.getElementById("zurueck");
const knopfWeiter = document.getElementById("weiter");
const seitenzahl = document.getElementById("seitenzahl");

let rezepte = [];      // richtige Rezepte (eigene Seiten)
let klassiker = [];    // Klassiker: nur Name + Foto, ohne Rezept
const ERSTE = 3;       // 0 = Umschlag, 1 = Inhalt, 2 = Klassiker, ab 3 die Rezepte
let seite = 0;          // 0 = Umschlag, 1 = Inhalt, 2.. = Rezepte
let blaettert = false;
let suchtext = "";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const sichereUrl = (u) => (/^(https:\/\/|blob:|data:image\/jpeg;base64,)/.test(u || "") ? u : "");
// Fotos liegen im geschützten Repo und werden erst nach dem Anmelden geladen.
// Bis dahin steht ein durchsichtiger Platzhalter da, der danach ersetzt wird.
const LEER = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
const fotoUrl = (r) => sichereUrl(r._vorschau || r.bild);
const fotoAttr = (r) => `src="${esc(fotoUrl(r) || LEER)}" data-bild="${esc(r.bild || "")}"`;
const hatFoto = (r) => !!(fotoUrl(r) || (r.bild || "").startsWith("rezepte/bilder/"));
const anzahlSeiten = () => rezepte.length + ERSTE;

// ---------- Seiten erzeugen ----------
// Goldgeprägtes Wappen auf dem Umschlag: Lorbeerkranz mit dampfendem Kochtopf
const COVER_WAPPEN = `<svg class="cover-emblem" viewBox="0 0 200 204" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><linearGradient id="cover-gold" gradientUnits="userSpaceOnUse" x1="0" y1="20" x2="0" y2="200"><stop offset="0" stop-color="#f6e2a4"/><stop offset=".45" stop-color="#d6ab50"/><stop offset=".7" stop-color="#a8792a"/><stop offset="1" stop-color="#ecca78"/></linearGradient></defs><g fill="none" stroke="url(#cover-gold)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M83.0 184.2 L67.3 179.2 L53.0 171.2 L40.5 160.4 L30.5 147.5 L23.2 132.7 L19.0 116.8 L18.1 100.4 L20.4 84.2 L26.0 68.7 L34.5 54.7 M117.0 184.2 L132.7 179.2 L147.0 171.2 L159.5 160.4 L169.5 147.5 L176.8 132.7 L181.0 116.8 L181.9 100.4 L179.6 84.2 L174.0 68.7 L165.5 54.7" stroke-width="1.8"/><path d="M83.0 184.2Q82.0 174.5 72.7 172.0Q73.6 181.6 83.0 184.2ZM83.0 184.2Q73.3 182.8 68.6 191.2Q78.2 192.7 83.0 184.2ZM67.3 179.2Q68.4 169.8 59.9 165.6Q58.8 175.0 67.3 179.2ZM67.3 179.2Q58.4 175.8 52.3 183.1Q61.2 186.5 67.3 179.2ZM53.0 171.2Q56.0 162.4 48.6 156.8Q45.5 165.6 53.0 171.2ZM53.0 171.2Q45.2 166.1 38.0 172.0Q45.8 177.1 53.0 171.2ZM40.5 160.4Q45.3 152.7 39.1 146.0Q34.3 153.8 40.5 160.4ZM40.5 160.4Q34.2 153.9 26.2 158.3Q32.5 164.8 40.5 160.4ZM30.5 147.5Q36.7 141.1 31.9 133.5Q25.7 139.9 30.5 147.5ZM30.5 147.5Q25.8 139.9 17.3 142.7Q22.0 150.2 30.5 147.5ZM23.2 132.7Q30.5 127.9 27.3 119.8Q20.0 124.6 23.2 132.7ZM23.2 132.7Q20.3 124.5 11.7 125.7Q14.6 133.9 23.2 132.7ZM19.0 116.8Q27.0 113.8 25.3 105.5Q17.4 108.5 19.0 116.8ZM19.0 116.8Q18.0 108.4 9.5 108.0Q10.5 116.4 19.0 116.8ZM18.1 100.4Q26.3 99.2 26.2 90.9Q18.0 92.1 18.1 100.4ZM18.1 100.4Q18.9 92.1 10.8 90.2Q10.0 98.5 18.1 100.4ZM20.4 84.2Q28.5 84.8 29.9 76.8Q21.8 76.1 20.4 84.2ZM20.4 84.2Q23.0 76.4 15.6 73.2Q13.0 80.9 20.4 84.2ZM26.0 68.7Q33.6 71.1 36.3 63.6Q28.7 61.2 26.0 68.7ZM26.0 68.7Q30.1 61.9 23.5 57.5Q19.4 64.3 26.0 68.7ZM34.5 54.7Q41.2 58.5 45.1 51.8Q38.4 47.9 34.5 54.7ZM34.5 54.7Q39.9 49.1 34.3 43.7Q28.9 49.2 34.5 54.7ZM34.5 54.7Q41.7 52.6 41.7 45.1Q34.5 47.2 34.5 54.7ZM117.0 184.2Q121.8 192.7 131.4 191.2Q126.7 182.8 117.0 184.2ZM117.0 184.2Q126.4 181.6 127.3 172.0Q118.0 174.5 117.0 184.2ZM132.7 179.2Q138.8 186.5 147.7 183.1Q141.6 175.8 132.7 179.2ZM132.7 179.2Q141.2 175.0 140.1 165.6Q131.6 169.8 132.7 179.2ZM147.0 171.2Q154.2 177.1 162.0 172.0Q154.8 166.1 147.0 171.2ZM147.0 171.2Q154.5 165.6 151.4 156.8Q144.0 162.4 147.0 171.2ZM159.5 160.4Q167.5 164.8 173.8 158.3Q165.8 153.9 159.5 160.4ZM159.5 160.4Q165.7 153.8 160.9 146.0Q154.7 152.7 159.5 160.4ZM169.5 147.5Q178.0 150.2 182.7 142.7Q174.2 139.9 169.5 147.5ZM169.5 147.5Q174.3 139.9 168.1 133.5Q163.3 141.1 169.5 147.5ZM176.8 132.7Q185.4 133.9 188.3 125.7Q179.7 124.5 176.8 132.7ZM176.8 132.7Q180.0 124.6 172.7 119.8Q169.5 127.9 176.8 132.7ZM181.0 116.8Q189.5 116.4 190.5 108.0Q182.0 108.4 181.0 116.8ZM181.0 116.8Q182.6 108.5 174.7 105.5Q173.0 113.8 181.0 116.8ZM181.9 100.4Q190.0 98.5 189.2 90.2Q181.1 92.1 181.9 100.4ZM181.9 100.4Q182.0 92.1 173.8 90.9Q173.7 99.2 181.9 100.4ZM179.6 84.2Q187.0 80.9 184.4 73.2Q177.0 76.4 179.6 84.2ZM179.6 84.2Q178.2 76.1 170.1 76.8Q171.5 84.8 179.6 84.2ZM174.0 68.7Q180.6 64.3 176.5 57.5Q169.9 61.9 174.0 68.7ZM174.0 68.7Q171.3 61.2 163.7 63.6Q166.4 71.1 174.0 68.7ZM165.5 54.7Q171.1 49.2 165.7 43.7Q160.1 49.1 165.5 54.7ZM165.5 54.7Q161.6 47.9 154.9 51.8Q158.8 58.5 165.5 54.7ZM165.5 54.7Q165.5 47.2 158.3 45.1Q158.3 52.6 165.5 54.7Z" fill="url(#cover-gold)" stroke-width=".5"/><path d="M58 106 H142" stroke-width="3.5"/>
<path d="M63 106 V132 Q63 150 82 150 H118 Q137 150 137 132 V106"/>
<path d="M63 118 H137 M63 124 H137" stroke-width="1" opacity=".8"/>
<path d="M63 108 Q50 106 50 113 Q50 120 63 119"/>
<path d="M137 108 Q150 106 150 113 Q150 120 137 119"/>
<path d="M68 102 Q68 84 100 84 Q132 84 132 102 Z"/>
<circle cx="100" cy="79" r="4.5"/>
<path d="M86 70 q-5 -6 0 -12 q5 -6 0 -12" stroke-width="2"/>
<path d="M100 66 q-5 -6 0 -12 q5 -6 0 -12" stroke-width="2"/>
<path d="M114 70 q-5 -6 0 -12 q5 -6 0 -12" stroke-width="2"/>
<path d="M100 186 q-12 -10 -20 -2 q8 6 20 2 q12 4 20 -2 q-8 -8 -20 2 M100 186 l-9 12 M100 186 l9 12" stroke-width="2"/></g></svg>`;

function umschlag() {
  const ecken = ["lo", "ro", "lu", "ru"].map((e) => `<span class="cover-ecke ${e}" aria-hidden="true">❦</span>`).join("");
  return `<div class="cover-rahmen">${ecken}
    <p class="cover-kopf gold">Aus unserer Küche</p>
    <h1 class="gold"><small>Unser</small>Familien&shy;kochbuch</h1>
    <div class="cover-zier" aria-hidden="true">❦</div>
    ${COVER_WAPPEN}
    <p class="cover-unter">${rezepte.length} ${rezepte.length === 1 ? "Rezept" : "Rezepte"} &amp; ${klassiker.length} Klassiker</p>
    <div class="cover-knoepfe">
      <button class="wisch-start" data-wischen>🍽️ Was essen wir?</button>
      <button class="wisch-start zweit" data-seite="2">⭐ Klassiker</button>
    </div>
  </div>`;
}

function inhalt() {
  const s = suchtext.toLowerCase();
  let kat = null;
  const zeilen = rezepte
    .map((r, i) => ({ r, nr: i + ERSTE }))
    .filter(({ r }) => !s || [r.titel, r.von, r.kategorie, ...(r.zutaten || [])].join(" ").toLowerCase().includes(s))
    .map(({ r, nr }) => {
      let kopf = "";
      if (r.kategorie !== kat) { kat = r.kategorie; kopf = `<li class="kat">${esc(kat)}</li>`; }
      return `${kopf}<li><a href="#seite-${nr}" data-seite="${nr}"><span>${esc(r.titel)}</span><span>${nr}</span></a></li>`;
    })
    .join("");
  return `<h2>Inhalt</h2>
    <button class="wisch-start hell" data-wischen>🍽️ Was essen wir? – Gerichte wischen</button>
    <a class="klassiker-link" href="#seite-2" data-seite="2"><span>⭐ Klassiker – ohne Rezept</span><span>2</span></a>
    <input class="suche" type="search" placeholder="Rezept oder Zutat suchen …" value="${esc(suchtext)}">
    <ul class="inhalt-liste">${zeilen || `<li><p>${rezepte.length ? "Nichts gefunden." : "Noch keine Rezepte. Tippe unten auf „＋ Rezept“ und trag das erste ein!"}</p></li>`}</ul>`;
}

function rezeptSeite(r, nr) {
  const chips = [r.kategorie, r.portionen && `${r.portionen} Portionen`, r.zeit && `⏱ ${r.zeit}`].filter(Boolean)
    .map((c) => `<span class="chip">${esc(c)}</span>`).join("");
  return `${hatFoto(r) ? `<img class="foto" ${fotoAttr(r)} alt="${esc(r.titel)}">` : ""}
    <h2>${esc(r.titel)}</h2>
    ${r.von ? `<p class="meta">von ${esc(r.von)}</p>` : ""}
    <div class="chips">${chips}</div>
    <h3>Zutaten</h3>
    <ul class="zutaten">${(r.zutaten || []).map((z) => /:$/.test(z.trim()) ? `<li class="unterkopf">${esc(z)}</li>` : `<li>${esc(z)}</li>`).join("")}</ul>
    <h3>Zubereitung</h3>
    <ol class="schritte">${(r.zubereitung || []).map((z) => `<li>${esc(z)}</li>`).join("")}</ol>
    ${r.notizen ? `<h3>Tipps</h3><p class="notiz">${esc(r.notizen)}</p>` : ""}
    <div class="rezept-aktionen">
      <button data-bearbeiten="${esc(r.id)}">✏️ Bearbeiten</button>
      <button data-loeschen="${esc(r.id)}">🗑️ Löschen</button>
    </div>
    <p class="seitenfuss">– ${nr} –</p>`;
}

function klassikerSeite() {
  const karten = klassiker.map((k) => {
    return `<li class="kl-karte">
        ${hatFoto(k) ? `<img ${fotoAttr(k)} alt="">` : `<div class="kl-ohne">🍽️</div>`}
        <strong>${esc(k.titel)}</strong>
        ${k.notizen ? `<small>${esc(k.notizen)}</small>` : ""}
        <span class="kl-knoepfe">
          <button data-bearbeiten="${esc(k.id)}" aria-label="Bearbeiten">✏️</button>
          <button data-loeschen="${esc(k.id)}" aria-label="Löschen">🗑️</button>
        </span>
      </li>`;
  }).join("");
  return `<h2>⭐ Klassiker</h2>
    <p class="meta">Gerichte, für die wir kein Rezept brauchen.</p>
    <ul class="kl-liste">${karten || "<li><p>Noch keine Klassiker.</p></li>"}</ul>
    <button class="wisch-start hell" data-neuer-klassiker>＋ Klassiker hinzufügen</button>
    <p class="seitenfuss">– 2 –</p>`;
}

function fuellen(el, nr) {
  el.className = "seite" + (nr === 0 ? " cover" : "");
  el.innerHTML = nr === 0 ? umschlag() : nr === 1 ? inhalt() : nr === 2 ? klassikerSeite() : rezeptSeite(rezepte[nr - ERSTE], nr);
  el.scrollTop = 0;
}

function leisteAktualisieren() {
  knopfZurueck.disabled = seite === 0;
  knopfWeiter.disabled = seite >= anzahlSeiten() - 1;
  seitenzahl.textContent = seite === 0 ? "" : `${seite} / ${anzahlSeiten() - 1}`;
  history.replaceState(null, "", seite ? `#seite-${seite}` : location.pathname);
}

// ---------- Umblättern ----------
function gehe(ziel) {
  ziel = Math.max(0, Math.min(anzahlSeiten() - 1, ziel));
  if (ziel === seite || blaettert) return;
  blaettert = true;
  const vor = ziel > seite;
  if (vor) {
    fuellen(unten, ziel);                  // neue Seite liegt darunter
    oben.classList.add("blaettern-vor");   // alte Seite wird weggeblättert
  } else {
    unten.innerHTML = oben.innerHTML;      // alte Seite bleibt liegen
    unten.className = oben.className;
    fuellen(oben, ziel);                   // neue Seite kommt von links zurück
    oben.classList.add("blaettern-zurueck");
  }
  oben.addEventListener("animationend", () => {
    fuellen(oben, ziel);
    seite = ziel;
    blaettert = false;
    leisteAktualisieren();
  }, { once: true });
}

knopfZurueck.onclick = () => gehe(seite - 1);
knopfWeiter.onclick = () => gehe(seite + 1);
document.getElementById("inhalt-knopf").onclick = () => gehe(1);
document.addEventListener("keydown", (e) => {
  if (e.target.matches("input")) return;
  if (e.key === "ArrowRight") gehe(seite + 1);
  if (e.key === "ArrowLeft") gehe(seite - 1);
});

// Wischen auf dem Handy
let startX = 0, startY = 0;
oben.addEventListener("touchstart", (e) => { startX = e.touches[0].clientX; startY = e.touches[0].clientY; }, { passive: true });
oben.addEventListener("touchend", (e) => {
  const dx = e.changedTouches[0].clientX - startX;
  const dy = e.changedTouches[0].clientY - startY;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) gehe(seite + (dx < 0 ? 1 : -1));
});

// Klicks im Inhaltsverzeichnis und Suche
oben.addEventListener("click", (e) => {
  if (e.target.closest("[data-wischen]")) { wischenOeffnen(); return; }
  const bearb = e.target.closest("[data-bearbeiten]");
  if (e.target.closest("[data-neuer-klassiker]")) { formularOeffnen(null, true); return; }
  if (bearb) { const r = alleEintraege().find((x) => x.id === bearb.dataset.bearbeiten); formularOeffnen(r, !!(r && r.klassiker)); return; }
  const loesch = e.target.closest("[data-loeschen]");
  if (loesch) { rezeptLoeschen(alleEintraege().find((x) => x.id === loesch.dataset.loeschen)); return; }
  const link = e.target.closest("[data-seite]");
  if (link) { e.preventDefault(); gehe(Number(link.dataset.seite)); }
});
oben.addEventListener("input", (e) => {
  if (!e.target.matches(".suche")) return;
  suchtext = e.target.value;
  const pos = e.target.selectionStart;
  oben.innerHTML = inhalt();
  const feld = oben.querySelector(".suche");
  feld.focus();
  feld.setSelectionRange(pos, pos);
});

// ======================================================================
//  Neues Rezept speichern – direkt ins GitHub-Repo
// ======================================================================
const dialog = document.getElementById("formular");
const form = document.getElementById("rezept-form");
const $ = (id) => document.getElementById(id);
const meldung = (text, fehler = false) => { $("f-meldung").textContent = text; $("f-meldung").className = fehler ? "fehler" : ""; };
let fotoDaten = "";   // verkleinertes Foto als JPEG (Base64)

const gemerkterToken = () => localStorage.getItem("kochbuch-token");

let bearbeitet = null;  // Rezept, das gerade bearbeitet wird (null = neues Rezept)

function eingerichtet() {
  if (KOCHBUCH.schluessel && repoErmitteln()) return true;
  if (confirm("Das Familienpasswort ist noch nicht eingerichtet. Jetzt einrichten? (nur für den Besitzer)")) location.href = "schluessel.html";
  return false;
}

function fotoZuruecksetzen(url = "") {
  fotoDaten = "";
  $("f-foto").value = "";
  $("f-vorschau").src = url;
  $("f-vorschau").hidden = !url;
  $("f-foto-text").textContent = url ? "📷 Anderes Foto wählen" : "📷 Foto aufnehmen oder auswählen";
}

let alsKlassiker = false;

async function formularOeffnen(r = null, istKlassiker = false) {
  if (!eingerichtet()) return;
  await qrLaeuft;   // falls gerade per QR-Code angemeldet wird, erst abwarten
  bearbeitet = r;
  alsKlassiker = istKlassiker;
  form.reset();
  // Klassiker brauchen nur Name, Foto und optional eine Notiz
  $("f-rezeptteil").hidden = istKlassiker;
  $("f-zutaten").required = $("f-zubereitung").required = !istKlassiker;
  $("f-klassiker-notiz").hidden = !istKlassiker;
  $("f-ueberschrift").textContent = istKlassiker ? (r ? "Klassiker bearbeiten" : "Neuer Klassiker") : (r ? "Rezept bearbeiten" : "Neues Rezept");
  fotoZuruecksetzen(r ? fotoUrl(r) : "");
  if (r) {
    $("f-titel").value = r.titel || "";
    $("f-zutaten").value = (r.zutaten || []).join("\n");
    $("f-zubereitung").value = (r.zubereitung || []).join("\n");
    $("f-von").value = r.von || "";
    $("f-kategorie").value = r.kategorie || "Sonstiges";
    $("f-portionen").value = r.portionen || "";
    $("f-zeit").value = r.zeit || "";
    $("f-notizen").value = r.notizen || "";
    $("f-kl-notizen").value = r.notizen || "";
  }
  $("anmeldung").hidden = !!gemerkterToken();
  meldung("");
  dialog.showModal();
}

$("neu-knopf").onclick = () => formularOeffnen();
$("f-abbrechen").onclick = () => dialog.close();

// Token holen: gemerkt, oder mit dem Familienpasswort entschlüsseln
async function tokenHolen(passwort, merken = true) {
  const t = gemerkterToken();
  if (t) return t;
  if (passwort == null) return null;
  const token = await entschluesseln(KOCHBUCH.schluessel, passwort);   // wirft bei falschem Passwort
  if (merken) localStorage.setItem("kochbuch-token", token);
  return token;
}

// Inhalts-Schlüssel für Rezepte und Fotos (null, solange das Kochbuch noch nicht umgestellt ist)
let inhaltKey = null;
async function inhaltHolen(token) {
  if (inhaltKey) return inhaltKey;
  let roh = localStorage.getItem("kochbuch-inhalt");
  if (!roh) {
    const a = await ghHolen(token, INHALT_DATEI, true);
    if (!a) return null;
    const paket = await a.json();
    roh = b64gross(await auspacken(await tokenSchluessel(token), unb64(paket.perToken)));
    localStorage.setItem("kochbuch-inhalt", roh);
  }
  inhaltKey = await aesSchluessel(unb64(roh));
  return inhaltKey;
}

const alleEintraege = () => [...rezepte, ...klassiker];
function aufteilen(alle) {
  rezepte = alle.filter((r) => !r.klassiker);
  klassiker = alle.filter((r) => r.klassiker);
  neuSortieren();
}

function neuSortieren() {
  klassiker.sort((a, b) => a.titel.localeCompare(b.titel, "de"));
  rezepte.sort((a, b) => (a.kategorie || "").localeCompare(b.kategorie || "", "de") || a.titel.localeCompare(b.titel, "de"));
}

async function rezeptLoeschen(r) {
  if (!r || !eingerichtet()) return;
  if (!confirm(`„${r.titel}“ wirklich für alle löschen?`)) return;
  let token;
  try {
    token = await tokenHolen(gemerkterToken() ? null : prompt("Familienpasswort:"));
  } catch {
    return alert("Das Passwort stimmt nicht.");
  }
  if (!token) return;
  try {
    await dateiLoeschen(token, `rezepte/${r.id}.json`, `Rezept gelöscht: ${r.titel}`);
    if ((r.bild || "").startsWith("rezepte/bilder/")) await dateiLoeschen(token, r.bild, `Foto gelöscht: ${r.titel}`).catch(() => {});
  } catch (err) {
    if (err.message === "schluessel") localStorage.removeItem("kochbuch-token");
    return alert(`Löschen hat nicht geklappt: ${err.message === "schluessel" ? "Schlüssel ungültig" : err.message}`);
  }
  rezepte = rezepte.filter((x) => x !== r);
  klassiker = klassiker.filter((x) => x !== r);
  seite = Math.min(seite, anzahlSeiten() - 1);
  fuellen(oben, seite);
  leisteAktualisieren();
  setTimeout(() => alert("🗑️ Gelöscht."), 100);
}

// Foto auswählen -> auf max. 1600 px verkleinern (spart Platz und Ladezeit)
$("f-foto").onchange = async (e) => {
  const datei = e.target.files[0];
  if (!datei) return;
  $("f-foto-text").textContent = "Foto wird vorbereitet …";
  try {
    const bild = await createImageBitmap(datei);
    const faktor = Math.min(1, 1600 / Math.max(bild.width, bild.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bild.width * faktor);
    c.height = Math.round(bild.height * faktor);
    c.getContext("2d").drawImage(bild, 0, 0, c.width, c.height);
    const url = c.toDataURL("image/jpeg", 0.82);
    fotoDaten = url.split(",")[1];
    $("f-vorschau").src = url;
    $("f-vorschau").hidden = false;
    $("f-foto-text").textContent = "📷 Anderes Foto wählen";
  } catch (err) {
    fotoDaten = "";
    $("f-foto-text").textContent = "Dieses Bild konnte nicht gelesen werden – bitte ein anderes wählen.";
  }
};

function dateiname(text) {
  const basis = text.toLowerCase()
    .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
    .normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50) || "rezept";
  return `${basis}-${Date.now().toString(36)}`;
}

const zuBase64 = (text) => {
  const bytes = new TextEncoder().encode(text);
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
};

const ghUrl = (pfad) => `https://api.github.com/repos/${repoErmitteln()}/contents/${pfad}`;
const ghKopf = (token) => ({ Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" });

// Kennung (sha) der vorhandenen Datei – nötig zum Überschreiben und Löschen
async function shaHolen(token, pfad) {
  const a = await fetch(`${ghUrl(pfad)}?ref=${KOCHBUCH.branch}`, { headers: ghKopf(token), cache: "no-store" });
  if (a.status === 404) return null;
  if (a.status === 401) throw new Error("schluessel");
  if (!a.ok) throw new Error(`GitHub antwortet mit Fehler ${a.status}`);
  return (await a.json()).sha;
}

async function dateiHochladen(token, pfad, inhaltBase64, nachricht, ueberschreiben = false) {
  const sha = ueberschreiben ? await shaHolen(token, pfad) : null;
  const antwort = await fetch(ghUrl(pfad), {
    method: "PUT",
    headers: ghKopf(token),
    body: JSON.stringify({ message: nachricht, content: inhaltBase64, branch: KOCHBUCH.branch, ...(sha ? { sha } : {}) }),
  });
  if (antwort.status === 401) throw new Error("schluessel");
  if (!antwort.ok) throw new Error(`GitHub antwortet mit Fehler ${antwort.status}`);
}

async function dateiLoeschen(token, pfad, nachricht) {
  const sha = await shaHolen(token, pfad);
  if (!sha) return;
  const a = await fetch(ghUrl(pfad), {
    method: "DELETE",
    headers: ghKopf(token),
    body: JSON.stringify({ message: nachricht, sha, branch: KOCHBUCH.branch }),
  });
  if (a.status === 401) throw new Error("schluessel");
  if (!a.ok) throw new Error(`GitHub antwortet mit Fehler ${a.status}`);
}

form.onsubmit = async (e) => {
  e.preventDefault();
  const knopf = $("f-speichern");
  knopf.disabled = true;
  try {
    // 1. Anmelden: Token mit dem Familienpasswort entschlüsseln
    let token;
    try {
      if (!gemerkterToken()) meldung("Passwort wird geprüft …");
      token = await tokenHolen($("f-passwort").value, $("f-merken").checked);
    } catch {
      meldung("Das Passwort stimmt nicht.", true);
      return;
    }

    // 2. Rezept zusammenstellen
    const zeilen = (id) => $(id).value.split("\n").map((z) => z.replace(/^\s*([-*•]\s+|\d+[.)](?!\d)\s*)/, "").trim()).filter(Boolean);
    const titel = $("f-titel").value.trim();
    const alt = bearbeitet;
    const id = alt ? alt.id : dateiname(titel);
    // Neues Foto bekommt einen neuen Dateinamen, damit Handys nicht das alte aus dem Zwischenspeicher zeigen
    const key = await inhaltHolen(token);
    const fotoPfad = fotoDaten ? `rezepte/bilder/${id}-${Date.now().toString(36)}.jpg${key ? ".enc" : ""}` : (alt ? alt.bild || "" : "");
    const rezept = alsKlassiker ? {
      titel,
      klassiker: true,
      kategorie: "Klassiker",
      bild: fotoPfad,
      zutaten: [],
      zubereitung: [],
      notizen: $("f-kl-notizen").value.trim(),
      eingetragen: (alt && alt.eingetragen) || new Date().toISOString().slice(0, 10),
    } : {
      titel,
      von: $("f-von").value.trim(),
      kategorie: $("f-kategorie").value,
      portionen: $("f-portionen").value.trim(),
      zeit: $("f-zeit").value.trim(),
      bild: fotoPfad,
      zutaten: zeilen("f-zutaten"),
      zubereitung: zeilen("f-zubereitung"),
      notizen: $("f-notizen").value.trim(),
      eingetragen: (alt && alt.eingetragen) || new Date().toISOString().slice(0, 10),
      ...(alt ? { geaendert: new Date().toISOString().slice(0, 10) } : {}),
    };

    // 3. Foto und Rezept ins GitHub-Repo speichern
    if (fotoDaten) {
      meldung("Foto wird hochgeladen …");
      await dateiHochladen(token, fotoPfad, key ? b64gross(await packen(key, unb64(fotoDaten))) : fotoDaten, `Foto für ${titel}`);
    }
    meldung("Rezept wird gespeichert …");
    const datei = key ? await rezeptVerpacken(key, rezept) : JSON.stringify(rezept, null, 2) + "\n";
    await dateiHochladen(token, `rezepte/${id}.json`, zuBase64(datei),
      alt ? `Rezept bearbeitet: ${titel}` : `Neues Rezept: ${titel}`, !!alt);
    // Altes Foto aufräumen, wenn es ersetzt wurde
    if (alt && fotoDaten && (alt.bild || "").startsWith("rezepte/bilder/")) {
      await dateiLoeschen(token, alt.bild, `Altes Foto entfernt: ${titel}`).catch(() => {});
    }

    // 4. Sofort im Buch zeigen (alle anderen sehen es beim nächsten Öffnen)
    const neu = { id, ...rezept, _vorschau: fotoDaten ? `data:image/jpeg;base64,${fotoDaten}` : (alt && alt._vorschau) || "" };
    const liste = alsKlassiker ? klassiker : rezepte;
    if (alt) liste[liste.indexOf(alt)] = neu; else liste.push(neu);
    neuSortieren();
    const neueSeite = alsKlassiker ? 2 : rezepte.indexOf(neu) + ERSTE;
    form.reset();
    fotoZuruecksetzen();
    dialog.close();
    if (neueSeite === seite) fuellen(oben, seite); else gehe(neueSeite);
    setTimeout(() => alert("✅ Gespeichert! Alle anderen sehen es, sobald sie das Kochbuch neu öffnen."), 700);
  } catch (err) {
    if (err.message === "schluessel") {
      dialog.close();
      sperren("Der Zugang ist abgelaufen oder ungültig. Bitte beim Kochbuch-Besitzer melden.");
    } else {
      meldung(`Speichern hat nicht geklappt: ${err.message}. Bitte Internetverbindung prüfen und nochmal versuchen.`, true);
    }
  } finally {
    knopf.disabled = false;
  }
};

// ---------- Anmelden per QR-Code (#pw=...) ----------
// Das Passwort steht nur im Teil nach "#", der nie an einen Server geschickt wird.
// Es wird sofort aus der Adresse entfernt; gespeichert wird nur der entschlüsselte Schlüssel auf diesem Gerät.
let qrFehler = "";
async function qrAnmeldung() {
  const m = location.hash.match(/(?:^#|&)pw=([^&]*)/);
  if (!m) return;
  history.replaceState(null, "", location.pathname);
  if (!KOCHBUCH.schluessel) return;
  try {
    localStorage.setItem("kochbuch-token", await entschluesseln(KOCHBUCH.schluessel, decodeURIComponent(m[1])));
  } catch {
    qrFehler = "Der QR-Code passt nicht (mehr). Bitte beim Kochbuch-Besitzer einen neuen holen.";
  }
}

// ======================================================================
//  Rezepte laden – nur mit Familienpasswort
//  Rezepte und Fotos liegen NICHT auf der öffentlichen Website, sondern im
//  geschützten Repo. Gelesen werden sie mit dem Schlüssel, den man nur mit
//  dem Familienpasswort (oder dem QR-Code) bekommt.
// ======================================================================
async function ghHolen(token, pfad, roh = false) {
  const a = await fetch(`${ghUrl(pfad)}?ref=${KOCHBUCH.branch}`, {
    headers: { ...ghKopf(token), ...(roh ? { Accept: "application/vnd.github.raw+json" } : {}) },
    cache: "no-store",
  });
  if (a.status === 401 || a.status === 403) throw new Error("schluessel");
  if (a.status === 404) return null;
  if (!a.ok) throw new Error(`GitHub antwortet mit Fehler ${a.status}`);
  return a;
}

// Rezepte werden auf dem Gerät zwischengespeichert und nur neu geholt, wenn sie sich geändert haben
async function rezepteLaden(token) {
  const key = await inhaltHolen(token);
  const liste = await ghHolen(token, "rezepte");
  if (!liste) return [];
  const dateien = (await liste.json()).filter((d) => d.type === "file" && d.name.endsWith(".json") && d.name !== "index.json");
  let ablage = {};
  try { ablage = JSON.parse(localStorage.getItem("kochbuch-rezepte") || "{}"); } catch {}
  const neueAblage = {};
  const alle = await Promise.all(dateien.map(async (d) => {
    const id = d.name.replace(/\.json$/, "");
    let daten = ablage[id] && ablage[id].sha === d.sha ? ablage[id].daten : null;
    if (!daten) {
      try { daten = await rezeptAuspacken(key, await (await ghHolen(token, d.path, true)).json()); } catch (e) {
        if (e.message === "schluessel") throw e;
        return null;   // kaputte Datei überspringen
      }
    }
    neueAblage[id] = { sha: d.sha, daten };
    return { id, ...daten };
  }));
  try { localStorage.setItem("kochbuch-rezepte", JSON.stringify(neueAblage)); } catch {}
  return alle.filter((r) => r && r.titel);
}

// Fotos nacheinander laden (auch im Gerätespeicher, Fotos bekommen bei Änderung einen neuen Namen)
async function fotosLaden(token) {
  const key = await inhaltHolen(token).catch(() => null);
  let speicher = null;
  try { speicher = await caches.open("kochbuch-fotos"); } catch {}
  for (const r of alleEintraege()) {
    if (r._vorschau || !(r.bild || "").startsWith("rezepte/bilder/")) continue;
    try {
      const schluesselUrl = `https://kochbuch.foto/${r.bild}`;
      let antwort = speicher && (await speicher.match(schluesselUrl));
      if (!antwort) {
        antwort = await ghHolen(token, r.bild, true);
        if (!antwort) continue;
        if (speicher) await speicher.put(schluesselUrl, antwort.clone()).catch(() => {});
      }
      const bytes = await antwort.arrayBuffer();
      const bild = r.bild.endsWith(".enc") ? await auspacken(key, bytes) : bytes;
      r._vorschau = URL.createObjectURL(new Blob([bild], { type: "image/jpeg" }));
      document.querySelectorAll("img[data-bild]").forEach((img) => {
        if (img.dataset.bild === r.bild) img.src = r._vorschau;
      });
    } catch (e) {
      if (e.message === "schluessel") return;
    }
  }
}

// ---------- Sperre: ohne Passwort sieht man nichts ----------
function sperren(text = "") {
  localStorage.removeItem("kochbuch-token");
  localStorage.removeItem("kochbuch-rezepte");
  localStorage.removeItem("kochbuch-inhalt");
  inhaltKey = null;
  caches.delete("kochbuch-fotos").catch(() => {});
  rezepte = []; klassiker = [];
  oben.innerHTML = unten.innerHTML = "";
  document.body.classList.add("gesperrt");
  $("sperre").hidden = false;
  $("s-meldung").textContent = text;
  $("s-passwort").value = "";
}

$("sperre-form").onsubmit = async (e) => {
  e.preventDefault();
  const knopf = $("s-oeffnen");
  knopf.disabled = true;
  $("s-meldung").textContent = "Passwort wird geprüft …";
  try {
    localStorage.setItem("kochbuch-token", await entschluesseln(KOCHBUCH.schluessel, $("s-passwort").value));
  } catch {
    $("s-meldung").textContent = "Das Passwort stimmt nicht.";
    knopf.disabled = false;
    return;
  }
  knopf.disabled = false;
  $("s-passwort").value = "";
  oeffnen();
};

async function oeffnen() {
  const token = gemerkterToken();
  if (!token || !KOCHBUCH.schluessel) return sperren(qrFehler);
  $("sperre").hidden = true;
  document.body.classList.remove("gesperrt");
  seitenzahl.textContent = "Lade …";
  try {
    aufteilen(await rezepteLaden(token));
  } catch (e) {
    if (e.message === "schluessel") return sperren("Der Zugang ist abgelaufen oder ungültig. Bitte beim Kochbuch-Besitzer melden.");
    aufteilen([]);
    setTimeout(() => alert("Die Rezepte konnten nicht geladen werden. Bitte Internetverbindung prüfen und neu laden."), 100);
  }
  const m = location.hash.match(/seite-(\d+)/);
  seite = m ? Math.min(Number(m[1]), anzahlSeiten() - 1) : 0;
  fuellen(oben, seite);
  leisteAktualisieren();
  fotosLaden(token);
}

// ---------- Start ----------
const qrLaeuft = qrAnmeldung();
qrLaeuft.then(oeffnen);
