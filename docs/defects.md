# Defect log

Real defects in the Restful Booker Platform found by this suite, registered in
[src/utils/defects.ts](../src/utils/defects.ts). None of them is hidden; each is tracked in one of two ways.

**Functional defects (DEF-001 to DEF-008)** have a test that asserts the **correct** behaviour and is
marked as an expected failure with `knownDefect(...)`:

- the suite stays green while the defect exists, and the report shows an annotation for it;
- when the defect is fixed, the test unexpectedly passes and **fails the run**, so we remove the marker.

**Accessibility defects (DEF-009 to DEF-012)** are tracked by an accessibility "ratchet"
([src/utils/a11y.ts](../src/utils/a11y.ts)). Each page test lists the axe rules it is known to violate:

- a violation that is **not** on the list fails the test, so new problems are caught;
- a listed violation that is **no longer found** fails the test softly, so the list stays accurate;
- every known violation is annotated in the report, and every scan attaches a readable summary.

`test.fail()` is not used here because it would also hide any new violation on the same page.

| ID      | Severity | Area     | Summary                                                                 | Test                                                                             |
| ------- | -------- | -------- | ----------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| DEF-001 | Low      | Rooms    | `GET /room/{id}` for a non-existent room returns **500** instead of 404 | `rooms.spec.ts`: requesting a room that does not exist returns 404               |
| DEF-002 | High     | Bookings | A booking for a **room that does not exist** is accepted (201)          | `bookings.spec.ts`: a booking for a room that does not exist is rejected         |
| DEF-003 | Medium   | Bookings | A booking with dates **in the past** is accepted (201)                  | `bookings.spec.ts`: a booking with dates in the past is rejected                 |
| DEF-004 | Low      | Bookings | A booking **without booking dates** returns **500** instead of 400      | `bookings.spec.ts`: a booking without booking dates is rejected as a bad request |
| DEF-005 | Medium   | Security | 400 responses expose **internal Java class and method signatures**      | `rooms.spec.ts`: validation errors do not expose server implementation details   |
| DEF-006 | Medium   | Data     | Deleting a room **leaves its bookings behind** (orphaned records)       | `rooms.spec.ts`: deleting a room also removes its bookings                       |
| DEF-007 | High     | Privacy  | `GET /message/{id}` returns guest **email and phone without auth**      | `messages.spec.ts`: a guest cannot read another guest's message details          |
| DEF-008 | High     | UI       | Booking dates that are **already taken crashes the reservation page**   | `ui/booking.spec.ts`: a guest is told when the chosen dates are already booked   |
| DEF-009 | High     | A11y     | Form fields have **no accessible label** (axe `label`, critical)        | `a11y/accessibility.spec.ts`: home page, admin rooms page                        |
| DEF-010 | High     | A11y     | Admin room dropdowns have **no accessible name** (axe `select-name`)    | `a11y/accessibility.spec.ts`: admin rooms page                                   |
| DEF-011 | Medium   | A11y     | Footer social icon links have **no accessible text** (axe `link-name`)  | `a11y/accessibility.spec.ts`: home page, reservation page                        |
| DEF-012 | Medium   | A11y     | Text **fails WCAG AA colour contrast** (axe `color-contrast`)           | `a11y/accessibility.spec.ts`: all four pages                                     |

## Details

### DEF-001: Missing room returns 500

`GET /api/room/{id}` for an id that does not exist (including a just-deleted room) returns
`500 Internal Server Error`. Expected `404 Not Found`. Bookings handle the same case correctly (404).

### DEF-002: Booking for a non-existent room is accepted

`POST /api/booking` with a `roomid` that does not exist returns `201 Created` and stores the booking.
Expected `400` or `404`. Impact: orphaned bookings, and guests could "book" rooms that are not offered.

### DEF-003: Bookings in the past are accepted

`POST /api/booking` with check-in and check-out dates in the past returns `201`. The UI calendar may
prevent this, but the API (the real trust boundary) does not.

