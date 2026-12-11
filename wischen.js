// ======================================================================
//  "Was essen wir?" – jeder wischt Gerichte nach rechts (mag ich) oder
//  links (lieber nicht). Gerichte, die ALLE mögen, werden angezeigt.
//  Pro Runde wird festgelegt, wer mitisst ("dabei"); nur diese Personen
//  zählen für das Ergebnis (z. B. Jana ist nicht da → nur die anderen).
//  Super-Like (⭐ / nach oben wischen, beliebig oft): zählt wie ein Like;
//  im Ergebnis zeigt ein Kürzel (Y, J, M&P …), wer es super-geliked hat.
//  Die Stimmen liegen kurzzeitig in der Datei abstimmung.json im Repo
//  und verfallen automatisch nach KOCHBUCH.rundeStunden Stunden.
// ======================================================================
const W_DATEI = "abstimmung.json";
const wFenster = document.getElementById("wischen");
const wInhalt = document.getElementById("w-inhalt");
let wIch = localStorage.getItem("kochbuch-ich") || "";
let wMeine = {};        // Stimmen dieser Sitzung: { rezeptId: 2 (Super-Like) | 1 | 0 }
let wStapel = [];       // noch zu wischende Rezepte
let wStand = null;
const wFuerEinkauf = new Set();   // im Ergebnis angetippte Treffer für die Einkaufsliste      // zuletzt geladener Stand der Abstimmung

// Festes Super-Like-Abzeichen pro Person (config.js abzeichen); sonst Kürzel aus dem Namen
const W_FARBEN = ["#c0392b", "#2f6fd6", "#8e44ad", "#16a085", "#d35400"];
const wAbzeichen = (p) => {
  const fest = (KOCHBUCH.abzeichen || {})[p] || {};
  const kuerzel = fest.kuerzel || p.split(/\s*(?:&|\+|\bund\b)\s*/).filter(Boolean).map((t) => t.trim()[0].toUpperCase()).join("&");
  const farbe = /^#[0-9a-f]{3,8}$/i.test(fest.farbe || "") ? fest.farbe : W_FARBEN[Math.max(0, wPersonen().indexOf(p)) % W_FARBEN.length];
  return `<span class="w-abzeichen" style="background:${farbe}" title="Super-Like von ${esc(p)}"><i>⭐</i>${esc(kuerzel)}</span>`;
};
const wPersonen = () => KOCHBUCH.personen || ["Mama & Pa", "Yannick", "Jana"];
const wLeer = (dabei = wPersonen()) => ({ gestartet: new Date().toISOString(), dabei: [...dabei], stimmen: {} });
// Wer in dieser Runde mitisst. Alte Runden ohne Angabe: alle.
const wDabei = (d) => {
  const liste = Array.isArray(d && d.dabei) ? wPersonen().filter((p) => d.dabei.includes(p)) : [];
  return liste.length ? liste : wPersonen();
};
const wAbgelaufen = (d) => !d.gestartet || Date.now() - new Date(d.gestartet) > (KOCHBUCH.rundeStunden || 48) * 3600e3;

