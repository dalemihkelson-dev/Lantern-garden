# itch.io release checklist — planning only

Target: December 29, 2026; RC December 28. No early release. Owner final readiness approval required.

## Build
- Use the exact approved release commit, not an arbitrary development snapshot.
- Package index.html, sw.js, manifest.webmanifest, favicon.svg, all runtime artwork and app icons listed in service worker precache. Put index.html at ZIP root. Exclude source studies, test harnesses, screenshots, Git metadata and private data.
- Confirm every runtime URL resolves on a nested hosting path, and verify the upload in the platform's actual browser embed, including mobile rotation, audio gesture, input, storage and fullscreen behavior. Do not promise install/offline functionality inside an embed until tested.
- Test the same archive before publication and record commit, checksum, asset list and results.

## Store page
- Original cover, gameplay screenshots (no private names/dates), short description and controls, accessibility notes, supported browsers, honest privacy description, credits/licensing.
- Owner chooses price and visibility. No fee, public listing or submission without authorization. Do not collect children's personal information or add analytics/tracking.
- Keep a tested rollback archive and release notes.

## Acceptance
- Independent exact-head browser, offline upgrade, audio, performance, accessibility and physical-device checks; child-friendly playtest with consent and no private data collection.
- Owner approves art, audible music and final release. No early publication even if finished early. If critical blockers remain, report them.
- Review itch.io feedback and demand after launch; Steam only after demonstrated success and separate owner approval of any fees. No new game projects before Lantern completion.
