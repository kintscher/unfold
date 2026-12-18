import type { LayerSpecification, StyleSpecification } from 'maplibre-gl';

export type MapLib = typeof import('maplibre-gl');

/** Keyless vector basemaps from OpenFreeMap. `dark` is neutral near-black, which suits the graphite chrome. */
export const STYLE_URL = {
  light: 'https://tiles.openfreemap.org/styles/positron',
  dark: 'https://tiles.openfreemap.org/styles/dark',
} as const;

export const ROUTE_SOURCE = 'unfold-route';

let lib: Promise<MapLib> | null = null;

/**
 * Loads MapLibre on demand (client only). MapLibre 6 runs its tile parsing in a
 * module worker; under a bundler its default worker path points at the wrong
 * chunk, so the worker file is emitted as an asset and passed in explicitly.
 */
export function loadMapLib(): Promise<MapLib> {
  lib ??= import('maplibre-gl').then((ml) => {
    if (!ml.getWorkerUrl()) {
      ml.setWorkerUrl(new URL('maplibre-gl/dist/maplibre-gl-worker.mjs', import.meta.url).href);
    }
    return ml;
  });
  lib.catch(() => (lib = null));
  return lib;
}

export function hasWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2') ?? document.createElement('canvas').getContext('webgl');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return gl != null;
  } catch {
    return false;
  }
}

export function isDarkTheme(): boolean {
  return document.documentElement.classList.contains('dark');
}

let probe: CanvasRenderingContext2D | null = null;

/**
 * Resolves a CSS custom property (hex, oklch, anything) to an `rgb()` string,
 * because MapLibre paint properties need concrete colors.
 */
export function resolveCssColor(el: Element, name: string, fallback: string): string {
  const raw = getComputedStyle(el).getPropertyValue(name).trim();
  if (!raw) return fallback;
  probe ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  if (!probe) return fallback;
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = fallback;
  probe.fillStyle = raw;
  probe.fillRect(0, 0, 1, 1);
  const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
  return `rgb(${r}, ${g}, ${b})`;
}

/** The route as GeoJSON; empty until there are two points to join. */
export function routeGeoJSON(coords: [number, number][]) {
  return {
    type: 'FeatureCollection' as const,
    features:
      coords.length < 2
        ? []
        : [{ type: 'Feature' as const, properties: {}, geometry: { type: 'LineString' as const, coordinates: coords } }],
  };
}

/** Adds the route source and layers on top of a basemap style. Below the labels, street-name halos cut the line into dashes; the pins are HTML markers, so they still sit above it. */
export function withRoute(style: StyleSpecification, coords: [number, number][], colors: { line: string; casing: string }): StyleSpecification {
  const layout = { 'line-join': 'round', 'line-cap': 'round' } as const;
  const layers: LayerSpecification[] = [
    { id: `${ROUTE_SOURCE}-casing`, type: 'line', source: ROUTE_SOURCE, layout, paint: { 'line-color': colors.casing, 'line-width': 7, 'line-opacity': 0.85 } },
    { id: ROUTE_SOURCE, type: 'line', source: ROUTE_SOURCE, layout, paint: { 'line-color': colors.line, 'line-width': 3 } },
  ];
  const base = style.layers.filter((l) => !l.id.startsWith(ROUTE_SOURCE));
  return {
    ...style,
    sources: { ...style.sources, [ROUTE_SOURCE]: { type: 'geojson', data: routeGeoJSON(coords) } },
    layers: [...base, ...layers],
  };
}

/** Strong ease-out, close to the `easeOut` token (cubic-bezier(.23, 1, .32, 1)). */
export const easeOutQuart = (t: number) => 1 - (1 - t) ** 4;

/** Scoped replacements for the parts of maplibre-gl.css the map needs, drawn with Unfold tokens. */
export const MAP_CSS = `
.unfold-map { overflow: hidden; -webkit-tap-highlight-color: transparent; }
.unfold-map .maplibregl-canvas { position: absolute; left: 0; top: 0; }
.unfold-map .maplibregl-canvas:focus-visible { outline: none; box-shadow: inset 0 0 0 2px var(--brand); }
.unfold-map .maplibregl-canvas-container.maplibregl-interactive { cursor: grab; user-select: none; -webkit-user-select: none; }
.unfold-map .maplibregl-canvas-container.maplibregl-interactive:active { cursor: grabbing; }
.unfold-map .maplibregl-canvas-container.maplibregl-touch-zoom-rotate { touch-action: pan-x pan-y; }
.unfold-map .maplibregl-canvas-container.maplibregl-touch-drag-pan { touch-action: pinch-zoom; }
.unfold-map .maplibregl-canvas-container.maplibregl-touch-zoom-rotate.maplibregl-touch-drag-pan { touch-action: none; }
.unfold-map .maplibregl-canvas-container.maplibregl-touch-drag-pan.maplibregl-cooperative-gestures,
.unfold-map .maplibregl-canvas-container.maplibregl-touch-zoom-rotate.maplibregl-touch-drag-pan.maplibregl-cooperative-gestures { touch-action: pan-x pan-y; }
.unfold-map .maplibregl-marker { position: absolute; top: 0; left: 0; will-change: transform; }
.unfold-map .maplibregl-cooperative-gesture-screen {
  position: absolute; inset: 0; z-index: 5; display: flex; align-items: center; justify-content: center;
  padding: 16px; text-align: center; font-size: 13px; font-weight: 520; line-height: 18px; color: var(--foreground);
  background: color-mix(in oklch, var(--background) 62%, transparent);
  opacity: 0; pointer-events: none; transition: opacity 400ms cubic-bezier(.23, 1, .32, 1) 700ms;
}
.unfold-map .maplibregl-cooperative-gesture-screen.maplibregl-show { opacity: 1; transition: opacity 120ms cubic-bezier(.23, 1, .32, 1); }
.unfold-map .maplibregl-cooperative-gesture-screen .maplibregl-mobile-message { display: none; }
@media (hover: none), (pointer: coarse) {
  .unfold-map .maplibregl-cooperative-gesture-screen .maplibregl-desktop-message { display: none; }
  .unfold-map .maplibregl-cooperative-gesture-screen .maplibregl-mobile-message { display: block; }
}
.unfold-pin {
  display: grid; place-items: center; width: 24px; height: 24px; border-radius: 9999px;
  background: var(--chart-1); color: #fff; font-size: 12px; font-weight: 600; line-height: 1;
  font-variant-numeric: tabular-nums; cursor: default; user-select: none;
  box-shadow: 0 0 0 2px var(--card), 0 2px 6px oklch(0 0 0 / 0.28);
}
`;
