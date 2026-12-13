import { useEffect, useState } from "react";
import { identity } from "../data/identity";

const LOTR_EXTENDED_MARATHON_MS = 11.4 * 3_600_000;
const marathonFormatter = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

type SiteMode = "laura" | "dale";
type CountdownUnit = "standard" | "lotr";

type CountdownValue = {
  isWeddingDay: boolean;
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
  lotrMarathons: string;
};

function calculateCountdown(now = Date.now()): CountdownValue {
  const target = new Date(identity.weddingDate).getTime();
  const difference = target - now;
  if (difference <= 0) {
    return {
      isWeddingDay: true,
      days: "000",
      hours: "00",
      minutes: "00",
      seconds: "00",
      lotrMarathons: "0.0",
    };
  }
  const pad = (value: number, length: number) => String(value).padStart(length, "0");
  return {
    isWeddingDay: false,
    days: pad(Math.floor(difference / 86_400_000), 3),
    hours: pad(Math.floor((difference % 86_400_000) / 3_600_000), 2),
    minutes: pad(Math.floor((difference % 3_600_000) / 60_000), 2),
    seconds: pad(Math.floor((difference % 60_000) / 1_000), 2),
    lotrMarathons: marathonFormatter.format(difference / LOTR_EXTENDED_MARATHON_MS),
  };
}

export default function Countdown() {
  const [mode, setMode] = useState<SiteMode>("laura");
  const [unit, setUnit] = useState<CountdownUnit>("standard");
  const [unitAnnouncement, setUnitAnnouncement] = useState("");
  const [value, setValue] = useState<CountdownValue>({
    isWeddingDay: false,
    days: "000",
    hours: "00",
    minutes: "00",
    seconds: "00",
    lotrMarathons: "0.0",
  });

  useEffect(() => {
    const root = document.documentElement;
    const syncMode = () => setMode(root.dataset.mode === "dale" ? "dale" : "laura");
    syncMode();

    const observer = new MutationObserver(syncMode);
    observer.observe(root, { attributes: true, attributeFilter: ["data-mode"] });

    const tick = () => {
      const next = calculateCountdown();
      setValue(next);
      return !next.isWeddingDay;
    };
    const stillCounting = tick();
    const timer = stillCounting ? window.setInterval(tick, 1000) : undefined;
    return () => {
      observer.disconnect();
      if (timer !== undefined) window.clearInterval(timer);
    };
  }, []);

  const label = value.isWeddingDay
    ? "Today is the day"
    : mode === "dale"
      ? "Lights out and away we go"
      : "Counting down to forever";

  const toggleUnit = () => {
    const next: CountdownUnit = unit === "standard" ? "lotr" : "standard";
    setUnit(next);
    setUnitAnnouncement(
      next === "lotr"
        ? "Countdown shown in extended-edition Lord of the Rings marathons."
        : "Countdown shown in days, hours, minutes, and seconds.",
    );
  };

  return (
    <section className="countdown-band" aria-label="Countdown to the wedding">
      <div className="container countdown-inner">
        <p className="countdown-label">{label}</p>
        <button
          className={unit === "lotr" ? "countdown countdown--single" : "countdown"}
          id="countdown"
          type="button"
          aria-label={unit === "standard" ? "View in LotR marathons" : "View in days & hours"}
          onClick={toggleUnit}
        >
          {unit === "standard" ? (
            <>
              <span className="countdown-item"><span data-days>{value.days}</span><small>Days</small></span>
              <span className="countdown-item"><span data-hours>{value.hours}</span><small>Hours</small></span>
              <span className="countdown-item"><span data-minutes>{value.minutes}</span><small>Minutes</small></span>
              <span className="countdown-item"><span data-seconds>{value.seconds}</span><small>Seconds</small></span>
            </>
          ) : (
            <span className="countdown-item countdown-item--single">
              <span data-lotr-marathons>{value.lotrMarathons}</span>
              <small>Extended-edition <em>Lord of the Rings</em> marathons (~11.4 hrs each)</small>
            </span>
          )}
        </button>
        <p className="visually-hidden" aria-live="polite" aria-atomic="true">
          {unitAnnouncement}
        </p>
        <p className="visually-hidden">
          The wedding is on {identity.weddingDateLabel} at the {identity.venue} in Denver, Colorado.
        </p>
      </div>
    </section>
  );
}
