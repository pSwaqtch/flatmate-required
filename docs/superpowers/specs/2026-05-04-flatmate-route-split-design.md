# Flatmate Route Split Design

## Goal

Replace the single mixed `/item/[id]` detail page with two structured routes:

- `/listings/[id]` for flats
- `/flatmates/[id]` for flatmate profiles

The flatmate experience must not reuse the flat layout. Each route needs its own information hierarchy and interaction model.

## What Changes

- Delete the mixed `/item/[id]` route entirely.
- Update all navigation and detail links to point to the new canonical routes.
- Keep `listings` detail pages property-first, photo-first, and action-led.
- Make `flatmates` detail pages profile-first, identity-led, and text-dense without copying the flat design.

## Route Structure

### Listings

`/listings/[id]`

Use this for property listings only. The page should emphasize:

- hero image gallery
- price and location
- room and furnishing summary
- map
- contact reveal and save actions

### Flatmates

`/flatmates/[id]`

Use this for seeker profiles only. The page should emphasize:

- avatar and identity
- budget and move-in intent
- preferred areas
- lifestyle and preference fields
- reveal contact action

## Visual Direction

### Listing Detail

- Keep the page compact and decision-oriented.
- Lead with a strong image gallery.
- Use short metadata rows and compact chips.
- Keep the map visible, but smaller than the media and summary.
- Keep `Reveal contact` and `Save` in the main action area.

### Flatmate Detail

- Do not reuse the listing page shell.
- Avoid a gallery-first layout.
- Use a profile dossier style with a larger identity block and denser text rows.
- Present preferences as plain readable fields rather than card sections.
- Make the page feel like a person profile, not a marketplace listing.

## Data Flow

- Listing pages fetch from the listing detail endpoint and render listing-only fields.
- Flatmate pages fetch from the flatmate detail endpoint and render profile-only fields.
- `ItemActions` should remain the shared contact/bookmark utility, but:
  - `showBookmark` stays on for listings
  - `showBookmark` stays off for flatmates
- Contact reveal should replace the button in place and show the revealed rows inline.

## Navigation Updates

Update all current `/item/[id]` links to the structured routes:

- browse cards
- map pin detail links
- saved items
- account listings
- listing creation redirect
- legacy redirect pages should be removed

## Error and Empty States

- If a listing or flatmate is missing, route to `/browse`.
- Keep the page-specific empty states short and direct.
- Do not introduce a shared fallback detail page.

## Testing

- Verify `/listings/[id]` renders listing-only content.
- Verify `/flatmates/[id]` renders profile-only content.
- Verify `/item/[id]` no longer exists as a page route.
- Verify all links and redirects now point to the structured URLs.
- Verify `Reveal contact` still works for both detail types.

