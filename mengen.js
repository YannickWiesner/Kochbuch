// ======================================================================
//  Mengen umrechnen – Zutaten wie "500 g Hack" oder "1–2 TL Senf" lesen,
//  für eine andere Personenzahl umrechnen und zusammenzählen.
//  Alle Rezepte sind auf 4 Personen ausgelegt (Feld "portionen").
// ======================================================================
const M_GRUND = 4;
const M_BRUCH = { "½": 1 / 2, "¼": 1 / 4, "¾": 3 / 4, "⅓": 1 / 3, "⅔": 2 / 3, "⅛": 1 / 8 };
const M_ZAHL = String.raw`(?:\d+\s*\/\s*\d+|\d+(?:[.,]\d+)?\s*[½¼¾⅓⅔⅛]?|[½¼¾⅓⅔⅛])`;
// Einheit -> [Einzahl, Mehrzahl]
const M_EINHEITEN = {
  g: ["g", "g"], kg: ["kg", "kg"], mg: ["mg", "mg"], ml: ["ml", "ml"], l: ["l", "l"], liter: ["l", "l"],
  el: ["EL", "EL"], "essl.": ["EL", "EL"], tl: ["TL", "TL"], "teel.": ["TL", "TL"],
  prise: ["Prise", "Prisen"], prisen: ["Prise", "Prisen"], bund: ["Bund", "Bund"],
  dose: ["Dose", "Dosen"], dosen: ["Dose", "Dosen"], packung: ["Packung", "Packungen"], packungen: ["Packung", "Packungen"],
  "pck.": ["Packung", "Packungen"], "päckchen": ["Päckchen", "Päckchen"], glas: ["Glas", "Gläser"], "gläser": ["Glas", "Gläser"],
  stange: ["Stange", "Stangen"], stangen: ["Stange", "Stangen"], zehe: ["Zehe", "Zehen"], zehen: ["Zehe", "Zehen"],
  handvoll: ["Handvoll", "Handvoll"], tasse: ["Tasse", "Tassen"], tassen: ["Tasse", "Tassen"], cm: ["cm", "cm"],
  "stück": ["Stück", "Stück"], "stk.": ["Stück", "Stück"], kopf: ["Kopf", "Köpfe"], "köpfe": ["Kopf", "Köpfe"],
  becher: ["Becher", "Becher"], scheibe: ["Scheibe", "Scheiben"], scheiben: ["Scheibe", "Scheiben"],
  "msp.": ["Msp.", "Msp."], kugel: ["Kugel", "Kugeln"], kugeln: ["Kugel", "Kugeln"],
};
const M_EINHEIT = Object.keys(M_EINHEITEN).sort((a, b) => b.length - a.length).map((e) => e.replace(/\./g, "\\.")).join("|");
const M_ZEILE = new RegExp(String.raw`^(Optional:\s*)?((?:Saft|Kerne|Schale|Abrieb) von\s+)?((?:ca\.|etwa)\s*)?(${M_ZAHL})(?:\s*[-–]\s*(${M_ZAHL}))?\s*(?:(${M_EINHEIT})(?=\s|$|[),]))?\s*(.*)$`, "i");

function mZahl(s) {
  s = s.replace(/\s/g, "");
  if (s.includes("/")) { const [a, b] = s.split("/"); return Number(a) / Number(b); }
  const m = s.match(/^(\d+(?:[.,]\d+)?)?([½¼¾⅓⅔⅛])?$/);
  return m ? (m[1] ? parseFloat(m[1].replace(",", ".")) : 0) + (m[2] ? M_BRUCH[m[2]] : 0) : NaN;
}

// "500 g Rinderhack (vegetarisch: …)" -> { von: 500, bis: 500, einheit: "g", rest: "Rinderhack (vegetarisch: …)", … }
function mLesen(zeile) {
  const z = String(zeile || "").trim();
  if (!z || /:$/.test(z)) return null;   // Zwischenüberschrift wie "Für das Dressing:"
  const m = z.match(M_ZEILE);
  if (!m) return null;
  const von = mZahl(m[4]);
  const bis = m[5] ? mZahl(m[5]) : von;
  if (!(von > 0) || !(bis > 0)) return null;
  const e = m[6] ? M_EINHEITEN[m[6].toLowerCase()] : null;
  return { optional: m[1] || "", vorne: m[2] || "", ca: m[3] ? "ca. " : "", von, bis, einheit: e ? e[0] : "", rest: m[7].trim() };
}

