# Visual QA report — CityLine Bus Pass Renewal (passenger surfaces)

App: http://localhost:5173 (Vite + React, backend at :8080 untouched). Nothing installed or edited.
Viewports: desktop 1440x900, mobile 390x844 (layout viewport verified: innerWidth 390).
Driver: local headless Chrome over CDP (the remote browser tool cannot resolve `localhost`).

## A. Page → screenshot → verdict

| # | Page | Screenshot | Viewport | Verdict |
|---|------|-----------|----------|---------|
| 1 | /login | 01-login-desktop.png | desktop | PASS |
| 1a | /login — empty submit | 02-login-validation-empty-desktop.png | desktop | DEFECT (D3) |
| 1b | /login — wrong password | 03-login-wrong-password-desktop.png | desktop | DEFECT (D4) |
| 1c | /login | 29-login-mobile.png | mobile | PASS |
| 2 | / | 04-home-desktop.png | desktop | PASS (D14 minor) |
| 2a | / | 21-home-mobile.png | mobile | DEFECT (D2) |
| 3 | /passes | 05-passes-desktop.png | desktop | PASS (D15 minor) |
| 3a | /passes | 22-passes-mobile.png | mobile | PASS |
| 4 | /passes/1 | 06-pass-detail-desktop.png | desktop | PASS |
| 5 | /renew step 1 (Term) | 07-renew-step1-desktop.png, 08-renew-step1-selected-desktop.png, 09-renew-step1-bottom-desktop.png | desktop | DEFECT (D6, D7) |
| 5a | /renew step 1 | 25-renew-step1-mobile.png, 26-renew-step1-validity-mobile.png | mobile | DEFECT (D1) |
| 5b | /renew step 2 (Details) | 10-renew-step2-details-desktop.png, 11-renew-step2-top-desktop.png, 12-renew-step2-filled-desktop.png | desktop | DEFECT (D5, D8) |
| 5c | /renew step 2 | 27-renew-step2-mobile.png | mobile | DEFECT (D5) |
| 5d | /renew step 3 (Review) | 13-renew-step3-review-desktop.png, 14-renew-step3-reshot-desktop.png | desktop | DEFECT (D5, D11) |
| 5e | /renew step 3 | 28-renew-step3-mobile.png | mobile | DEFECT (D5) |
| 5f | /renew confirmation | 15-renew-after-submit-desktop.png | desktop | PASS |
| 6 | /applications | 16-applications-desktop.png | desktop | PASS |
| 6a | /applications | 23-applications-mobile.png | mobile | DEFECT (D9) |
| 7 | /applications/20 | 17-application-detail-desktop.png, 18-application-detail-bottom-desktop.png | desktop | DEFECT (D10) |
| 8 | /profile | 19-profile-desktop.png | desktop | PASS |
| 8a | /profile | 24-profile-mobile.png | mobile | PASS |
| 9 | /this-page-does-not-exist | 20-404-desktop.png | desktop | DEFECT (D12) |

## B. Defects

1. **BLOCKER — /renew (step 1, Term), mobile 390.** Hard horizontal overflow of 63 px (`document.documentElement.scrollWidth` = 453 vs innerWidth 390; a horizontal scrollbar is drawn at the bottom). The whole left column measures 433 px inside a 335 px main. Consequences: pass-type cards are cut on the right ("…Concession applied au[to]", "…recognised institutio[n]"), the term cards clip the "3 months" and "12 months" options (their ₹554 / ₹1,949 prices are off-screen), and the primary CTA `Continue` is half outside the viewport. Selector: `main > div.space-y-6 > section.rounded-lg.border.border-line.bg-paper-2` ("Pass type") and the `Validity` card; the Fare summary panel is also clipped (right-aligned ₹ amounts fall off-screen).
2. **MAJOR — / (Overview), mobile 390.** Overflow 25 px (scrollWidth 415). The season-pass ticket `article.relative.overflow-hidden.rounded-lg` inside `div.space-y-6` is 395 px wide in a 335 px column, so the right half is clipped: the `STUDENT` badge is cut and the "SCAN AT THE DOOR"/QR panel never renders in view; page scrolls sideways against the fixed bottom nav.
3. **MAJOR — /login, empty submit.** No inline validation: the form posts and the API answers `400`, then a single generic banner appears: "Something went wrong. Please try again in a moment." (rendered directly above the `Sign in` button). Both fields are `required` in the DOM yet the browser bubble never shows — the submit handler bypasses it (no `noValidate` guard, custom handler fires anyway). Copy misattributes a client-side validation failure to the server.
4. **MAJOR — /login, wrong password.** Same generic banner; the `401` is swallowed and the user gets no "email or password is incorrect" message, so a typo looks like an outage.
5. **MAJOR — /renew, step transition (desktop + mobile).** The wizard does not reset scroll on step change: after `Continue` the document keeps its offset (desktop scrollY≈108; mobile lands mid-form), so the step content starts underneath the 69 px translucent sticky `header.sticky.top-0` — on mobile steps 2 and 3 the top of the form ("Document you will present" / first review rows) is hidden behind the header, and on desktop the h1 "Renew your pass" ghosts through it.
6. **MAJOR — /renew step 1 desktop, route picker.** The 8-route list is a nested scroll pane about 3.5 rows tall, and it cuts a row in half at the bottom edge (`R-204 Camp – Viman Nagar` sliced mid-line at ~y=353) with no fade or "more" affordance. Selecting R-212 does not scroll the list to the selection, so the chosen route is invisible in the list — only the Fare summary confirms it.
7. **MINOR — /renew step 1.** Before a route is chosen every term card shows an em-dash as its price ("1 month —", "3 months —", "6 months —", "12 months —") — an obviously unfinished-looking state.
8. **MINOR — /renew step 2.** The `Applicant` input is filled with the rider's name and is editable, but it is styled exactly like a disabled field (muted `bg-paper-2`, gray text) while the sibling "Mobile number" field is white — misleading affordance, no "read-only" hint.
9. **MINOR — /applications mobile.** Row meta truncates the identifiers that matter: `RN-2026-MBN9R…` (application number cut) and `Student Concession · 1 mo…`. The filter tab row overflows its container horizontally, so the `Issued` and `Closed` tabs (counts 5 and 1) sit off-screen with no scroll affordance.
10. **MINOR — /applications/20.** The destructive action "Withdraw this application" is plain low-emphasis gray text floating at the right edge under the `Details` card (x≈934, y≈617) — no button, no danger colour, no confirmation affordance; it reads like leftover/unstyled text.
11. **MINOR — sticky header, all authenticated pages.** `header.sticky.top-0 ... bg-paper/85 backdrop-blur-md`: scrolled serif headings remain clearly visible as ghosted shapes behind the bar (very obvious on /renew step 2 and on mobile /renew).
12. **MINOR — 404 page.** Breadcrumb reads `PASS OFFICE › CityLine` — the app name is used where the page name belongs; it should read something like "Not found".
13. **MINOR — all pages.** `GET /favicon.ico` → 404 logged as a console error on every page load (no icon declared in `index.html`).
14. **MINOR — / home "Recent activity".** Amounts are right-aligned but the status pill flows immediately after each amount, so the pill column is ragged (IN VERIFICATION at x≈800, DECLINED x≈840, ISSUED x≈850) instead of sharing a grid column.
15. **MINOR — pass card links ("Open pass ↗" on /passes, "View digital pass ↗" on /).** The trailing arrow renders as a tiny ambiguous glyph (symbol/emoji fallback) rather than the crisp inline arrow icon used in the buttons; at 12 px it reads as a stray box.

