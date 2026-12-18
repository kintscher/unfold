'use client';
import type { GeoJSONSource, Map as MapLibreMap, Marker } from 'maplibre-gl';
import { animate, useReducedMotion } from 'motion/react';
import { useEffect, useRef } from 'react';
import { springs } from '../../motion';
import {
  easeOutQuart,
  hasWebGL,
  isDarkTheme,
  loadMapLib,
  resolveCssColor,
  ROUTE_SOURCE,
  routeGeoJSON,
  STYLE_URL,
  withRoute,
  type MapLib,
} from './maplibre';

export interface Pin {
  /** Index in the place list (the marker shows index + 1). */
  index: number;
  lat: number;
  lng: number;
}

interface MapCanvasProps {
  pins: Pin[];
  route: boolean;
  /** Fly the camera (true while streaming or replaying); otherwise frame the places instantly. */
  live: boolean;
  active: number | null;
  onActive: (index: number | null) => void;
  onReady: () => void;
  onFail: () => void;
}

const WORLD = { center: [12, 30] as [number, number], zoom: 1.1 };
const FIT = { padding: 48, maxZoom: 14 };
const SEGMENT_MS = 600;

/**
 * The MapLibre surface. Imperative on purpose: markers are plain DOM nodes and
 * the route is a GeoJSON line, both driven from refs so React re-renders never
 * touch the WebGL map.
 */
