import { useEffect, useRef } from "react";
import { identity } from "../data/identity";

type Reply = {
  name: string;
  email: string;
  attending: string;
  guests: string;
  dietary: string;
  song: string;
  message: string;
  submittedAt?: string;
};

const storageKey = "amelia-james-rsvp-2027";
const query = <T extends Element>(selector: string, root: ParentNode) =>
  root.querySelector<T>(selector);
const queryAll = <T extends Element>(selector: string, root: ParentNode) =>
  Array.from(root.querySelectorAll<T>(selector));

function RsvpIcon({ name }: { name: string }) {
  return (
    <svg className="icon" aria-hidden="true">
      <use href={`#i-${name}`} />
    </svg>
  );
}

export default function RsvpSection() {
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const form = query<HTMLFormElement>("#rsvp-form", root ?? document);
    if (!root || !form) return;

    const successPanel = query<HTMLElement>("#rsvp-success", root);
    const savedNote = query<HTMLElement>("#rsvp-saved", root);
    const demoNote = query<HTMLElement>("#rsvp-demo-note", root);
    const formError = query<HTMLElement>("#rsvp-form-error", root);
    const submitButton = query<HTMLButtonElement>("button[type='submit']", form);
    const submitLabel = query<HTMLElement>("[data-submit-label]", form);
    const attendingInputs = queryAll<HTMLInputElement>("input[name='attending']", form);
    const conditionalFields = queryAll<HTMLElement>("[data-when-attending]", form);
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const endpoint = (document.body.dataset.rsvpEndpoint ?? "").trim();
    const timerIds: number[] = [];
    if (!submitButton) return;
    submitButton.disabled = false;

    const fieldMap = {
      name: query<HTMLInputElement>("#rsvp-name", root),
      email: query<HTMLInputElement>("#rsvp-email", root),
      guests: query<HTMLSelectElement>("#rsvp-guests", root),
      dietary: query<HTMLInputElement>("#rsvp-dietary", root),
      song: query<HTMLInputElement>("#rsvp-song", root),
      message: query<HTMLTextAreaElement>("#rsvp-message", root),
    };

    const attendingValue = () =>
      attendingInputs.find((input) => input.checked)?.value ?? "";

    const setError = (key: "name" | "email" | "attending", message: string) => {
      const field = key === "attending" ? attendingInputs[0] : fieldMap[key];
      const error = query<HTMLElement>(`#err-${key}`, form);
      if (error) {
        error.textContent = message;
        error.hidden = false;
      }
      field?.setAttribute("aria-invalid", "true");
    };

    const clearError = (key: "name" | "email" | "attending") => {
      const field = key === "attending" ? attendingInputs[0] : fieldMap[key];
      const error = query<HTMLElement>(`#err-${key}`, form);
      if (error) {
        error.hidden = true;
        error.textContent = "";
      }
      field?.removeAttribute("aria-invalid");
    };

    const syncConditionalFields = () => {
      const declined = attendingValue() === "no";
      conditionalFields.forEach((field) => {
        field.hidden = declined;
        if (!declined) return;
        const input = field.querySelector<HTMLInputElement | HTMLSelectElement>("input, select");
        if (input instanceof HTMLSelectElement) input.value = "1";
        else if (input) input.value = "";
      });
    };

    const handleAttending = () => syncConditionalFields();
    attendingInputs.forEach((input) => input.addEventListener("change", handleAttending));

    let saved: Reply | null = null;
    try {
      const parsed: unknown = JSON.parse(window.localStorage.getItem(storageKey) ?? "null");
      if (parsed && typeof parsed === "object") saved = parsed as Reply;
    } catch {
      saved = null;
    }

    if (saved) {
      if (fieldMap.name) fieldMap.name.value = saved.name || "";
      if (fieldMap.email) fieldMap.email.value = saved.email || "";
      if (fieldMap.guests) fieldMap.guests.value = saved.guests || "1";
      if (fieldMap.dietary) fieldMap.dietary.value = saved.dietary || "";
      if (fieldMap.song) fieldMap.song.value = saved.song || "";
      if (fieldMap.message) fieldMap.message.value = saved.message || "";
      attendingInputs.forEach((input) => {
        input.checked = input.value === saved?.attending;
      });
      if (savedNote && saved.name) {
        savedNote.textContent = `We already have a reply from ${saved.name}. You can update it below.`;
        savedNote.hidden = false;
      }
    }
    syncConditionalFields();

    const collect = (): Reply => ({
      name: fieldMap.name?.value.trim() ?? "",
      email: fieldMap.email?.value.trim() ?? "",
      attending: attendingValue(),
      guests: attendingValue() === "yes" ? fieldMap.guests?.value ?? "1" : "0",
      dietary: attendingValue() === "yes" ? fieldMap.dietary?.value.trim() ?? "" : "",
      song: attendingValue() === "yes" ? fieldMap.song?.value.trim() ?? "" : "",
      message: fieldMap.message?.value.trim() ?? "",
      submittedAt: new Date().toISOString(),
    });

    const validate = (data: Reply) => {
      (["name", "email", "attending"] as const).forEach(clearError);
      if (formError) {
        formError.hidden = true;
        formError.textContent = "";
      }
      let firstInvalid: HTMLElement | null = null;
      if (data.name.length < 2) {
        setError("name", "Please tell us your full name.");
        firstInvalid = fieldMap.name;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email)) {
        setError("email", "Please enter a valid email address.");
        firstInvalid ??= fieldMap.email;
      }
      if (!data.attending) {
        setError("attending", "Please let us know whether you can join us.");
        firstInvalid ??= attendingInputs[0] ?? null;
      }
      firstInvalid?.focus();
      return !firstInvalid;
    };

    const setBusy = (busy: boolean) => {
      submitButton.disabled = busy;
      submitButton.style.opacity = busy ? ".65" : "";
      submitButton.style.cursor = busy ? "wait" : "";
      if (submitLabel) submitLabel.textContent = busy ? "Sending…" : "Send my reply";
    };

    const showSuccess = (data: Reply) => {
      if (!successPanel) return;
      const name = query<HTMLElement>("[data-success-name]", successPanel);
      const message = query<HTMLElement>("[data-success-message]", successPanel);
      const summary = query<HTMLElement>("[data-success-summary]", successPanel);
      if (name) name.textContent = data.name.split(/\s+/)[0];
      if (message) {
        message.textContent =
          data.attending === "yes"
            ? "We can't wait to celebrate with you. Your reply is safely with us — we'll be in touch with a few final details closer to the day."
            : "We'll miss you, but we're so grateful you let us know. We'll be thinking of you on the day.";
      }
      if (summary) {
        summary.textContent = "";
        const rows: Array<[string, string]> = [
          ["Reply", data.attending === "yes" ? "Joyfully accepts" : "Regretfully declines"],
        ];
        if (data.attending === "yes") {
          const guestCount = Number(data.guests) || 1;
          rows.push(["Guests", guestCount === 1 ? "Just me" : `${guestCount} guests`]);
          if (data.dietary) rows.push(["Dietary", data.dietary]);
          if (data.song) rows.push(["Song request", data.song]);
        }
        rows.forEach(([label, value]) => {
          const row = document.createElement("div");
          const term = document.createElement("dt");
          const detail = document.createElement("dd");
          term.textContent = label;
          detail.textContent = value;
          row.append(term, detail);
          summary.appendChild(row);
        });
      }
      if (demoNote) demoNote.hidden = Boolean(endpoint);
      form.hidden = true;
      successPanel.hidden = false;
      successPanel.setAttribute("tabindex", "-1");
      successPanel.focus({ preventScroll: true });
      successPanel.scrollIntoView({
        behavior: reduceMotion.matches ? "auto" : "smooth",
        block: "center",
      });
    };

    const handleSubmit = async (event: Event) => {
      event.preventDefault();
      const data = collect();
      if (!validate(data)) return;
      setBusy(true);
      if (formError) {
        formError.hidden = true;
        formError.textContent = "";
      }
      try {
        if (endpoint) {
          const response = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify(data),
          });
          if (!response.ok) throw new Error(`Request failed with ${response.status}`);
        } else {
          await new Promise<void>((resolve) => {
            timerIds.push(window.setTimeout(resolve, 650));
          });
        }
        try {
          window.localStorage.setItem(storageKey, JSON.stringify(data));
        } catch {
          // The reply can still be shown when storage is blocked.
        }
        showSuccess(data);
      } catch {
        if (formError) {
          formError.textContent =
            `We couldn't send your reply just now. Please try again, or email us at ${identity.contact}.`;
          formError.hidden = false;
        }
      } finally {
        setBusy(false);
      }
    };
    form.addEventListener("submit", handleSubmit);

    const editButton = query<HTMLButtonElement>("[data-edit-rsvp]", root);
    const handleEdit = () => {
      if (successPanel) successPanel.hidden = true;
      form.hidden = false;
      form.scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth", block: "start" });
      timerIds.push(
        window.setTimeout(() => fieldMap.name?.focus({ preventScroll: true }), 300),
      );
    };
    editButton?.addEventListener("click", handleEdit);

    return () => {
      form.removeEventListener("submit", handleSubmit);
      attendingInputs.forEach((input) => input.removeEventListener("change", handleAttending));
      editButton?.removeEventListener("click", handleEdit);
      timerIds.forEach((timer) => window.clearTimeout(timer));
    };
  }, []);

  return (
    <section className="section section--sage rsvp" id="rsvp" ref={rootRef}>
      <img className="sprig sprig--rsvp" src="assets/img/corner-sprig.svg" alt="" aria-hidden="true" />
      <div className="container rsvp-layout">
        <div className="rsvp-intro" data-reveal>
          <p className="eyebrow">RSVP</p>
          <h2>Will you join us?</h2>
          <p className="lede">
            We can’t wait to celebrate with you. Kindly reply by {identity.rsvpDeadline} so we can save your seat at the table.
          </p>
          <div className="rsvp-deadline">
            <RsvpIcon name="calendar" />
            <div>
              <strong>Kindly reply by {identity.rsvpDeadline}</strong>
              <span>One reply per invitation, please</span>
            </div>
          </div>
          <p className="rsvp-contact">
            Questions? Write to <a href={`mailto:${identity.contact}`}>{identity.contact}</a>.
          </p>
        </div>

        <div className="rsvp-card gilt" data-reveal>
          <form className="rsvp-form" id="rsvp-form" noValidate>
            <div className="form-head">
              <p className="eyebrow">Your reply</p>
              <h3>We’d love to know</h3>
            </div>
            <p className="form-saved" id="rsvp-saved" hidden />

            <div className="form-grid">
              <div className="field">
                <label htmlFor="rsvp-name">Full name</label>
                <input id="rsvp-name" name="name" type="text" autoComplete="name" required aria-describedby="err-name" />
                <p className="field-error" id="err-name" hidden />
              </div>
              <div className="field">
                <label htmlFor="rsvp-email">Email</label>
                <input id="rsvp-email" name="email" type="email" autoComplete="email" required aria-describedby="err-email" />
                <p className="field-error" id="err-email" hidden />
              </div>

              <fieldset className="field field--full">
                <legend>Will you be joining us?</legend>
                <div className="choice-grid">
                  <label className="choice">
                    <input type="radio" name="attending" value="yes" />
                    <span className="choice-box">
                      <RsvpIcon name="heart" />
                      <span><strong>Joyfully accepts</strong><small>I’ll be there with bells on</small></span>
                    </span>
                  </label>
                  <label className="choice">
                    <input type="radio" name="attending" value="no" />
                    <span className="choice-box">
                      <RsvpIcon name="leaf" />
                      <span><strong>Regretfully declines</strong><small>I’ll be there in spirit</small></span>
                    </span>
                  </label>
                </div>
                <p className="field-error" id="err-attending" hidden />
              </fieldset>

              <div className="field" data-when-attending>
                <label htmlFor="rsvp-guests">Number of guests</label>
                <select id="rsvp-guests" name="guests">
                  <option value="1">Just me</option>
                  <option value="2">2 guests</option>
                  <option value="3">3 guests</option>
                  <option value="4">4 guests</option>
                </select>
              </div>
              <div className="field" data-when-attending>
                <label htmlFor="rsvp-dietary">Dietary needs <span>(optional)</span></label>
                <input id="rsvp-dietary" name="dietary" type="text" placeholder="Allergies, vegetarian, etc." />
              </div>
              <div className="field field--full" data-when-attending>
                <label htmlFor="rsvp-song">A song that will get you dancing <span>(optional)</span></label>
                <input id="rsvp-song" name="song" type="text" placeholder="Artist & title" />
              </div>
              <div className="field field--full">
                <label htmlFor="rsvp-message">A note for the couple <span>(optional)</span></label>
                <textarea id="rsvp-message" name="message" rows={3} placeholder="Anything you’d like us to know" />
              </div>
            </div>

            <div className="form-actions">
              <button className="btn" type="submit" disabled>
                <span data-submit-label>Send my reply</span>
                <RsvpIcon name="arrow" />
              </button>
              <p className="form-privacy">Your details are only used for our wedding planning.</p>
              <noscript><p className="form-privacy">Enable JavaScript to use this demo form.</p></noscript>
            </div>
            <p className="form-error" id="rsvp-form-error" role="alert" hidden />
          </form>

          <div className="rsvp-success" id="rsvp-success" hidden aria-live="polite">
            <span className="success-flower" aria-hidden="true">
              <svg viewBox="0 0 100 100">
                <g fill="#F6D96C">
                  <ellipse cx="50" cy="32" rx="11" ry="18" />
                  <ellipse cx="50" cy="32" rx="11" ry="18" transform="rotate(60 50 52)" />
                  <ellipse cx="50" cy="32" rx="11" ry="18" transform="rotate(120 50 52)" />
                  <ellipse cx="50" cy="32" rx="11" ry="18" transform="rotate(180 50 52)" />
                  <ellipse cx="50" cy="32" rx="11" ry="18" transform="rotate(240 50 52)" />
                  <ellipse cx="50" cy="32" rx="11" ry="18" transform="rotate(300 50 52)" />
                </g>
                <circle cx="50" cy="52" r="13" fill="#F2C14E" />
                <circle cx="50" cy="52" r="6" fill="#E9A63C" />
              </svg>
            </span>
            <p className="eyebrow">Reply received</p>
            <h3>Thank you, <span data-success-name />!</h3>
            <p data-success-message />
            <dl className="success-summary" data-success-summary />
            <div className="success-actions">
              <button className="btn btn--ghost" type="button" data-add-calendar>Add to calendar</button>
              <button className="btn btn--text" type="button" data-edit-rsvp>Edit my reply</button>
            </div>
            <p className="demo-note" id="rsvp-demo-note" hidden>
              Demo mode: this reply is saved in this browser only. Connect a form endpoint to collect responses.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
