// ======================================================================
//  Einkaufsliste – Gerichte auswählen (gern aus den Treffern beim Wischen),
//  Personenzahl einstellen, und alle Zutaten zusammengezählt einkaufen.
//  Die Liste und die Haken bleiben auf diesem Gerät gespeichert.
// ======================================================================
const eFenster = document.getElementById("einkauf");
const eInhalt = document.getElementById("e-inhalt");
let eStand = (() => {
  try { return JSON.parse(localStorage.getItem("kochbuch-einkauf")) || null; } catch { return null; }
})();
const eMerken = () => localStorage.setItem("kochbuch-einkauf", JSON.stringify(eStand));
const eGerichte = () => (eStand ? eStand.ids.map((id) => rezepte.find((r) => r.id === id)).filter(Boolean) : []);

// trefferIds: Gerichte, die beim Wischen alle mögen (vorausgewählt). Ohne Angabe: gespeicherte Liste zeigen.
function einkaufOeffnen(trefferIds = null) {
  eFenster.hidden = false;
  document.body.classList.add("einkauf-offen");
  if (trefferIds) eAuswahl(trefferIds, trefferIds);
  else if (eGerichte().length) eListe();
  else eAuswahl([], eStand ? eStand.treffer || [] : []);
}
// Ausgewählte Treffer zur (vorhandenen) Einkaufsliste hinzufügen und die Liste zeigen
function einkaufHinzufuegen(ids, treffer = []) {
  const vorher = eGerichte().map((r) => r.id);
  eStand = { ids: [...new Set([...vorher, ...ids])], treffer, haken: (eStand && eStand.haken) || {} };
  eMerken();
  eFenster.hidden = false;
  document.body.classList.add("einkauf-offen");
  eListe();
}
document.getElementById("e-schliessen").onclick = () => {
  eFenster.hidden = true;
  document.body.classList.remove("einkauf-offen");
};

function ePersonen(id) {
  return `<div class="personen-wahl" id="${id}">
      <span>Für</span>
      <button data-e-personen="-1" aria-label="Eine Person weniger" ${personenZahl <= 1 ? "disabled" : ""}>−</button>
      <strong>${personenText(personenZahl)}</strong>
      <button data-e-personen="1" aria-label="Eine Person mehr" ${personenZahl >= 20 ? "disabled" : ""}>＋</button>
    </div>`;
}
function ePersonenAktiv(nachher) {
  eInhalt.querySelectorAll("[data-e-personen]").forEach((b) => (b.onclick = () => {
    personenSetzen(personenZahl + Number(b.dataset.ePersonen));
    nachher();
  }));
}

// ---------- 1. Gerichte auswählen ----------
function eAuswahl(gewaehlt, treffer) {
  const sel = new Set(gewaehlt);
  const karte = (r) => {
    const b = sichereUrl(r._vorschau || r.bild);
    return `<li><label class="e-gericht">
        <input type="checkbox" value="${esc(r.id)}" ${sel.has(r.id) ? "checked" : ""}>
        ${b ? `<img src="${esc(b)}" alt="">` : `<span class="e-mini">🍲</span>`}
        <span>${esc(r.titel)}</span>
      </label></li>`;
  };
  const tr = rezepte.filter((r) => treffer.includes(r.id));
  const kl = klassiker.filter((r) => treffer.includes(r.id));
  const andere = rezepte.filter((r) => !treffer.includes(r.id));
  eInhalt.innerHTML = `<div class="e-blatt">
      <h2>🛒 Einkaufsliste</h2>
      <h3>Wie viele essen mit?</h3>
      ${ePersonen("e-pw-auswahl")}
      <h3>Welche Gerichte?</h3>
      ${tr.length ? `<p class="e-klein">❤️ Treffer – die mögen alle:</p><ul class="e-gerichte">${tr.map(karte).join("")}</ul>` : ""}
      ${kl.length ? `<p class="e-klein">Klassiker ohne Zutatenliste (nicht auf der Liste): ${kl.map((k) => esc(k.titel)).join(", ")}</p>` : ""}
      ${tr.length ? `<details class="e-mehr" ${tr.some((r) => !sel.has(r.id)) || andere.some((r) => sel.has(r.id)) ? "open" : ""}><summary>Weitere Gerichte dazunehmen</summary>` : ""}
      <ul class="e-gerichte">${andere.map(karte).join("")}</ul>
      ${tr.length ? `</details>` : ""}
      <div class="e-fuss"><button id="e-erstellen" class="e-haupt"></button></div>
    </div>`;
  const knopf = document.getElementById("e-erstellen");
  const zaehlen = () => {
    const n = eInhalt.querySelectorAll(".e-gerichte input:checked").length;
    knopf.disabled = !n;
    knopf.textContent = n ? `Einkaufsliste für ${n} ${n === 1 ? "Gericht" : "Gerichte"} erstellen` : "Gerichte antippen";
  };
  eInhalt.querySelectorAll(".e-gerichte input").forEach((c) => (c.onchange = zaehlen));
  zaehlen();
  ePersonenAktiv(() => {
    const jetzt = [...eInhalt.querySelectorAll(".e-gerichte input:checked")].map((c) => c.value);
    eAuswahl(jetzt, treffer);
  });
  knopf.onclick = () => {
    const ids = [...eInhalt.querySelectorAll(".e-gerichte input:checked")].map((c) => c.value);
    eStand = { ids, treffer, haken: {} };
    eMerken();
    eListe();
  };
  eInhalt.scrollTop = 0;
}