### What is good (no defect)
- Design language is consistently editorial paper/ink/forest-green/brass: no blue/purple gradients, no glassmorphism beyond the header blur, no "everything fades in" motion, no visible jank or layout shift observed.
- No `lorem`, `undefined`, `NaN`, `null`, `[object Object]` or `Invalid Date` strings on any audited page; dates are formatted ("28 October 2026", "28 Oct – 27 Nov", "15 hours ago") — no raw ISO strings.
- No broken `<img>`; icons are inline SVG (no icon-font dependency).
- Canvas-resolved contrast scan found no text pair below 2.6:1 on any audited page (the faintest are the intentional `text-paper/40-45` labels on the dark forest pass card, which stay above 3:1).
- Bottom nav on mobile does not trap content: `nav.fixed.inset-x-0.bottom-0` is 59 px tall and `main` reserves `padding-bottom: 112px`; every primary action remained reachable by scrolling (except the clipped Continue in D1).
- No failed network requests during normal authenticated navigation (only the intentional 400/401 from the two login-validation probes, and the favicon 404).

## C. Console errors / failed requests
| Where | Type | Exact message / URL |
|---|---|---|
| every page load | console error + HTTP 404 | `Failed to load resource: the server responded with a status of 404 (Not Found)` → `http://localhost:5173/favicon.ico` |
| /login empty submit | HTTP 400 (probe) | `POST http://localhost:5173/api/auth/login` → 400 Bad Request (UI shows the generic banner, see D3) |
| /login wrong password | HTTP 401 (probe) | `POST http://localhost:5173/api/auth/login` → 401 Unauthorized (silently converted to the same generic banner, D4) |
| — | — | No React warnings/errors, no unhandled exceptions, no failed XHR on /, /passes, /passes/1, /renew, /applications, /applications/20, /profile, 404 |

## D. Interactions exercised
- /login: submit empty form (→ D3), submit `rider@cityline.app` + `WrongPass!9` (→ D4), full page reload (state cleanly reset), then sign in with `rider@cityline.app` / `Rider@2026` → redirected to `/`.
- /renew (desktop, full path): selected pass type **Student Concession**, route **R-212 Shivajinagar – Baner**, term **1 month** (also read the 3/6/12-month quotes ₹554 / ₹1,042 / ₹1,949), continued to **Details**, chose document **College ID card (current academic year)**, continued to **Review**, reviewed the quotation (₹360 − ₹180 concession + ₹20 + ₹10 GST = ₹210) and submitted → confirmation screen "Application received." with application **RN-2026-MBN9R3** and the 4-step tracker (submitted → document verification → payment unlocks after approval → pass issued).
- /renew (mobile): same selections, stepped through step 1 → 2 → 3 (screenshots 25–28).
- **No payment screen and no "Pay" click was performed.** In this flow a concession application is routed to the verification desk and the tracker explicitly states "Payment — unlocks after approval", so no charge-capable screen was ever presented; nothing was paid or cancelled.
- /passes, /passes/1, /applications, /applications/20, /profile, 404: loaded and inspected; profile left untouched (no save/sign-out submitted — sign-out only via localStorage clear at the very end to reach the signed-out /login).
- Smoke cleanup: session storage/cookies cleared at the end; only browser-local state touched.
