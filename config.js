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
  schluessel: {"runden":600000,"salz":"A1IITkD2B5svHWkktBuBTA==","iv":"sKRp6VMbQ3PFApTI","daten":"IWmMLe9v9oT9bhZPR5S2GMrFit07b6V1bgqmHYJRSVRj8DgU4jlaflRkbj4VKMO+byGZmi4EnSDGdKXZ4OimhINmOtB6H2sE+b0cWWnafXMdW8HgoNv04TBU4hNTIQBTFr9KBxZYNbHsXPzL4g=="},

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
