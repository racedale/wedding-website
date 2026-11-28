(() => {
  "use strict";

  const body = document.body;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const config = {
    date: body.dataset.weddingDate,
    couple: body.dataset.couple || "Laura & Dale",
    venue: body.dataset.venue || "Joy Burns Center",
    location: body.dataset.location || "Denver, Colorado",
    endpoint: (body.dataset.rsvpEndpoint || "").trim(),
  };

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  /* ---------------------------------------------------------
     Header, mobile navigation and scroll spy
     --------------------------------------------------------- */
  const header = $(".site-header");
  const nav = $("#primary-nav");
  const navToggle = $(".nav-toggle");

  const onScroll = () => {
    header.classList.toggle("is-scrolled", window.scrollY > 24);
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  const closeNav = () => {
    if (!body.classList.contains("nav-open")) return;
    body.classList.remove("nav-open");
    navToggle.setAttribute("aria-expanded", "false");
    navToggle.setAttribute("aria-label", "Open menu");
  };

  if (navToggle && nav) {
    navToggle.addEventListener("click", () => {
      const open = body.classList.toggle("nav-open");
      navToggle.setAttribute("aria-expanded", String(open));
      navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });

    $$("a", nav).forEach((link) => link.addEventListener("click", closeNav));

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeNav();
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 900) closeNav();
    });
  }

  const navLinks = $$(".nav > a[href^='#']");
  const spySections = navLinks
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);

  if ("IntersectionObserver" in window && spySections.length) {
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          navLinks.forEach((link) => {
            link.classList.toggle("is-active", link.getAttribute("href") === `#${entry.target.id}`);
          });
        });
      },
      { rootMargin: "-42% 0px -52% 0px", threshold: 0 }
    );
    spySections.forEach((section) => spy.observe(section));
  }

  /* ---------------------------------------------------------
     Countdown
     --------------------------------------------------------- */
  const countdown = $("#countdown");
  const target = new Date(config.date).getTime();

  if (countdown && Number.isFinite(target)) {
    const fields = {
      days: $("[data-days]", countdown),
      hours: $("[data-hours]", countdown),
      minutes: $("[data-minutes]", countdown),
      seconds: $("[data-seconds]", countdown),
    };
    const label = $(".countdown-label");

    const pad = (value, length) => String(Math.max(0, value)).padStart(length, "0");

    const tick = () => {
      const diff = target - Date.now();

      if (diff <= 0) {
        Object.entries(fields).forEach(([key, el]) => {
          if (el) el.textContent = key === "days" ? "000" : "00";
        });
        if (label) label.textContent = "Today is the day";
        return false;
      }

      const days = Math.floor(diff / 86400000);
      const hours = Math.floor((diff % 86400000) / 3600000);
      const minutes = Math.floor((diff % 3600000) / 60000);
      const seconds = Math.floor((diff % 60000) / 1000);

      if (fields.days) fields.days.textContent = pad(days, 3);
      if (fields.hours) fields.hours.textContent = pad(hours, 2);
      if (fields.minutes) fields.minutes.textContent = pad(minutes, 2);
      if (fields.seconds) fields.seconds.textContent = pad(seconds, 2);
      return true;
    };

    if (tick()) {
      const timer = window.setInterval(() => {
        if (!tick()) window.clearInterval(timer);
      }, 1000);
    }
  }

  /* ---------------------------------------------------------
     Reveal on scroll
     --------------------------------------------------------- */
  const revealItems = $$("[data-reveal]");

  if (!reduceMotion.matches && "IntersectionObserver" in window) {
    document.documentElement.classList.add("reveals-active");
    revealItems.forEach((el) => {
      const siblings = Array.from(el.parentElement.children).filter((node) => node.hasAttribute("data-reveal"));
      const index = siblings.indexOf(el);
      el.style.transitionDelay = `${Math.min(index * 90, 360)}ms`;
    });

    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    revealItems.forEach((el) => revealObserver.observe(el));
  } else {
    revealItems.forEach((el) => el.classList.add("is-visible"));
  }

  /* ---------------------------------------------------------
     Toast
     --------------------------------------------------------- */
  const toast = $("#toast");
  let toastTimer;
  let toastHideTimer;

  const showToast = (message) => {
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

  /* ---------------------------------------------------------
     Site mode and decorative motion
     --------------------------------------------------------- */
  const modeSelect = $(".mode-select");
  const motionToggle = $(".motion-toggle");
  const motionLabel = $("span", motionToggle);
  const root = document.documentElement;
  const fallingField = $(".petals");
  const petalColors = ["#F6D98A", "#F5C6D0", "#F3D9B8", "#E9B7C2", "#FBEBC4"];
  let motionOff = false;
  const canAnimate = () => !motionOff && !reduceMotion.matches;

  const renderFallingDecorations = () => {
    if (!fallingField) return;
    fallingField.replaceChildren();
    if (!canAnimate()) return;

    const snow = root.dataset.mode === "dale";
    const particles = document.createDocumentFragment();
    for (let i = 0; i < 14; i += 1) {
      const particle = document.createElement("span");
      particle.className = snow ? "snowflake" : "petal";
      particle.style.setProperty("--x", `${Math.random() * 100}%`);
      particle.style.setProperty("--delay", `${-Math.random() * 22}s`);
      particle.style.setProperty("--dur", `${15 + Math.random() * 14}s`);
      particle.style.setProperty("--drift", `${Math.random() * 90 - 45}px`);
      const size = 7 + Math.random() * 5;
      particle.style.width = `${size}px`;
      particle.style.height = `${snow ? size : 10 + Math.random() * 6}px`;
      particle.style.opacity = `${(snow ? 0.55 : 0.35) + Math.random() * 0.35}`;
      if (!snow) particle.style.background = petalColors[i % petalColors.length];
      particles.appendChild(particle);
    }
    fallingField.appendChild(particles);
  };

  const cameoScenes = ["cat", "dog"];
  let cameoTimer;
  let activeCameo;

  const removeCameo = () => {
    if (!activeCameo) return;
    const { layer, artwork, animation } = activeCameo;
    activeCameo = undefined;
    artwork.onload = null;
    artwork.onerror = null;
    if (animation) {
      animation.onfinish = null;
      animation.oncancel = null;
      animation.cancel();
    }
    layer.remove();
  };

  const syncCameos = () => {
    if (document.hidden || !canAnimate()) {
      window.clearTimeout(cameoTimer);
      cameoTimer = undefined;
      removeCameo();
      return;
    }

    if (cameoTimer !== undefined || activeCameo) return;
    cameoTimer = window.setTimeout(startCameo, 30_000 + Math.floor(Math.random() * 30_001));
  };

  const startCameo = () => {
    cameoTimer = undefined;
    if (document.hidden || !canAnimate()) return;

    const scene = cameoScenes[Math.floor(Math.random() * cameoScenes.length)];
    const layer = document.createElement("div");
    layer.className = "cameo";
    layer.setAttribute("aria-hidden", "true");
    const artwork = new Image(200, 112);
    artwork.alt = "";
    layer.appendChild(artwork);

    const cameo = { layer, artwork, animation: null };
    activeCameo = cameo;
    const endCameo = () => {
      removeCameo();
      syncCameos();
    };
    artwork.onload = () => {
      if (document.hidden || !canAnimate()) {
        endCameo();
        return;
      }
      body.appendChild(layer);
      cameo.animation = artwork.animate([
        { transform: "translateX(-110%)" },
        { transform: "translateX(calc(100vw + 10%))" },
      ], { duration: 7200, fill: "both" });
      cameo.animation.onfinish = cameo.animation.oncancel = endCameo;
    };
    artwork.onerror = () => {
      console.warn(`Could not load the ${scene} cameo.`);
      endCameo();
    };
    artwork.src = `assets/img/cameos/${scene}.svg`;
  };

  const syncMotion = () => {
    const allowed = canAnimate();
    root.toggleAttribute("data-motion-off", !allowed);
    motionToggle.setAttribute("aria-pressed", String(allowed));
    if (reduceMotion.matches) {
      motionToggle.setAttribute("aria-disabled", "true");
      motionToggle.setAttribute("aria-describedby", "motion-system-note");
    } else {
      motionToggle.removeAttribute("aria-disabled");
      motionToggle.removeAttribute("aria-describedby");
    }
    motionLabel.textContent = allowed ? "on" : "off";
    syncCameos();
    renderFallingDecorations();
  };

  motionToggle.addEventListener("click", () => {
    if (reduceMotion.matches) return;
    motionOff = !motionOff;
    syncMotion();
  });
  reduceMotion.addEventListener("change", syncMotion);
  document.addEventListener("visibilitychange", syncCameos);
  syncMotion();
  motionToggle.hidden = false;

  if (modeSelect) {
    modeSelect.value = root.dataset.mode === "dale" ? "dale" : "laura";
    modeSelect.hidden = false;
    modeSelect.addEventListener("change", () => {
      const mode = modeSelect.value;
      root.dataset.mode = mode;
      const themeColor = $('meta[name="theme-color"]');
      if (themeColor) themeColor.content = getComputedStyle(root).getPropertyValue("--ivory").trim();
      renderFallingDecorations();
      try {
        window.localStorage.setItem("wedding-mode", mode);
      } catch {
        showToast("Site mode changed, but this browser couldn't save your choice.");
      }
    });
  }

  /* ---------------------------------------------------------
     Colour palette — click to copy
     --------------------------------------------------------- */
  const copyText = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (error) {
      const helper = document.createElement("textarea");
      helper.value = text;
      helper.setAttribute("readonly", "");
      helper.style.position = "fixed";
      helper.style.opacity = "0";
      document.body.appendChild(helper);
      helper.select();
      let copied = false;
      try {
        copied = document.execCommand("copy");
      } catch (err) {
        copied = false;
      }
      helper.remove();
      return copied;
    }
  };

  $$(".swatch").forEach((swatch) => {
    swatch.addEventListener("click", async () => {
      const hex = swatch.dataset.hex;
      const name = swatch.dataset.name;
      const copied = await copyText(hex);
      showToast(copied ? `${name} ${hex} copied` : `${name} is ${hex}`);
    });
  });

  /* ---------------------------------------------------------
     Add to calendar
     --------------------------------------------------------- */
  const padIcs = (value) => String(value).padStart(2, "0");
  const toIcsDate = (date) =>
    `${date.getUTCFullYear()}${padIcs(date.getUTCMonth() + 1)}${padIcs(date.getUTCDate())}T${padIcs(
      date.getUTCHours()
    )}${padIcs(date.getUTCMinutes())}${padIcs(date.getUTCSeconds())}Z`;

  const escapeIcs = (value) =>
    String(value).replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");

  const downloadCalendar = () => {
    const start = new Date(config.date);
    if (Number.isNaN(start.getTime())) return;

    const end = new Date(start.getTime() + 6 * 60 * 60 * 1000);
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
      `DESCRIPTION:${escapeIcs("Ceremony at 4:00 PM. Garden formal. Dinner, dancing and dessert to follow.")}`,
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

  $$("[data-add-calendar]").forEach((button) => {
    button.addEventListener("click", downloadCalendar);
  });

  /* ---------------------------------------------------------
     FAQ accordion
     --------------------------------------------------------- */
  const faqItems = $$(".faq-item");

  const closeFaq = (item) => {
    item.classList.remove("is-open");
    const button = $(".faq-question", item);
    const panel = $(".faq-answer", item);
    if (button) button.setAttribute("aria-expanded", "false");
    if (panel) panel.setAttribute("aria-hidden", "true");
  };

  const openFaq = (item) => {
    item.classList.add("is-open");
    const button = $(".faq-question", item);
    const panel = $(".faq-answer", item);
    if (button) button.setAttribute("aria-expanded", "true");
    if (panel) panel.setAttribute("aria-hidden", "false");
  };

  faqItems.forEach((item) => {
    const button = $(".faq-question", item);
    if (!button) return;

    button.addEventListener("click", () => {
      const isOpen = item.classList.contains("is-open");
      faqItems.forEach((other) => {
        if (other !== item) closeFaq(other);
      });
      if (isOpen) {
        closeFaq(item);
      } else {
        openFaq(item);
      }
    });
  });

  /* ---------------------------------------------------------
     RSVP form
     --------------------------------------------------------- */
  const form = $("#rsvp-form");

  if (form) {
    const successPanel = $("#rsvp-success");
    const savedNote = $("#rsvp-saved");
    const demoNote = $("#rsvp-demo-note");
    const formError = $("#rsvp-form-error");
    const submitButton = $("button[type='submit']", form);
    const submitLabel = $("[data-submit-label]", form);
    const attendingInputs = $$("input[name='attending']", form);
    const conditionalFields = $$("[data-when-attending]", form);
    const savedReplyStorageName = "amelia-james-rsvp-2027";

    if (submitButton) submitButton.disabled = false;

    const fieldMap = {
      name: $("#rsvp-name"),
      email: $("#rsvp-email"),
      guests: $("#rsvp-guests"),
      dietary: $("#rsvp-dietary"),
      song: $("#rsvp-song"),
      message: $("#rsvp-message"),
    };

    const errorFor = (key) => $(`#err-${key}`);

    const setError = (key, message) => {
      const field = fieldMap[key] || (key === "attending" ? attendingInputs[0] : null);
      const error = errorFor(key);
      if (error) {
        error.textContent = message;
        error.hidden = false;
      }
      if (field) field.setAttribute("aria-invalid", "true");
    };

    const clearError = (key) => {
      const field = fieldMap[key] || (key === "attending" ? attendingInputs[0] : null);
      const error = errorFor(key);
      if (error) {
        error.hidden = true;
        error.textContent = "";
      }
      if (field) field.removeAttribute("aria-invalid");
    };

    const clearErrors = () => {
      ["name", "email", "attending"].forEach(clearError);
      if (formError) {
        formError.hidden = true;
        formError.textContent = "";
      }
    };

    const attendingValue = () => {
      const checked = attendingInputs.find((input) => input.checked);
      return checked ? checked.value : "";
    };

    const syncConditionalFields = () => {
      const value = attendingValue();
      conditionalFields.forEach((field) => {
        field.hidden = value === "no";
        if (value === "no") {
          const input = field.querySelector("input, select");
          if (input) input.value = input.tagName === "SELECT" ? "1" : "";
        }
      });
    };

    attendingInputs.forEach((input) => input.addEventListener("change", syncConditionalFields));

    const readSaved = () => {
      try {
        const raw = window.localStorage.getItem(savedReplyStorageName);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === "object" ? parsed : null;
      } catch (error) {
        return null;
      }
    };

    const fillForm = (data) => {
      if (!data) return;
      if (fieldMap.name) fieldMap.name.value = data.name || "";
      if (fieldMap.email) fieldMap.email.value = data.email || "";
      if (fieldMap.guests) fieldMap.guests.value = data.guests || "1";
      if (fieldMap.dietary) fieldMap.dietary.value = data.dietary || "";
      if (fieldMap.song) fieldMap.song.value = data.song || "";
      if (fieldMap.message) fieldMap.message.value = data.message || "";

      attendingInputs.forEach((input) => {
        input.checked = input.value === data.attending;
      });
      syncConditionalFields();
    };

    const saved = readSaved();
    if (saved) {
      fillForm(saved);
      if (savedNote && saved.name) {
        savedNote.textContent = `We already have a reply from ${saved.name}. You can update it below.`;
        savedNote.hidden = false;
      }
    }
    syncConditionalFields();

    const collect = () => ({
      name: fieldMap.name ? fieldMap.name.value.trim() : "",
      email: fieldMap.email ? fieldMap.email.value.trim() : "",
      attending: attendingValue(),
      guests: attendingValue() === "yes" && fieldMap.guests ? fieldMap.guests.value : "0",
      dietary: attendingValue() === "yes" && fieldMap.dietary ? fieldMap.dietary.value.trim() : "",
      song: attendingValue() === "yes" && fieldMap.song ? fieldMap.song.value.trim() : "",
      message: fieldMap.message ? fieldMap.message.value.trim() : "",
      submittedAt: new Date().toISOString(),
    });

    const validate = (data) => {
      clearErrors();
      let valid = true;
      let firstInvalid = null;

      if (data.name.length < 2) {
        setError("name", "Please tell us your full name.");
        firstInvalid = firstInvalid || fieldMap.name;
        valid = false;
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email)) {
        setError("email", "Please enter a valid email address.");
        firstInvalid = firstInvalid || fieldMap.email;
        valid = false;
      }

      if (!data.attending) {
        setError("attending", "Please let us know whether you can join us.");
        firstInvalid = firstInvalid || attendingInputs[0];
        valid = false;
      }

      if (firstInvalid) firstInvalid.focus();
      return valid;
    };

    const setBusy = (busy) => {
      if (!submitButton) return;
      submitButton.disabled = busy;
      submitButton.style.opacity = busy ? ".65" : "";
      submitButton.style.cursor = busy ? "wait" : "";
      if (submitLabel) submitLabel.textContent = busy ? "Sending…" : "Send my reply";
    };

    const buildSummary = (data) => {
      const summary = $("[data-success-summary]", successPanel);
      if (!summary) return;
      summary.textContent = "";

      const rows = [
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
        const dt = document.createElement("dt");
        const dd = document.createElement("dd");
        dt.textContent = label;
        dd.textContent = value;
        row.append(dt, dd);
        summary.appendChild(row);
      });
    };

    const showSuccess = (data) => {
      if (!successPanel) return;

      const name = $("[data-success-name]", successPanel);
      const message = $("[data-success-message]", successPanel);

      if (name) name.textContent = data.name.split(/\s+/)[0];
      if (message) {
        message.textContent =
          data.attending === "yes"
            ? "We can't wait to celebrate with you. Your reply is safely with us — we'll be in touch with a few final details closer to the day."
            : "We'll miss you, but we're so grateful you let us know. We'll be thinking of you on the day.";
      }

      buildSummary(data);
      if (demoNote) demoNote.hidden = Boolean(config.endpoint);

      form.hidden = true;
      successPanel.hidden = false;
      successPanel.setAttribute("tabindex", "-1");
      successPanel.focus({ preventScroll: true });
      successPanel.scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth", block: "center" });
    };

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const data = collect();
      if (!validate(data)) return;

      setBusy(true);
      if (formError) {
        formError.hidden = true;
        formError.textContent = "";
      }

      try {
        if (config.endpoint) {
          const response = await fetch(config.endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify(data),
          });
          if (!response.ok) throw new Error(`Request failed with ${response.status}`);
        } else {
          await new Promise((resolve) => window.setTimeout(resolve, 650));
        }

        try {
          window.localStorage.setItem(savedReplyStorageName, JSON.stringify(data));
        } catch (error) {
          /* Storage can be unavailable in private mode; the reply still shows. */
        }

        showSuccess(data);
      } catch (error) {
        if (formError) {
          formError.textContent =
            "We couldn't send your reply just now. Please try again, or email us at hello@daleandlaura.wedding.";
          formError.hidden = false;
        }
      } finally {
        setBusy(false);
      }
    });

    const editButton = $("[data-edit-rsvp]");
    if (editButton) {
      editButton.addEventListener("click", () => {
        if (successPanel) successPanel.hidden = true;
        form.hidden = false;
        form.scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth", block: "start" });
        if (fieldMap.name) {
          window.setTimeout(() => fieldMap.name.focus({ preventScroll: true }), 300);
        }
      });
    }
  }
})();
