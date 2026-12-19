# Big Bang Chess Revival

A community-built tribute to the spirit of classic Macintosh chess games, with a focus on a playable chess experience and a separate historical-preservation area.

## Project goals
- Build a polished, browser-playable chess game with a warm retro-Mac personality.
- Give the Sun and Moon sides distinct visual identities.
- Keep the game easy to run: plain HTML, CSS, and JavaScript.
- Document the original game's history and preservation research separately from the new implementation.
- Use original code and newly created artwork/audio. Do not redistribute original commercial game files or assets without permission.

## Try it locally
Open `index.html` in a modern browser. The chess rules library is loaded from jsDelivr, so an internet connection is needed for legal move validation.

## GitHub Pages
The included workflow publishes the site to GitHub Pages when changes are pushed to `main`.

1. Open **Settings → Pages**.
2. Under **Build and deployment → Source**, choose **GitHub Actions**.
3. Push a commit to `main`; the workflow will publish the site.
4. The Pages URL will appear in **Settings → Pages** after the first successful deployment.

## Project map
- `index.html` — game interface
- `src/styles.css` — visual design
- `src/app.js` — board, interaction, and game controls
- `docs/` — research and preservation notes
- `archive/` — notes about lawful preservation of original materials

## Status
Early prototype: playable chess board, legal move handling, move history, reset, and side-to-move display. More personality, animation, sound, and accessibility work will follow.
