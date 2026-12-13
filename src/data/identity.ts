import { rsvpClosedAtIso } from "./rsvp-deadline.js";

const streetAddress = "2044 E. Evans Ave.";
const cityAddress = "Denver, Colorado 80208";

export const identity = {
  couple: "Laura & Dale",
  shortCouple: "Laura and Dale",
  firstNames: ["Laura", "Dale"] as const,
  venue: "Joy Burns Center",
  streetAddress,
  cityAddress,
  address: `${streetAddress}, ${cityAddress.replace("Colorado ", "CO ")}`,
  location: "Denver, Colorado",
  weddingDate: "2027-03-13T17:00:00-07:00",
  weddingDateLabel: "March 13, 2027",
  weddingMonthYear: "March 2027",
  weddingDateWords: ["Saturday, the thirteenth of March", "two thousand twenty-seven"] as const,
  contact: "hello@daleandlaura.wedding",
  rsvpDeadline: "February 12, 2027",
  rsvpClosedAt: rsvpClosedAtIso,
  rsvpFormUrl: "https://docs.google.com/forms/d/e/1FAIpQLSfBcL_DluAD0LjTX9jtcxqZ2QECCUa6zqyI-9VmxDdudU04FQ/viewform",
} as const;
