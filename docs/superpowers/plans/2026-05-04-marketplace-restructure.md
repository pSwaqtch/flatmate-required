# FlatMate Marketplace Restructure Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild FlatMate around a marketplace-first route map and visual system with browse, detail, post, saved, and account as the core user journey.

**Architecture:** Introduce a new app shell and navigation model, then replace page-by-page composition with coherent marketplace surfaces. Keep the existing data and services, but reorganize them behind new routes and focused client/server components so the product reads as one system instead of several unrelated screens.

**Tech Stack:** Next.js App Router, React 19, Tailwind CSS, existing service layer, existing Firebase auth, existing PostgreSQL-backed APIs.

---

### Task 1: Introduce the new app shell and top-level navigation

**Files:**
- Modify: `src/app/layout.tsx`
- Create: `src/components/app-shell.tsx`
- Create: `src/components/site-nav.tsx`
- Modify: `src/app/globals.css` if needed for shell tokens

- [ ] **Step 1: Write the failing test**

Create a lightweight route-render smoke test or static check for the new nav labels and shell structure if the repo already has a testing harness available for React output. If there is no suitable harness, skip a test file and treat layout verification as a manual browser check in the next step.

- [ ] **Step 2: Run the check to verify it fails**

Run: `npm run lint -- src/app/layout.tsx src/components/app-shell.tsx src/components/site-nav.tsx`
Expected: fail because the files do not yet exist.

- [ ] **Step 3: Write minimal implementation**

Replace the current layout chrome with a new shell that renders:
- a compact top nav for desktop with `Browse`, `Post`, `Saved`, and `Account`
- a mobile bottom bar or slide-up action rail with the same destinations
- one shared content wrapper that all pages can use

Use this shell so pages no longer need to manage their own max width and vertical spacing patterns independently.

- [ ] **Step 4: Run the check to verify it passes**

Run: `npm run lint -- src/app/layout.tsx src/components/app-shell.tsx src/components/site-nav.tsx`
Expected: pass with no new errors.

- [ ] **Step 5: Commit**

```bash
git add src/app/layout.tsx src/components/app-shell.tsx src/components/site-nav.tsx src/app/globals.css
git commit -m "feat: add marketplace app shell"
```

### Task 2: Replace the landing page with a browse-first home

**Files:**
- Modify: `src/app/page.tsx`
- Create: `src/components/home-search.tsx`
- Create: `src/components/home-trust-strip.tsx`
- Modify: `src/components/listings-map.tsx` only if it is reused as a supporting module, not as a card collage

- [ ] **Step 1: Write the failing test**

If the repo has no UI test harness, create a small static assertion script or skip this step and use lint plus browser validation. The important behavior is that the landing page no longer renders a marketing hero and instead presents a search-led browse entry.

- [ ] **Step 2: Run the check to verify it fails**

Run: `npm run lint -- src/app/page.tsx src/components/home-search.tsx src/components/home-trust-strip.tsx`
Expected: fail because the new components do not exist.

- [ ] **Step 3: Write minimal implementation**

Build a home page with:
- a large search entry
- two mode buttons for `Flats` and `Flatmates`
- a small trust strip
- a strong CTA into browse

Avoid card stacks and avoid reusing the old preview arrangement.

- [ ] **Step 4: Run the check to verify it passes**

Run: `npm run lint -- src/app/page.tsx src/components/home-search.tsx src/components/home-trust-strip.tsx`
Expected: pass.

- [ ] **Step 5: Commit**

```bash
git add src/app/page.tsx src/components/home-search.tsx src/components/home-trust-strip.tsx
git commit -m "feat: redesign marketplace home"
```

### Task 3: Build the unified browse surface

**Files:**
- Create: `src/app/browse/page.tsx`
- Create: `src/components/browse-shell.tsx`
- Create: `src/components/browse-mode-switch.tsx`
- Create: `src/components/browse-filters.tsx`
- Create: `src/components/browse-results.tsx`
- Modify: `src/app/listings/page.tsx` to redirect into `/browse`
- Modify: `src/app/listings/[id]/page.tsx` only if needed to preserve routing compatibility

- [ ] **Step 1: Write the failing test**

Add a smoke test or route check for `/browse` returning the new browse shell with the expected destination labels and mode switch. If no harness is available, validate with lint + browser inspection after implementation.

- [ ] **Step 2: Run the check to verify it fails**

Run: `npm run lint -- src/app/browse/page.tsx src/components/browse-shell.tsx src/components/browse-mode-switch.tsx src/components/browse-filters.tsx src/components/browse-results.tsx`
Expected: fail because the files do not yet exist.

- [ ] **Step 3: Write minimal implementation**

Implement a browse page that:
- supports `flats` and `flatmates`
- keeps filters in the URL
- uses one structural layout for both modes
- reserves a clear results area and a persistent filter rail/drawer

Replace the current tab-heavy listings page with a redirect into `/browse` so there is one canonical discovery page.

- [ ] **Step 4: Run the check to verify it passes**

Run: `npm run lint -- src/app/browse/page.tsx src/components/browse-shell.tsx src/components/browse-mode-switch.tsx src/components/browse-filters.tsx src/components/browse-results.tsx`
Expected: pass.

- [ ] **Step 5: Commit**

```bash
git add src/app/browse/page.tsx src/components/browse-shell.tsx src/components/browse-mode-switch.tsx src/components/browse-filters.tsx src/components/browse-results.tsx src/app/listings/page.tsx
git commit -m "feat: add unified browse experience"
```

### Task 4: Create the new post fork and placeholder destinations