export function MapCanvas({ pins, route, live, active, onActive, onReady, onFail }: MapCanvasProps) {
  const reduce = useReducedMotion() ?? false;
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const libRef = useRef<MapLib | null>(null);
  const markers = useRef<{ marker: Marker; pin: HTMLDivElement; key: string }[]>([]);
  const ready = useRef(false);
  const moved = useRef(false);

  // Latest values for imperative callbacks.
  const latest = useRef({ pins, route, live, reduce, onActive, onReady, onFail });
  latest.current = { pins, route, live, reduce, onActive, onReady, onFail };

  // Route drawing state: `count` points are fully drawn; the next segment animates in.
  const drawn = useRef({ count: 0, raf: 0, animating: false, coords: [] as [number, number][] });

  const coordsOf = () => (latest.current.route ? latest.current.pins.map((p): [number, number] => [p.lng, p.lat]) : []);

  const setRoute = (coords: [number, number][]) => {
    drawn.current.coords = coords;
    const source = mapRef.current?.getSource(ROUTE_SOURCE) as GeoJSONSource | undefined;
    source?.setData(routeGeoJSON(coords));
  };

  /** Draws any route segments that have not been drawn yet, one after another. */
  const drawRoute = () => {
    const d = drawn.current;
    if (d.animating || !ready.current) return;
    const target = coordsOf();
    if (target.length < d.count) d.count = 0;
    if (target.length === 0) return setRoute([]);
    if (d.count === 0) d.count = 1;
    if (d.count >= target.length) return setRoute(target.slice(0, d.count));
    if (latest.current.reduce || !latest.current.live) {
      d.count = target.length;
      return setRoute(target);
    }
    d.animating = true;
    const from = target[d.count - 1]!;
    const to = target[d.count]!;
    const start = performance.now();
    const frame = (now: number) => {
      const t = Math.min(1, (now - start) / SEGMENT_MS);
      const e = easeOutQuart(t);
      const head: [number, number] = [from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e];
      setRoute([...coordsOf().slice(0, d.count), head]);
      if (t < 1) {
        d.raf = requestAnimationFrame(frame);
        return;
      }
      d.count += 1;
      d.animating = false;
      drawRoute();
    };
    d.raf = requestAnimationFrame(frame);
  };

  const routeColors = () => {
    const el = container.current ?? document.documentElement;
    return {
      line: resolveCssColor(el, '--chart-1', '#3496ef'),
      casing: resolveCssColor(el, '--card', '#ffffff'),
    };
  };

  const applyStyle = (map: MapLibreMap, dark: boolean) => {
    map.setStyle(dark ? STYLE_URL.dark : STYLE_URL.light, {
      transformStyle: (_previous, next) => withRoute(next, drawn.current.coords, routeColors()),
    });
  };

  const moveCamera = () => {
    const map = mapRef.current;
    const lib = libRef.current;
    const { pins: ps, live: isLive, reduce: still } = latest.current;
    if (!map || !lib || !ready.current || ps.length === 0) return;
    const animated = isLive && !still;
    const first = !moved.current;
    moved.current = true;
    if (ps.length === 1) {
      const p = ps[0]!;
      const camera = { center: [p.lng, p.lat] as [number, number], zoom: 13 };
      if (animated) map.flyTo({ ...camera, duration: first ? 1600 : 900, easing: easeOutQuart });
      else map.jumpTo(camera);
      return;
    }
    const bounds = new lib.LngLatBounds();
    for (const p of ps) bounds.extend([p.lng, p.lat]);
    // A route that goes (almost) all the way around: show the whole world, centred on where it starts.
    if (bounds.getEast() - bounds.getWest() > 300) {
      const start = ps[0]!.lng;
      bounds.setSouthWest([start - 180, bounds.getSouth()]);
      bounds.setNorthEast([start + 180, bounds.getNorth()]);
    }
    map.fitBounds(bounds, { ...FIT, duration: animated ? (first ? 1600 : 900) : 0, easing: easeOutQuart });
  };

  const syncMarkers = () => {
    const map = mapRef.current;
    const lib = libRef.current;
    if (!map || !lib || !ready.current) return;
    const { pins: ps, reduce: still } = latest.current;
    let added = 0;
    ps.forEach((p, k) => {
      const key = `${p.index}:${p.lat}:${p.lng}`;
      const existing = markers.current[k];
      if (existing?.key === key) return;
      if (existing) {
        existing.marker.setLngLat([p.lng, p.lat]);
        existing.pin.textContent = String(p.index + 1);
        existing.key = key;
        return;
      }
      const root = document.createElement('div');
      root.setAttribute('aria-hidden', 'true');
      const pin = document.createElement('div');
      pin.className = 'unfold-pin';
      pin.textContent = String(p.index + 1);
      root.appendChild(pin);
      root.addEventListener('pointerenter', () => latest.current.onActive(latest.current.pins[k]?.index ?? null));
      root.addEventListener('pointerleave', () => latest.current.onActive(null));
      const marker = new lib.Marker({ element: root, anchor: 'center' }).setLngLat([p.lng, p.lat]).addTo(map);
      markers.current[k] = { marker, pin, key };
      if (!still) {
        // Places that arrive together (e.g. the map finished loading mid-stream) drop in a quick cascade.
        pin.style.opacity = '0';
        animate(pin, { opacity: [0, 1], y: [-14, 0], scale: [0.6, 1] }, { ...springs.micro, delay: added * 0.07 });
      }
      added += 1;
    });
    for (const extra of markers.current.splice(ps.length)) extra.marker.remove();
  };

  // Create the map once.
  useEffect(() => {
    let cancelled = false;
    let observer: MutationObserver | null = null;
    let failTimer: ReturnType<typeof setTimeout> | undefined;
    const d = drawn.current;
    const fail = () => !cancelled && latest.current.onFail();

    void (async () => {
      if (!hasWebGL()) return fail();
      let lib: MapLib;
      try {
        lib = await loadMapLib();
      } catch {
        return fail();
      }
      if (cancelled || !container.current) return;

      let map: MapLibreMap;
      try {
        map = new lib.Map({
          container: container.current,
          center: WORLD.center,
          zoom: WORLD.zoom,
          attributionControl: false,
          cooperativeGestures: true,
          dragRotate: false,
          pitchWithRotate: false,
          touchPitch: false,
          maxPitch: 0,
          fadeDuration: 150,
        });
      } catch {
        return fail();
      }
      map.touchZoomRotate.disableRotation();
      mapRef.current = map;
      libRef.current = lib;

      let dark = isDarkTheme();
      applyStyle(map, dark);
      failTimer = setTimeout(() => !ready.current && fail(), 12000);

      // A style, sprite or WebGL failure before the first frame means no map; tile hiccups are ignored.
      map.on('error', (e) => {
        const from = e as unknown as { sourceId?: string; tile?: unknown };
        if (!ready.current && !from.sourceId && !from.tile) fail();
      });
      // After a theme swap the new style carries the route as it was when fetched; bring it up to date.
      map.on('style.load', () => setRoute(drawn.current.coords));

      map.once('load', () => {
        if (cancelled) return;
        clearTimeout(failTimer);
        ready.current = true;
        latest.current.onReady();
        syncMarkers();
        moveCamera();
        drawRoute();
      });

      // Keep every place in view when the frame changes size (rotation, window resize), unless the reader has panned.
      let panned = false;
      map.on('movestart', (e) => {
        if ((e as { originalEvent?: unknown }).originalEvent) panned = true;
      });
      map.on('resize', () => {
        if (!panned && !latest.current.live) moveCamera();
      });

      // Follow the app's light/dark switch; the route is re-injected into the new style.
      observer = new MutationObserver(() => {
        const next = isDarkTheme();
        if (next === dark) return;
        dark = next;
        applyStyle(map, dark);
      });
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    })();

    return () => {
      cancelled = true;
      observer?.disconnect();
      clearTimeout(failTimer);
      cancelAnimationFrame(d.raf);
      for (const m of markers.current) m.marker.remove();
      markers.current = [];
      mapRef.current?.remove();
      mapRef.current = null;
      ready.current = false;
      moved.current = false;
      Object.assign(d, { count: 0, animating: false, coords: [] });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // New places: drop markers, extend the route, glide the camera (one move per new place).
  const key = pins.map((p) => `${p.lat},${p.lng}`).join(';');
  useEffect(() => {
    syncMarkers();
    drawRoute();
    const t = setTimeout(moveCamera, 60);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, route]);

  // Highlight the active marker.
  useEffect(() => {
    const p = latest.current.pins;
    markers.current.forEach((m, k) => {
      const on = p[k]?.index === active;
      m.marker.getElement().style.zIndex = on ? '2' : '1';
      animate(m.pin, { scale: on ? 1.15 : 1 }, reduce ? { duration: 0 } : springs.micro);
    });
  }, [active, reduce]);

  return <div ref={container} className="unfold-map absolute inset-0" />;
}
