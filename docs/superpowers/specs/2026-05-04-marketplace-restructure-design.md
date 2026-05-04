# FlatMate Marketplace Restructure Design

## Summary
Rebuild the app around a marketplace-first information architecture instead of preserving the current page set. The new product should feel like one coherent housing marketplace with a single visual language, a single discovery model, and a clearer progression from browsing to saving, contacting, and posting.

## Product Model
FlatMate is a verified housing marketplace for Nirma University students. It serves two closely related marketplace intents:
- Find a flat or room
- Find a flatmate or room seeker

The current app treats those intents as separate pages and duplicate UI patterns. The new structure should merge them into one discovery system while still allowing different filters, detail content, and posting flows.

## Goals
- Make browsing the center of gravity for the product
- Reduce cognitive load by using one marketplace model instead of several page types
- Create a cleaner decision flow from search to detail to contact/save
- Turn posting into a guided creation flow rather than a long form
- Make saved items and account management first-class destinations
- Remove the need for a standalone dashboard concept
- Replace the current card patchwork with one cohesive design system

## Non-Goals
- Preserve the current route structure just because it exists
- Reuse existing card placements, page compositions, or visual motifs
- Keep the current dashboard as a primary product destination
- Make the landing page act like a marketing homepage
- Optimize for generic “startup marketplace” aesthetics

## New Information Architecture

### Primary User Flows
1. Discover
2. Evaluate
3. Save or contact
4. Post or edit
5. Return and manage

### Top-Level Areas
- Home
- Browse
- Detail
- Post
- Saved
- Account
- Auth

### Route Map
- `/` - Home
- `/browse` - Unified marketplace discovery
- `/item/[id]` - Unified detail page for either a flat or a flatmate profile
- `/post` - Entry point for creating something new
- `/post/flat` - Guided flow for posting a flat listing
- `/post/flatmate` - Guided flow for posting a flatmate profile
- `/saved` - Saved listings and profiles
- `/account` - Profile, verification, preferences, and listing management
- `/auth` - Authentication entry point

### Route Behavior
- Old listing-centric pages should redirect into the new model where appropriate
- The app should not require users to understand whether content lives under “listings” or “flatmates”
- The browse page should handle both marketplace types with a shared shell and content-specific filtering

## Screen Specs

### 1. Home
Home should no longer be a promotional landing page with stacked cards.

Purpose:
- Get a user into the marketplace as quickly as possible

Content:
- A direct search bar
- A short trust strip for verified students, phone verification, and campus relevance
- Two clear entry paths: browse flats and browse flatmates
- A compact featured activity section, not a card collage

Behavior:
- Search should route into browse with query state already applied
- Primary CTA should always lead to `/browse`
- Secondary CTA should lead to `/post`

### 2. Browse
Browse is the main product surface.

Purpose:
- Let users search, filter, compare, and open results without leaving the marketplace flow

Content:
- Unified header with search and marketplace mode switching
- Persistent filter rail or filter drawer depending on screen size
- A result area that can show either flat cards, flatmate profiles, or a mixed compare mode if the design supports it
- Clear empty, loading, and error states

Behavior:
- Preserve search state in the URL
- Support switching between flats and flatmates without losing filters unnecessarily
- Keep one consistent result layout system across both content types

Design direction:
- The browse screen should feel like the command center of the app, not a list page
- Use structure and rhythm instead of repeated decorative containers

### 3. Detail
Detail is the decision page.

Purpose:
- Give the user enough trust and context to contact, save, or continue browsing

Content:
- Title, price or budget, location, and availability
- Trust cues and poster identity
- Media or photo gallery
- Location context
- Amenities or preferences
- Primary action area for contact and save

Behavior:
- The page must support both flat listings and flatmate profiles without exposing separate mental models
- The primary action should be obvious and sticky on mobile

### 4. Post
Post is the creation entry point.

Purpose:
- Help users choose what they are creating before they see a form

