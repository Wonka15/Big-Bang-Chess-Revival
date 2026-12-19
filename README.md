# Big Bang Chess Revival

A community-built tribute to the spirit of classic Macintosh chess games, with a focus on a playable chess experience and a separate historical-preservation area.

## Project goals
- Build a polished, browser-playable chess game with a warm retro-Mac personality.
- Give the Sun and Moon sides distinct visual identities.
- Keep the game easy to run: plain HTML, CSS, and JavaScript.
- Document the original game's history and preservation research separately from the new implementation.
- Use original code and newly created artwork/audio. Do not redistribute original commercial game files or assets without permission.

## Historical background: Big Bang Chess

The original **Big Bang Chess** was released by Freeverse as a standalone Mac game in 2004. Contemporary Mac gaming coverage described the initial release as free to download. Historical chess-software references also list an early **version 1.21** separately from the later commercial product.

The game’s history appears to have developed in stages:

- **May 2004:** Contemporary coverage announced Big Bang Chess as a free Mac download.
- **Later in 2004:** Freeverse released the expanded **Big Bang Board Games** collection as a commercial product. Historical listings put its price at approximately **$24.95**.
- **Later versions:** Big Bang Chess was also offered as part of the commercial Big Bang Board Games product, with expanded features compared with the original standalone release.
- **Current availability:** The original product is no longer readily sold through its former commercial channels. That does not, by itself, mean the software has entered the public domain.

### Was the original game freeware?

The available historical evidence supports describing the early standalone Big Bang Chess release (including references to version 1.21) as **freeware at the time it was offered**. This is distinct from the later Big Bang Board Games collection, which was sold commercially.

However, **freeware does not automatically mean open source, public domain, or freely redistributable**. We have not yet located and verified the original 1.x license/read-me text or an explicit permission from the rights holder allowing mirrors, redistribution, modification, or inclusion of the original application in this repository.

A copyright notice or restrictive license found in the later Big Bang Board Games manual is relevant to that later product, but should not automatically be treated as proof of the exact terms that applied to the original standalone 1.x release. The original release's own documentation still needs to be located and examined.

### Preservation status and handling policy

Until the original 1.x terms are verified:

1. Record the historical release information and identify the exact version being discussed.
2. If an authentic installer is located, preserve its provenance and record its filename, file size, and cryptographic checksum (such as SHA-256).
3. Inspect the original installer’s bundled Read Me, license, and credits before making any redistribution decision.
4. Do not upload or redistribute the original application, installer, artwork, music, or other proprietary assets in this repository without clear permission.
5. Keep preservation research separate from the new implementation.
6. Treat “abandonware” as an informal availability description, not a legal license or permission to redistribute.

**Working conclusion:** Big Bang Chess had a genuine freeware release, but the right to redistribute that release has not been established. This project documents the distinction and aims to recreate the experience using independently written code and newly created assets.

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
