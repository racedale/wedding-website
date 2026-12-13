# Wedding Website

A single-page wedding site for **Laura & Dale**, told in one active design direction and documented by a rendered **design guide** that ships unlinked. The vocabulary below is the shared language for the site, the guide, and the plan to adopt one onto the other.

## Language

**Paper & Petals**:
The active design direction — the clean guide's colour, type and motion printed on handmade paper. The only direction the **guest-facing site** uses.
_Avoid_: combined guide, Paper and Petals, the new look

**Guest-facing site**:
The one page a guest sees, at the repository root. The only surface whose copy must be truthful.
_Avoid_: live site (ambiguous — it has meant both this page and the retired **specimen**)

**Design guide**:
The rendered and written reference for **Paper & Petals**. Published alongside the site but never linked from it.
_Avoid_: style guide, reference page

**Specimen**:
A retired page kept only to show a superseded direction as it once rendered, excluded from deployment.
_Avoid_: draft, old version

**Identity**:
The single set of couple, venue, date and contact facts the site states about itself. One set exists at a time, shared by the site and the **design guide**.
_Avoid_: details, metadata, config

**Laura & Dale**:
The standing **placeholder** couple for this repository. The names are not real people; the **Identity** fields that reference them are real-shaped but invented.
_Avoid_: Amelia & James

**Canonical values**:
The **Identity** facts the site treats as authoritative — names, venue, address, ceremony date and time, email. Every restatement elsewhere is a copy of these.

**Venue**:
Joy Burns Center, 2044 E. Evans Ave., Denver, CO 80208 — the name the site states, in copy and in the calendar file alike.
_Avoid_: Knoebel Events (the operating brand at the same address; see ADR-0002)

**Room**:
A named space inside the **Venue** where part of the day happens: Tuscan Ballroom or Hamill Atrium.
_Avoid_: location, site

**Gesture**:
A single handmade surface treatment carried by one component. Four exist: the **deckle**, **linen**, **gilt rule** and **Section band**. A component carries at most one.
_Avoid_: texture, treatment, decoration

**Deckle**:
One torn top edge with an inked hairline, on a component with clean other edges.
_Avoid_: torn edge, scallop

**Linen**:
A fine woven pattern filling a panel of short facts, never long copy.

**Gilt rule**:
A single inset gold hairline just inside a component's own edge. The only gesture on the **RSVP** card.
_Avoid_: gold border, gold fill

**Section band**:
One horizontal decorative band laid between the story and day sections, never behind copy. In **Laura mode** it is a faded band of pressed petals; in **Dale mode** it is a crisp black-and-white checkerboard.
_Avoid_: petal band, petal divider, petal strip

**Motif**:
A small botanical ornament. At most one per section; none is a mascot. The honeybee motif is deliberately unused.

**Bookplate**:
An optional double-ruled stamp. The guest-facing story currently uses a library checkout-card timeline in its place.
_Avoid_: ex libris card, seal

**Quiet zone**:
The section deliberately left without a **gesture**, so the page has somewhere to rest. The FAQ.

**Placeholder copy**:
Invented text that reads as final but is not yet true, marked so it cannot be mistaken for fact.
_Avoid_: dummy text, lorem

**Marked blank**:
A copy slot held empty for a fact only the couple can supply — lodging, party policy — rather than invented.
_Avoid_: TODO, placeholder

**RSVP deadline**:
11:59:59 PM Mountain time on February 12, 2027. Replies cannot be accepted or revised after this instant, and guests must contact the couple directly instead.
_Avoid_: cutoff, expiry

**Reply**:
One guest-entered attendance response, including the primary respondent, attendance, party members and wedding-planning notes. The term refers to the response itself, not an invitation or proof that the respondent was invited.
_Avoid_: submission, record, RSVP

**Party**:
The primary respondent and any additional named attendees on one **Reply**. A **Party** contains one to five people.
_Avoid_: guests, plus-ones

**Demo mode**:
A pre-release state in which the RSVP interface can be exercised without creating a real **Reply**. Demo mode must never tell a guest that a response was received.