Content:
- A clear fork between posting a flat and posting a flatmate profile
- A small explanation of what each path creates
- One action per choice

Behavior:
- Selecting a path should take the user into the correct guided flow

### 5. Flat Posting Flow

Purpose:
- Let a user create a flat listing in a short, guided sequence

Suggested steps:
- Basics
- Location
- Pricing and rules
- Photos
- Review and publish

Behavior:
- Show progress
- Keep the form state visible and easy to recover
- Make location selection feel integrated, not bolted on
- Provide previews before publish

### 6. Flatmate Posting Flow

Purpose:
- Let a user create a seeker profile without overwhelming them

Suggested steps:
- Identity and preferences
- Budget and areas
- Move-in timeline
- About and highlights
- Review and publish

Behavior:
- Keep the experience lighter than flat posting
- Make personality and compatibility easier to express than in the current version

### 7. Saved
Saved is a personal shortlist.

Purpose:
- Let users return to items they want to revisit

Content:
- Saved flats
- Saved flatmate profiles
- Recent activity or viewed items if useful

Behavior:
- Empty state should guide the user back to browse
- Saved should feel like a continuation of evaluation, not a dead end

### 8. Account
Account is the user workspace.

Purpose:
- Handle profile, phone verification, preferences, and content management

Content:
- Identity summary
- Verification state
- Posting history
- Edit/manage actions
- Basic preferences

Behavior:
- Replace the current dashboard as the main management area
- Keep management and identity in one place instead of splitting them across multiple tabs that feel unrelated

### 9. Auth

Purpose:
- Let users enter the verified student system

Content:
- One clear sign-in entry
- One clear explanation of eligibility
- One fallback path for MFA or verification issues

Behavior:
- Login and signup should share one visual language and one structure
- The pages should feel like part of the marketplace, not a separate branded product

## Visual System Direction

### Core Principles
- One system, not a collection of page-specific styles
- Marketplace-first, utility-second
- Clear hierarchy, strong spacing rhythm, fewer ornamental containers
- More structure and less decorative repetition

### What To Remove
- Repeated generic cards as the default container
- Different shadows, roundedness, and spacing rules across pages
- Emoji-led decoration as the main visual language
- Marketing-style landing page clutter

### What To Introduce
- A consistent page shell
- A tighter type scale
- Fewer but stronger surfaces
- More structural separation through layout and spacing
- Stronger primary action treatment
- Better empty/loading/error patterns that match the final system

## Navigation Model
- Desktop should center around browse, post, saved, and account
- Mobile should use a simpler bottom or slide-up navigation model if needed
- Navigation labels should match user intent, not internal data models
- “Dashboard” should not be a first-class nav item

## State Requirements

### Loading
- Browse loading should look like a real discovery surface, not a spinner
- Detail loading should reserve media and text slots
- Posting steps should have step-aware placeholders if any async content is involved

### Empty
- Empty browse state should guide the user back into search or posting
- Saved empty state should encourage discovery
- Account empty state should explain how to start posting

### Error
- Error states should be inline, specific, and recoverable
- Network failures should not collapse the whole page into a dead end

## Migration Notes
- Existing routes can be kept temporarily as redirects while the new structure lands
- Current list and profile components can be reused as data sources, but not as the design template
- The current dashboard logic should be decomposed into account, saved, and listing management concerns

## Implementation Order
1. Create the new global shell and navigation
2. Redesign `Home`
3. Redesign `Browse`
4. Redesign `Detail`
5. Build the `Post` fork and the two guided creation flows
6. Build `Saved`
7. Rebuild `Account`
8. Replace login/signup with the same system
9. Add route redirects from the old page structure

## Acceptance Criteria
- The app reads as one marketplace, not a stack of unrelated pages
- Browse is the dominant experience
- Posting feels guided and shorter
- Saved and account are distinct and useful
- The dashboard concept is no longer necessary
- The redesign can support both flats and flatmates without duplicating the entire UI system

