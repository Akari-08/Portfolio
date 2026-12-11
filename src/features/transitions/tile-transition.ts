import { gsap } from 'gsap';
import { projectBySlug, type ProjectSlug } from '../../content/portfolio';
import { createDiagramFlight, diagramHandoff } from './diagram-flight';
import { createRayFlight, rayHandoff, traceAnchors } from './ray-flight';
import { createRibbonFlight, prepareRibbon, releasePreparedRibbon, ribbonHandoff } from './ribbon-flight';

type TileKind = 'about' | 'experience' | 'projects' | 'awards' | 'contact';
type Kind = TileKind | 'project-detail';

interface Flight {
  kind: Kind;
  reverse: boolean;
  source: HTMLElement;
  projectSlug?: ProjectSlug;
  overlay: HTMLDivElement;
  panel: HTMLDivElement;
  tone: HTMLDivElement;
  veil: HTMLDivElement;
  label?: HTMLDivElement;
  art?: HTMLDivElement;
  artBox?: DOMRect;
  rays?: ReturnType<typeof createRayFlight>;
  ribbon?: ReturnType<typeof createRibbonFlight>;
  diagram?: ReturnType<typeof createDiagramFlight>;
  timeline?: gsap.core.Timeline;
  removeAbort?: () => void;
  deadline?: number;
  closed?: boolean;
}

const motion = matchMedia('(prefers-reduced-motion: reduce)');
const kinds = new Set<string>(['about', 'experience', 'projects', 'awards', 'contact']);
let active: Flight | undefined;

