# UI/UX Redesign — FlatMate Required

**Date:** 2026-05-03  
**Scope:** Full visual overhaul of all user-facing pages and components  
**Aesthetic:** Warm/approachable (Airbnb/Zomato direction), deep navy primary, off-white background

---

## 1. Design Tokens

### Colors
All tokens defined in `globals.css` as CSS custom properties.

| Token | Value | Usage |
|-------|-------|-------|
| `--background` | `#F7F6F3` | Page background (warm off-white) |
| `--surface` | `#FFFFFF` | Cards, modals, inputs |
| `--primary` | `#1B3A6B` | Primary buttons, active states, nav underline |
| `--primary-hover` | `#152D56` | Button hover |
| `--primary-foreground` | `#FFFFFF` | Text on primary |
| `--border` | `#E5E4E0` | All borders (warm, not blue-tinted) |
| `--muted` | `#6B7280` | Secondary/helper text |
| `--muted-bg` | `#F3F2EF` | Subtle section backgrounds |
| `--destructive` | `#DC2626` | Errors, delete actions |

Accent palette for tags/badges only (not buttons):
- Amber: `bg-amber-50 text-amber-700`
- Green: `bg-green-50 text-green-700`
- Slate: `bg-slate-100 text-slate-600`

No purple, no indigo, no pink anywhere in the UI.

### Typography
- Font: existing Geist Sans — no change
- Scale: `font-normal` (400) body, `font-semibold` (600) labels/subheadings, `font-bold` (700) headings
- `font-black` is removed from all components — reserved for brand name only in logo
- Max heading size on page: `text-4xl` desktop, `text-3xl` mobile

### Border Radius
Strict three-level system:
- `rounded-xl` (12px) — cards, inputs, buttons, dropdowns
- `rounded-2xl` (16px) — modals, bottom sheets, filter panel
- `rounded-full` — avatar images, pill badges, toggle chips

No `rounded-3xl`, `rounded-[32px]`, or arbitrary values.

### Shadows
- Card at rest: `shadow-sm` (`0 1px 3px rgba(27,58,107,0.08)`)
- Card on hover: `shadow-md`
- Modal/sheet: `shadow-xl`
- No `shadow-blue-200` or colored shadows anywhere

### Spacing
- Page horizontal padding: `px-4 sm:px-6 lg:px-8`
- Page max width: `max-w-7xl mx-auto`
- Section vertical rhythm: `py-8` between major sections

---

## 2. Navbar (`components/navbar.tsx`)

**Logo:** Text-only — `FlatMate Required` in `font-bold text-lg`. No icon, no rotation animation.

**Desktop nav links:** Ghost style, active state = `border-b-2 border-primary pb-0.5` underline — not bg-fill highlight.

**Authenticated state:**
- Avatar: circular (`rounded-full`), opens a small dropdown menu with Dashboard link + Sign Out — no bare logout icon in the nav.
- No duplicate Dashboard link alongside the avatar.

**Unauthenticated state:** "Browse" link + "Sign In" ghost button + "Join Now" filled navy button.

**Mobile:** Hamburger → bottom sheet (existing Sheet component), same nav links. No changes to mobile sheet structure, just token/style updates.

---

## 3. Landing Page (`app/page.tsx`)

**Layout:** Two-column split at `lg:` breakpoint. `min-h-screen` with vertical centering.

**Left column (`lg:w-1/2`):**
- Pill badge at top: `NIRMA UNIVERSITY ONLY` in amber
- Headline: `text-4xl lg:text-5xl font-bold text-slate-900 leading-tight` — e.g. "Find your next flat. Find your next flatmate."
- Subtext: one sentence, `text-muted`
- Two CTAs stacked on mobile, side-by-side on desktop:
  - Primary: "Browse Listings" — navy fill button
  - Secondary: "Student Login" — ghost outline button
- Below CTAs: three trust icons in a row (shield = verified students, lock = safe, university cap = Nirma only) with tiny labels — `text-xs text-muted`

**Right column (`lg:w-1/2`):**
- Three `ListingCard` components rendered from static placeholder data (no API call — just hardcoded props)
- Middle card raised with `translate-y-[-16px]` for visual depth
- Cards slightly scaled: outer two at `scale-95`, middle at `scale-100`
- Entire column hidden on mobile (`hidden lg:flex`)

**Background:** `bg-[#F7F6F3]` — no slate-50

---

## 4. Browse Page (`app/listings/page.tsx`)

**Search bar:** Full-width `AreaSearchInput` at the very top, above tabs.

**Tab + view-toggle row:**
- Left: Flats / FlatMates tab buttons (pill style, active = navy fill)
- Right: Two icon buttons — grid icon and list icon — toggling `?view=grid` or `?view=list` search param. Default is grid.

