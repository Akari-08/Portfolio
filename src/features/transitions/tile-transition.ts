import { gsap } from 'gsap';
import { createRibbonFlight, ribbonHandoff } from './ribbon-flight';

type Kind = 'about' | 'experience' | 'projects' | 'contact';
type ArtKind = Exclude<Kind, 'projects'>;

interface Flight {
  kind: Kind;
  reverse: boolean;
  source: HTMLElement;
  overlay: HTMLDivElement;
  panel: HTMLDivElement;
  veil: HTMLDivElement;
  label?: HTMLDivElement;
  art?: HTMLDivElement;
  artBox?: DOMRect;
  ribbon?: ReturnType<typeof createRibbonFlight>;
  timeline?: gsap.core.Timeline;
}

const motion = matchMedia('(prefers-reduced-motion: reduce)');
const kinds = new Set<string>(['about', 'experience', 'projects', 'contact']);
let active: Flight | undefined;

function finish(flight = active) {
  if (!flight) return;
  if (active === flight) active = undefined;
  flight.timeline?.kill();
  flight.overlay.remove();
  delete flight.source.dataset.flightSource;
}

function box(bounds: DOMRect) {
  return { x: bounds.left, y: bounds.top, width: bounds.width, height: bounds.height };
}

function path(url: URL) {
  return url.pathname.replace(/^\/|\/$/g, '');
}

function element(className: string) {
  const node = document.createElement('div');
  node.className = className;
  return node;
}

function findSurface(kind: Kind, card: boolean) {
  return document.querySelector<HTMLElement>(`[data-motion-${card ? 'card' : 'hero'}="${kind}"]`);
}

function createFlight(kind: Kind, reverse: boolean, source: HTMLElement): Flight | undefined {
  const overlay = element('tile-flight');
  overlay.dataset.kind = kind;
  overlay.setAttribute('aria-hidden', 'true');
  const panel = element('flight-panel');
  const veil = element('flight-veil');
  overlay.append(panel);
  const flight: Flight = { kind, reverse, source, overlay, panel, veil };

  if (kind === 'projects') {
    const field = source.querySelector<HTMLCanvasElement>('[data-ridge-still]');
    if (!field) return;
    const canvas = document.createElement('canvas');
    canvas.className = 'flight-grains';
    overlay.append(canvas);
    flight.ribbon = createRibbonFlight(canvas, box(field.getBoundingClientRect()));
  } else {
    const artwork = source.querySelector<HTMLElement>('[data-tile-art]');
    if (!artwork) return;
    const art = element('flight-art');
    art.append(artwork.cloneNode(true));
    overlay.append(art);
    flight.art = art;
    flight.artBox = artwork.getBoundingClientRect();
    gsap.set(art, { ...box(flight.artBox), opacity: getComputedStyle(artwork).opacity });
  }

  const title = source.querySelector<HTMLElement>('.tile-title, h1');
  if (title) {
    const label = element('flight-label');
    const style = getComputedStyle(title);
    label.textContent = title.textContent;
    Object.assign(label.style, {
      position: 'absolute', top: '0', left: '0', color: style.color, font: style.font,
      letterSpacing: style.letterSpacing, lineHeight: style.lineHeight,
      whiteSpace: 'nowrap',
    });
    gsap.set(label, box(title.getBoundingClientRect()));
    overlay.append(label);
    flight.label = label;
  }
  overlay.append(veil);
  return flight;
}

function camera(art: DOMRect, scale: number, y = 0.5) {
  return { x: innerWidth * 0.5 - art.width / 2, y: innerHeight * y - art.height / 2, scale };
}

function choreographArt(timeline: gsap.core.Timeline, kind: ArtKind, art: HTMLElement, bounds: DOMRect, flight: Flight) {
  const scale = Math.min(3.25, Math.min(innerWidth * 0.61 / bounds.width, innerHeight * 0.63 / bounds.height));
  const center = camera(bounds, scale);

  if (kind === 'about') {
    timeline
      .to(art, { ...center, opacity: 1, duration: 0.39, ease: 'power3.inOut' }, 0)
      .to(art.querySelector('.bubble--echo'), { xPercent: 48, yPercent: 32, rotation: 22, opacity: 0.72, duration: 0.39 }, 0.10)
      .to(art.querySelector('.bubble--voice'), { xPercent: 7, yPercent: -7, rotation: 0, scale: 1.2, duration: 0.39 }, 0.10)
      .to(art.querySelectorAll('.bubble--voice i'), { scale: 1.45, opacity: 0.83, duration: 0.19, stagger: 0.05 }, 0.22)
      .to(art, { ...camera(bounds, scale * 2.4, 0.54), duration: 0.28, ease: 'power2.in' }, 0.39)
      .to(art, { opacity: 0.13, duration: 0.24 }, 0.46);
    return;
  }

  if (kind === 'experience') {
    timeline
      .to(art, { ...center, opacity: 1, duration: 0.37, ease: 'power3.inOut' }, 0)
      .to(art.querySelectorAll('.track-line'), {
        xPercent: -18, scaleX: 1.35, transformOrigin: 'left center',
        duration: 0.34, stagger: 0.055, ease: 'power3.inOut',
      }, 0.13)
      .to(art.querySelector('.track-stage'), { rotation: -90, duration: 0.40, ease: 'power3.inOut' }, 0.23)
      .to(art, { x: center.x - innerWidth * 0.18, opacity: 0.42, duration: 0.30 }, 0.41);
    return;
  }

  const flap = art.querySelector('.mail-flap');
  const letter = art.querySelector('.mail-letter');
  const seal = art.querySelector('.mail-seal');
  const envelope = art.querySelector('.mail-envelope');
  if (flight.reverse) {
    timeline
      .set(letter, { y: 0, yPercent: -47 }, 0)
      .to(art, { ...center, opacity: 1, duration: 0.38, ease: 'power3.inOut' }, 0)
      .to(envelope, { rotation: -4, rotationY: 0, duration: 0.37 }, 0)
      .to(letter, { yPercent: 0, duration: 0.27, ease: 'power2.inOut' }, 0.32)
      .to(flap, { rotationX: 0, duration: 0.31, ease: 'power2.inOut' }, 0.47)
      .to(seal, { opacity: 1, scale: 1, duration: 0.16 }, 0.64);
    return;
  }

  timeline
    .to(art, { ...camera(bounds, scale, 0.57), opacity: 1, duration: 0.37, ease: 'power3.inOut' }, 0)
    .to(envelope, { rotation: 0, rotationY: 0, rotationX: 10, duration: 0.42 }, 0.03)
    .to(seal, { opacity: 0, scale: 1.4, duration: 0.16 }, 0.24)
    .to(flap, { rotationX: -171, duration: 0.43, ease: 'power3.inOut' }, 0.20)
    .to(letter, { yPercent: -47, duration: 0.29, ease: 'power2.out' }, 0.48)
    .to(art, {
      ...camera(bounds, scale * 7.2, 0.64), transformOrigin: '50% 37%',
      duration: 0.42, ease: 'power2.inOut',
    }, 0.67)
    .to(flight.veil, { opacity: 1, duration: 0.23, ease: 'power2.in' }, 0.86);
}

