# BloodFlow — Complete Summary & Asset Usage Map

**Last Updated:** December 23, 2026  
**Branch:** `srimaan`

---

## 1. What We Built (BloodFlow 6-Stage Scroll Story)

Integrated the full **6-stage scroll-controlled 3D storytelling animation** (`ivOnly={false}`) from `frontend/BloodFlow-Web/` directly into the main React + Vite + Tailwind v4 homepage (`/`), replacing the hero `<HeroVideo />` presentation while keeping all existing navigation, CTAs, auth, member/hospital portals, and backend untouched.

### Files Created
| File | Purpose |
| --- | --- |
| `frontend/src/features/public/components/BloodFlowStory/index.jsx` | Shared `trackRef`, stage synchronization, stage jump handler, and `Skip story ↓` link (`#nearby-requests`) |
| `frontend/src/features/public/components/BloodFlowStory/BloodFlow3D.jsx` | Scroll-driven sprite-sheet interpolator (Three.js WebGL2 on desktop `> 760px`, Canvas 2D on mobile/fallback, static poster on reduced-motion / Save-Data, `IntersectionObserver` + `visibilitychange` pausing, StrictMode-safe cleanup, canvas recreation on WebGL error) |
| `frontend/src/features/public/components/BloodFlowStory/gpu.js` | Dynamically imported Three.js `WebGLRenderer` + `ShaderMaterial` cross-fader |
| `frontend/src/features/public/components/BloodFlowStory/StoryContent.jsx` | 6 storytelling stages with Framer Motion transitions, single homepage `<h1>`, stage progress indicator, keyboard-safe unmounting, and normal-flow reduced-motion view |
| `frontend/src/features/public/components/BloodFlowStory/story.css` | Strictly scoped `.bf-story-*` sticky & responsive styles (respects `80px` sticky navbar) |
| `frontend/public/bloodflow/*.webp` | 55 pre-rendered WebP sprite sheets (`0.webp`–`52.webp`, `iv.webp`, `poster.webp`, `2.98 MB` total) |

### Files Modified
| File | Change |
| --- | --- |
| `frontend/package.json` & `package-lock.json` | Installed `three@0.180.0` (`0` vulnerabilities) |
| `frontend/src/features/public/components/HeroSection.jsx` | Replaced `<HeroVideo />` with `<BloodFlowStory />` (old video component & assets preserved for rollback) |
| `frontend/src/index.css` | Changed `body { overflow-x: hidden; }` → `overflow-x: clip;` for reliable `position: sticky` |
| `frontend/public/_headers` | Added `/bloodflow/*.webp` MIME type (`image/webp`) and `Cache-Control: public, max-age=86400, must-revalidate` |

### Six Synchronized Scroll Stages (`0–469` samples)
| Stage | Samples | Heading | CTA / Action |
| --- | --- | --- | --- |
| **01** — Blood Flow | `0–47` | `A drop you give.` / `A life you touch.` (`<h1>`) | **I need blood** (`/donors`), **I want to donate** (`/requests`), trust line |
| **02** — Hospital Connection | `48–99` | `Connected hospitals.` / `Coordinated care.` | — |
| **03** — Donor Network | `100–189` | `Help within 5 km.` | — |
| **04** — Blood Donation | `190–289` | `Many donors.` / `One purpose.` | — |
| **05** — Recipient Connection | `290–359` | `From donor` / `to recipient.` | — |
| **06** — Impact | `360–469` | `Every drop makes` / `a difference.` | **I want to donate** (`/requests`) |

### Verified Production Build (`npm run build`)
- Built cleanly in **`1.98s`**, **`0` errors**, **`0` warnings** (`508` modules transformed)
- Main JS bundle (no Three.js): **`457.03 kB`** (`142.51 kB` gzip)
- Lazy Three.js chunk (`gpu-*.js`): **`467.39 kB`** (`117.20 kB` gzip)
- CSS bundle: **`41.32 kB`** (`7.85 kB` gzip)
- `dist/bloodflow/*.webp`: **55 files / `2.98 MB`**
- `dist/_headers`: present

---

## 2. Where Every Provided Image & Asset Is Used

### A. 3D Scroll Storytelling Assets (`frontend/public/bloodflow/`)
| Asset(s) | Total Size | Where Used | Notes |
| --- | --- | --- | --- |
| `poster.webp` | Included in `2.98 MB` | `BloodFlow3D.jsx` (CSS background poster) | Shown while loading, on `prefers-reduced-motion`, Save-Data, or render failure |
| `0.webp` – `52.webp` (53 sprite sheets, 9 frames each) | Included in `2.98 MB` | `BloodFlow3D.jsx` + `gpu.js` (via `HeroSection.jsx` on `/`) | Streamed progressively (`±1` adjacent sheet, max `3` concurrent fetches) across samples `0–469` |
| `iv.webp` | Included in `2.98 MB` | `BloodFlow3D.jsx` (`ivOnly={true}` poster) | Preserved in `public/bloodflow/` for optional IV-only mode |

