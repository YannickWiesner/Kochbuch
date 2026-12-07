// Sammelt alle Rezepte aus rezepte/*.json in rezepte/index.json (die liest die Website).
const fs = require("fs");
const path = require("path");
const REZEPTE = path.join(__dirname, "..", "rezepte");

function bauen() {
  const alle = fs
    .readdirSync(REZEPTE)
    .filter((d) => d.endsWith(".json") && d !== "index.json")
    .map((d) => {
      try {
        return { id: d.replace(/\.json$/, ""), ...JSON.parse(fs.readFileSync(path.join(REZEPTE, d), "utf8")) };
      } catch (e) {
        console.warn(`Übersprungen (kein gültiges JSON): ${d}`);
        return null;
      }
    })
    .filter(Boolean)
    .sort((a, b) => (a.kategorie || "").localeCompare(b.kategorie || "", "de") || a.titel.localeCompare(b.titel, "de"));
  fs.writeFileSync(path.join(REZEPTE, "index.json"), JSON.stringify(alle, null, 2) + "\n");
  console.log(`${alle.length} Rezepte im Verzeichnis.`);
  return alle;
}

if (require.main === module) bauen();
module.exports = { bauen };
