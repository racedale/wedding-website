import { identity } from "../data/identity";

const formUrl = new URL(identity.rsvpFormUrl);
formUrl.searchParams.set("embedded", "true");

function RsvpIcon({ name }: { name: string }) {
  return (
    <svg className="icon" aria-hidden="true">
      <use href={`#i-${name}`} />
    </svg>
  );
}

export default function RsvpSection() {
  return (
    <section className="section section--sage rsvp" id="rsvp">
      <img
        className="sprig sprig--rsvp"
        src="assets/img/corner-sprig.svg"
        alt=""
        aria-hidden="true"
      />
      <div className="container rsvp-layout">
        <div className="rsvp-intro" data-reveal>
          <p className="eyebrow">RSVP</p>
          <h2>Will you join us?</h2>
          <p className="lede">
            We can’t wait to celebrate with you. Kindly reply by {identity.rsvpDeadline} so we
            can save your seat at the table.
          </p>
          <div className="rsvp-deadline">
            <RsvpIcon name="calendar" />
            <div>
              <strong>Kindly reply by {identity.rsvpDeadline}</strong>
              <span>One to five people per reply</span>
            </div>
          </div>
          <p className="rsvp-contact">
            Questions? Write to{" "}
            <a href={`mailto:${identity.contact}`}>{identity.contact}</a>.
          </p>
        </div>

        <div className="rsvp-card gilt" data-reveal>
          <div className="rsvp-google" data-rsvp-open>
            <div className="form-head">
              <p className="eyebrow">Your reply</p>
              <h3>We’d love to know</h3>
              <p>
                The form below is hosted securely by Google. Google Forms provides your
                confirmation and the link to edit your reply.
              </p>
            </div>
            <iframe
              className="rsvp-form-frame"
              src={formUrl.toString()}
              title={`${identity.couple} wedding RSVP`}
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
            >
              Your browser cannot display the RSVP form. Use the link below to open it directly.
            </iframe>
            <div className="rsvp-form-fallback">
              <p>
                Your reply is collected by Google Forms and stored in our wedding-planning
                spreadsheet.
              </p>
              <a
                className="btn"
                href={identity.rsvpFormUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open the form in a new tab
                <RsvpIcon name="arrow" />
              </a>
            </div>
          </div>

          <div className="rsvp-closed" data-rsvp-closed hidden>
            <RsvpIcon name="calendar" />
            <p className="eyebrow">Replies are closed</p>
            <h3>Let’s make a plan</h3>
            <p>
              The online RSVP deadline has passed. Please email us directly and we’ll help with
              your reply.
            </p>
            <a className="btn" href={`mailto:${identity.contact}`}>
              Email {identity.contact}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
