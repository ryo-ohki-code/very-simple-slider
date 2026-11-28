/* Very Simple Slider 2.0.1 — styles for verySimpleSlider.js
 *
 * Everything that is meant to be tuned is a custom property:
 *   --vss-nav-size, --vss-nav-bg, --vss-nav-bg-hover, --vss-nav-color,
 *   --vss-dot-color, --vss-dot-active, --vss-card-radius, --vss-card-pad
 */

/* ---------------------------------------------------------------------------
   Container
   --------------------------------------------------------------------------- */
.slider-container {
  position: relative;
  box-sizing: border-box;
  width: var(--vss-width, 100%);
  height: var(--vss-height, 450px);
  margin-left: auto;
  margin-right: auto;
  overflow: hidden;
  box-shadow: 0 5px 15px rgba(0, 0, 0, 0.3);
}

.slider-container:focus {
  outline: none;
}

.slider-container:focus-visible {
  outline: 3px solid var(--vss-dot-active, rgb(112, 190, 241));
  outline-offset: -3px;
}

/* Fullscreen mode: the whole viewport, never wider than its parent
   (100vw alone would add a horizontal scrollbar). */
.slider-container[data-mode="fullscreen"],
.slider-container.vss-fullscreen {
  width: 100vw;
  max-width: 100%;
  height: 100vh;
  height: 100svh;
}

/* ratio: '16:9' — the height follows the width, whatever its unit. */
.slider-container.vss-ratio {
  aspect-ratio: var(--vss-ratio);
}

/* ---------------------------------------------------------------------------
   Slides. Before the script runs (or without it) the first slide is shown;
   once ready, all slides are stacked in a single grid cell.
   --------------------------------------------------------------------------- */
.slider {
  display: flex;
  height: 100%;
}

.slide {
  position: relative;
  flex: 0 0 100%;
  min-width: 0;
  display: flex;
  justify-content: center;
  align-items: center;
}

.vss-ready > .slider {
  display: grid;
  grid-template-columns: 100%;
  grid-template-rows: 100%;
}

.vss-ready > .slider > .slide {
  grid-area: 1 / 1;
}

.slide img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* Slide effect: only the current slide (and the one leaving) is visible. */
.vss-slide > .slider > .slide {
  visibility: hidden;
}

.vss-slide > .slider > .slide.is-active,
.vss-slide > .slider > .slide.is-leaving {
  visibility: visible;
}

/* Fade effect: cross-fade between stacked slides. */
.vss-fade > .slider > .slide {
  opacity: 0;
  visibility: hidden;
  transition: opacity var(--vss-speed, 0.5s) ease-in-out, visibility 0s linear var(--vss-speed, 0.5s);
}

.vss-fade > .slider > .slide.is-active {
  opacity: 1;
  visibility: visible;
  z-index: 1;
  transition-delay: 0s;
}

/* ---------------------------------------------------------------------------
   Text and overlay
   --------------------------------------------------------------------------- */
.slide-text {
  position: absolute;
  top: 50%;
  left: 0;
  width: 100%;
  box-sizing: border-box;
  transform: translateY(-50%);
  z-index: 5;
  color: white;
  font-size: 3rem;
  font-weight: bold;
  text-align: center;
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.7);
  background: rgba(0, 0, 0, 0.3);
  opacity: 0;
  transition: opacity 0.5s ease-in-out;
}

.slide-text.show,
.slider-container:not(.vss-ready) .slide:first-child .slide-text {
  opacity: 1;
}

.slide-text h1 {
  margin-bottom: 0;
}

.slide .slide-text img {
  width: auto;
  max-width: min(350px, 80%);
  height: auto;
  margin: 0 auto;
  object-fit: contain;
}

/* Transparent layer above the picture (blocks drag and context menu on it). */
.slide-overlay {
  position: absolute;
  inset: 0;
  z-index: 2;
  cursor: default;
}

/* ---------------------------------------------------------------------------
   Card effect (coverflow): centre card flat, neighbours turned in 3D
   --------------------------------------------------------------------------- */
.slider-container[data-effect="card"],
.slider-container.vss-card {
  height: auto;
  padding: var(--vss-card-pad, 20px) 0;
  box-shadow: none;
}

.slider-container[data-effect="card"]:not(.vss-ready) .slide {
  flex-basis: 50%;
}

.vss-card > .slider {
  position: relative;
  height: auto;
  grid-template-rows: auto;
  justify-items: center;
  align-items: start;
  perspective: 1800px; /* refined by the script from the card width */
}

.vss-card > .slider > .slide {
  display: block;
  width: var(--vss-card-width, 50%);
  max-width: 100%;
  text-align: center;
  cursor: pointer;
  transform: translateX(var(--vss-x, 0px)) translateZ(var(--vss-z, 0px)) rotateY(var(--vss-r, 0deg));
  transition: transform var(--vss-speed, 0.5s) ease, opacity var(--vss-speed, 0.5s) ease, visibility 0s;
  will-change: transform;
}

