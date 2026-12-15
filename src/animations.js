import gsap from "gsap";
import ScrollTrigger from "gsap/ScrollTrigger";
import SplitText from "gsap/SplitText";
import Lenis from "lenis";
import "lenis/dist/lenis.css";

gsap.registerPlugin(ScrollTrigger, SplitText);

// Create an element with the class that gives it its static appearance.
function createElement(tag, className) {
  const element = document.createElement(tag);
  element.className = className;
  return element;
}

// Keep decorative layers out of the accessibility tree.
function decorativeElement(tag, className) {
  const element = createElement(tag, className);
  element.setAttribute("aria-hidden", "true");
  return element;
}

// Give the sticky header a solid backdrop after the page starts scrolling.
function setupNavbar(reduced, signal) {
  const navbar = document.querySelector("#navbar");
  const backdrop = decorativeElement("div", "motion-navbar-backdrop");
  navbar.prepend(backdrop);
  let scrolled = window.scrollY > 8;
  gsap.set(backdrop, { opacity: Number(scrolled) });
  const fadeBackdrop = gsap.quickTo(backdrop, "opacity", {
    duration: reduced ? 0 : 0.24,
  });
  navbar.classList.toggle("is-scrolled", scrolled);

  window.addEventListener(
    "scroll",
    () => {
      const next = window.scrollY > 8;
      if (next === scrolled) return;
      scrolled = next;
      navbar.classList.toggle("is-scrolled", scrolled);
      fadeBackdrop(Number(scrolled));
    },
    { passive: true, signal },
  );
  return () => backdrop.remove();
}

// Fade away a short loading cover, then bring in the original hero content.
function playIntro(hero, desktop, signal) {
  if (window.scrollY > 8 || location.hash || document.hidden) return () => {};

  const heading = hero.querySelector("h1");
  const split = desktop
    ? SplitText.create(heading, { type: "words", tag: "span", ignore: "svg" })
    : null;
  const headingParts = split ? split.words : heading;
  const supporting = [...hero.querySelectorAll("[data-reveal]")].filter(
    (element) => element !== heading,
  );
  const cover = decorativeElement("div", "motion-preloader");
  const mark = createElement("span", "motion-preloader-mark");
  cover.append(mark);
  document.body.append(cover);

  let deadline;
  const intro = gsap.timeline({
    defaults: { ease: "power3.out" },
    onComplete: () => {
      window.clearTimeout(deadline);
      split?.revert();
    },
  });
  intro
    .from(mark, { opacity: 0.35, scale: 0.75, duration: desktop ? 0.32 : 0.16 })
    .to(cover, { opacity: 0, duration: 0.26, onComplete: () => cover.remove() })
    .from(headingParts, {
      opacity: 0,
      y: desktop ? 32 : 10,
      duration: desktop ? 0.62 : 0.34,
      stagger: desktop ? 0.036 : 0,
      clearProps: "opacity,transform",
    })
    .from(
      supporting,
      {
        opacity: 0,
        y: 10,
        duration: 0.4,
        stagger: 0.08,
        clearProps: "opacity,transform",
      },
      desktop ? "-=0.5" : "-=0.12",
    );

  // Finish the intro if the animation clock stalls or the visitor leaves the tab.
  const finish = () => {
    intro.progress(1);
    cover.remove();
  };
  deadline = window.setTimeout(finish, 2000);
  document.addEventListener("focusin", finish, { once: true, signal });
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) finish();
    },
    { signal },
  );
  return () => {
    window.clearTimeout(deadline);
    cover.remove();
    split?.revert();
  };
}

// Reveal nearby headings and cards together as they enter the viewport.
function setupReveals(context, desktop) {
  const items = gsap.utils.toArray(
    "main > section:not(#hero) [data-reveal], #footer > .container",
  );
  gsap.set(items, { opacity: 0, y: desktop ? 20 : 8 });
  const revealBatch = context.add(null, (elements) => {
    gsap.to(elements, {
      opacity: 1,
      y: 0,
      duration: desktop ? 0.6 : 0.38,
      stagger: desktop ? 0.085 : 0.035,
      ease: "power2.out",
      clearProps: "opacity,transform",
    });
  });
  ScrollTrigger.batch(items, {
    start: "top 96%",
    once: true,
    onEnter: revealBatch,
  });
}

