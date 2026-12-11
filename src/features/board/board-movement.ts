interface Offset { x: number; y: number }
interface Position extends Offset { layer?: number }
interface Drag {
  tile: HTMLElement;
  grip: HTMLButtonElement;
  id: number;
  start: Offset;
  offset: Offset;
  moved: boolean;
}

const storageKey = 'portfolio-board-offsets-v1';
const finePointer = matchMedia('(any-pointer: fine)');

function loadOffsets(): Record<string, Position> {
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(storageKey) ?? '{}');
    return saved && typeof saved === 'object' ? saved as Record<string, Position> : {};
  } catch {
    return {};
  }
}

class PortfolioBoard extends HTMLElement {
  #offsets = loadOffsets();
  #layer = Math.max(0, ...Object.values(this.#offsets).map((position) => Number(position?.layer) || 0));
  #lifetime?: AbortController;
  #resize?: ResizeObserver;

  connectedCallback() {
    const lifetime = new AbortController();
    this.#lifetime = lifetime;
    const options = { signal: lifetime.signal };
    const tiles = Array.from(this.querySelectorAll<HTMLElement>('[data-tile]'));
    const reset = this.closest('nav')?.querySelector<HTMLButtonElement>('[data-board-reset]');
    const position = () => { for (const tile of tiles) this.#applyOffset(tile); };
    const updateReset = () => reset?.setAttribute('aria-disabled', String(Object.keys(this.#offsets).length === 0));
    const save = () => {
      this.#save();
      updateReset();
    };
    let drag: Drag | undefined;
    let suppressClickOn: HTMLElement | undefined;

    this.addEventListener('dragstart', (event) => event.preventDefault(), options);
    this.addEventListener('click', (event) => {
      if (event.detail === 0 || !suppressClickOn?.contains(event.target as Node)) return;
      event.preventDefault();
      event.stopPropagation();
      suppressClickOn = undefined;
    }, { ...options, capture: true });

    for (const tile of tiles) {
      const grip = tile.querySelector('button');
      if (!grip) continue;

      tile.addEventListener('pointerdown', (event) => {
        if (!event.isPrimary || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
        if ((event.pointerType === 'touch' || !finePointer.matches) && !grip.contains(event.target as Node)) return;

        suppressClickOn = undefined;
        drag = {
          tile, grip, id: event.pointerId,
          start: { x: event.clientX, y: event.clientY },
          offset: this.#pixels(tile),
          moved: false,
        };
      }, options);

      grip.addEventListener('keydown', (event) => {
        const step = event.shiftKey ? 40 : 10;
        const directions: Record<string, Offset> = {
          ArrowLeft: { x: -step, y: 0 }, ArrowRight: { x: step, y: 0 },
          ArrowUp: { x: 0, y: -step }, ArrowDown: { x: 0, y: step },
        };
        const nudge = directions[event.key];
        if (!nudge && event.key !== 'Escape') return;
        event.preventDefault();
        if (nudge) {
          const current = this.#pixels(tile);
          this.#move(tile, grip, { x: current.x + nudge.x, y: current.y + nudge.y }, ++this.#layer);
        } else {
          delete this.#offsets[tile.dataset.tile ?? ''];
          this.#applyOffset(tile);
        }
        save();
      }, options);
    }

    window.addEventListener('pointermove', (event) => {
      if (!drag || drag.id !== event.pointerId) return;
      const dx = event.clientX - drag.start.x;
      const dy = event.clientY - drag.start.y;
      if (!drag.moved) {
        if (Math.hypot(dx, dy) < 5) return;
        drag.moved = true;
        drag.tile.dataset.dragging = '';
        if (event.pointerType !== 'touch') drag.tile.setPointerCapture(event.pointerId);
        this.#layer += 1;
      }
      this.#move(drag.tile, drag.grip, { x: drag.offset.x + dx, y: drag.offset.y + dy }, this.#layer);
    }, options);

    const endDrag = (event: PointerEvent) => {
      if (!drag || drag.id !== event.pointerId) return;
      if (drag.moved) {
        delete drag.tile.dataset.dragging;
        suppressClickOn = drag.tile;
        save();
      }
      drag = undefined;
    };
    window.addEventListener('pointerup', endDrag, options);
    window.addEventListener('pointercancel', endDrag, options);

    if (reset) {
      reset.hidden = false;
      updateReset();
      reset.addEventListener('click', () => {
        if (drag?.moved || !Object.keys(this.#offsets).length) return;
        this.#offsets = {};
        this.#layer = 0;
        position();
        save();
      }, options);
    }

    this.dataset.dragReady = '';
    position();
    this.#resize = new ResizeObserver(position);
    this.#resize.observe(this);
  }

  disconnectedCallback() {
    this.#lifetime?.abort();
    this.#resize?.disconnect();
  }

  #pixels(tile: HTMLElement): Offset {
    const saved = this.#offsets[tile.dataset.tile ?? ''];
    return {
      x: Number.isFinite(saved?.x) ? saved.x * this.clientWidth : 0,
      y: Number.isFinite(saved?.y) ? saved.y * this.clientHeight : 0,
    };
  }

  #applyOffset(tile: HTMLElement) {
    const { x, y } = this.#pixels(tile);
    tile.style.setProperty('--move-x', `${x}px`);
    tile.style.setProperty('--move-y', `${y}px`);
    tile.style.setProperty('--tile-layer', String(this.#offsets[tile.dataset.tile ?? '']?.layer ?? 0));
  }

  #move(tile: HTMLElement, grip: HTMLButtonElement, offset: Offset, layer: number) {
    const current = this.#pixels(tile);
    const handle = grip.getBoundingClientRect();
    const left = handle.left + handle.width / 2 - current.x;
    const top = handle.top + handle.height / 2 - current.y;
    const inset = 16;
    const x = Math.max(inset - left, Math.min(offset.x, document.documentElement.clientWidth - inset - left));
    const y = Math.max(inset - top, Math.min(offset.y, document.documentElement.clientHeight - inset - top));
    this.#offsets[tile.dataset.tile ?? ''] = { x: x / this.clientWidth, y: y / this.clientHeight, layer };
    this.#applyOffset(tile);
  }

  #save() {
    try { sessionStorage.setItem(storageKey, JSON.stringify(this.#offsets)); } catch { /* Movement still works until navigation. */ }
  }
}

if (!customElements.get('portfolio-board')) customElements.define('portfolio-board', PortfolioBoard);
