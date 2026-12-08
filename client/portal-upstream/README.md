# Yog Sakshi — Studio Portal

The team portal for Yog Sakshi Studio. Data lives in the studio's Google Sheet; this site only talks to the
Apps Script web app named in `config.js`. No member data or PINs are stored in these files.

- `config.js` — the Apps Script web app address (ends with `/exec`). The only file you may need to edit.
- Everything else — the app (`index.html`, `app.js`, `app.css`), icons, fonts (SIL Open Font License, see the OFL files) and the offline helper (`sw.js`).

To update the site, upload the new files over the old ones (Add file → Upload files → Commit changes).