### DEF-004: Missing booking dates cause a server error

`POST /api/booking` without a `bookingdates` object returns `500`. Expected a `400` validation error
like the other required fields produce.

### DEF-005: Validation errors leak implementation details

Every `400` response's `errorMessage` contains framework internals, e.g.
`org.springframework.http.ResponseEntity<...> com.automationintesting.api.RoomController.createRoom(...)
throws java.sql.SQLException`. This is information disclosure (OWASP: security misconfiguration). The
`fieldErrors` array already carries the user-facing message.

### DEF-006: Room deletion orphans bookings

After `DELETE /api/room/{id}` (202), the room's bookings are still returned by `GET /api/booking/{id}`.
Expected either a cascade delete or a refusal to delete a room with bookings.

### DEF-007: Guest messages readable without authentication

`GET /api/message` lists all messages and `GET /api/message/{id}` returns full details, including the
sender's **email and phone**, to anonymous users. Expected `403` for non-admins.

### DEF-008: Unavailable dates crash the reservation page

When a guest submits a booking for dates that are already taken, the API correctly answers
`409 Conflict`, but the front end does not handle it: the whole page is replaced by Next.js's
"This page couldn't load" error screen. The guest loses the form and gets no explanation. Expected:
the form stays on screen with a message such as "These dates are not available". Reproduced in
Chromium, Firefox and WebKit.

### DEF-009: Form fields without labels (WCAG 1.3.1, 4.1.2)

Screen-reader users hear only "edit text" for: the check-in and check-out date pickers on the home
page, the contact form's message box (which has a visible "Message" text that is not tied to it), and
the room name and price inputs in the admin "create room" row. Fix: `<label for>` or `aria-label`.

### DEF-010: Unnamed dropdowns in room management (WCAG 4.1.2)

The "type" and "accessible" `<select>` elements in the admin "create room" row have no accessible
name. The column headings above them are plain paragraphs, not labels.

### DEF-011: Empty social media links (WCAG 2.4.4, 4.1.2)

The three footer links (Facebook, Instagram, Twitter) contain only an icon font glyph, so they are
announced as "link" with no purpose. They also all point to `#`. Fix: `aria-label` on each link.

### DEF-012: Insufficient colour contrast (WCAG 1.4.3)

Below the 4.5:1 AA ratio: footer links ("Cookie-Policy", "Privacy-Policy", author link), the
reservation page breadcrumb, out-of-month calendar dates, and the red outline "Logout" button on admin
pages.

## Observations (not raised as defects)

- **Invalid date ranges return 409 Conflict.** Check-out before check-in, or the same day, gets `409`,
  the same status as a genuine overlap. `400 Bad Request` would describe the problem better. Tests assert
  the current behaviour.
- **Room creation returns an empty body.** `POST /api/room` answers `201` without the new room or its
  id, so clients must look the room up by name. The suite does this in `TestDataManager`.
- **Bookings create notification messages.** Each booking also creates an admin message (e.g. "You
  have a new booking!"). These cannot be reliably attributed to a test run, so they are not cleaned up.
- **The home page lists only the seeded rooms.** Rooms created through the API or admin panel never
  appear in "Our Rooms" (checked for over a minute, and after a date search), although the API
  returns them. UI booking tests therefore open the reservation page for their own room by URL.
- **The public instance resets itself frequently.** Monitoring showed data wipes every 3 to 12 minutes,
  at irregular intervals. Admin sessions are invalidated too. The suite uses a fresh admin session per
  test, and CI retries recover a test that was running at the moment of a reset.
- **Room images all share the alt text "Single Room".** Every card on the home page uses the same alt
  text whatever the room type. axe only checks that alt text exists, not that it is accurate, so this
  is a manual finding.
- **The admin message dialog is named "onRequestClose Example".** Its `aria-label` is placeholder text
  from a library example, so screen readers announce a meaningless name. The page is outside the
  current accessibility scan scope.
