# BloodFlow (DonorConnect) — Implementation Progress

**Last Updated:** December 20, 2026  
**Branch:** `srimaan`  
**Figma Source:** [BloodFlow Design](https://www.figma.com/design/GZ5QoJmsLvIRgD3IZM3j0C) (`01 / BloodFlow • Desktop`, `02 / Mobile and tablet`, `03 / Assets and design system`)

---

## 1. Tech Stack (Current Phase)

- **Frontend:** React 19 + Vite 6 + JavaScript
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`) with exact Figma Page 3 design tokens in `frontend/src/index.css`
- **Routing:** `react-router-dom` v7 (client-side `BrowserRouter`)
- **Animations / Transitions:** `framer-motion` (route transitions, scroll reveals, FAQ accordion, mobile drawer, toast)
- **Hero Video:** Native HTML5 `<video>` (optimized desktop/mobile WebM VP9 + H.264 MP4 + WebP poster)
- **Hosting Config:** Cloudflare Workers Static Assets headers in `frontend/public/_headers`
- **Data:** Mock/demo state only (no authentication backend, database, or API integration yet)

---

## 2. Design System Tokens (Figma Page 3 — `6:6960`)

Defined in `frontend/src/index.css`:

| Token | Hex / Value | Usage |
| --- | --- | --- |
| `--color-brand` | `#BF203B` | Primary crimson, CTAs, active chips, highlights |
| `--color-brand-hover` | `#A41A31` | Button hover state |
| `--color-brand-active` | `#8E162A` | Button active state |
| `--color-ink` | `#152F40` | Headings, body ink, footer background |
| `--color-muted` | `#586C7C` | Secondary text, labels, metadata |
| `--color-verified` | `#087556` | Verified request & match status text |
| `--color-verified-bg` | `#E6F7EF` | Verified badge background |
| `--color-soft-crimson` | `#FFF1F2` | Blood group chip & urgent badge background |
| `--color-section-tint` | `#FFF6F6` | Nearby requests section background |
| `--color-surface` | `#F5F8FA` | Form panels & How It Works section background |
| `--color-border` | `#DFE6EB` | Borders & dividers |
| **Font** | `Inter` (400, 500, 600, 700) | Global typography |
| **Radii** | `10px` controls, `9px` inputs/selects, `16px` cards, `20px` media | 8px spacing grid |

---

## 3. Folder Structure

```text
DonorConnect/
├── PROGRESS.md                     # This progress summary
├── readme.md                       # Project overview & target architecture
├── backend/                        # Empty scaffold (Cloudflare Workers + R2 planned)
├── docs/
│   └── design/
│       └── bloodflow-assets.md     # Asset reference moved from public/assets/README.md
├── scripts/                        # Empty scaffold
├── shared/                         # Empty scaffold (constants, types)
├── supabase/                       # Empty scaffold (migrations, policies, seed)
├── venv/                           # Python 3.14.2 venv (used for FFmpeg optimization)
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    ├── media-source/               # Excluded from production build (dist/)
    │   └── BloodFlow-Soft-Gradient-0.5x.mp4   (11.96 MB original)
    ├── public/
    │   ├── _headers                # Cloudflare caching, MIME types, Accept-Ranges
    │   └── assets/
    │       ├── brand/              # bloodflow-logo.svg, mark, wordmark
    │       ├── icons/              # Navigation & plus SVGs
    │       ├── illustrations/      # Original Figma illustrations (PNG)
    │       ├── maps/               # puducherry-street-map.png
    │       ├── photos/             # donor-and-nurse.png
    │       └── video/              # Optimized hero video & poster assets
    └── src/
        ├── App.jsx                 # MotionConfig, AuthProvider, BrowserRouter, routes, toast
        ├── main.jsx                # React entry point
        ├── index.css               # Tailwind v4 + Page 3 design tokens
        ├── components/
        │   ├── common/
        │   │   ├── PageTransition.jsx   # Right-to-left route transition
        │   │   ├── RequestMapCard.jsx   # Interactive Puducherry map with pins
        │   │   └── SectionReveal.jsx    # Scroll-triggered reveal animations
        │   └── layout/
        │       ├── Footer.jsx           # Navy footer with public + staff links
        │       ├── Navbar.jsx           # Sticky header, smooth-scroll links, mobile menu
        │       └── PublicPageShell.jsx  # Shared layout for P02–P13 subpages
        ├── data/
        │   └── mockData.js         # Mock requests, pins, blood groups, radius counts, FAQ
        ├── features/
        │   ├── public/             # ✅ Chapter 1 implemented
        │   │   ├── components/
        │   │   │   ├── DonorSearch.jsx
        │   │   │   ├── FAQ.jsx
        │   │   │   ├── HeroSection.jsx
        │   │   │   ├── HeroVideo.jsx
        │   │   │   ├── HowItWorks.jsx
        │   │   │   └── NearbyRequests.jsx
        │   │   └── pages/
        │   │       ├── AboutPage.jsx
        │   │       ├── FindDonorsPage.jsx
        │   │       ├── HowItWorksPage.jsx
        │   │       ├── LandingPage.jsx
        │   │       ├── NearbyRequestsPage.jsx
        │   │       ├── PrivacyPage.jsx
        │   │       ├── RequestDetailPage.jsx
        │   │       ├── RequestMapPage.jsx
        │   │       └── SupportPage.jsx
        │   ├── auth/               # ✅ Chapter 2 implemented
        │   │   ├── components/
        │   │   │   ├── AuthContext.jsx
        │   │   │   └── AuthShell.jsx
        │   │   └── pages/
        │   │       ├── OnboardingPage.jsx
        │   │       ├── PasswordResetPage.jsx
        │   │       ├── RegisterPage.jsx
        │   │       ├── SignInPage.jsx
        │   │       └── StaffSignInPage.jsx
        │   ├── member/             # ⏳ Empty scaffold (U01–U20)
        │   ├── donor/              # ⏳ Empty scaffold (D01–D14)
        │   ├── requester/          # ⏳ Empty scaffold (R01–R15)
        │   ├── hospital/           # ⏳ Empty scaffold (S01–S16)
        │   ├── coordination/       # ⏳ Empty scaffold (C01–C22)
        │   └── settings/           # ⏳ Empty scaffold (K01–K16)
        ├── hooks/                  # ⏳ Empty scaffold
        ├── routes/                 # ⏳ Empty scaffold
        ├── services/               # ⏳ Empty scaffold
        ├── utils/                  # ⏳ Empty scaffold
        ├── constants/              # ⏳ Empty scaffold
        └── validations/            # ⏳ Empty scaffold
```

---

## 4. Hero Video Optimization

Replaced the original static hero artwork (`blood-flow.png`, `motion.json`, and 4 floating SVG cells) with the provided 3D blood flow video.

- **Source video (moved outside `public/`):** `frontend/media-source/BloodFlow-Soft-Gradient-0.5x.mp4` (`1700×700`, `24.00s`, `30 fps`, H.264, `11.96 MB`)
- **Optimized production assets (`frontend/public/assets/video/`):**

| File | Resolution | Format | Size |
| --- | --- | --- | --- |
| `bloodflow-hero-desktop.mp4` | `1700×700` | H.264, `faststart`, no audio | `1.06 MB` (`1,082.5 KB`) |
| `bloodflow-hero-desktop.webm` | `1700×700` | VP9, no audio | `1.46 MB` (`1,497.5 KB`) |
| `bloodflow-hero-mobile.mp4` | `960×396` | H.264, `faststart`, no audio | `0.42 MB` (`428.4 KB`) |
| `bloodflow-hero-mobile.webm` | `960×396` | VP9, no audio | `0.46 MB` (`470.9 KB`) |
| `bloodflow-hero-poster.webp` | `1700×700` | WebP poster (`0.5s` frame) | `27.5 KB` (`0.03 MB`) |

### Key `HeroVideo.jsx` Features
- Native HTML5 `<video>` with `autoPlay`, `muted`, `loop`, `playsInline`, `preload="metadata"`, `playbackRate = 1.0`, `disablePictureInPicture`, `pointer-events-none`.
- Picks only **one** viewport variant (desktop vs mobile) so devices don't download both.
- Pauses automatically when scrolled out of view (`IntersectionObserver`) or when the browser tab is hidden (`visibilitychange`).
- Respects `prefers-reduced-motion`, `saveData`, and slow connections (`2g`/`slow-2g`) by rendering the WebP poster only.
- Includes an accessible user-controlled **Pause / Play video** button (`aria-pressed`, `aria-label`, keyboard focusable).
- Hero video is anchored inside the `max-w-[1440px]` page container, offset right (`md:left-[22%] lg:left-[30%]`), with subtle left/right white gradient fades so text/buttons stay completely readable across zoom levels.
- Hero height uses `md:min-h-[clamp(560px,calc(100svh-80px),720px)]` so the full hero fits cleanly at 100% zoom without over-zooming on ultra-wide screens.

---

## 5. Implemented Routes

### Chapter 1 — Public Site (`P01`–`P13`, `F01`–`F07`)

| Route | Component | Figma Screen | Notes |
| --- | --- | --- | --- |
| `/` | `LandingPage` | `P01 / Home` | Hero video, Nearby Requests, Find a Donor, How It Works, FAQ, Footer |
| `/donors` | `FindDonorsPage` | `P02`, `F01`–`F07` | Blood group filter synced via `?group=`, radius selector, donor match count, map |
| `/requests` | `NearbyRequestsPage` | `P03` | Verified requests list within 5 km + map |
| `/map` | `RequestMapPage` | `P04` | Hospital selector synced with interactive map pins |
| `/requests/:requestId` | `RequestDetailPage` | `P05`, `P11`, `P12` | Bayview Hospital (`REQ101`), City Medical Centre (`REQ102`), Coastal Hospital (`REQ103`) |
| `/how-it-works` | `HowItWorksPage` | `P06` | 3-step coordination guide with illustration |
| `/about` | `AboutPage` | `P07` | Platform overview & highlights |
| `/privacy` | `PrivacyPage` | `P09` | Privacy & consent principles |
| `/support` | `SupportPage` | `P10`, `P13` | Support form with local demo `Message received` state |

### Chapter 2 — Authentication & Onboarding (`A01`–`A11`, `S00`)

| Route | Component | Figma Screen | Notes |
| --- | --- | --- | --- |
| `/sign-in` | `SignInPage` | `A01` | Demo member sign-in form |
| `/register` | `RegisterPage` | `A02` | Demo registration form → routes to onboarding |
| `/forgot-password` | `PasswordResetPage` | `A05` → `A06` | Two-step reset request + choose new password |
| `/onboarding/verify-email` | `OnboardingPage` | `A03` | Demo email OTP step |
| `/onboarding/verify-phone` | `OnboardingPage` | `A04` | Demo phone OTP step |
| `/onboarding/details` | `OnboardingPage` | `A07` | Name & email details |
| `/onboarding/area` | `OnboardingPage` | `A08` | Area & alert radius selection |
| `/onboarding/profile` | `OnboardingPage` | `A09` | Blood group & availability toggle |
| `/onboarding/alerts` | `OnboardingPage` | `A10` | Local urgent alert preferences |
| `/onboarding/ready` | `OnboardingPage` | `A11` | Setup complete summary |
| `/staff-sign-in` | `StaffSignInPage` | `S00` | Hospital staff sign-in portal entry (authorised invitations only) |

### Chapter 3 — Auth Gates & Account Security (`G01`–`G02`, `K02`, `K07`–`K12`)

| Route | Component | Figma Screen | Notes |
| --- | --- | --- | --- |
| `/continue/request` | `AuthGatePage` | `G01` | Continue to request prompt (preserves `?next=`) |
| `/continue/donation` | `AuthGatePage` | `G02` | Continue to donation prompt (triggered from **I can help** when signed out) |
| `/settings/security` | `AccountSecurityPage` | `K02` | Sign-in alerts toggle, two-step method toggle, security hub links |
| `/settings/password` | `ChangePasswordPage` | `K07`, `K11` | Change password form + `Password updated` state |
| `/settings/verify-contact` | `VerifyContactPage` | `K09` | Verify email & phone contact details |
| `/settings/sessions` | `SessionsPage` | `K10`, `K12` | End other active sessions confirmation + completed state |
| `/settings/sign-out` | `SignOutPage` | `K08` | Sign out confirmation |

### Phase 4 — Member Portal & Dashboard (`U01`–`U14`)

| Route | Component | Figma Screen | Notes |
| --- | --- | --- | --- |
| `/dashboard` | `MemberDashboardPage` | `U01` | Sidebar shell, I need blood / I want to donate cards, My activity, Nearby requests |
| `/dashboard/explore` | `ExplorePage` | `U02`–`U04` | Blood group filter, available donors (Arun K., Meera S., Ravi P.), donor map |
| `/dashboard/requests` | `MyRequestsPage` | `U07` | Active blood request tracker |
| `/dashboard/donations` | `MyDonationsPage` | `U08` | Upcoming visit & donation availability status |
| `/dashboard/messages` | `MessagesPage` | `U09` | Consent-approved messages & demo reply |
| `/dashboard/notifications` | `NotificationsPage` | `U10` | Urgent request alerts & account updates |
| `/dashboard/availability` | `AvailabilityPage` | `U06`, `U18` | Activate/pause availability, optional blood group, local alerts & radius |
| `/dashboard/profile` | `ProfilePage` | `U11`, `U12` | Personal details & general area |
| `/dashboard/settings` | `SettingsPage` | `U14` | Hub linking to Account Security, Password, Contact Verify, Sessions, Privacy, Support, Sign out |

### Navigation & Transitions
- **Exact Navigation Mapping:**
  - `Find donors` → smooth-scroll `#find-donor`
  - `Nearby requests` → smooth-scroll `#nearby-requests`
  - `How it works` → smooth-scroll `#how-it-works`
  - `About` → route `/about`
  - `FAQ` → smooth-scroll `#faq`
  - `Sign in` → `/sign-in` (preserves intended destination via `location.state.from` / `?next=`)
  - `Register` → `/register` (single account for donors and requesters; optional donor setup)
  - `Staff sign in` → `/staff-sign-in` (restricted to authorised invitations)
- Scroll links return to `/` before scrolling if clicked from a subpage.
- Global `<MotionConfig reducedMotion="user">` wraps all transitions:
  - Right-to-left slide + ease-out (`PageTransition.jsx`) on route changes.
  - Scroll-triggered alternating reveals (`SectionReveal.jsx`) on landing sections.
  - Left-to-right entrance on hero text/CTAs.

---

## 6. Remaining Figma Chapters & Unbuilt Systems

| Group | Screens | Status |
| --- | --- | --- |
| Continue Gate Prompts | `G01`–`G02` (2 screens) | Pending |
| Member Portal | `U01`–`U20` (20 screens) | Pending |
| Requester Flow | `R01`–`R15` (15 screens) | Pending |
| Donor Response Flow | `D01`–`D14` (14 screens) | Pending |
| Account & Settings Modals | `K01`–`K02`, `K06`–`K16` (13 screens) | Pending |
| Hospital Staff Portal | `S01`–`S16` (16 screens; `S00` done) | Pending |
| Coordination Operations | `C01`–`C22` (22 screens) | Pending |
| Empty / Error / Recovery States | `X01`–`X21` (21 screens) | Pending |
| Guides | `H01`–`H02` (2 screens) | Pending |
| Backend / Auth / DB / Storage | Cloudflare Workers, Supabase PostgreSQL/Auth, R2 | Pending |

---

## 7. Local Commands & Verification Notes

```powershell
# Start dev server
cd frontend
npm run dev

# Build production bundle
npm run build
```

- **Latest Production Build:** Passed cleanly (`dist/` generated in `1.12s`, `0` errors; `dist/_headers` included; `media-source/` excluded).
- **Pending Verification:** Automated headless browser checks (screenshots across `1920px`–`360px` and Core Web Vitals `LCP`, `CLS`, `INP`) could not run automatically because Chrome remote debugging (`DevToolsActivePort`) was disabled on this machine. Enable it via `chrome://inspect/#remote-debugging` if you want automated visual QA.
