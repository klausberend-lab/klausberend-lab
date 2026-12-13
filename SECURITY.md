# Schutz des öffentlichen Profils

GitHub Secret Scanning und Push Protection sind für das Profil-Repository aktiviert.
Sie erkennen bestimmte Schlüsseltypen. Ein Push kann die README und den Commit
sofort öffentlich machen. Der Actions-Lauf startet erst danach.

## Vor dem Push

In einem neuen vertrauenswürdigen Klon unter macOS auf Apple Silicon oder Linux
x64 installiert `python3 -I scripts/security.py install` den lokalen Pre-Push-Hook.
Dazu werden Python 3.9 oder neuer und die vollständige Git-Historie benötigt.
Der Installer prüft die Binärdatei von Gitleaks anhand der festgelegten SHA-256-Summe.
Die Prüfung läuft anschließend offline in diesem Repository.
Sie verwendet eine Kopie der geprüften Regeln im Git-Verzeichnis. Nach einer
geprüften Änderung der Regeln oder Bildfreigaben die Installation wiederholen.
Der Webeditor und andere Klone verwenden diesen lokalen Hook nicht.

GitHub-No-Reply-Adressen für Autor und Committer verwenden. Der Hook prüft
auch Zwischenstände und Commit-Nachrichten. Nur freigegebene Dateitypen und
Pfade sind vorgesehen. Bilder und Schriften vor der Freigabe auf persönliche
Angaben und Metadaten prüfen. Neue Prüfsummen in `scripts/assets.sha256`
ergänzen und frühere Einträge für die Historienprüfung erhalten.

## Vor der Veröffentlichung auf Pages

Der Workflow prüft die Historie mit Gitleaks und zusätzlichen Datenschutzregeln.
Die Veröffentlichung von main setzt erfolgreiche Prüfungen voraus. Die
Statistik enthält ausschließlich den UTC-Aktualisierungszeitpunkt, drei
Profilzähler und 365 Paare aus Datum und Beitragszahl. Die Tageszahlen können
anonymisierte private Beiträge enthalten. Die Prüfung kontrolliert die
Dateiliste, unveränderte statische Dateien, das Datenformat und die
Metadatenblöcke der Animationen. Bei einem Fehler bleibt die letzte
erfolgreiche Pages-Version online.

## Bei einem Treffer

Den Fund lokal prüfen. Keine echten Zugangsdaten oder privaten Inhalte in
Issues, Logs oder Testdateien kopieren. Vor dem Push den betroffenen Commit
und alle betroffenen Zwischenstände bereinigen. Bereits veröffentlichte
Zugangsdaten umgehend beim Anbieter sperren oder austauschen. Danach die
Veröffentlichung und gegebenenfalls die Git-Historie bereinigen.

Automatische Prüfungen erkennen weder jede vertrauliche Formulierung noch
alle in Bildern sichtbaren Angaben. Änderungen an Quelltext, Workflow und
Medien vor der Freigabe auch inhaltlich prüfen.
