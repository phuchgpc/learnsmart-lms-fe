/**
 * A light that runs around an element's border: a bright head with a fading trail and a soft
 * glow, drawn on a canvas laid over the element (48px wider on every side, for the glow). On
 * hover / keyboard focus the light makes one quick extra lap; a press sends two pulses racing
 * both ways from the pressed point. Ported from React Bits' StarBorder (MIT), trimmed to what
 * the app uses (one star, no sparkle).
 *
 * The color is read from a CSS custom property on the element (a theme token), so it follows
 * the group's accent color. Honours `prefers-reduced-motion`: the light then stays put.
 */

export interface StarBorderOptions {
  /** CSS custom property holding the light's color (e.g. `--ls-color-brand`). */
  colorToken: string;
  /** Seconds for one lap. */
  duration: number;
  /** Border width in px. */
  thickness: number;
  /** Trail length as a share of the border (0–1). */
  trailLength: number;
  /** Bloom around the light (0–1). */
  glow: number;
}

/** Room around the element for the glow: the canvas is this much larger on every side. */
export const STAR_BORDER_BLEED = 48;

const LAP = 0.9;
const TAU = Math.PI * 2;

type Rgb = readonly [number, number, number];
interface Point {
  x: number;
  y: number;
}
interface Segment {
  length: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  /** null: a straight side; else the start angle of a corner arc. */
  angle: number | null;
}
interface Shape {
  r: number;
  segments: Segment[];
  total: number;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const wrap = (value: number, total: number) => ((value % total) + total) % total;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2);
const rgba = (rgb: Rgb, alpha: number) =>
  `rgba(${Math.round(rgb[0])}, ${Math.round(rgb[1])}, ${Math.round(rgb[2])}, ${clamp(alpha, 0, 1).toFixed(3)})`;

/** Any CSS color → RGB, through a canvas (it normalises every syntax). */
function toRgb(ctx: CanvasRenderingContext2D, color: string): Rgb {
  ctx.fillStyle = 'black';
  ctx.fillStyle = color;
  const value = String(ctx.fillStyle);
  if (value.startsWith('#')) {
    const hex = parseInt(value.slice(1, 7), 16);
    return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
  }
  const parts = value.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0];
  return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0];
}

/** The border as a path of 4 sides and 4 corner arcs (a pill when the radius is large). */
function outline(width: number, height: number, radius: number): Shape {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  const arc = (Math.PI * r) / 2;
  const across = Math.max(0, width - 2 * r);
  const down = Math.max(0, height - 2 * r);
  const segments: Segment[] = [
    {length: across, x: r, y: 0, dx: 1, dy: 0, angle: null},
    {length: arc, x: width - r, y: r, dx: 0, dy: 0, angle: -Math.PI / 2},
    {length: down, x: width, y: r, dx: 0, dy: 1, angle: null},
    {length: arc, x: width - r, y: height - r, dx: 0, dy: 0, angle: 0},
    {length: across, x: width - r, y: height, dx: -1, dy: 0, angle: null},
    {length: arc, x: r, y: height - r, dx: 0, dy: 0, angle: Math.PI / 2},
    {length: down, x: 0, y: height - r, dx: 0, dy: -1, angle: null},
    {length: arc, x: r, y: r, dx: 0, dy: 0, angle: Math.PI},
  ];
  const total = Math.max(
    1,
    segments.reduce((sum, segment) => sum + segment.length, 0),
  );
  return {r, segments, total};
}

/** The point `distance` along the border. */
function pointAt(shape: Shape, distance: number, point: Point): Point {
  let s = wrap(distance, shape.total);
  for (const segment of shape.segments) {
    if (segment.length > 0 && s <= segment.length) {
      if (segment.angle === null) {
        point.x = segment.x + segment.dx * s;
        point.y = segment.y + segment.dy * s;
      } else {
        const angle = segment.angle + s / shape.r;
        point.x = segment.x + Math.cos(angle) * shape.r;
        point.y = segment.y + Math.sin(angle) * shape.r;
      }
      return point;
    }
    s -= segment.length;
  }
  return point;
}

/** How far along the border the point nearest to (px, py) is. */
function project(shape: Shape, px: number, py: number): number {
  let best = Infinity;
  let found = 0;
  let offset = 0;
  for (const segment of shape.segments) {
    if (segment.length > 0) {
      let s: number;
      let x: number;
      let y: number;
      if (segment.angle === null) {
        s = clamp((px - segment.x) * segment.dx + (py - segment.y) * segment.dy, 0, segment.length);
        x = segment.x + segment.dx * s;
        y = segment.y + segment.dy * s;
      } else {
        let angle = wrap(Math.atan2(py - segment.y, px - segment.x) - segment.angle, TAU);
        if (angle > Math.PI / 2) angle = angle > Math.PI * 1.25 ? 0 : Math.PI / 2;
        s = angle * shape.r;
        x = segment.x + Math.cos(segment.angle + angle) * shape.r;
        y = segment.y + Math.sin(segment.angle + angle) * shape.r;
      }
      const distance = (px - x) ** 2 + (py - y) ** 2;
      if (distance < best) {
        best = distance;
        found = offset + s;
      }
    }
    offset += segment.length;
  }
  return found;
}