// Move the two hero background shapes at different rates as the page scrolls.
function setupParallax(hero) {
  const field = decorativeElement("div", "motion-hero-field");
  const left = createElement("div", "motion-hero-layer motion-hero-layer-left");
  const right = createElement(
    "div",
    "motion-hero-layer motion-hero-layer-right",
  );
  field.append(left, right);
  hero.prepend(field);
  gsap.to([left, right], {
    y: (index) => (index === 0 ? 45 : -30),
    ease: "none",
    scrollTrigger: {
      trigger: hero,
      start: "top top",
      end: "bottom top",
      scrub: true,
    },
  });
  return () => field.remove();
}

// Connect desktop wheel smoothing to the same animation clock as ScrollTrigger.
function setupSmoothScroll() {
  const lenis = new Lenis({ anchors: true, lerp: 0.12 });
  const tick = (seconds) => lenis.raf(seconds * 1000);
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add(tick);
  return () => {
    gsap.ticker.remove(tick);
    lenis.destroy();
  };
}

// Roll each existing figure into view while keeping its final value available to assistive technology.
function setupCounters(context) {
  const paragraph = document.querySelector(".testimonials-stats");
  const source = paragraph.firstChild;
  const chunks = source.textContent.split(/(\d+)/);
  const replacements = document.createDocumentFragment();
  const reels = [];

  for (const [index, chunk] of chunks.entries()) {
    if (index % 2 === 0) {
      replacements.append(chunk);
      continue;
    }

    const slot = createElement("span", "motion-count");
    const label = createElement("span", "motion-count-label");
    const viewport = decorativeElement("span", "motion-count-window");
    const track = createElement("span", "motion-count-track");
    const end = Number(chunk);
    label.textContent = chunk;
    for (let digit = 0; digit <= end; digit++) {
      const line = createElement("span", "motion-count-line");
      line.textContent = digit;
      track.append(line);
    }
    viewport.append(track);
    slot.append(label, viewport);
    replacements.append(slot);
    reels.push({ slot, track, distance: (-100 * end) / (end + 1) });
  }

  const original = [...replacements.childNodes];
  source.replaceWith(replacements);
  const roll = context.add(null, () => {
    for (const { slot, track, distance } of reels) {
      slot.classList.add("is-counting");
      gsap.to(track, {
        yPercent: distance,
        duration: 0.95,
        ease: "power2.out",
        onComplete: () => slot.classList.remove("is-counting"),
      });
    }
  });
  ScrollTrigger.create({
    trigger: paragraph,
    start: "top 85%",
    once: true,
    onEnter: roll,
  });
  return () => {
    original[0].before(source);
    for (const node of original) node.remove();
  };
}

// Loop existing feature labels and offer a keyboard-accessible pause button.
function setupMarquee(hero, signal) {
  const marquee = createElement("div", "motion-marquee");
  const viewport = decorativeElement("div", "motion-marquee-viewport");
  const track = createElement("div", "motion-marquee-track");
  const group = createElement("div", "motion-marquee-group");
  const toggle = createElement("button", "motion-marquee-toggle");
  toggle.type = "button";
  toggle.setAttribute("aria-label", "Pause keyword animation");
  toggle.setAttribute("aria-pressed", "false");

  for (const heading of document.querySelectorAll(
    "#features .feature-card h3",
  )) {
    const keyword = createElement("span", "motion-marquee-keyword");
    keyword.textContent = heading.textContent.trim();
    group.append(keyword);
  }

  track.append(group, group.cloneNode(true));
  viewport.append(track);
  marquee.append(viewport, toggle);
  hero.querySelector(".hero-trust").append(marquee);

  const loop = gsap.to(track, {
    xPercent: -50,
    duration: 32,
    ease: "none",
    repeat: -1,
    paused: true,
  });
  const visibility = ScrollTrigger.create({
    trigger: marquee,
    start: "top bottom",
    end: "bottom top",
    onToggle: ({ isActive }) =>
      loop.paused(!isActive || toggle.getAttribute("aria-pressed") === "true"),
  });
  loop.paused(!visibility.isActive);
  toggle.addEventListener(
    "click",
    () => {
      const paused = toggle.getAttribute("aria-pressed") !== "true";
      toggle.setAttribute("aria-pressed", String(paused));
      loop.paused(paused || !visibility.isActive);
    },
    { signal },
  );
  return () => marquee.remove();
}

