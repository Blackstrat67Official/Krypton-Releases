# Krypton · versioni e sito

Questo repo pubblico contiene le **versioni di Krypton** (installer e aggiornamenti automatici, nelle [Releases](https://github.com/Blackstrat67Official/Krypton-Releases/releases)) e il **sito** su GitHub Pages: https://blackstrat67official.github.io/Krypton-Releases/

Il codice dell'app è in un repo privato: le release vengono create da lì (workflow «Pubblica versione»).

## Changelog

Ogni versione ha un file in `changelogs/<versione>.md`, per esempio `changelogs/0.2.0.md`:

```md
---
version: 0.2.0
date: 2027-01-15
title: Un titolo breve per la versione
---

Una frase che riassume la versione.

### Novità

- **Qualcosa di nuovo**: cosa fa.

### Correzioni

- Cosa è stato sistemato.
```

Il testo (senza l'intestazione tra `---`) diventa anche la descrizione della release su GitHub. Le versioni non ancora pubblicate compaiono sul sito come «In arrivo».

## Sito

- `site/`: pagine (`index.html`, `changelog.html`), stile, immagini e video.
- `scripts/build-site.mjs`: costruisce il sito in `_site/` leggendo i changelog e l'ultima release (per i pulsanti di download).
- Prova in locale: `npm install` e poi `npm run serve`.
- Si pubblica da solo (workflow «Sito») a ogni modifica di sito o changelog e a ogni nuova release.