**Files:**
- Create: `src/app/post/page.tsx`
- Create: `src/app/post/flat/page.tsx`
- Create: `src/app/post/flatmate/page.tsx`
- Modify: `src/app/listings/new/page.tsx` to redirect into `/post`
- Modify: `src/app/listings/new/flat/page.tsx` and `src/app/listings/new/flatmate/page.tsx` as the new guided flows are introduced

- [ ] **Step 1: Write the failing test**

Add a route existence check or lint target for the new post entry pages. If no harness exists, rely on lint plus manual navigation once implemented.

- [ ] **Step 2: Run the check to verify it fails**

Run: `npm run lint -- src/app/post/page.tsx src/app/post/flat/page.tsx src/app/post/flatmate/page.tsx`
Expected: fail because the pages do not yet exist.

- [ ] **Step 3: Write minimal implementation**

Implement a decision screen with two paths, then wire the two guided flows behind it. The initial version can reuse existing form logic, but the page composition must be new and step-based.

- [ ] **Step 4: Run the check to verify it passes**

Run: `npm run lint -- src/app/post/page.tsx src/app/post/flat/page.tsx src/app/post/flatmate/page.tsx`
Expected: pass.

- [ ] **Step 5: Commit**

```bash
git add src/app/post/page.tsx src/app/post/flat/page.tsx src/app/post/flatmate/page.tsx src/app/listings/new/page.tsx
git commit -m "feat: restructure posting flow"
```

### Task 5: Rebuild saved and account surfaces

**Files:**
- Create: `src/app/saved/page.tsx`
- Create: `src/app/account/page.tsx`
- Modify: `src/app/dashboard/page.tsx` to redirect into `/account`
- Modify: `src/app/dashboard/dashboard-client.tsx` to split reusable management pieces if needed

- [ ] **Step 1: Write the failing test**

Add route checks for the new destinations if available, otherwise validate with lint after implementation.

- [ ] **Step 2: Run the check to verify it fails**

Run: `npm run lint -- src/app/saved/page.tsx src/app/account/page.tsx`
Expected: fail because the pages do not yet exist.

- [ ] **Step 3: Write minimal implementation**

Move personal shortlist and management concerns out of the dashboard into `Saved` and `Account`.

- [ ] **Step 4: Run the check to verify it passes**

Run: `npm run lint -- src/app/saved/page.tsx src/app/account/page.tsx`
Expected: pass.

- [ ] **Step 5: Commit**

```bash
git add src/app/saved/page.tsx src/app/account/page.tsx src/app/dashboard/page.tsx
git commit -m "feat: add saved and account surfaces"
```

### Task 6: Replace login and signup with one aligned auth experience

**Files:**
- Modify: `src/app/login/page.tsx`
- Modify: `src/app/signup/page.tsx`
- Create: `src/components/auth-panel.tsx` if a shared shell helps

- [ ] **Step 1: Write the failing test**

Add a lint target or static check for the shared auth shell if a test harness is unavailable.

- [ ] **Step 2: Run the check to verify it fails**

Run: `npm run lint -- src/app/login/page.tsx src/app/signup/page.tsx`
Expected: likely already passes or fails on unrelated issues; use the output to guide the refactor.

- [ ] **Step 3: Write minimal implementation**

Make both pages share the same visual language and structure so auth feels like part of the marketplace.

- [ ] **Step 4: Run the check to verify it passes**

Run: `npm run lint -- src/app/login/page.tsx src/app/signup/page.tsx`
Expected: pass.

- [ ] **Step 5: Commit**

```bash
git add src/app/login/page.tsx src/app/signup/page.tsx src/components/auth-panel.tsx
git commit -m "feat: align auth screens with marketplace"
```

### Task 7: Add redirects for old routes

**Files:**
- Modify: `src/app/listings/page.tsx`
- Modify: `src/app/listings/new/page.tsx`
- Modify: `src/app/dashboard/page.tsx`
- Modify: `src/app/listings/[id]/page.tsx`

- [ ] **Step 1: Write the failing test**

Add simple route redirect checks if possible.

- [ ] **Step 2: Run the check to verify it fails**

Run: `npm run lint -- src/app/listings/page.tsx src/app/listings/new/page.tsx src/app/dashboard/page.tsx`
Expected: depends on the current code, but the redirect changes should be validated before merge.

- [ ] **Step 3: Write minimal implementation**

Redirect old entry points into the new structure without breaking deep links.

- [ ] **Step 4: Run the check to verify it passes**

Run: `npm run lint -- src/app/listings/page.tsx src/app/listings/new/page.tsx src/app/dashboard/page.tsx`
Expected: pass.

- [ ] **Step 5: Commit**

```bash
git add src/app/listings/page.tsx src/app/listings/new/page.tsx src/app/dashboard/page.tsx src/app/listings/[id]/page.tsx
git commit -m "feat: redirect legacy routes to new marketplace structure"
```

### Task 8: Verify the full app shell and main routes in browser

**Files:**
- All routes changed in the previous tasks

- [ ] **Step 1: Run the app**

Run: `npm run dev`

- [ ] **Step 2: Open the browser and inspect**

Check:
- `/`
- `/browse`
- `/post`
- `/saved`
- `/account`
- `/login`
- `/signup`

- [ ] **Step 3: Fix any visual regressions**

Adjust spacing, hierarchy, and shared shell behavior only. Do not backslide into the old card system.

- [ ] **Step 4: Re-run lint**

Run: `npm run lint`

- [ ] **Step 5: Commit**

```bash
git add .
git commit -m "feat: complete marketplace restructure"
```

## Self-Review Checklist
- The plan covers shell, home, browse, post, saved, account, auth, and redirects
- Every task has exact files and verification steps
- No placeholder language remains
- The plan assumes a route restructure rather than preserving the current page map

