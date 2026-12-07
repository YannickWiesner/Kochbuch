# 🍲 Familien-Kochbuch – Anleitung

Das Kochbuch ist eine Website, die man auf dem Handy wie ein Buch durchblättert (wischen oder Pfeile).
Über **＋ Rezept** kann jedes Familienmitglied mit dem Familienpasswort ein Rezept mit Foto, Zutaten und
Zubereitung eintragen. Das Rezept wird **direkt im GitHub-Repo gespeichert** (als Datei in `rezepte/`,
das Foto in `rezepte/bilder/`). GitHub baut die Website danach automatisch neu – nach ca. 1–2 Minuten sehen
**alle** das neue Rezept.

## Was ist was?

| Datei | Wofür |
|---|---|
| `index.html`, `style.css`, `app.js` | Die Website (Buch, Inhaltsverzeichnis, Suche, Formular) |
| `config.js` | Deine Einstellungen: Repo-Name und verschlüsselter Schlüssel |
| `wischen.js` | „Was essen wir?" – Gerichte wischen |
| `krypto.js` | AES-Verschlüsselung für das Familienpasswort |
| `schluessel.html` | Werkzeug, um den GitHub-Schlüssel mit dem Familienpasswort zu verschlüsseln |
| `rezepte/*.json` | Die Rezepte (eine Datei pro Rezept) |
| `scripts/verzeichnis-bauen.js` | Sammelt alle Rezepte für die Website |
| `.github/workflows/website.yml` | Baut und veröffentlicht die Website automatisch |

---

## Einrichten (einmalig, ca. 15 Minuten)

### 1. Repo anlegen und Dateien hochladen
1. Bei [github.com](https://github.com) anmelden → oben rechts **＋** → **New repository**.
2. Name: `kochbuch` · **Public** auswählen (GitHub Pages ist für private Repos nur mit Bezahl-Abo möglich) → **Create repository**.
3. Auf **uploading an existing file** klicken und **alle Dateien und Ordner** aus diesem Kochbuch-Ordner hineinziehen.
   ⚠️ Der versteckte Ordner `.github` muss mit! Falls er beim Hochladen fehlt: im Repo **Add file → Create new file**,
   als Namen `.github/workflows/website.yml` eintippen und den Inhalt der Datei hineinkopieren.
4. **Commit changes** klicken.

### 2. GitHub Pages einschalten
1. Im Repo: **Settings → Pages**.
2. Bei **Source** „**GitHub Actions**" auswählen.
3. Oben auf **Actions** gehen → „Website veröffentlichen" → **Run workflow**.
4. Nach ca. 1 Minute ist das Kochbuch online unter: `https://yannickwiesner.github.io/Kochbuch/`

### 3. GitHub-Schlüssel (Token) erstellen
Damit die Website Rezepte speichern darf, braucht sie einen Schlüssel, der **nur** dieses eine Repo bearbeiten darf.
1. [github.com/settings/personal-access-tokens/new](https://github.com/settings/personal-access-tokens/new) öffnen.
2. Name: `kochbuch` · **Expiration**: z. B. 1 Jahr.
3. **Repository access**: „**Only select repositories**" → `kochbuch` auswählen.
4. **Permissions → Repository permissions → Contents**: „**Read and write**". Sonst nichts!
5. **Generate token** → den Schlüssel (beginnt mit `github_pat_…`) kopieren.

### 4. Familienpasswort einrichten
1. `https://yannickwiesner.github.io/Kochbuch/schluessel.html` öffnen.
2. Token einfügen, Familienpasswort zweimal eingeben → **Verschlüsseln und im Kochbuch speichern**.
3. Fertig – nach 1–2 Minuten funktioniert **＋ Rezept** und **Was essen wir?**.

### 5. Familie einladen
**Am einfachsten per QR-Code:** `https://yannickwiesner.github.io/Kochbuch/qr.html` öffnen, Familienpasswort eingeben → QR-Code speichern oder drucken. Wer ihn scannt, ist sofort angemeldet. (Achtung: Wer den QR-Code hat, kann Rezepte ändern.)

Oder so:
Einfach den Link `https://yannickwiesner.github.io/Kochbuch/` und das Familienpasswort weitergeben.
Tipp für das Handy: im Browser **Teilen → Zum Home-Bildschirm** – dann sieht das Kochbuch aus wie eine App.
Die Familie braucht **kein** GitHub-Konto.

---

## 🍽️ „Was essen wir?" – Gerichte wischen
Auf dem Umschlag und im Inhaltsverzeichnis gibt es den Knopf **🍽️ Was essen wir?**.
1. Jeder wählt, wer er ist: **Mama & Pa**, **Yannick** oder **Jana** (beim ersten Mal mit Familienpasswort).
2. Dann Gerichte mit Bild und Name wischen: **rechts / ♥ = mag ich**, **links / ✕ = lieber nicht**.
3. Unter **Ergebnis** stehen die Gerichte, die **alle drei** mögen, und wer schon fertig ist.

Die Stimmen liegen nur kurz in der Datei `abstimmung.json` im Repo, damit alle Handys dasselbe sehen.
Nach 48 Stunden verfällt eine Runde automatisch, oder man tippt auf **Neue Runde starten**.
Namen und Dauer kann man in `config.js` ändern (`personen`, `rundeStunden`).

## Sicherheit – bitte lesen
- Das Passwort steht **nirgends** im Code. Im Repo liegt nur der verschlüsselte Schlüssel (AES-256, 600.000 Runden PBKDF2).
- Weil das Repo öffentlich ist, könnte jemand versuchen, das Passwort durch Ausprobieren zu erraten.
  **Je länger das Passwort, desto sicherer.** Ein kurzes Wort (6 Zeichen) ist knackbar, wenn sich jemand richtig Mühe gibt.
  Besser: ein kurzer Satz, z. B. `Omas Kuchen schmeckt immer am besten!`
- Selbst im schlimmsten Fall kann der Schlüssel **nur** Dateien in diesem einen Repo ändern – kein Zugriff auf dein Konto.
  Alles lässt sich über die Versionsgeschichte von GitHub wiederherstellen.
- Wenn das Passwort weitergegeben wurde oder der Schlüssel abläuft: neuen Token erstellen (Schritt 3), alten unter
  [github.com/settings/personal-access-tokens](https://github.com/settings/personal-access-tokens) löschen, Schritt 4 wiederholen.
- Rezepte und Fotos sind öffentlich sichtbar (jeder mit dem Link kann sie sehen).

## Rezept ändern oder löschen
Ganz unten auf jeder Rezeptseite gibt es **✏️ Bearbeiten** (Text ändern, Foto hinzufügen oder austauschen)
und **🗑️ Löschen**. Beides braucht das Familienpasswort. Nach 1–2 Minuten sehen es alle.
Gelöschtes lässt sich über die Versionsgeschichte im GitHub-Repo wiederherstellen.
