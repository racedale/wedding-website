# Adopt Paper & Petals on a fresh root page and retire the specimen

The existing root page is a rough-draft specimen of the superseded clean direction, but it is also the only implementation of every working feature the site needs (countdown, FAQ, calendar file, reveals, petals, demo RSVP). We adopted Paper & Petals by forking that page to a new `index.html` rather than adopting in place or authoring fresh, so the retired specimen could be kept intact for reference while behaviour parity was guaranteed by inheritance rather than by re-implementation.

This ADR preserves the historical adoption rationale. The later [Google Forms RSVP decision](0005-use-google-forms-for-rsvp.md) superseded the demo-RSVP part of this record.

**Considered options**: adopt in place (rejected — destroys the superseded specimen and its identity); author a new page from scratch against the guide (rejected — would re-introduce exactly the behaviour the direction says to leave untouched); fork and rewrite copy (chosen).

**Consequences**: the retired specimen must move out of the deploy set, and the phrase "live site" becomes meaningless because two pages briefly render from one asset tree. See ADR-0003 for what ships.
