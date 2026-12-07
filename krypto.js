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