/**
 * Starts the light on `root` (the element whose border it follows) drawing into `canvas`.
 * Returns the cleanup.
 */
export function startStarBorder(
  root: HTMLElement,
  canvas: HTMLCanvasElement,
  options: StarBorderOptions,
): () => void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => undefined;
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const point: Point = {x: 0, y: 0};
  const state = {
    width: 0,
    height: 0,
    dpr: 1,
    phase: 0,
    velocity: 0,
    motion: 0,
    lap: -1,
    flash: 0,
    hovered: false,
    focused: false,
    visible: true,
  };
  const pulses: {origin: number; age: number}[] = [];
  let tone: Rgb = [255, 255, 255];
  let toneSource = '';
  let raf = 0;
  let last = performance.now();
  let alive = true;
  let resizePending = true;

  const measure = () => {
    state.width = root.offsetWidth;
    state.height = root.offsetHeight;
    state.dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round((state.width + STAR_BORDER_BLEED * 2) * state.dpr));
    canvas.height = Math.max(1, Math.round((state.height + STAR_BORDER_BLEED * 2) * state.dpr));
  };

  const shape = () =>
    outline(
      Math.max(1, state.width - options.thickness),
      Math.max(1, state.height - options.thickness),
      // A pill: the radius is clamped to half the height.
      Infinity,
    );

  const local = (event: PointerEvent): [number, number] => {
    const rect = root.getBoundingClientRect();
    return [event.clientX - rect.left, event.clientY - rect.top];
  };

  const stroke = (x1: number, y1: number, x2: number, y2: number, width: number, style: string) => {
    ctx.lineWidth = width;
    ctx.strokeStyle = style;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  };

  const drawTrail = (
    path: Shape,
    head: number,
    length: number,
    sign: number,
    intensity: number,
  ) => {
    if (length < 0.5 || intensity <= 0) return;
    const steps = clamp(Math.ceil(length / 2), 2, 90);
    pointAt(path, head, point);
    let px = point.x;
    let py = point.y;
    for (let i = 1; i <= steps; i++) {
      pointAt(path, head - sign * length * (i / steps), point);
      const u = 1 - (i - 0.5) / steps;
      const fade = u * u * intensity;
      ctx.lineCap = i === 1 ? 'round' : 'butt';
      stroke(
        px,
        py,
        point.x,
        point.y,
        2 + 6 * options.glow,
        rgba(tone, fade * 0.15 * options.glow),
      );
      stroke(px, py, point.x, point.y, options.thickness, rgba(tone, fade));
      px = point.x;
      py = point.y;
    }
  };

  const drawHead = (x: number, y: number, intensity: number) => {
    if (intensity <= 0) return;
    const reach = (12 + 40 * options.glow) * 0.8;
    const bloom = ctx.createRadialGradient(x, y, 0, x, y, reach);
    const strength = 0.25 * options.glow * intensity;
    bloom.addColorStop(0, rgba(tone, strength));
    bloom.addColorStop(0.2, rgba(tone, strength * 0.4));
    bloom.addColorStop(0.5, rgba(tone, strength * 0.1));
    bloom.addColorStop(1, rgba(tone, 0));
    ctx.fillStyle = bloom;
    ctx.fillRect(x - reach, y - reach, reach * 2, reach * 2);
  };

  const draw = (path: Shape) => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (state.width < 2 || state.height < 2) return;
    const offset = (STAR_BORDER_BLEED + options.thickness / 2) * state.dpr;
    ctx.setTransform(state.dpr, 0, 0, state.dpr, offset, offset);
    ctx.globalCompositeOperation = 'source-over';

    const total = path.total;
    const speed = Math.abs(state.motion);
    const sign = state.motion >= 0 ? 1 : -1;
    const length = Math.min(speed * options.trailLength * options.duration, total * 0.6);
    const intensity = 1 + 0.6 * state.flash;

    if (state.flash > 0.01) {
      ctx.lineWidth = options.thickness + 2 * options.glow;
      ctx.strokeStyle = rgba(tone, state.flash * 0.25);
      ctx.beginPath();
      ctx.roundRect(
        0,
        0,
        Math.max(1, state.width - options.thickness),
        Math.max(1, state.height - options.thickness),
        Math.max(0, path.r),
      );
      ctx.stroke();
    }

    // At rest (reduced motion) the light shows as a short glowing dash on both sides.
    const still = clamp(1 - speed / Math.max(1, (total / options.duration) * 0.6), 0, 1);
    const rest = (10 + 14 * options.glow + options.thickness * 2) * still;
    drawTrail(path, state.phase, length, sign, Math.min(1, intensity));
    if (still > 0.01) {
      drawTrail(path, state.phase, rest, 1, still);
      drawTrail(path, state.phase, rest, -1, still);
    }

    for (const pulse of pulses) {
      const fade = (1 - pulse.age / 0.65) ** 2;
      const travel = (total / 2) * (1 - (1 - Math.min(1, pulse.age / 0.5)) ** 2);
      const tail = Math.min(travel, total * 0.16);
      for (const way of [1, -1]) {
        const front = pulse.origin + way * travel;
        drawTrail(path, front, tail, way, fade);
        pointAt(path, front, point);
        drawHead(point.x, point.y, fade * 0.8);
      }
    }

    pointAt(path, state.phase, point);
    drawHead(point.x, point.y, Math.min(1.3, intensity));
  };

  const frame = (now: number) => {
    raf = 0;
    if (!alive) return;
    if (resizePending) {
      resizePending = false;
      measure();
    }
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;

    const source = getComputedStyle(root).getPropertyValue(options.colorToken).trim();
    if (source && source !== toneSource) {
      toneSource = source;
      tone = toRgb(ctx, source);
    }

    const path = shape();
    const total = path.total;
    const cruise = reduce ? 0 : total / options.duration;
    state.flash *= Math.exp(-dt / 0.22);
    state.velocity += (cruise - state.velocity) * (1 - Math.exp(-dt / 0.45));
    let extra = 0;
    if (state.lap >= 0) {
      const before = ease(Math.min(1, state.lap / LAP));
      state.lap += dt;
      extra = (ease(Math.min(1, state.lap / LAP)) - before) * total;
      if (state.lap >= LAP) state.lap = -1;
    }
    state.motion = state.velocity + extra / dt;
    state.phase = wrap(state.phase + state.velocity * dt + extra, total);

    for (let i = pulses.length - 1; i >= 0; i--) {
      const pulse = pulses[i];
      if (!pulse) continue;
      pulse.age += dt;
      if (pulse.age >= 0.65) pulses.splice(i, 1);
    }

    draw(path);

    const settling = state.flash > 0.01 || pulses.length > 0;
    const moving = Math.abs(state.motion) > 0.05 || cruise !== 0 || state.lap >= 0;
    if (state.visible && (settling || moving || state.hovered)) raf = requestAnimationFrame(frame);
  };

  const wake = () => {
    if (raf || !alive || !state.visible) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };

  const lap = () => {
    if (state.lap < 0 && !reduce) state.lap = 0;
    wake();
  };
  const onEnter = () => {
    state.hovered = true;
    lap();
  };
  const onLeave = () => {
    state.hovered = false;
    wake();
  };
  const onDown = (event: PointerEvent) => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    const [x, y] = local(event);
    pulses.push({
      origin: project(shape(), x - options.thickness / 2, y - options.thickness / 2),
      age: 0,
    });
    if (pulses.length > 4) pulses.shift();
    state.flash = 1;
    wake();
  };
  const onFocusIn = () => {
    state.focused = root.querySelector(':focus-visible') !== null;
    if (state.focused) lap();
  };
  const onFocusOut = () => {
    state.focused = false;
    wake();
  };

  const resizeObserver = new ResizeObserver(() => {
    resizePending = true;
    wake();
  });
  resizeObserver.observe(root);
  const visibility = new IntersectionObserver(entries => {
    state.visible = entries.some(entry => entry.isIntersecting);
    if (state.visible) wake();
  });
  visibility.observe(root);
  root.addEventListener('pointerenter', onEnter);
  root.addEventListener('pointerleave', onLeave);
  root.addEventListener('pointerdown', onDown);
  root.addEventListener('focusin', onFocusIn);
  root.addEventListener('focusout', onFocusOut);
  wake();

  return () => {
    alive = false;
    cancelAnimationFrame(raf);
    resizeObserver.disconnect();
    visibility.disconnect();
    root.removeEventListener('pointerenter', onEnter);
    root.removeEventListener('pointerleave', onLeave);
    root.removeEventListener('pointerdown', onDown);
    root.removeEventListener('focusin', onFocusIn);
    root.removeEventListener('focusout', onFocusOut);
  };
}
