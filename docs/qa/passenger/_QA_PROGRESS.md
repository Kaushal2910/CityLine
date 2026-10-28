# QA progress — passenger surfaces (CityLine Bus Pass Renewal)

## Scope
9 pages: /login, /, /passes, /passes/:id, /renew (all steps), /applications, /applications/:id, /profile, 404.
Viewports: desktop 1440x900 (all pages) + mobile 390x844 (/login, /, /passes, /renew steps, /applications, /profile).

## Environment
- Local dev server http://localhost:5173 (Vite+React). Remote browser tools CANNOT reach localhost (chrome-error), so driving local
  `google-chrome --headless=new --remote-debugging-port=9222` via a pure-python CDP client (/tmp/qa/cdp.py, /tmp/qa/run.py, /tmp/qa/js/audit.js, /tmp/qa/js/contrast.js).
- Login: rider@cityline.app / Rider@2026 → success, redirects to /.
- Note: `Emulation.setDeviceMetricsOverride(width=390, mobile=true)` yields innerWidth 413 — re-apply metrics AFTER navigation and verify innerWidth before trusting mobile shots.

## Done (desktop 1440x900)
1. /login — 01-login-desktop.png; empty submit 02-login-validation-empty-desktop.png; wrong password 03-login-wrong-password-desktop.png; reload clean.
2. / — 04-home-desktop.png
3. /passes — 05-passes-desktop.png
4. /passes/1 — 06-pass-detail-desktop.png
5. /renew step1 — 07-renew-step1-desktop.png, 08-renew-step1-selected-desktop.png, 09-renew-step1-bottom-desktop.png
   step2 — 10-renew-step2-details-desktop.png, 11-renew-step2-top-desktop.png, 12-renew-step2-filled-desktop.png
   step3 review — 13-renew-step3-review-desktop.png, 14-renew-step3-reshot-desktop.png
   submitted (mock) — 15-renew-after-submit-desktop.png (RN-2026-MBN9R3, goes to verification; payment unlocks after approval)
6. /applications — 16-applications-desktop.png
7. /applications/20 — 17-application-detail-desktop.png, 18-application-detail-bottom-desktop.png
8. /profile — 19-profile-desktop.png
9. /this-page-does-not-exist — 20-404-desktop.png

## Findings so far
- D1 MAJOR /login: empty submit → POST /api/auth/login 400, generic banner "Something went wrong. Please try again in a moment." instead of inline field validation.
- D2 MAJOR /login: wrong password → same generic banner (no "invalid credentials").
- D3 MINOR all pages: /favicon.ico 404 (console error).
- D4 MAJOR /renew step1: route list is a nested scroll box (~3.5 rows visible, 8 routes) that clips a row mid-height; selected route (R-212) not scrolled into view, so no confirmation in list.
- D5 MAJOR /renew step2→3: wizard does not reset scroll on step change (lands mid-page; h1 hides behind translucent sticky header).
- D6 MINOR /renew step2: "Applicant" input styled like disabled field but is editable.
- D7 MINOR /renew step1: term cards show "—" (empty price placeholder) until a route is chosen.
- D8 MINOR /applications/20: "Withdraw this application" destructive action rendered as bare gray text floating right, no danger styling.
- D9 MINOR 404: breadcrumb reads "PASS OFFICE › CityLine" instead of something like "Not found".
- D10 MINOR header: translucent sticky header (bg-paper/85 + blur 12px) lets large scrolled headings ghost through.
- Home "Recent activity": amounts right-aligned but status badges sit immediately after the amount → badge column not on a shared grid (ragged).
- No horizontal overflow, no lorem/undefined/NaN, no raw ISO date strings found on desktop pages (dates formatted "28 October 2026", "28 Oct", "15 hours ago").
- Contrast scanner (canvas-resolved colors) reports no pairs under 2.6:1 on audited pages.

## Remaining
- Mobile 390x844: /, /passes, /renew (each reached step), /applications, /profile, /login; check bottom nav overlay/padding (nav h=59, main pb=112px on /).
- Optionally reach a real "Pay"/payment screen (needs a General Season Pass → no verification).
- Write final report md into delivery dir.