// Hübsche Zahl: 0.5 -> "½", 1.25 -> "1¼", 2.5 -> "2½"; g/ml werden sinnvoll gerundet
function mRunden(x, einheit) {
  if (["g", "ml", "mg"].includes(einheit)) {
    if (x >= 1000 && einheit !== "mg") return { x: Math.round(x / 100) / 10, einheit: einheit === "g" ? "kg" : "l" };
    const schritt = x < 20 ? 1 : x < 50 ? 5 : x < 300 ? 10 : 25;
    return { x: Math.max(1, Math.round(x / schritt) * schritt), einheit };
  }
  if (einheit === "kg" || einheit === "l") return { x: Math.round(x * 10) / 10, einheit };
  return { x: Math.max(0.25, x), einheit };
}
function mText(x) {
  const ganz = Math.floor(x + 1e-9);
  const rest = x - ganz;
  if (Number.isInteger(Math.round(x * 10) / 10) && rest < 0.04) return String(ganz);
  if (rest > 0.96) return String(ganz + 1);
  const brueche = [[1 / 4, "¼"], [1 / 3, "⅓"], [1 / 2, "½"], [2 / 3, "⅔"], [3 / 4, "¾"]];
  const [, zeichen] = brueche.reduce((best, b) => (Math.abs(b[0] - rest) < Math.abs(best[0] - rest) ? b : best));
  if (Math.min(...brueche.map((b) => Math.abs(b[0] - rest))) < 0.05 || x < 1) return (ganz || "") + zeichen;
  return String(Math.round(x * 10) / 10).replace(".", ",");
}
// Menge mit Einheit, z. B. "1–2 TL", "1,2 kg", "3 Dosen"
function mMenge(von, bis, einheit) {
  // Ab 1000 g / ml in kg / l (dann für beide Enden einer Spanne)
  if ((einheit === "g" || einheit === "ml") && bis >= 1000) { von /= 1000; bis /= 1000; einheit = einheit === "g" ? "kg" : "l"; }
  const a = mRunden(von, einheit), b = mRunden(bis, einheit);
  const za = mText(a.x), zb = mText(b.x);
  const zahl = za === zb ? za : `${za}–${zb}`;
  const paar = Object.values(M_EINHEITEN).find((p) => p[0] === a.einheit);
  const wort = !a.einheit ? "" : paar && b.x > 1 ? paar[1] : a.einheit;
  return wort ? `${zahl} ${wort}` : zahl;
}

// Einzahl/Mehrzahl des Hauptworts an die Menge anpassen ("1½ Zwiebel" -> "1½ Zwiebeln")
function mWort(rest, menge) {
  return rest.replace(/^((?:[a-zäöüß-]+\s+)*)([A-ZÄÖÜ][\wäöüß-]*)/, (_, adj, w) => {
    if (menge > 1) {
      if (w === "Ei") return adj + "Eier";
      return adj + (/(e|el)$/.test(w) ? w + "n" : w);
    }
    if (w === "Eier") return adj + "Ei";
    if (/(eln|en)$/.test(w) && !/(chen|ken)$/.test(w) && /(e|el)$/.test(w.slice(0, -1))) return adj + w.slice(0, -1);
    return adj + w;
  });
}

// Eine Zutatenzeile umrechnen; Zeilen ohne Menge bleiben, wie sie sind
function mUmrechnen(zeile, faktor) {
  const z = mLesen(zeile);
  if (!z || Math.abs(faktor - 1) < 1e-9) return zeile;
  return `${z.optional}${z.vorne}${z.ca}${mMenge(z.von * faktor, z.bis * faktor, z.einheit)} ${z.einheit ? z.rest : mWort(z.rest, z.bis * faktor)}`.replace(/\s+$/, "");
}

const mGrund = (r) => parseInt(r && r.portionen, 10) || M_GRUND;

// ---------- Einkaufsliste: gleiche Zutaten zusammenzählen ----------
const M_GANZ = new Set(["", "Prise", "Bund", "Dose", "Packung", "Päckchen", "Glas", "Stange", "Zehe", "Kopf", "Becher", "Kugel", "Stück"]);
const M_UNWICHTIG = /wasser\b/i;   // Wasser, Nudelwasser, Gurkenwasser … kauft man nicht
function mSchluessel(name) {
  let n = name.replace(/\(.*?\)/g, "").split(",")[0]
    .replace(/^(große[nrs]?|groß|kleine[nrs]?|klein|mittelgroße[nrs]?|frische[nrs]?|frisch)\s+/i, "")
    .replace(/\s+(oder|und)\s+.*$/i, "")
    .trim().toLowerCase();
  // Mehrzahl grob auf Einzahl bringen, damit "Zwiebel" und "Zwiebeln" zusammenkommen
  n = n.replace(/(\S+)$/, (w) => (w === "eier" ? "ei" : /(eln|ern|en)$/.test(w) && /(e|el|er)$/.test(w.slice(0, -1)) ? w.slice(0, -1) : w));
  return n;
}

