// AES-256-GCM-Verschlüsselung mit Passwort (PBKDF2-SHA-256, 600.000 Runden).
// Wird von index.html (entschlüsseln) und schluessel.html (verschlüsseln) benutzt.
const KRYPTO_RUNDEN = 600000;
const b64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function schluesselAusPasswort(passwort, salz, runden) {
  const basis = await crypto.subtle.importKey("raw", new TextEncoder().encode(passwort), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: salz, iterations: runden, hash: "SHA-256" },
    basis, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

async function verschluesseln(text, passwort) {
  const salz = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const k = await schluesselAusPasswort(passwort, salz, KRYPTO_RUNDEN);
  const daten = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, k, new TextEncoder().encode(text));
  return { runden: KRYPTO_RUNDEN, salz: b64(salz), iv: b64(iv), daten: b64(daten) };
}

// Wirft einen Fehler, wenn das Passwort falsch ist.
async function entschluesseln(paket, passwort) {
  const k = await schluesselAusPasswort(passwort, unb64(paket.salz), paket.runden);
  const klar = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(paket.iv) }, k, unb64(paket.daten));
  return new TextDecoder().decode(klar);
}

// ---------- Inhalte (Rezepte und Fotos) verschlüsseln ----------
// Alle Rezepte und Fotos im Repo sind mit einem zufälligen Inhalts-Schlüssel verschlüsselt.
// Dieser Schlüssel liegt in INHALT_DATEI zweimal verpackt: einmal mit dem Familienpasswort,
// einmal mit dem GitHub-Token (damit angemeldete Geräte und QR-Codes ohne neues Passwort weiter gehen).
const INHALT_DATEI = "inhalt-schluessel.json";

const aesSchluessel = (roh) => crypto.subtle.importKey("raw", roh, "AES-GCM", false, ["encrypt", "decrypt"]);

async function tokenSchluessel(token) {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`kochbuch-inhalt:${token}`));
  return aesSchluessel(hash);
}

// Ergebnis: 12 Byte IV + verschlüsselte Daten
async function packen(schluessel, bytes) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, schluessel, bytes));
  const aus = new Uint8Array(12 + ct.length);
  aus.set(iv);
  aus.set(ct, 12);
  return aus;
}

async function auspacken(schluessel, bytes) {
  bytes = new Uint8Array(bytes);
  return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes.subarray(0, 12) }, schluessel, bytes.subarray(12)));
}

// Große Datenmengen sicher in Base64 umwandeln
function b64gross(bytes) {
  bytes = new Uint8Array(bytes);
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

// Rezept <-> verschlüsselte Datei
async function rezeptVerpacken(schluessel, rezept) {
  const bytes = new TextEncoder().encode(JSON.stringify(rezept));
  return JSON.stringify({ verschluesselt: 1, daten: b64gross(await packen(schluessel, bytes)) }) + "\n";
}

async function rezeptAuspacken(schluessel, inhalt) {
  if (!inhalt || !inhalt.verschluesselt) return inhalt;   // alte, unverschlüsselte Datei
  if (!schluessel) throw new Error("inhalt");
  return JSON.parse(new TextDecoder().decode(await auspacken(schluessel, unb64(inhalt.daten))));
}