function finish(flight = active, complete = false) {
  if (!flight || flight.closed) return;
  flight.closed = true;
  if (active === flight) active = undefined;
  clearTimeout(flight.deadline);
  if (!complete) flight.timeline?.kill();
  flight.removeAbort?.();
  flight.ribbon?.dispose();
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

function findSurface(kind: TileKind, card: boolean) {
  return document.querySelector<HTMLElement>(`[data-motion-${card ? 'card' : 'hero'}="${kind}"]`);
}

function findProjectSurface(project: ProjectSlug, row: boolean) {
  return document.querySelector<HTMLElement>(`[data-project-${row ? 'row' : 'hero'}="${project}"]`);
}

function createFlight(kind: Kind, reverse: boolean, source: HTMLElement, projectSlug?: ProjectSlug): Flight | undefined {
  const overlay = element('tile-flight');
  overlay.dataset.kind = kind;
  overlay.setAttribute('aria-hidden', 'true');
  const panel = element('flight-panel');
  const tone = element('flight-panel-tone');
  const veil = element('flight-veil');
  panel.style.background = getComputedStyle(source).background;
  panel.append(tone);
  overlay.append(panel);
  const flight: Flight = { kind, reverse, source, projectSlug, overlay, panel, tone, veil };

  const diagramSubject = kind === 'awards' ? 'award-medal' : projectSlug;
  if (diagramSubject) {
    const shape = source.querySelector<HTMLElement>('[data-diagram]');
    if (!shape) return;
    flight.diagram = createDiagramFlight(diagramSubject, shape.getBoundingClientRect());
    if (!flight.diagram) return;
    overlay.style.setProperty('--flight-accent', flight.diagram.accent);
    overlay.append(flight.diagram.canvas);
  } else if (kind === 'projects') {
    const field = source.querySelector<HTMLCanvasElement>('[data-ridge-still]');
    if (!field) return;
    flight.ribbon = createRibbonFlight(box(field.getBoundingClientRect()));
    if (!flight.ribbon) return;
    overlay.append(flight.ribbon.canvas);
  } else {
    const artwork = source.querySelector<HTMLElement>('[data-tile-art]');
    if (!artwork) return;
    const art = element('flight-art');
    art.append(artwork.cloneNode(true));
    if (kind === 'about' && !reverse) {
      const reference = source.querySelector<HTMLTemplateElement>('template[data-about-notebook]');
      if (reference) {
        art.querySelector('.tile-art')?.append(reference.content.cloneNode(true));
        gsap.set(art.querySelector('.about-notebook'), { opacity: 0 });
      }
    }
    overlay.append(art);
    flight.art = art;
    flight.artBox = artwork.getBoundingClientRect();
    gsap.set(art, { ...box(flight.artBox), opacity: getComputedStyle(artwork).opacity });
    if (kind === 'experience') {
      flight.rays = createRayFlight(source);
      if (flight.rays) overlay.append(flight.rays.canvas);
    }
  }

  const title = source.querySelector<HTMLElement>('.tile-title, .project-row strong, h1, strong');
  if (title) {
    const label = element('flight-label');
    const style = getComputedStyle(title);
    label.textContent = title.textContent;
    Object.assign(label.style, {
      position: 'absolute', top: '0', left: '0', color: style.color, font: style.font,
      letterSpacing: style.letterSpacing, lineHeight: style.lineHeight, whiteSpace: style.whiteSpace,
      overflowWrap: style.overflowWrap, textWrap: style.textWrap,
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

function animateArt(timeline: gsap.core.Timeline, flight: Flight, art: HTMLDivElement, bounds: DOMRect) {
  const scale = Math.min(3.25, innerWidth * 0.61 / bounds.width, innerHeight * 0.63 / bounds.height);
  const center = camera(bounds, scale);

  if (flight.kind === 'about') {
    const notebook = art.querySelector<HTMLElement>('.about-notebook');
    const cover = notebook?.querySelector<HTMLElement>('.notebook-cover');
    if (!notebook || !cover) return;

    timeline.to(art, { ...center, opacity: 1, duration: 0.55, ease: 'power3.inOut' }, 0);
    if (flight.reverse) {
      timeline.to(cover, { rotationY: 0, duration: 0.58, ease: 'sine.inOut' }, 0.16);
      return;
    }

    const bubble = art.querySelector('.bubble--voice');
    const echo = art.querySelector('.bubble--echo');
    const rules = notebook.querySelectorAll('.notebook-rules i, .notebook-drawing i');
    timeline
      .set(cover, { rotationY: 0 }, 0)
      .set(rules, { scaleX: 0 }, 0)
      .to(bubble, { xPercent: -14, yPercent: -10, rotation: -14, duration: 0.41, ease: 'sine.inOut' }, 0)
      .to(echo, { xPercent: 21, yPercent: 14, rotation: 16, duration: 0.41, ease: 'sine.inOut' }, 0)
      .to(art.querySelector('.bubble-stage'), { opacity: 0, duration: 0.31, ease: 'sine.inOut' }, 0.12)
      .to(notebook, { opacity: 1, rotation: -2, duration: 0.42, ease: 'sine.inOut' }, 0.18)
      .to(cover, { rotationY: -150, duration: 0.63, ease: 'sine.inOut' }, 0.34)
      .to(rules, { scaleX: 1, duration: 0.23, stagger: 0.025, ease: 'power2.out' }, 0.61);
    return;
  }

  if (flight.kind === 'experience') {
    timeline.to(art, { opacity: 0, duration: 0.31, ease: 'sine.inOut' }, 0.08);
    return;
  }

  const flap = art.querySelector('.mail-flap');
  const letter = art.querySelector('.mail-letter');
  const seal = art.querySelector('.mail-seal');
  const envelope = art.querySelector('.mail-envelope');

  if (flight.reverse) {
    timeline
      .set(letter, { y: 0, yPercent: -56 }, 0)
      .set(flap, { zIndex: 1, z: -2, rotationX: -171 }, 0)
      .set(seal, { opacity: 0 }, 0)
      .to(art, { ...center, opacity: 1, duration: 0.47, ease: 'power3.inOut' }, 0)
      .to(letter, { yPercent: 0, duration: 0.30, ease: 'sine.inOut' }, 0.24)
      .to(flap, { rotationX: 0, duration: 0.36, ease: 'sine.inOut' }, 0.39)
      .set(flap, { zIndex: 4, z: 6 }, 0.57)
      .to(seal, { opacity: 1, scale: 1, duration: 0.18, ease: 'sine.out' }, 0.64);
    return;
  }

  timeline
    .to(art, { ...camera(bounds, scale, 0.56), opacity: 1, duration: 0.58, ease: 'power3.inOut' }, 0)
    .to(envelope, { rotation: 0, rotationY: 0, rotationX: 8, duration: 0.55, ease: 'sine.inOut' }, 0)
    .to(seal, { opacity: 0, scale: 1.15, duration: 0.22, ease: 'sine.inOut' }, 0.14)
    .to(flap, { rotationX: -171, duration: 0.53, ease: 'sine.inOut' }, 0.15)
    .set(flap, { zIndex: 1, z: -2 }, 0.425)
    .to(letter, { yPercent: -124, xPercent: 14, rotation: -9, duration: 0.59, ease: 'sine.inOut' }, 0.48)
    .to(art, {
      ...camera(bounds, scale * 7.5, 0.60), transformOrigin: '50% 40%',
      duration: 0.54, ease: 'power2.inOut',
    }, 0.81)
    .to(flight.veil, { opacity: 1, duration: 0.37, ease: 'sine.inOut' }, 1.02);
}

function prepare(flight: Flight) {
  const { overlay, panel, tone, source, art, artBox, label, ribbon, rays, diagram } = flight;
  document.body.append(overlay);
  gsap.set(panel, { ...box(source.getBoundingClientRect()), borderRadius: getComputedStyle(source).borderRadius });
  source.dataset.flightSource = '';
  ribbon?.draw(0);
  rays?.draw(0);
  diagram?.draw(0);

  return new Promise<void>((resolve) => {
    const done = () => {
      clearTimeout(flight.deadline);
      resolve();
    };
    const timeline = gsap.timeline({ onComplete: done, onInterrupt: done });
    flight.timeline = timeline;
    flight.deadline = window.setTimeout(() => {
      timeline.totalProgress(1);
      done();
    }, 1650);
    timeline
      .to(panel, {
        x: -2, y: -2, width: innerWidth + 4, height: innerHeight + 4,
        borderRadius: 0, duration: 0.55, ease: 'power3.inOut',
      }, 0)
      .to(tone, { opacity: 1, duration: 0.52, ease: 'sine.inOut' }, 0.04);
    if (label) timeline.to(label, { y: '-=14', opacity: 0, duration: 0.29, ease: 'sine.inOut' }, 0.06);

    if (ribbon) {
      const state = { progress: 0 };
      timeline.to(state, {
        progress: ribbonHandoff, duration: 0.62, ease: 'none',
        onUpdate: () => ribbon.draw(state.progress),
      }, 0);
    } else if (rays) {
      const state = { progress: 0 };
      timeline.to(state, {
        progress: rayHandoff, duration: 0.63, ease: 'none',
        onUpdate: () => rays.draw(state.progress),
      }, 0);
    } else if (diagram) {
      const state = { progress: 0 };
      timeline.to(state, {
        progress: diagramHandoff, duration: 0.58, ease: 'none',
        onUpdate: () => diagram.draw(state.progress),
      }, 0);
    }

    if (art && artBox) animateArt(timeline, flight, art, artBox);
  });
}

document.addEventListener('astro:before-preparation', (event) => {
  finish();
  if (motion.matches) return;
  const from = path(event.from);
  const to = path(event.to);
  const projectPath = from === 'projects' ? to : to === 'projects' ? from : '';
  const project = projectPath.startsWith('projects/') ? projectBySlug(projectPath.slice(9)) : undefined;
  const kind = project ? 'project-detail' : from || to;
  if (!project && (((from && to) || (!from && !to)) || !kinds.has(kind))) return;
  const reverse = project ? to === 'projects' : from !== '';
  const source = project ? findProjectSurface(project.slug, !reverse) : findSurface(kind as TileKind, !reverse);
  if (!source?.getBoundingClientRect().width) return;
  const flight = createFlight(kind as Kind, reverse, source, project?.slug);
  if (!flight) return;

  active = flight;
  const load = event.loader;
  const abort = () => finish(flight);
  event.signal.addEventListener('abort', abort, { once: true });
  flight.removeAbort = () => event.signal.removeEventListener('abort', abort);

  event.loader = async () => {
    try {
      await Promise.all([load(), prepare(flight)]);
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
  const { overlay, panel, kind, ribbon, rays, diagram, projectSlug, art, reverse } = flight;
  const destination = projectSlug ? findProjectSurface(projectSlug, reverse) : findSurface(kind as TileKind, reverse);
  if (!destination) {
    finish(flight);
    return;
  }

  document.body.append(overlay);
  const timeline = gsap.timeline({ onComplete: () => finish(flight, true) });
  flight.timeline = timeline;
  flight.deadline = window.setTimeout(() => finish(flight), 1100);
  if (diagram) {
    const shape = destination.querySelector<HTMLElement>('[data-diagram]');
    const landing = (shape ?? destination).getBoundingClientRect();
    const state = { progress: diagramHandoff };
    timeline
      .to(state, { progress: 1, duration: 0.5, ease: 'none', onUpdate: () => diagram.draw(state.progress, landing) }, 0)
      .to(overlay, { opacity: 0, duration: 0.29, ease: 'sine.inOut' }, 0.21);
    return;
  }
  if (ribbon) {
    const field = destination.querySelector<HTMLElement>('[data-ridge-still]');
    const landing = box((field ?? destination).getBoundingClientRect());
    const state = { progress: ribbonHandoff };
    timeline
      .to(state, { progress: 1, duration: 0.53, ease: 'none', onUpdate: () => ribbon.draw(state.progress, landing) }, 0)
      .to(panel, { ...box(destination.getBoundingClientRect()), borderRadius: getComputedStyle(destination).borderRadius,
        duration: 0.53, ease: 'sine.inOut' }, 0)
      .to(overlay, { opacity: 0, duration: 0.31, ease: 'sine.inOut' }, 0.22);
    return;
  }

  if (rays) {
    const state = { progress: rayHandoff };
    const landing = traceAnchors(destination);
    timeline.to(state, { progress: 1, duration: 0.46, ease: 'none', onUpdate: () => rays.draw(state.progress, landing) }, 0);
  } else if (art && reverse) {
    const landing = destination.querySelector<HTMLElement>('[data-tile-art]');
    if (landing) timeline.to(art, { ...box(landing.getBoundingClientRect()), scale: 1, duration: 0.45, ease: 'sine.inOut' }, 0);
  }
  timeline.to(overlay, { opacity: 0, duration: 0.45, ease: 'sine.inOut' }, rays ? 0.09 : 0);
});

motion.addEventListener('change', ({ matches }) => {
  if (!matches) return;
  finish();
  releasePreparedRibbon();
});

function warmProjects(event: Event) {
  const card = event.target instanceof Element && event.target.closest('[data-motion-card="projects"]');
  if (!card || motion.matches || active) return;
  if (event instanceof PointerEvent && (event.pointerType === 'touch' ||
      (event.relatedTarget instanceof Node && card.contains(event.relatedTarget)))) return;

  const warm = () => {
    if (!active && !motion.matches && card.isConnected) prepareRibbon();
  };
  if ('requestIdleCallback' in window) window.requestIdleCallback(warm);
  else setTimeout(warm, 100);
}

document.addEventListener('pointerover', warmProjects);
document.addEventListener('focusin', warmProjects);
document.addEventListener('astro:page-load', () => {
  if (!findSurface('projects', true)) releasePreparedRibbon();
});