### B. Brand Assets (`frontend/public/assets/brand/`)
| Asset | Where Used |
| --- | --- |
| `bloodflow-logo.svg` | `Navbar.jsx`, `MemberLayout.jsx`, `HospitalLayout.jsx` |
| `bloodflow-mark.svg` | `frontend/index.html` favicon |
| `bloodflow-mark.png`, `bloodflow-wordmark.svg` | Preserved in `public/assets/brand/` (available for future exports/emails) |

### C. Illustrations (`frontend/public/assets/illustrations/`)
| Asset | Where Used |
| --- | --- |
| `sign-in-donor-chair.png` | `SignInPage.jsx` (`A01`), `OnboardingPage.jsx` (`A09` profile), `AuthGatePage.jsx` (`G02` donation), `HowItWorksPage.jsx` (`P06`) |
| `sign-up-volunteer.png` | `RegisterPage.jsx` (`A02`), `OnboardingPage.jsx` (`A07` details), `AuthGatePage.jsx` (`G01` request) |
| `email-verification.png` | `OnboardingPage.jsx` (`A03` email OTP), `SupportPage.jsx` (`P10`) |
| `phone-verification.png` | `OnboardingPage.jsx` (`A04` phone, `A10` alerts), `SupportPage.jsx` (`P13` message received) |
| `password-recovery.png` | `PasswordResetPage.jsx` (`A05` reset password) |
| `account-security.png` | `PasswordResetPage.jsx` (`A06`), `AccountSecurityPage.jsx` (`K02`), `ChangePasswordPage.jsx` (`K07`/`K11`), `VerifyContactPage.jsx` (`K09`), `SessionsPage.jsx` (`K10`/`K12`), `SignOutPage.jsx` (`K08`), `PrivacyPage.jsx` (`P09`) |
| `community-volunteers.png` | `OnboardingPage.jsx` (`A08` area, `A11` account ready), `AboutPage.jsx` (`P07`) |
| `hospital-staff.png` | `StaffSignInPage.jsx` (`S00`) |

### D. Maps & Photos (`frontend/public/assets/maps/` & `photos/`)
| Asset | Where Used |
| --- | --- |
| `maps/puducherry-street-map.png` | `RequestMapCard.jsx` — reused across `DonorSearch.jsx` (`/`), `FindDonorsPage.jsx`, `NearbyRequestsPage.jsx`, `RequestMapPage.jsx`, `RequestDetailPage.jsx`, `ExplorePage.jsx`, `RequestBloodPage.jsx`, `DonorResponsePage.jsx`, `CoordinationPage.jsx` |
| `photos/donor-and-nurse.png` | `FAQ.jsx` (homepage `/`) |

### E. Icons (`frontend/public/assets/icons/`)
| Assets | Status |
| --- | --- |
| `arrow-right.svg`, `arrow-right-crimson.svg`, `chevron-left.svg`, `chevron-right.svg`, `plus.svg` | Preserved in `public/assets/icons/` (UI currently uses crisp inline SVGs / typographic glyphs) |

### F. Preserved for Rollback / Reference (Not Actively Rendered)
| Location | Status |
| --- | --- |
| `frontend/public/assets/video/*` (optimized MP4/WebM/WebP) + `HeroVideo.jsx` | Kept on disk for instant rollback (not mounted on `/`) |
| `frontend/media-source/BloodFlow-Soft-Gradient-0.5x.mp4` | Original `11.96 MB` video (excluded from `dist/`) |
| `frontend/BloodFlow-Web/` | Extracted standalone reference package (exclude from Git commit once finalized) |

---

## 3. Safe Rollback Instructions
1. Restore `<HeroVideo />` inside `frontend/src/features/public/components/HeroSection.jsx`.
2. Delete `frontend/src/features/public/components/BloodFlowStory/` and `frontend/public/bloodflow/`.
3. Optionally revert `body { overflow-x: clip; }` in `frontend/src/index.css`, remove the `/bloodflow/*.webp` block in `frontend/public/_headers`, and run `npm uninstall three`.

---

## 4. What Still Needs Manual Visual Checking
- Preview `http://localhost:5173/` across `1920px`, `1440px`, `1366px`, `1024px`, `768px`, `390px`, and `360px` (automated Chrome verification could not run because `DevToolsActivePort` is disabled on this machine).
- Fine-tune stage sample boundaries in `StoryContent.jsx` if any caption transitions slightly early/late relative to the animation frame.
- Test OS `prefers-reduced-motion: reduce` to confirm static poster & normal-flow layout.