// rezepte: [{ titel, zutaten, portionen }], personen: Zahl
// -> { posten: [{ text, menge, name, gerichte }], vorrat: [{ text, gerichte }] }
function mEinkaufsliste(rezepteListe, personen) {
  const posten = new Map();
  const vorrat = new Map();
  for (const r of rezepteListe) {
    const faktor = personen / mGrund(r);
    for (const zeile of r.zutaten || []) {
      if (/:$/.test(zeile.trim()) || M_UNWICHTIG.test(zeile.replace(/\(.*?\)/g, ""))) continue;
      const z = mLesen(zeile);
      if (!z) {
        // "Salz, Pfeffer und etwas Muskat" -> Salz / Pfeffer / Muskat
        const teile = zeile.replace(/\s*\(.*?\)\s*/g, " ").split(/,|\s+und\s+|\s*&\s*/);
        for (let t of teile) {
          t = t.replace(/^\s*(optional:\s*)?((etwas|evtl\.?|ein paar)\s+)?/i, "").trim();
          if (!t) continue;
          const k = mSchluessel(t);
          if (!vorrat.has(k)) vorrat.set(k, { text: t.charAt(0).toUpperCase() + t.slice(1), gerichte: new Set() });
          vorrat.get(k).gerichte.add(r.titel);
        }
        continue;
      }
      let einheit = z.einheit, von = z.von * faktor, bis = z.bis * faktor, name = z.rest;
      if (einheit === "kg") { einheit = "g"; von *= 1000; bis *= 1000; }
      if (einheit === "l") { einheit = "ml"; von *= 1000; bis *= 1000; }
      let k = mSchluessel(name);
      // "2 Knoblauchzehen" und "2 Zehen Knoblauch" sind dasselbe
      if (!einheit && /^knoblauchzehe$/.test(k)) { einheit = "Zehe"; k = "knoblauch"; name = "Knoblauch"; }
      if (!k) continue;
      const schl = `${k}|${einheit}`;
      if (!posten.has(schl)) posten.set(schl, { k, einheit, von: 0, bis: 0, namen: [], gerichte: new Set(), optional: true });
      const p = posten.get(schl);
      p.von += von; p.bis += bis;
      p.namen.push({ name: name.replace(/\s*\(.*?\)\s*/g, " ").replace(/,.*$/, "").trim(), bis: z.bis });
      p.gerichte.add(r.titel);
      if (!z.optional) p.optional = false;
    }
  }
  const liste = [...posten.values()].map((p) => {
    // Anzeigename: die kürzeste Schreibweise, passend in Einzahl/Mehrzahl
    const kurz = [...p.namen].sort((a, b) => a.name.length - b.name.length)[0];
    let name = p.einheit ? kurz.name : mWort(kurz.name, p.bis);
    if (p.einheit === "Zehe" && p.k === "knoblauch") name = "Knoblauch";
    // Ganze Stücke, Dosen, Packungen … kauft man nur ganz -> aufrunden
    const ganz = M_GANZ.has(p.einheit);
    const auf = (x) => (ganz ? Math.ceil(x - 1e-6) : x);
    const sortWort = (name.match(/[A-ZÄÖÜ][^\s]*/) || [name])[0].toLowerCase();
    return { menge: mMenge(auf(p.von), auf(p.bis), p.einheit), name: (p.optional ? "optional: " : "") + name, k: p.k, sortWort, gerichte: [...p.gerichte] };
  }).sort((a, b) => a.sortWort.localeCompare(b.sortWort, "de") || a.name.localeCompare(b.name, "de"));
  // Was schon mit Menge auf der Liste steht, muss nicht noch einmal unter "Außerdem" auftauchen
  const vorhanden = new Set(liste.map((p) => p.k));
  const rest = [...vorrat.entries()].filter(([k]) => !vorhanden.has(k)).map(([, v]) => v)
    .map((v) => ({ text: v.text, gerichte: [...v.gerichte] }))
    .sort((a, b) => a.text.localeCompare(b.text, "de"));
  return { posten: liste, vorrat: rest };
}

if (typeof module !== "undefined") module.exports = { mLesen, mUmrechnen, mEinkaufsliste, mMenge, mGrund };