**Grid view:** `xl:grid-cols-3 lg:grid-cols-2 grid-cols-1` gap-5

**List view:** Single column, full-width `ListingCardRow` component

**Sidebar (desktop `lg:`):** Unchanged structure, token updates only.

**Filter bottom sheet (mobile):** Unchanged structure, token updates only.

**Empty states:** Illustration replaced with a simple large emoji + text, centered. No `rounded-full` icon container.

---

## 5. ListingCard — Grid Variant (`components/listing-card.tsx`)

- Image height: `h-52`
- Gender badge: absolute top-right on image (`top-3 right-3`), white/translucent pill
- AC badge: absolute top-left, same style as current
- Price per person: `text-2xl font-bold text-slate-900` — dominant stat
- "Rent/Person" label: `text-xs text-muted uppercase tracking-wide`
- "View Details" button replaced with a navy text-link (`text-primary font-semibold text-sm hover:underline`) — less heavy
- Poster row: no top border, just `pt-3 mt-auto` spacing
- Inactive (paused) overlay: unchanged

---

## 6. ListingCard — List Variant (`components/listing-card-row.tsx`)

New component. Horizontal layout:
- Left: `w-44 shrink-0` image, `rounded-xl`, full height of card
- Middle: Title, location, poster name + verified icon
- Right: Price (`text-xl font-bold`), available date, gender badge, "View" text-link
- Full card is wrapped in `<Link>` — entire row clickable
- Height: `h-28` fixed

---

## 7. FlatmateCard (`components/flatmate-card.tsx`)

- Remove the indigo/purple/pink gradient header entirely
- Replace with a solid `bg-[#1B3A6B]` strip `h-14` with no overlay effects
- Avatar overlap remains, border changes to `border-white border-2`
- All purple/indigo tag colors replaced: use amber, green, slate
- "LOOKING FOR FLAT" badge: white bg, navy text — `bg-white text-[#1B3A6B]`
- No gradient anywhere

---

## 8. Dashboard (`app/dashboard/dashboard-client.tsx`)

**Toasts:** Install `sonner`. Replace every `alert()`, `confirm()`, and success state with:
- `toast.success("Profile saved")` / `toast.error("Failed: " + msg)`
- Delete confirmation: replace `confirm()` with an inline `AlertDialog` (shadcn) — "Delete Listing?" with Cancel + Delete buttons

**Tabs:** Switch from pill-tabs to underline-tabs:
- Tab strip: `border-b border-border` with each tab as `border-b-2 border-transparent data-[state=active]:border-primary`
- Remove the colored active states (blue-600, indigo-600) — single navy underline for all tabs
- The animated ping dot on the FlatMate tab stays

**Profile tab layout:** No changes to form fields — token/style updates only.

**Flatmate tab:** Remove `bg-indigo-50`/`border-indigo-100` from the visibility toggle row — use `bg-muted-bg border-border` instead.

**Listings tab actions:** Edit/Pause/Delete buttons on card hover — unchanged behavior, token updates only.

---

## 9. Forms — New Listing / Edit (`app/listings/new/page.tsx`, `app/listings/[id]/edit/page.tsx`)

- Two-column grid on desktop for field groups
- Section dividers: `<p className="text-xs font-semibold text-muted uppercase tracking-widest mb-4">Section Name</p>` + `<hr className="border-border mb-6" />`
- Photo upload zone: dashed border (`border-2 border-dashed border-border`) drop zone replacing plain button — shows "Drag photos here or click to upload" with an upload icon

---

## 10. Feedback — Toasts

Install `sonner` package. Add `<Toaster />` to `app/layout.tsx`. Replace:
- All `alert(msg)` → `toast.error(msg)` or `toast.success(msg)`
- All `confirm(msg)` → shadcn `AlertDialog`

---

## Files Changed

| File | Change Type |
|------|-------------|
| `src/app/globals.css` | Token overhaul |
| `src/app/layout.tsx` | Add Toaster |
| `src/app/page.tsx` | Full rewrite — split layout |
| `src/app/listings/page.tsx` | Grid/list toggle, token updates |
| `src/app/dashboard/dashboard-client.tsx` | Replace alerts, tab style, token updates |
| `src/app/listings/new/page.tsx` | Section layout, upload zone |
| `src/app/listings/[id]/edit/page.tsx` | Section layout, upload zone |
| `src/components/navbar.tsx` | Text logo, underline active, avatar dropdown |
| `src/components/listing-card.tsx` | Grid variant redesign |
| `src/components/listing-card-row.tsx` | New list variant component |
| `src/components/flatmate-card.tsx` | Kill gradient, navy strip |
| `src/components/filter-content.tsx` | Token updates only |

---

## Out of Scope

- API routes — no changes
- Auth flow — no changes
- Data model — no changes
- Dark mode — not addressed in this redesign