// ---------- GitHub: Abstimmung lesen / schreiben ----------
async function wLaden(token) {
  const url = `https://api.github.com/repos/${repoErmitteln()}/contents/${W_DATEI}?ref=${KOCHBUCH.branch}`;
  const a = await fetch(url, { headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" }, cache: "no-store" });
  if (a.status === 404) return { daten: wLeer(), sha: null };
  if (a.status === 401) throw new Error("schluessel");
  if (!a.ok) throw new Error(`GitHub-Fehler ${a.status}`);
  const j = await a.json();
  let daten;
  try { daten = JSON.parse(new TextDecoder().decode(unb64(j.content.replace(/\s/g, "")))); } catch { daten = wLeer(); }
  if (wAbgelaufen(daten)) daten = wLeer();
  daten.stimmen = daten.stimmen || {};
  daten.dabei = wDabei(daten);
  return { daten, sha: j.sha };
}

// veraendern(daten) passt die Daten an; bei gleichzeitigem Speichern wird neu geladen und wiederholt
async function wSpeichern(token, veraendern, nachricht) {
  for (let versuch = 0; versuch < 4; versuch++) {
    const { daten, sha } = await wLaden(token);
    const neu = veraendern(daten);
    const a = await fetch(`https://api.github.com/repos/${repoErmitteln()}/contents/${W_DATEI}`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" },
      body: JSON.stringify({ message: nachricht, content: zuBase64(JSON.stringify(neu, null, 2) + "\n"), branch: KOCHBUCH.branch, ...(sha ? { sha } : {}) }),
    });
    if (a.ok) return neu;
    if (a.status === 401) throw new Error("schluessel");
    if (a.status !== 409 && a.status !== 422) throw new Error(`GitHub-Fehler ${a.status}`);
    await new Promise((r) => setTimeout(r, 500 + Math.random() * 1000));
  }
  throw new Error("Gerade speichern zu viele gleichzeitig – bitte nochmal versuchen");
}

// ---------- Bildschirme ----------
async function wischenOeffnen() {
  await qrLaeuft;
  if (!KOCHBUCH.schluessel || !repoErmitteln()) {
    if (confirm("Das Familienpasswort ist noch nicht eingerichtet. Jetzt einrichten? (nur für den Besitzer)")) location.href = "schluessel.html";
    return;
  }
  if (!alleEintraege().length) { alert("Es gibt noch keine Rezepte zum Wischen."); return; }
  wFenster.hidden = false;
  document.body.classList.add("wischen-offen");
  wIch && gemerkterToken() ? wStarten() : wWerBistDu();
}
document.getElementById("w-schliessen").onclick = async () => {
  if (Object.keys(wMeine).length) await wMeineSpeichern(true);
  wFenster.hidden = true;
  document.body.classList.remove("wischen-offen");
};
document.getElementById("w-person").onclick = () => wWerBistDu();

function wKopf() {
  document.getElementById("w-person").textContent = wIch ? `👤 ${wIch}` : "";
}

function wWerBistDu(fehler = "") {
  wKopf();
  const brauchtPw = !gemerkterToken();
  wInhalt.innerHTML = `<div class="w-mitte">
      ${brauchtPw ? `<label class="w-label" for="w-pw">Familienpasswort</label><input id="w-pw" type="password" autocomplete="current-password">` : ""}
      <h2>Wer bist du?</h2>
      <div class="w-personen">${wPersonen().map((p) =>
        `<button class="w-wer ${p === wIch ? "aktiv" : ""}" data-person="${esc(p)}">${esc(p)}</button>`).join("")}</div>
      <p class="w-fehler">${esc(fehler)}</p>
    </div>`;
  wInhalt.querySelectorAll("[data-person]").forEach((b) => (b.onclick = async () => {
    if (brauchtPw) {
      b.disabled = true; b.textContent = "Moment …";
      try {
        localStorage.setItem("kochbuch-token", await entschluesseln(KOCHBUCH.schluessel, document.getElementById("w-pw").value));
      } catch {
        return wWerBistDu("Das Passwort stimmt nicht.");
      }
    }
    if (b.dataset.person !== wIch) wMeine = {};
    wIch = b.dataset.person;
    localStorage.setItem("kochbuch-ich", wIch);
    wStarten();
  }));
}

async function wStarten() {
  wKopf();
  wInhalt.innerHTML = `<div class="w-mitte"><p>Lade die Runde …</p></div>`;
  try {
    wStand = (await wLaden(gemerkterToken())).daten;
  } catch (e) {
    return wFehler(e);
  }
  if (!wDabei(wStand).includes(wIch)) return wNichtDabei();
  const schon = { ...(wStand.stimmen[wIch] || {}), ...wMeine };
  wStapel = alleEintraege().filter((r) => r.id && !(r.id in schon));
  wKarte();
}

function wKarte() {
  if (!wStapel.length) return wFertig();
  const r = wStapel[0];
  const bild = sichereUrl(r._vorschau || r.bild);
  const naechste = wStapel[1];
  const bild2 = naechste && sichereUrl(naechste._vorschau || naechste.bild);
  wInhalt.innerHTML = `
    <div class="w-stapel">
      ${naechste ? `<div class="w-karte hinten">${bild2 ? `<img src="${esc(bild2)}" alt="">` : `<div class="w-ohne">🍲</div>`}</div>` : ""}
      <div class="w-karte" id="w-karte">
        ${bild ? `<img src="${esc(bild)}" alt="" draggable="false">` : `<div class="w-ohne">🍲</div>`}
        <div class="w-name"><strong>${esc(r.titel)}</strong>${r.kategorie ? `<span>${esc(r.kategorie)}</span>` : ""}</div>
        <div class="w-stempel ja">LECKER</div><div class="w-stempel nein">NÖ</div><div class="w-stempel super">⭐ SUPER</div>
      </div>
    </div>
    <p class="w-rest">noch ${wStapel.length}</p>
    <div class="w-knoepfe">
      <button class="w-nein" aria-label="Lieber nicht">✕</button>
      <button class="w-super" aria-label="Super-Like">⭐</button>
      <button class="w-ja" aria-label="Mag ich">♥</button>
    </div>
    <p class="w-unter-knoepfe">⭐ oder nach oben wischen = Super-Like · <button class="w-ergebnis-knopf">Ergebnis</button></p>`;
  const karte = document.getElementById("w-karte");
  wInhalt.querySelector(".w-nein").onclick = () => wWisch(karte, 0);
  wInhalt.querySelector(".w-ja").onclick = () => wWisch(karte, 1);
  wInhalt.querySelector(".w-super").onclick = () => wWisch(karte, 2);
  wInhalt.querySelector(".w-ergebnis-knopf").onclick = () => wFertig();

  // Ziehen mit Finger oder Maus
  let x0 = null, y0 = 0, dx = 0, dy = 0;
  karte.onpointerdown = (e) => { x0 = e.clientX; y0 = e.clientY; dx = 0; dy = 0; karte.setPointerCapture(e.pointerId); karte.style.transition = "none"; };
  karte.onpointermove = (e) => {
    if (x0 === null) return;
    dx = e.clientX - x0;
    dy = e.clientY - y0;
    const hoch = -dy > Math.abs(dx);
    karte.style.transform = hoch ? `translate(${dx * 0.3}px, ${dy}px)` : `translate(${dx}px, ${dy * 0.3}px) rotate(${dx / 15}deg)`;
    karte.querySelector(".ja").style.opacity = hoch ? 0 : Math.max(0, dx / 100);
    karte.querySelector(".nein").style.opacity = hoch ? 0 : Math.max(0, -dx / 100);
    karte.querySelector(".super").style.opacity = hoch ? Math.max(0, -dy / 100) : 0;
  };
  karte.onpointerup = karte.onpointercancel = () => {
    if (x0 === null) return;
    x0 = null;
    karte.style.transition = "";
    if (-dy > 110 && -dy > Math.abs(dx)) wWisch(karte, 2);
    else if (Math.abs(dx) > 90) wWisch(karte, dx > 0 ? 1 : 0);
    else { karte.style.transform = ""; karte.querySelectorAll(".w-stempel").forEach((s) => (s.style.opacity = 0)); }
  };
}

function wWisch(karte, mag) {
  const r = wStapel.shift();
  wMeine[r.id] = mag;
  karte.style.transition = "transform .35s ease-in";
  karte.querySelector([".nein", ".ja", ".super"][mag]).style.opacity = 1;
  karte.style.transform = mag === 2 ? "translate(0, -120vh)" : `translate(${mag ? 150 : -150}vw, 0) rotate(${mag ? 30 : -30}deg)`;
  setTimeout(wKarte, 250);
  // Zwischendurch speichern, damit nichts verloren geht
  if (Object.keys(wMeine).length >= 8) wMeineSpeichern(true);
}

async function wMeineSpeichern(leise = false) {
  const meine = wMeine;
  if (!Object.keys(meine).length) return;
  wMeine = {};
  try {
    wStand = await wSpeichern(gemerkterToken(), (d) => {
      d.stimmen[wIch] = { ...(d.stimmen[wIch] || {}), ...meine };
      return d;
    }, `Abstimmung: ${wIch}`);
  } catch (e) {
    wMeine = { ...meine, ...wMeine };   // nicht verlieren, beim nächsten Mal erneut versuchen
    if (!leise) throw e;
  }
}

async function wFertig() {
  wInhalt.innerHTML = `<div class="w-mitte"><p>Speichere deine Stimmen …</p></div>`;
  try {
    await wMeineSpeichern();
    wStand = (await wLaden(gemerkterToken())).daten;
  } catch (e) {
    return wFehler(e);
  }
  const personen = wDabei(wStand);
  const st = wStand.stimmen;
  const alle = alleEintraege();
  const superVon = (r) => personen.filter((p) => st[p][r.id] === 2);
  const treffer = alle.filter((r) => personen.every((p) => st[p] && st[p][r.id] >= 1));
  const status = personen.map((p) => {
    const n = Object.keys(st[p] || {}).filter((id) => alle.some((r) => r.id === id)).length;
    const fertig = n >= alle.length;
    return `<li>${fertig ? "✅" : "⏳"} ${esc(p)} <span>${n} / ${alle.length}</span></li>`;
  }).join("");
  const alleFertig = personen.every((p) => alle.every((r) => st[p] && r.id in st[p]));
  const bis = new Date(new Date(wStand.gestartet).getTime() + (KOCHBUCH.rundeStunden || 48) * 3600e3);

  wInhalt.innerHTML = `<div class="w-ergebnis">
      <h2>${treffer.length ? `🎉 ${treffer.length} ${treffer.length === 1 ? "Treffer" : "Treffer"}` : "Noch kein Treffer"}</h2>
      <p class="w-klein">${treffer.length ? `Diese Gerichte mögen ${wWer(personen)}:` : alleFertig ? `Es gibt kein Gericht, das ${wWer(personen)} mögen. Neue Runde?` : `Sobald ${wWer(personen)} gewischt haben, steht hier, was allen schmeckt.`}</p>
      <ul class="w-treffer">${treffer.map((r) => {
        const b = sichereUrl(r._vorschau || r.bild);
        const sup = superVon(r);
        const an = wFuerEinkauf.has(r.id);
        // Antippen wählt das Gericht für die Einkaufsliste aus; 📖 öffnet das Rezept. Klassiker haben keine Zutaten.
        return `<li class="${an ? "gewaehlt" : ""}"><a href="#" ${r.klassiker ? `data-zu="${esc(r.id)}"` : `data-wahl="${esc(r.id)}" role="checkbox" aria-checked="${an}"`} class="${sup.length ? "mit-super" : ""}">${b ? `<img src="${esc(b)}" alt="">` : `<span class="w-mini">🍲</span>`}<strong>${esc(r.titel)}${r.klassiker ? `<small>Klassiker, ohne Zutaten</small>` : ""}</strong>${sup.length ? `<span class="w-supers">${sup.map(wAbzeichen).join("")}</span>` : ""}${r.klassiker ? "" : `<span class="w-haken" aria-hidden="true">✓</span>`}</a><button class="w-rezept" data-zu="${esc(r.id)}" aria-label="Rezept ${esc(r.titel)} öffnen">📖</button></li>`;
      }).join("")}</ul>
      ${treffer.some((r) => !r.klassiker) ? `<p class="w-klein">Tippe die Gerichte an, die du kochen willst, und füg sie zur Einkaufsliste hinzu. 📖 öffnet das Rezept.</p>
      <button id="w-einkauf" class="w-einkauf"></button>` : ""}
      <h3>Wer isst mit?</h3>
      ${wAuswahl(personen)}
      <p class="w-klein">Antippen, um jemanden dazu- oder rauszunehmen. Stimmen gehen dabei nicht verloren.</p>
      <h3>Wer hat schon gewischt?</h3>
      <ul class="w-status">${status}</ul>
      <p class="w-klein">Diese Runde läuft bis ${bis.toLocaleString("de-DE", { weekday: "short", hour: "2-digit", minute: "2-digit" })} Uhr. Danach verfallen alle Stimmen automatisch und es beginnt eine neue Runde.</p>
      <div class="w-unten">
        ${wStapel.length ? `<button id="w-weiter">Weiter wischen</button>` : ""}
        <button id="w-neu" class="w-zweit">Neue Runde starten</button>
      </div>
    </div>`;
  wInhalt.querySelectorAll("[data-zu]").forEach((a) => (a.onclick = (e) => {
    e.preventDefault();
    const ziel = alle.find((r) => r.id === a.dataset.zu);
    const nr = ziel && ziel.klassiker ? 2 : rezepte.indexOf(ziel) + ERSTE;
    document.getElementById("w-schliessen").click();
    gehe(nr);
  }));
  // Auswahl für die Einkaufsliste
  const einkauf = document.getElementById("w-einkauf");
  const trefferIds = treffer.filter((r) => !r.klassiker).map((r) => r.id);
  [...wFuerEinkauf].forEach((id) => trefferIds.includes(id) || wFuerEinkauf.delete(id));
  const einkaufKnopf = () => {
    if (!einkauf) return;
    const n = wFuerEinkauf.size;
    einkauf.disabled = !n;
    einkauf.textContent = n ? `🛒 ${n} ${n === 1 ? "Gericht" : "Gerichte"} zur Einkaufsliste hinzufügen` : "🛒 Erst Gerichte antippen";
  };
  einkaufKnopf();
  wInhalt.querySelectorAll("[data-wahl]").forEach((a) => (a.onclick = (e) => {
    e.preventDefault();
    const id = a.dataset.wahl;
    wFuerEinkauf.has(id) ? wFuerEinkauf.delete(id) : wFuerEinkauf.add(id);
    const an = wFuerEinkauf.has(id);
    a.closest("li").classList.toggle("gewaehlt", an);
    a.setAttribute("aria-checked", an);
    einkaufKnopf();
  }));
  if (einkauf) einkauf.onclick = () => {
    einkaufHinzufuegen([...wFuerEinkauf], trefferIds);
    wFuerEinkauf.clear();
    einkaufKnopf();
    wInhalt.querySelectorAll(".w-treffer li.gewaehlt").forEach((li) => li.classList.remove("gewaehlt"));
  };
  const weiter = document.getElementById("w-weiter");
  if (weiter) weiter.onclick = () => wKarte();
  wAuswahlAktiv(personen, async (neu) => {
    try {
      wStand = await wSpeichern(gemerkterToken(), (d) => ({ ...d, dabei: neu }), `Abstimmung: dabei ${neu.join(", ")}`);
      wFertig();
    } catch (e) { wFehler(e); }
  });
  document.getElementById("w-neu").onclick = () => wNeueRunde();
}

// "Mama & Pa und Yannick" / "alle drei" …
function wWer(personen) {
  if (personen.length === wPersonen().length) return "alle";
  if (personen.length === 1) return personen[0];
  return personen.slice(0, -1).join(", ") + " und " + personen[personen.length - 1];
}

// Antippbare Knöpfe für alle Personen; die Ausgewählten sind hervorgehoben
function wAuswahl(dabei) {
  return `<div class="w-dabei">${wPersonen().map((p) =>
    `<button type="button" class="w-dabei-knopf ${dabei.includes(p) ? "an" : ""}" data-dabei="${esc(p)}" aria-pressed="${dabei.includes(p)}">${dabei.includes(p) ? "✓" : "✕"} ${esc(p)}</button>`).join("")}</div>`;
}
// geaendert(neueListe) wird bei jedem Antippen aufgerufen; mindestens eine Person bleibt dabei
function wAuswahlAktiv(dabei, geaendert) {
  let liste = [...dabei];
  wInhalt.querySelectorAll("[data-dabei]").forEach((b) => (b.onclick = () => {
    const p = b.dataset.dabei;
    const neu = liste.includes(p) ? liste.filter((x) => x !== p) : wPersonen().filter((x) => x === p || liste.includes(x));
    if (!neu.length) { alert("Mindestens eine Person muss mitessen 🙂"); return; }
    liste = neu;
    wInhalt.querySelectorAll("[data-dabei]").forEach((k) => {
      const an = liste.includes(k.dataset.dabei);
      k.classList.toggle("an", an);
      k.setAttribute("aria-pressed", an);
      k.textContent = `${an ? "✓" : "✕"} ${k.dataset.dabei}`;
    });
    geaendert(liste);
  }));
}

// Neue Runde: erst auswählen, wer diesmal mitisst
function wNeueRunde() {
  let auswahl = wStand ? wDabei(wStand) : wPersonen();
  wInhalt.innerHTML = `<div class="w-mitte">
      <h2>Wer isst diesmal mit?</h2>
      <p class="w-klein">Nur wer mitisst, stimmt ab. Alle bisherigen Stimmen werden gelöscht.</p>
      ${wAuswahl(auswahl)}
      <div class="w-unten">
        <button id="w-los">Neue Runde starten</button>
        <button id="w-abbrechen" class="w-zweit">Abbrechen</button>
      </div>
    </div>`;
  wAuswahlAktiv(auswahl, (neu) => (auswahl = neu));
  document.getElementById("w-abbrechen").onclick = () => wFertig();
  document.getElementById("w-los").onclick = async (e) => {
    e.target.disabled = true; e.target.textContent = "Moment …";
    try {
      wStand = await wSpeichern(gemerkterToken(), () => wLeer(auswahl), `Abstimmung: neue Runde (${auswahl.join(", ")})`);
      wMeine = {};
      wStarten();
    } catch (err) { wFehler(err); }
  };
}

// Wer diese Runde nicht mitisst, kann sich selbst dazunehmen oder nur das Ergebnis ansehen
function wNichtDabei() {
  wInhalt.innerHTML = `<div class="w-mitte">
      <h2>Du isst diesmal nicht mit</h2>
      <p class="w-klein">In dieser Runde stimmen nur ${esc(wWer(wDabei(wStand)))} ab.</p>
      <div class="w-unten">
        <button id="w-mitmachen">Doch mitessen und abstimmen</button>
        <button id="w-nur-ergebnis" class="w-zweit">Nur Ergebnis ansehen</button>
      </div>
    </div>`;
  document.getElementById("w-nur-ergebnis").onclick = () => wFertig();
  document.getElementById("w-mitmachen").onclick = async (e) => {
    e.target.disabled = true; e.target.textContent = "Moment …";
    try {
      wStand = await wSpeichern(gemerkterToken(), (d) => ({ ...d, dabei: wPersonen().filter((p) => p === wIch || d.dabei.includes(p)) }), `Abstimmung: ${wIch} isst mit`);
      wStarten();
    } catch (err) { wFehler(err); }
  };
}

function wFehler(e) {
  if (e.message === "schluessel") {
    localStorage.removeItem("kochbuch-token");
    return wWerBistDu("Der GitHub-Schlüssel ist abgelaufen oder ungültig. Bitte beim Kochbuch-Besitzer melden.");
  }
  wInhalt.innerHTML = `<div class="w-mitte"><p class="w-fehler">Das hat nicht geklappt: ${esc(e.message)}</p>
    <button class="w-wer" id="w-nochmal">Nochmal versuchen</button></div>`;
  document.getElementById("w-nochmal").onclick = () => wStarten();
}
