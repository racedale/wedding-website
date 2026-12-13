import { useEffect, useState } from 'react';
import { identity } from '../data/identity';

const openEvent = 'wedding:faq-open';

type FaqEntry = {
  id: string;
  question: string;
  answer: string;
};

const beforeDeadline: FaqEntry[] = [
  {
    id: 'faq-a0',
    question: 'Why do I need to have a COVID and flu vaccine and/or test to attend?',
    answer:
      'We have multiple loved ones who are immunocompromised and it’s very important to us that they are safe at our wedding. Please be sure to have received both the COVID and flu vaccines within three months and/or take a combo COVID and flu at-home test shortly before the wedding (tests are readily available at drug stores). If the test is positive or if you feel sick on the day, please do not attend (we will understand! Just let us know).',
  },
  {
    id: 'faq-a1',
    question: 'Can I bring a plus one?',
    answer:
      'We’ve tried to indicate in our initial text or email all whom we’re able to extend an invitation to, but we are far from perfect so please reach out via text, call, or email if it’s unclear!',
  },
  {
    id: 'faq-a2',
    question: 'Are children welcome?',
    answer:
      'We welcome your children, though we can’t promise there will be no explicit songs blasting on the dance floor. If a kid is old enough to need a seat and a plate at dinner, please include them on the RSVP form. Children under 10 can have a kid’s meal option - just let us know!',
  },
  {
    id: 'faq-a3',
    question: 'What should I wear?',
    answer:
      'Dressy, fun, cocktail, comfortable. It’s ultimately up to you, but we would guess that most people will land somewhere in the vicinity of semi-formal. Make sure you can dance in your shoes!',
  },
  {
    id: 'faq-a4',
    question: 'Is there parking?',
    answer: 'Yes, the venue has a paid parking garage a short walk away.',
  },
  {
    id: 'faq-a5',
    question: 'Will the ceremony be outdoors?',
    answer:
      'No. The ceremony, cocktails and dinner are all indoors, in the Tuscan Ballroom and the Hamill Atrium.',
  },
];

const afterDeadline: FaqEntry[] = [
  {
    id: 'faq-a7',
    question: 'Can I take photos?',
    answer:
      'Please keep phones and cameras away during the ceremony. After that, go crazy! We’ve created a shared album for everyone’s pics.',
  },
];

function questionId(answerId: string) {
  return answerId.replace('-a', '-q');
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
    <div className={`faq-item${open ? ' is-open' : ''}`}>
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
      <div
        className="faq-answer"
        id={entry.id}
        role="region"
        aria-labelledby={buttonId}
        aria-hidden={!open}
      >
        <div>
          <p>{entry.answer}</p>
        </div>
      </div>
    </div>
  );
}

function useCoordinatedFaq() {
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    const handleOpen = (event: Event) => {
      const otherId = (event as CustomEvent<string>).detail;
      setOpenId((current) => (current === otherId ? current : null));
    };
    window.addEventListener(openEvent, handleOpen);
    return () => window.removeEventListener(openEvent, handleOpen);
  }, []);

  const toggle = (id: string) => {
    const next = openId === id ? null : id;
    setOpenId(next);
    if (next)
      window.dispatchEvent(new CustomEvent<string>(openEvent, { detail: id }));
  };

  return { openId, toggle };
}

export function GuestFaqItems({ position }: { position: 'before' | 'after' }) {
  const entries = position === 'before' ? beforeDeadline : afterDeadline;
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
    id: 'faq-a6',
    question: 'When is the RSVP deadline?',
    answer: `Kindly reply by ${identity.rsvpDeadline}. You can RSVP right here on this page; the form itself closes at the end of that day.`,
  };
  const { openId, toggle } = useCoordinatedFaq();
  return (
    <FaqItem
      entry={entry}
      open={openId === entry.id}
      onToggle={() => toggle(entry.id)}
    />
  );
}