document.addEventListener('astro:before-preparation', (event) => {
  finish();
  if (motion.matches) return;
  const from = path(event.from);
  const to = path(event.to);
  if ((from && to) || (!from && !to)) return;
  const kind = from || to;
  if (!kinds.has(kind)) return;
  const reverse = from !== '';
  const source = findSurface(kind as Kind, !reverse);
  if (!source?.getBoundingClientRect().width) return;
  const flight = createFlight(kind as Kind, reverse, source);
  if (!flight) return;

  active = flight;
  const load = event.loader;
  event.signal.addEventListener('abort', () => finish(flight), { once: true });

  event.loader = async () => {
    const { overlay, panel, art, artBox, label, ribbon } = flight;
    document.body.append(overlay);
    gsap.set(panel, { ...box(source.getBoundingClientRect()), borderRadius: getComputedStyle(source).borderRadius });
    source.dataset.flightSource = '';
    ribbon?.(0);
    const animate = new Promise<void>((resolve) => {
      const timeline = gsap.timeline({ onComplete: resolve, onInterrupt: resolve });
      flight.timeline = timeline;
      timeline.to(panel, {
        x: -2, y: -2, width: innerWidth + 4, height: innerHeight + 4,
        borderRadius: 0, duration: 0.47, ease: 'power3.inOut',
      }, 0);
      if (label) timeline.to(label, { y: '-=18', opacity: 0, duration: 0.24, ease: 'power2.out' }, 0.04);
      if (ribbon) {
        const state = { progress: 0 };
        timeline.to(state, {
          progress: ribbonHandoff, duration: 0.64, ease: 'none',
          onUpdate: () => ribbon(state.progress),
        }, 0);
      } else if (art && artBox && flight.kind !== 'projects') {
        choreographArt(timeline, flight.kind, art, artBox, flight);
      }
    });

    try {
      await Promise.all([load(), animate]);
      if (event.signal.aborted || event.defaultPrevented) finish(flight);
    } catch (error) {
      finish(flight);
      throw error;
    }
  };
});

document.addEventListener('astro:before-swap', (event) => {
  if (!active) return;
  void event.viewTransition.ready.catch(() => {});
  event.viewTransition.skipTransition();
});

document.addEventListener('astro:after-swap', () => {
  const flight = active;
  if (!flight) return;

  const { overlay, panel, kind, ribbon, art, reverse } = flight;
  const destination = findSurface(kind, reverse);
  if (!destination) {
    finish(flight);
    return;
  }

  document.body.append(overlay);
  const timeline = gsap.timeline({ onComplete: () => finish(flight) });
  flight.timeline = timeline;

  if (ribbon) {
    const field = destination.querySelector<HTMLElement>('[data-ridge-still]');
    const landing = box((field ?? destination).getBoundingClientRect());
    const state = { progress: ribbonHandoff };
    timeline
      .to(state, { progress: 1, duration: 0.48, ease: 'none', onUpdate: () => ribbon(state.progress, landing) }, 0)
      .to(panel, { ...box(destination.getBoundingClientRect()), borderRadius: getComputedStyle(destination).borderRadius, duration: 0.46, ease: 'power2.inOut' }, 0)
      .to(overlay, { opacity: 0, duration: 0.24, ease: 'power2.inOut' }, 0.25);
    return;
  }

  const artDestination = destination.querySelector<HTMLElement>('[data-tile-art]');
  if (art && artDestination && (kind !== 'contact' || reverse)) {
    timeline.to(art, { ...box(artDestination.getBoundingClientRect()), scale: 1, duration: 0.37, ease: 'power2.out' }, 0);
  }
  timeline.to(overlay, { opacity: 0, duration: 0.43, ease: 'power2.inOut' }, 0);
});

motion.addEventListener('change', ({ matches }) => {
  if (matches) finish();
});
