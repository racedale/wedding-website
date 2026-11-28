import { useEffect, useState } from "react";

const petalColors = ["#F5C6D0", "#F7E08A", "#F6D3B4", "#EFB7C4", "#FBEBC4"];

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const helper = document.createElement("textarea");
    helper.value = text;
    helper.setAttribute("readonly", "");
    helper.style.position = "fixed";
    helper.style.opacity = "0";
    document.body.appendChild(helper);
    helper.select();

    let copied = false;
    try {
      const legacyCopy: unknown = Reflect.get(document, "execCommand");
      copied = typeof legacyCopy === "function" && Boolean(Reflect.apply(legacyCopy, document, ["copy"]));
    } catch {
      copied = false;
    }
    helper.remove();
    return copied;
  }
}

function spawnPetals(field: HTMLElement | null, count: number, reduceMotion: boolean) {
  if (!field || reduceMotion) return;

  for (let index = 0; index < count; index += 1) {
    const petal = document.createElement("span");
    petal.className = "petal";
    petal.style.setProperty("--x", `${Math.random() * 100}%`);
    petal.style.setProperty("--delay", `${-Math.random() * 18}s`);
    petal.style.setProperty("--dur", `${16 + Math.random() * 12}s`);
    petal.style.setProperty("--drift", `${Math.random() * 80 - 40}px`);
    petal.style.background = petalColors[index % petalColors.length];
    field.appendChild(petal);
  }
}

export default function GuideInteractions() {
  const [toast, setToast] = useState<{ message: string; visible: boolean } | null>(null);

  useEffect(() => {
    let toastTimer: number | undefined;
    let hideTimer: number | undefined;
    const cleanups: Array<() => void> = [];
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const showToast = (message: string) => {
      window.clearTimeout(toastTimer);
      window.clearTimeout(hideTimer);
      setToast({ message, visible: false });
      window.requestAnimationFrame(() => {
        setToast({ message, visible: true });
        toastTimer = window.setTimeout(() => {
          setToast({ message, visible: false });
          hideTimer = window.setTimeout(() => setToast(null), 300);
        }, 2200);
      });
    };

    document.querySelectorAll<HTMLButtonElement>(".color").forEach((swatch) => {
      const handleCopy = async () => {
        const name = swatch.dataset.name ?? "Colour";
        const hex = swatch.dataset.hex ?? "";
        const copied = await copyText(hex);
        showToast(copied ? `${name} ${hex} copied` : `${name} is ${hex}`);
      };
      swatch.addEventListener("click", handleCopy);
      cleanups.push(() => swatch.removeEventListener("click", handleCopy));
    });

    const toastDemo = document.querySelector<HTMLButtonElement>("[data-toast-demo]");
    const handleToastDemo = () => showToast("This is the toast — visible for 2.2 seconds");
    toastDemo?.addEventListener("click", handleToastDemo);
    if (toastDemo) cleanups.push(() => toastDemo.removeEventListener("click", handleToastDemo));

    const revealItems = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
    let revealObserver: IntersectionObserver | undefined;
    if (!reduceMotion && "IntersectionObserver" in window) {
      document.documentElement.classList.add("reveals-active");
      revealItems.forEach((item) => {
        const siblings = Array.from(item.parentElement?.children ?? []).filter(
          (child): child is HTMLElement => child instanceof HTMLElement && child.hasAttribute("data-reveal"),
        );
        item.style.transitionDelay = `${Math.min(siblings.indexOf(item) * 90, 360)}ms`;
      });
      revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("is-visible");
            revealObserver?.unobserve(entry.target);
          });
        },
        { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
      );
      revealItems.forEach((item) => revealObserver?.observe(item));
    } else {
      revealItems.forEach((item) => item.classList.add("is-visible"));
    }

    const petalFields = [
      document.querySelector<HTMLElement>(".petals"),
      document.querySelector<HTMLElement>("[data-petal-box]"),
    ];
    spawnPetals(petalFields[0], 10, reduceMotion);
    spawnPetals(petalFields[1], 9, reduceMotion);

    const faqItems = Array.from(document.querySelectorAll<HTMLElement>(".faq-item"));
    faqItems.forEach((item) => {
      const button = item.querySelector<HTMLButtonElement>(".faq-q");
      if (!button) return;
      const handleFaq = () => {
        const wasOpen = item.classList.contains("is-open");
        faqItems.forEach((other) => {
          other.classList.remove("is-open");
          other.querySelector(".faq-q")?.setAttribute("aria-expanded", "false");
          other.querySelector(".faq-a")?.setAttribute("aria-hidden", "true");
        });
        if (!wasOpen) {
          item.classList.add("is-open");
          button.setAttribute("aria-expanded", "true");
          item.querySelector(".faq-a")?.setAttribute("aria-hidden", "false");
        }
      };
      button.addEventListener("click", handleFaq);
      cleanups.push(() => button.removeEventListener("click", handleFaq));
    });

    return () => {
      cleanups.forEach((cleanup) => cleanup());
      revealObserver?.disconnect();
      document.documentElement.classList.remove("reveals-active");
      petalFields.forEach((field) => field?.replaceChildren());
      window.clearTimeout(toastTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

  return (
    <div
      className={`toast${toast?.visible ? " is-visible" : ""}`}
      id="toast"
      role="status"
      aria-live="polite"
      hidden={!toast}
    >
      {toast?.message}
    </div>
  );
}
