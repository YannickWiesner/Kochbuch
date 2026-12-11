// ======================================================================
//  Einstellungen für das Familien-Kochbuch
// ======================================================================
const KOCHBUCH = {
  // GitHub-Name und Repo-Name, z. B. "yannick/kochbuch"
  repo: "YannickWiesner/Kochbuch",
  branch: "main",

  // Der verschlüsselte GitHub-Schlüssel. Erzeugen mit schluessel.html
  // und das Ergebnis hier einfügen (ersetzt null).
  // Das Familienpasswort selbst steht NIRGENDS im Code.
  schluessel: {"runden":600000,"salz":"OjXT5KfWRB/pn9Jo1MeGyg==","iv":"sc1PUWfLBpKvNm3R","daten":"tCjNywlnW9SlVce2kqnJfqcLWEg0TLBjWv74clLMLuFzbnUngNlG2lma8nPbX6aKNZ12XJNydD/p2Wou+HT4l3eghAp9GENnyngHD9ATxVdPVitd1m3w/3MiAearGA6ipAiLU9XqfIXYCoc6rg=="},

  // Wer beim "Was essen wir?"-Wischen mitmacht
  personen: ["Mama & Pa", "Yannick", "Jana"],

  // Feste Super-Like-Abzeichen: Kürzel und Farbe pro Person
  abzeichen: {
    "Mama & Pa": { kuerzel: "M&P", farbe: "#c0392b" },
    "Yannick":   { kuerzel: "Y",   farbe: "#2f6fd6" },
    "Jana":      { kuerzel: "J",   farbe: "#8e44ad" },
  },

  // Nach wie vielen Stunden die Wisch-Runde automatisch verfällt
  rundeStunden: 48,
};
