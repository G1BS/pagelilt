# PageLilt

A static read-aloud library. No build, accounts, keys or backend.

## Publish on GitHub Pages

1. Create a GitHub repository. Upload index.html, styles.css, app.js, manifest.webmanifest, sw.js, all three icon PNG files and the complete vendor folder at the repository root. Commit to main.
2. In Settings → Pages, select Deploy from a branch, main and / (root). Save.
3. Open the published URL shown there after deployment. Keep personal documents out of the repository.

For local testing run `python -m http.server 8000` here and visit http://localhost:8000. Use HTTP for PDF modules.

## Reading

Click a sentence to listen from there. The player shows sentence position. Stop keeps your place. Changing voice, volume or speed restarts the sentence during playback. If paused, press Play after changing these settings. Aa controls appearance and speech.

Highlighting follows individual utterances and their end events at sentence precision. Browser voices, pause support, volume, language quality, long utterances and background playback vary. Some system voices may process speech online. Choose an installed offline voice for private material.

Only the latest eight documents and preferences are saved in this browser's localStorage. Large documents can exceed quota. Clear site data to erase history and preferences.

URL import needs publicly readable HTML and browser permission (CORS). Dynamic pages and restricted sites may fail. Paste accessible text instead. Plain text uses one paragraph per line and supports # headings. PDF extraction follows page order but columns, spacing and headings may be imperfect. Scans need separate OCR. DOCX imports text and headings without images. Use trusted files.

Bundled browser libraries are PDF.js 4.10.38 (Apache 2.0) and Mammoth 1.10.0 (BSD-2-Clause).
URL imports use bundled Mozilla Readability 0.6.0 (Apache 2.0) and prefer dedicated article containers. Re-import old URLs to clean previously saved text. Drag the player slider to move between sentences.

## Install on a phone

Open the published HTTPS site. On Android, tap Install or use Chrome's Add to Home screen menu. On iOS, open Safari, tap Share and choose Add to Home Screen. Launch the app once while online to finish caching. Installed apps can have separate local storage, so import documents in the installed app.

The app caches only its own interface and libraries. Saved articles and document imports work offline. URL imports and remote voices need connectivity. Mobile operating systems can suspend speech when the screen locks. Keep the reader open for continuous playback.

When updating cached files, increment the cache version in sw.js and keep the script and stylesheet URLs in sync with index.html. Close all open app windows to activate a downloaded update.

## If a link fails

A page can open in a browser tab while denying cross-origin requests from PageLilt. Choose Open original and copy the visible article, then return and choose Paste text. On desktop you can also press Ctrl+S (Command+S on Mac), select HTML only, then choose Import saved HTML. Use pages you have permission to read. PageLilt extracts text locally without running scripts. Dynamic pages may save without their text.