.vss-card > .slider > .slide.is-active {
  cursor: default;
}

.vss-card > .slider > .slide.is-hidden {
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transition: transform var(--vss-speed, 0.5s) ease, opacity var(--vss-speed, 0.5s) ease, visibility 0s linear var(--vss-speed, 0.5s);
}

.slider-container[data-effect="card"] .slide img,
.vss-card > .slider > .slide img {
  height: var(--vss-card-height, auto);
  aspect-ratio: var(--vss-ratio, auto);
  border-radius: var(--vss-card-radius, 8px);
  -webkit-user-drag: none;
  user-select: none;
}

/* Caption under a card: <p class="slide-caption">. It belongs to the card, so
   it is turned with it and straight only under the centre card. A turned card
   is seen almost edge-on: the caption is widened in the plane of the card
   (--vss-caption-stretch) so that it stays readable once foreshortened. */
.slide-caption {
  margin: 0.8rem auto 0;
  font-size: 1.1rem;
}

.vss-card > .slider > .slide > .slide-caption {
  max-width: 100%;
  transition: transform var(--vss-speed, 0.5s) ease, opacity var(--vss-speed, 0.5s) ease;
}

.vss-card > .slider > .slide:not(.is-active) > .slide-caption {
  max-width: calc(100% / var(--vss-caption-stretch, 1.6));
  transform: scaleX(var(--vss-caption-stretch, 1.6));
}

/* Narrow neighbours (phones): only the centre card shows its caption. */
.vss-card.vss-compact > .slider > .slide:not(.is-active) > .slide-caption {
  overflow: hidden;
  white-space: nowrap;
  opacity: 0;
}

/* ---------------------------------------------------------------------------
   Navigation arrows
   --------------------------------------------------------------------------- */
.slider-nav {
  position: absolute;
  top: calc(var(--vss-nav-top, 50%) - var(--vss-nav-size, 50px) / 2);
  z-index: 10;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  width: var(--vss-nav-size, 50px);
  height: var(--vss-nav-size, 50px);
  padding: 0;
  border: none;
  border-radius: 50%;
  background: var(--vss-nav-bg, rgba(0, 0, 0, 0.5));
  color: var(--vss-nav-color, white);
  font-size: calc(var(--vss-nav-size, 50px) * 0.48);
  line-height: 1;
  cursor: pointer;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  transition: background 0.3s, transform 0.2s;
}

.slider-nav:hover {
  background: var(--vss-nav-bg-hover, rgba(0, 0, 0, 0.8));
}

.slider-nav:focus-visible {
  outline: 3px solid var(--vss-dot-active, rgb(112, 190, 241));
  outline-offset: 2px;
}

.slider-nav.prev {
  left: 20px;
}

.slider-nav.next {
  right: 20px;
}

/* ---------------------------------------------------------------------------
   Indicators
   --------------------------------------------------------------------------- */
.slide-indicators {
  position: absolute;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 10;
  display: flex;
  gap: 10px;
  color: white;
  text-shadow: 0 1px 2px black;
  font-size: 22px;
}

.slide-indicators.is-numeric {
  font-size: 16px;
  font-variant-numeric: tabular-nums;
}

.vss-card .slide-indicators {
  position: static;
  transform: none;
  justify-content: center;
  margin-top: 16px;
  color: inherit;
  text-shadow: none;
}

.indicator {
  width: 12px;
  height: 12px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: var(--vss-dot-color, rgba(223, 223, 223, 0.5));
  cursor: pointer;
  transition: background 0.3s;
}

.vss-card .indicator {
  background: var(--vss-dot-color, rgba(128, 128, 128, 0.45));
}

.indicator.active {
  background: var(--vss-dot-active, rgb(112, 190, 241));
}

.indicator:focus-visible {
  outline: 2px solid white;
  outline-offset: 2px;
}

/* ---------------------------------------------------------------------------
   No transition: first paint, resize, goToSlide(i, false), reduced motion
   --------------------------------------------------------------------------- */
.vss-no-anim > .slider > .slide,
.vss-no-anim .slide-caption,
.vss-no-anim .slide-text,
.vss-ready > .slider > .slide.vss-jump,
.vss-ready > .slider > .slide.vss-jump > .slide-caption {
  transition: none !important;
}

@media (prefers-reduced-motion: reduce) {
  .vss-ready > .slider > .slide,
  .vss-ready .slide-caption,
  .vss-ready .slide-text {
    transition: none !important;
  }
}

/* ---------------------------------------------------------------------------
   Small screens
   --------------------------------------------------------------------------- */
@media (max-width: 768px) {
  .slider-nav {
    --vss-nav-size: 40px;
  }

  .slider-nav.prev {
    left: 10px;
  }

  .slider-nav.next {
    right: 10px;
  }
}

@media (max-width: 480px) {
  .slider-nav {
    --vss-nav-size: 35px;
  }

  .slide-indicators {
    bottom: 10px;
  }

  .indicator {
    width: 10px;
    height: 10px;
  }
}
