import { useEffect, useState } from "react";
import { identity } from "../data/identity";

type CountdownValue = {
  label: string;
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
};

function calculateCountdown(now = Date.now()): CountdownValue {
  const target = new Date(identity.weddingDate).getTime();
  const difference = target - now;
  if (difference <= 0) {
    return { label: "Today is the day", days: "000", hours: "00", minutes: "00", seconds: "00" };
  }
  const pad = (value: number, length: number) => String(value).padStart(length, "0");
  return {
    label: "Counting down to forever",
    days: pad(Math.floor(difference / 86_400_000), 3),
    hours: pad(Math.floor((difference % 86_400_000) / 3_600_000), 2),
    minutes: pad(Math.floor((difference % 3_600_000) / 60_000), 2),
    seconds: pad(Math.floor((difference % 60_000) / 1_000), 2),
  };
}

export default function Countdown() {
  const [value, setValue] = useState<CountdownValue>({
    label: "Counting down to forever",
    days: "000",
    hours: "00",
    minutes: "00",
    seconds: "00",
  });

  useEffect(() => {
    const tick = () => {
      const next = calculateCountdown();
      setValue(next);
      return next.label !== "Today is the day";
    };
    if (!tick()) return;
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <section className="countdown-band" aria-label="Countdown to the wedding">
      <div className="container countdown-inner">
        <p className="countdown-label">{value.label}</p>
        <div className="countdown" id="countdown">
          <div className="countdown-item"><span data-days>{value.days}</span><small>Days</small></div>
          <div className="countdown-item"><span data-hours>{value.hours}</span><small>Hours</small></div>
          <div className="countdown-item"><span data-minutes>{value.minutes}</span><small>Minutes</small></div>
          <div className="countdown-item"><span data-seconds>{value.seconds}</span><small>Seconds</small></div>
        </div>
        <p className="visually-hidden">
          The wedding is on {identity.weddingDateLabel} at the {identity.venue} in Denver, Colorado.
        </p>
      </div>
    </section>
  );
}