// ---------- 2. Die Liste ----------
function eListe() {
  const gerichte = eGerichte();
  const { posten, vorrat } = mEinkaufsliste(gerichte, personenZahl);
  const haken = eStand.haken || {};
  const zeile = (key, haupt, neben, gerichteVon) => `<li class="${haken[key] ? "erledigt" : ""}">
      <label><input type="checkbox" data-haken="${esc(key)}" ${haken[key] ? "checked" : ""}>
        <span class="e-text"><span>${haupt}</span>${gerichte.length > 1 ? `<small>${esc(gerichteVon.join(" · "))}</small>` : ""}</span>${neben}</label></li>`;
  const n = gerichte.length;
  eInhalt.innerHTML = `<div class="e-blatt">
      <h2>🛒 Einkaufsliste</h2>
      ${ePersonen("e-pw-liste")}
      <p class="e-satz">Für ${n === 1 ? "dieses Gericht" : `diese ${n} Gerichte`} für ${personenText(personenZahl)} brauchst du insgesamt:</p>
      <ul class="e-chips">${gerichte.map((r) => `<li>${esc(r.titel)}</li>`).join("")}</ul>
      <ul class="e-liste">${posten.map((p) => zeile(p.k, `<b>${esc(p.menge)}</b> ${esc(p.name)}`, "", p.gerichte)).join("")}</ul>
      ${vorrat.length ? `<h3>Außerdem – schau, was du noch da hast</h3>
      <ul class="e-liste e-vorrat">${vorrat.map((v) => zeile("v:" + v.text.toLowerCase(), esc(v.text), "", v.gerichte)).join("")}</ul>` : ""}
      <div class="e-fuss e-fuss-liste">
        <button id="e-teilen" class="e-haupt">📤 Liste teilen</button>
        <button id="e-aendern" class="e-zweit">✏️ Gerichte ändern</button>
        <button id="e-leeren" class="e-zweit">🗑️ Liste leeren</button>
        ${Object.values(haken).some(Boolean) ? `<button id="e-zuruecksetzen" class="e-zweit">Alle Haken entfernen</button>` : ""}
      </div>
    </div>`;
  eInhalt.querySelectorAll("[data-haken]").forEach((c) => (c.onchange = () => {
    eStand.haken = { ...(eStand.haken || {}), [c.dataset.haken]: c.checked };
    c.closest("li").classList.toggle("erledigt", c.checked);
    eMerken();
  }));
  ePersonenAktiv(eListe);
  document.getElementById("e-aendern").onclick = () => eAuswahl(eStand.ids, eStand.treffer || []);
  document.getElementById("e-leeren").onclick = () => {
    const treffer = eStand.treffer || [];
    eStand = null;
    localStorage.removeItem("kochbuch-einkauf");
    eAuswahl([], treffer);
  };
  const zurueck = document.getElementById("e-zuruecksetzen");
  if (zurueck) zurueck.onclick = () => { eStand.haken = {}; eMerken(); eListe(); };
  document.getElementById("e-teilen").onclick = async (e) => {
    const offen = (key) => !haken[key];
    const text = [
      `🛒 Einkaufsliste für ${personenText(personenZahl)}`,
      `(${gerichte.map((r) => r.titel).join(", ")})`,
      "",
      ...posten.filter((p) => offen(p.k)).map((p) => `• ${p.menge} ${p.name}`),
      ...(vorrat.length ? ["", "Außerdem, falls nicht da:", ...vorrat.filter((v) => offen("v:" + v.text.toLowerCase())).map((v) => `• ${v.text}`)] : []),
    ].join("\n");
    try {
      if (navigator.share) { await navigator.share({ title: "Einkaufsliste", text }); return; }
      await navigator.clipboard.writeText(text);
      e.target.textContent = "✅ Kopiert – jetzt z. B. in WhatsApp einfügen";
    } catch (err) {
      if (err && err.name === "AbortError") return;
      e.target.textContent = "Teilen geht hier leider nicht";
    }
  };
}
