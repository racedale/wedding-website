import { identity } from "../data/identity";

type WeddingConfig = {
  date: string | undefined;
  couple: string;
  venue: string;
  location: string;
};

const body = document.body;
const config: WeddingConfig = {
  date: body.dataset.weddingDate,
  couple: body.dataset.couple || identity.couple,
  venue: body.dataset.venue || identity.venue,
  location: body.dataset.location || identity.address,
};
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const revealItems = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
if (!reduceMotion.matches && "IntersectionObserver" in window) {
  document.documentElement.classList.add("reveals-active");
  revealItems.forEach((item) => {
    const siblings = Array.from(item.parentElement?.children ?? []).filter(
      (child): child is HTMLElement => child instanceof HTMLElement && child.hasAttribute("data-reveal"),
    );
    item.style.transitionDelay = `${Math.min(siblings.indexOf(item) * 90, 360)}ms`;
  });
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
  );
  revealItems.forEach((item) => observer.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add("is-visible"));
}

let toastTimer: number | undefined;
let toastHideTimer: number | undefined;
const showToast = (message: string) => {
  const toast = document.querySelector<HTMLElement>("#toast");
  if (!toast) return;
  toast.textContent = message;
  toast.hidden = false;
  window.clearTimeout(toastTimer);
  window.clearTimeout(toastHideTimer);
  window.requestAnimationFrame(() => toast.classList.add("is-visible"));
  toastTimer = window.setTimeout(() => {
    toast.classList.remove("is-visible");
    toastHideTimer = window.setTimeout(() => {
      toast.hidden = true;
    }, 300);
  }, 2200);
};

const padIcs = (value: number) => String(value).padStart(2, "0");
const toIcsDate = (date: Date) =>
  `${date.getUTCFullYear()}${padIcs(date.getUTCMonth() + 1)}${padIcs(date.getUTCDate())}T${padIcs(
    date.getUTCHours(),
  )}${padIcs(date.getUTCMinutes())}${padIcs(date.getUTCSeconds())}Z`;
const escapeIcs = (value: string) =>
  value.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");

const downloadCalendar = () => {
  const start = config.date ? new Date(config.date) : new Date(Number.NaN);
  if (Number.isNaN(start.getTime())) return;
  const end = new Date(start.getTime() + 7 * 60 * 60 * 1000);
  const stamp = new Date();
  const slug = config.couple.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Laura and Dale//Wedding//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${slug}-${start.getTime()}@wedding`,
    `DTSTAMP:${toIcsDate(stamp)}`,
    `DTSTART:${toIcsDate(start)}`,
    `DTEND:${toIcsDate(end)}`,
    `SUMMARY:${escapeIcs(`${config.couple} — Wedding`)}`,
    `LOCATION:${escapeIcs(`${config.venue}, ${config.location}`)}`,
    "DESCRIPTION:" +
      escapeIcs("Ceremony at 5:00 PM. Dressy casual to cocktail attire. Dinner, dancing and dessert to follow."),
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  const blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${slug}-wedding.ics`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast("Calendar invite downloaded");
};

document.querySelectorAll<HTMLElement>("[data-add-calendar]").forEach((button) => {
  button.addEventListener("click", downloadCalendar);
});
