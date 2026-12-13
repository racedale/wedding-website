import type { KeyboardEvent, TouchEvent } from "react";
import { useRef, useState } from "react";
import { identity } from "../data/identity";

type StoryPhoto = {
  src: string;
  alt: string;
  caption: string;
  width: number;
  height: number;
  fit?: "cover" | "contain";
};

export const storyPhotos: readonly StoryPhoto[] = [
  {
    src: "assets/img/story/01-music-festival.webp",
    alt: "Laura and Dale smiling together in the crowd at the Underground Music Showcase",
    caption: "Underground Music Showcase",
    width: 960,
    height: 1280,
  },
  {
    src: "assets/img/story/02-hockey-game.webp",
    alt: "Laura in a Colorado Avalanche shirt and Dale in a St. Louis Blues jersey smiling at Ball Arena",
    caption: "Avalanche vs. Blues at Ball Arena",
    width: 960,
    height: 1280,
  },
  {
    src: "assets/img/story/03-holiday-party.webp",
    alt: "Holiday party photo booth strip of Laura and Dale posing in oversized purple sunglasses, a pirate hat, and a light-up sweater",
    caption: "Holiday party photo booth",
    width: 960,
    height: 1440,
    fit: "contain",
  },
  {
    src: "assets/img/story/04-zuko-birthday.webp",
    alt: "Laura and Dale kneeling on their porch with their dog Zuko and a yellow birthday cake",
    caption: "Zuko’s birthday on the porch",
    width: 960,
    height: 1279,
  },
  {
    src: "assets/img/story/05-hot-air-balloon.webp",
    alt: "Laura and Dale holding warm drinks in front of a colorful hot air balloon inflating at sunrise",
    caption: "Sunrise hot air balloon",
    width: 960,
    height: 1279,
  },
  {
    src: "assets/img/story/06-woodland-outing.webp",
    alt: "Laura in a flower crown and green dress with Dale in an olive cloak and Zuko sticking his tongue out",
    caption: "LotR camping with Zuko",
    width: 960,
    height: 1280,
  },
  {
    src: "assets/img/story/07-engagement-zuko.webp",
    alt: "Laura and Dale smiling with Zuko and a plush ring toy while showing off their engagement rings",
    caption: "Showing off the engagement rings",
    width: 960,
    height: 1280,
  },
  {
    src: "assets/img/story/08-new-home.webp",
    alt: "Laura and Dale smiling and holding a We Found The One sign after closing on their new home",
    caption: "Closing day for our new home",
    width: 960,
    height: 1280,
  },
];

export default function StoryCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [announced, setAnnounced] = useState(false);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const total = storyPhotos.length;

  const goTo = (nextIndex: number) => {
    setActiveIndex(((nextIndex % total) + total) % total);
    setAnnounced(true);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      goTo(activeIndex - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      goTo(activeIndex + 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      goTo(0);
    } else if (event.key === "End") {
      event.preventDefault();
      goTo(total - 1);
    }
  };

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    const touch = event.changedTouches[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    const touch = event.changedTouches[0];
    if (!start || !touch) return;
    const deltaX = touch.clientX - start.x;
    const deltaY = touch.clientY - start.y;
    if (Math.abs(deltaX) < 40 || Math.abs(deltaX) <= Math.abs(deltaY)) return;
    goTo(deltaX < 0 ? activeIndex + 1 : activeIndex - 1);
  };

  return (
    <div
      className="story-carousel"
      role="region"
      aria-roledescription="carousel"
      aria-label={`Photos of ${identity.shortCouple}`}
      onKeyDown={handleKeyDown}
    >
      <div
        className="story-carousel__viewport"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div
          className="story-carousel__track"
          style={{ transform: `translate3d(-${activeIndex * 100}%, 0, 0)` }}
        >
          {storyPhotos.map((photo, index) => {
            const isActive = index === activeIndex;
            const distance = Math.min(
              Math.abs(index - activeIndex),
              total - Math.abs(index - activeIndex),
            );
            return (
              <figure
                key={photo.src}
                className="story-carousel__slide"
                role="group"
                aria-roledescription="slide"
                aria-label={`${index + 1} of ${total}`}
                aria-hidden={!isActive}
              >
                <img
                  className={
                    photo.fit === "contain"
                      ? "story-carousel__img story-carousel__img--contain"
                      : "story-carousel__img"
                  }
                  src={photo.src}
                  alt={photo.alt}
                  width={photo.width}
                  height={photo.height}
                  loading={distance <= 1 ? "eager" : "lazy"}
                  decoding="async"
                  draggable={false}
                />
              </figure>
            );
          })}
        </div>
      </div>

      <p className="story-carousel__caption">{storyPhotos[activeIndex].caption}</p>

      <div className="story-carousel__controls">
        <button
          className="story-carousel__btn"
          type="button"
          aria-label="Previous photo"
          onClick={() => goTo(activeIndex - 1)}
        >
          <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M15 6l-6 6 6 6"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        <div className="story-carousel__nav">
          <div className="story-carousel__dots" role="group" aria-label="Choose a photo">
            {storyPhotos.map((photo, index) => {
              const isActive = index === activeIndex;
              return (
                <button
                  key={photo.src}
                  className={`story-carousel__dot${isActive ? " is-active" : ""}`}
                  type="button"
                  aria-label={`Photo ${index + 1} of ${total}`}
                  aria-current={isActive ? "true" : undefined}
                  onClick={() => goTo(index)}
                />
              );
            })}
          </div>
          <p className="story-carousel__count" aria-hidden="true">
            {activeIndex + 1} / {total}
          </p>
        </div>

        <button
          className="story-carousel__btn"
          type="button"
          aria-label="Next photo"
          onClick={() => goTo(activeIndex + 1)}
        >
          <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M9 6l6 6-6 6"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>

      <p className="visually-hidden" aria-live="polite" aria-atomic="true">
        {announced ? `Photo ${activeIndex + 1} of ${total}` : ""}
      </p>
    </div>
  );
}
