import { geoDistance, geoGraticule10, geoOrthographic, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import landTopology from "world-atlas/land-110m.json";
import { countryCentroids } from "./countryCentroids";

export interface GlobePin {
  code: string;
  label: string;
  count: number;
}

export interface Globe {
  setPins(pins: GlobePin[]): void;
  focusCountry(code: string): void;
}

export interface GlobeOptions {
  /** Canvas pixels per side; CSS scales it up 2× with pixelated rendering. */
  size?: number;
  /** Paint a starfield behind the globe instead of leaving the canvas transparent. */
  stars?: boolean;
}

// The globe is drawn small, scaled up with pixelated rendering, and snapped to a small palette
// so the edges stay hard like a Win95-era sprite. Pins sit on each country's centroid.
const palette = [
  [0, 0, 0],
  [0, 0, 128],
  [0, 0, 192],
  [0, 168, 0],
] as const;
const [, ocean, grid, land] = palette.map(([r, g, b]) => `rgb(${r} ${g} ${b})`);
const starField = [[6, 9], [88, 14], [12, 80], [83, 86], [91, 52], [4, 44], [70, 4], [26, 92]];
const frameMs = 50;

const topology = landTopology as unknown as Topology<{ land: GeometryCollection }>;
const landShape = feature(topology, topology.objects.land);

function snapToPalette(context: CanvasRenderingContext2D, size: number): void {
  const image = context.getImageData(0, 0, size, size);
  const data = image.data;
  for (let index = 0; index < data.length; index += 4) {
    if (data[index + 3] < 128) {
      data[index + 3] = 0;
      continue;
    }
    let best: readonly number[] = palette[0];
    let bestDistance = Infinity;
    for (const color of palette) {
      const distance = (data[index] - color[0]) ** 2 + (data[index + 1] - color[1]) ** 2 + (data[index + 2] - color[2]) ** 2;
      if (distance < bestDistance) {
        best = color;
        bestDistance = distance;
      }
    }
    data[index] = best[0];
    data[index + 1] = best[1];
    data[index + 2] = best[2];
    data[index + 3] = 255;
  }
  context.putImageData(image, 0, 0);
}

function pinRadius(count: number): number {
  return count >= 50 ? 2 : count >= 5 ? 1.5 : 1;
}

export function createGlobe(canvas: HTMLCanvasElement, tooltip: HTMLElement, options: GlobeOptions = {}): Globe {
  const size = options.size ?? 96;
  const stars = options.stars ? starField.map(([x, y]) => [Math.round((x * size) / 96), Math.round((y * size) / 96)]) : [];
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  const projection = geoOrthographic().translate([size / 2, size / 2]).scale(size / 2 - 3).clipAngle(90);
  const path = context ? geoPath(projection, context) : null;
  const graticule = geoGraticule10();
  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

  // Start centred on Korea.
  const rotation: [number, number] = [-128, -30];
  let target: [number, number] | null = null;
  let pins: (GlobePin & { lon: number; lat: number; x: number; y: number; visible: boolean })[] = [];
  let hovered: string | null = null;
  let drag: { x: number; y: number; rotation: [number, number]; touch: boolean; moved: boolean } | null = null;
  let tipTimer: number | undefined;
  let onScreen = true;
  let blink = false;
  let last = 0;

  const draw = (): void => {
    if (!context || !path) return;
    projection.rotate(rotation);
    context.clearRect(0, 0, size, size);
    context.beginPath();
    path({ type: "Sphere" });
    context.fillStyle = ocean;
    context.fill();
    context.beginPath();
    path(graticule);
    context.strokeStyle = grid;
    context.lineWidth = 1;
    context.stroke();
    context.beginPath();
    path(landShape);
    context.fillStyle = land;
    context.fill();
    snapToPalette(context, size);

    context.fillStyle = "#fff";
    stars.forEach(([x, y]) => context.fillRect(x, y, 1, 1));

    const centre: [number, number] = [-rotation[0], -rotation[1]];
    pins.forEach((pin) => {
      pin.visible = geoDistance([pin.lon, pin.lat], centre) < Math.PI / 2 - 0.05;
      if (!pin.visible) return;
      const [x, y] = projection([pin.lon, pin.lat]) ?? [0, 0];
      pin.x = x;
      pin.y = y;
      const r = Math.round(pinRadius(pin.count) + (pin.code === hovered ? 1 : 0));
      const px = Math.round(x);
      const py = Math.round(y);
      if (blink || pin.code === hovered) {
        context.strokeStyle = "#ff0000";
        context.strokeRect(px - r - 1.5, py - r - 1.5, r * 2 + 4, r * 2 + 4);
      }
      context.fillStyle = "#000";
      context.fillRect(px - r - 1, py - r - 1, r * 2 + 3, r * 2 + 3);
      context.fillStyle = "#ffff00";
      context.fillRect(px - r, py - r, r * 2 + 1, r * 2 + 1);
    });
  };

  const tick = (time: number): void => {
    if (!canvas.isConnected) return;
    requestAnimationFrame(tick);
    if (!onScreen || document.hidden || time - last < frameMs) return;
    const elapsed = Math.min(200, time - last);
    last = time;
    blink = Math.floor(time / 600) % 2 === 0;
    if (target) {
      const dLon = ((target[0] - rotation[0] + 540) % 360) - 180;
      const dLat = target[1] - rotation[1];
      rotation[0] += dLon * 0.25;
      rotation[1] += dLat * 0.25;
      if (Math.abs(dLon) < 0.5 && Math.abs(dLat) < 0.5) target = null;
    } else if (!drag && !hovered && !reducedMotion) {
      rotation[0] = (rotation[0] + elapsed * 0.006) % 360;
    }
    draw();
  };

  const toCanvas = (event: PointerEvent): [number, number] => {
    const box = canvas.getBoundingClientRect();
    return [((event.clientX - box.left) / box.width) * size, ((event.clientY - box.top) / box.height) * size];
  };

  const showTooltip = (pin: (typeof pins)[number] | undefined): void => {
    window.clearTimeout(tipTimer);
    hovered = pin?.code ?? null;
    tooltip.hidden = !pin;
    if (!pin) return;
    tooltip.textContent = `${pin.label} · ${pin.count.toLocaleString("en-US")} ${pin.count === 1 ? "visit" : "visits"}`;
    // Keep the tooltip inside the globe's frame even for pins near the edge.
    const scale = canvas.clientWidth / size;
    const half = tooltip.offsetWidth / 2;
    const frame = tooltip.offsetParent?.clientWidth ?? canvas.clientWidth;
    const x = canvas.offsetLeft + pin.x * scale;
    tooltip.style.left = `${Math.max(half, Math.min(frame - half, x))}px`;
    tooltip.style.top = `${canvas.offsetTop + pin.y * scale}px`;
    draw();
  };

  const pinAt = (event: PointerEvent, reach: number) => {
    const [x, y] = toCanvas(event);
    const distance = (pin: (typeof pins)[number]) => Math.hypot(pin.x - x, pin.y - y);
    return pins
      .filter((pin) => pin.visible && distance(pin) <= reach)
      .sort((a, b) => distance(a) - distance(b))[0];
  };

  // Mouse: drag in any direction, hover a pin for its tooltip. Touch: swipe sideways to turn
  // (vertical swipes scroll the page), tap a pin to show its tooltip for a few seconds.
  canvas.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    target = null;
    drag = { x: event.clientX, y: event.clientY, rotation: [rotation[0], rotation[1]], touch: event.pointerType !== "mouse", moved: false };
    canvas.setPointerCapture?.(event.pointerId);
    canvas.classList.add("is-dragging");
  });
  canvas.addEventListener("pointermove", (event) => {
    if (drag) {
      if (!drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 6) return;
      drag.moved = true;
      const scale = 180 / canvas.getBoundingClientRect().width;
      rotation[0] = drag.rotation[0] + (event.clientX - drag.x) * scale;
      if (!drag.touch) rotation[1] = Math.max(-70, Math.min(70, drag.rotation[1] - (event.clientY - drag.y) * scale));
      showTooltip(undefined);
      return;
    }
    if (event.pointerType === "mouse") showTooltip(pinAt(event, 4));
  });
  const endDrag = (): void => {
    drag = null;
    canvas.classList.remove("is-dragging");
  };
  canvas.addEventListener("pointerup", (event) => {
    const tapped = drag?.touch && !drag.moved;
    endDrag();
    if (!tapped) return;
    const pin = pinAt(event, 7);
    showTooltip(pin);
    if (pin) tipTimer = window.setTimeout(() => showTooltip(undefined), 3000);
  });
  canvas.addEventListener("pointercancel", endDrag);
  canvas.addEventListener("pointerleave", (event) => {
    if (!drag && event.pointerType === "mouse") showTooltip(undefined);
  });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
    }).observe(canvas);
  }

  draw();
  requestAnimationFrame(tick);

  return {
    setPins(next) {
      pins = next.flatMap((pin) => {
        const centroid = countryCentroids[pin.code];
        return centroid ? [{ ...pin, lon: centroid[0], lat: centroid[1], x: 0, y: 0, visible: false }] : [];
      });
      draw();
    },
    focusCountry(code) {
      const centroid = countryCentroids[code];
      if (centroid) target = [-centroid[0], Math.max(-60, Math.min(60, -centroid[1]))];
    },
  };
}