// Pull buttons gently toward a desktop mouse and return them to their resting place.
function setupMagneticButtons(signal) {
  for (const button of document.querySelectorAll(".btn")) {
    const moveX = gsap.quickTo(button, "x", {
      duration: 0.3,
      ease: "power2.out",
    });
    const moveY = gsap.quickTo(button, "y", {
      duration: 0.3,
      ease: "power2.out",
    });
    let bounds;
    button.addEventListener(
      "pointerenter",
      () => {
        bounds = button.getBoundingClientRect();
      },
      { signal },
    );
    button.addEventListener(
      "pointermove",
      (event) => {
        if (
          !bounds ||
          event.pointerType !== "mouse" ||
          button.matches(":disabled")
        )
          return;
        moveX(
          gsap.utils.clamp(
            -7,
            7,
            (event.clientX - bounds.left - bounds.width / 2) * 0.18,
          ),
        );
        moveY(
          gsap.utils.clamp(
            -5,
            5,
            (event.clientY - bounds.top - bounds.height / 2) * 0.22,
          ),
        );
      },
      { passive: true, signal },
    );
    button.addEventListener(
      "pointerleave",
      () => {
        moveX(0);
        moveY(0);
      },
      { signal },
    );
  }
}

// Follow the desktop pointer with a ring while keeping native cursors for precise input.
function setupCursor(signal) {
  const cursor = decorativeElement("div", "motion-cursor");
  document.body.append(cursor);
  gsap.set(cursor, { xPercent: -50, yPercent: -50 });
  const moveX = gsap.quickTo(cursor, "x", {
    duration: 0.18,
    ease: "power3.out",
  });
  const moveY = gsap.quickTo(cursor, "y", {
    duration: 0.18,
    ease: "power3.out",
  });
  const resize = gsap.quickTo(cursor, "scale", { duration: 0.2 });
  const fade = gsap.quickTo(cursor, "opacity", { duration: 0.16 });
  let visible = false;
  let onControl = false;

  document.addEventListener(
    "pointermove",
    (event) => {
      if (
        event.pointerType !== "mouse" ||
        event.target.closest("input, textarea, select, [contenteditable]")
      ) {
        if (visible) fade(0);
        visible = false;
        return;
      }
      const interactive = !!event.target.closest("a, button, summary");
      if (!visible) fade(1);
      if (interactive !== onControl) resize(interactive ? 1.48 : 1);
      moveX(event.clientX, visible ? undefined : event.clientX);
      moveY(event.clientY, visible ? undefined : event.clientY);
      visible = true;
      onControl = interactive;
    },
    { passive: true, signal },
  );
  document.documentElement.addEventListener(
    "pointerleave",
    () => {
      visible = false;
      fade(0);
    },
    { signal },
  );
  window.addEventListener(
    "blur",
    () => {
      visible = false;
      fade(0);
    },
    { signal },
  );
  return () => cursor.remove();
}

// Set up motion by device and preference, and clean it up when either changes.
export function initAnimations() {
  const media = gsap.matchMedia();
  let firstSetup = true;
  media.add(
    {
      motion: "(prefers-reduced-motion: no-preference)",
      reduced: "(prefers-reduced-motion: reduce)",
      desktop: "(min-width: 1024px) and (hover: hover) and (pointer: fine)",
    },
    (context) => {
      const { reduced, desktop } = context.conditions;
      const events = new AbortController();
      const { signal } = events;
      const cleanup = [setupNavbar(reduced, signal)];
      if (!reduced) {
        const hero = document.querySelector("#hero");
        if (firstSetup) cleanup.push(playIntro(hero, desktop, signal));
        setupReveals(context, desktop);
        if (desktop) {
          cleanup.push(
            setupSmoothScroll(),
            setupParallax(hero),
            setupCounters(context),
            setupMarquee(hero, signal),
          );
          setupMagneticButtons(signal);
          cleanup.push(setupCursor(signal));
        }
      }
      firstSetup = false;
      return () => {
        events.abort();
        for (const dispose of cleanup.reverse()) dispose();
      };
    },
  );
}
