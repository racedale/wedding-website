import { useEffect, useState } from "react";
import { identity } from "../data/identity";

const openEvent = "wedding:faq-open";

type FaqEntry = {
  id: string;
  question: string;
  answer: string;
};

const beforeDeadline: FaqEntry[] = [
  {
    id: "faq-a1",
    question: "Can I bring a plus one?",
    answer: "Your invitation will name everyone we’ve saved a seat for. If you’re unsure, send us a note and we’ll sort it out.",
  },
  {
    id: "faq-a2",
    question: "Are children welcome?",
    answer: "[FILL: kids policy]",
  },
  {
    id: "faq-a3",
    question: "What should I wear?",
    answer: "From dressy casual up to cocktail attire — or anything that makes you feel comfortable and celebratory. We care about being with you, not about what you’re wearing.",
  },
  {
    id: "faq-a4",
    question: "Is there parking?",
    answer: "Yes — the venue has a dedicated parking garage a short walk from the entrance.",
  },
  {
    id: "faq-a5",
    question: "Will the ceremony be outdoors?",
    answer: "No. The ceremony, cocktails and dinner are all indoors, in the Tuscan Ballroom and the Hamill Atrium.",
  },
];

const afterDeadline: FaqEntry[] = [
  {
    id: "faq-a7",
    question: "Can I take photos?",
    answer: "Please turn off or silence phones and keep them stowed away during the ceremony. We promise to share photos afterwards! After that, snap away — the shared album is where they all come together.",
  },
];

function questionId(answerId: string) {
  return answerId.replace("-a", "-q");
}

function FaqItem({
  entry,
  open,
  onToggle,
}: {
  entry: FaqEntry;
  open: boolean;
  onToggle: () => void;
}) {
  const buttonId = questionId(entry.id);
  return (
    <div className={`faq-item${open ? " is-open" : ""}`}>
      <h3>
        <button
          className="faq-question"
          type="button"
          aria-expanded={open}
          aria-controls={entry.id}
          id={buttonId}
          onClick={onToggle}
        >
          {entry.question}
          <span className="faq-icon" aria-hidden="true" />
        </button>
      </h3>
      <div className="faq-answer" id={entry.id} role="region" aria-labelledby={buttonId} aria-hidden={!open}>
        <div><p>{entry.answer}</p></div>
      </div>
    </div>
  );
}

function useCoordinatedFaq() {
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    const handleOpen = (event: Event) => {
      const otherId = (event as CustomEvent<string>).detail;
      setOpenId((current) => current === otherId ? current : null);
    };
    window.addEventListener(openEvent, handleOpen);
    return () => window.removeEventListener(openEvent, handleOpen);
  }, []);

  const toggle = (id: string) => {
    const next = openId === id ? null : id;
    setOpenId(next);
    if (next) window.dispatchEvent(new CustomEvent<string>(openEvent, { detail: id }));
  };

  return { openId, toggle };
}

export function GuestFaqItems({ position }: { position: "before" | "after" }) {
  const entries = position === "before" ? beforeDeadline : afterDeadline;
  const { openId, toggle } = useCoordinatedFaq();
  return entries.map((entry) => (
    <FaqItem
      key={entry.id}
      entry={entry}
      open={openId === entry.id}
      onToggle={() => toggle(entry.id)}
    />
  ));
}

export function RsvpDeadlineFaq() {
  const entry: FaqEntry = {
    id: "faq-a6",
    question: "When is the RSVP deadline?",
    answer: `Kindly reply by ${identity.rsvpDeadline}. You can RSVP right here on this page — it takes about a minute.`,
  };
  const { openId, toggle } = useCoordinatedFaq();
  return <FaqItem entry={entry} open={openId === entry.id} onToggle={() => toggle(entry.id)} />;
}
