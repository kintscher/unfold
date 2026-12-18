'use client';
import type { PartialPropsOf, map } from '@unfold-ui/core';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { cn } from '../../lib/cn';
import { hasLaterKey, isNum, itemFinal, str } from '../../lib/stream';
import { enter, tint, tweens } from '../../motion';
import { Frame } from '../../primitives/frame';
import { Skeleton } from '../../primitives/skeleton';
import type { UnfoldComponentProps } from '../../types';
import { MapCanvas, type Pin } from './canvas';
import { MAP_CSS } from './maplibre';

type Props = PartialPropsOf<typeof map>;
type Place = NonNullable<NonNullable<Props['places']>[number]>;

const MAP_HEIGHT = 320;
/** Body height before the first place lands: top padding, the map with its borders, list padding and three ghost rows. */
const RESERVE = 16 + MAP_HEIGHT + 2 + 28 + 3 * 52;

const validCoords = (p: Place): p is Place & { lat: number; lng: number } =>
  isNum(p.lat) && isNum(p.lng) && Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180;

/**
 * Places on a live vector map. Each place drops a pin once its item is final,
 * the camera glides to fit everything so far, and a route draws itself from
 * stop to stop.
 */
export function MapView({ props, status }: UnfoldComponentProps<Props>) {
  const streaming = status === 'streaming';
  const places = (props.places ?? []).filter((p): p is Place => p != null);
  const done = !streaming || hasLaterKey(props, 'places');
  const finalCount = places.filter((_, i) => itemFinal(i, places.length, done)).length;
  const shown = places.slice(0, finalCount);
  const route = props.route === true;
  const pins: Pin[] = unwrapLongitudes(
    shown.flatMap((p, index) => (validCoords(p) ? [{ index, lat: p.lat, lng: p.lng }] : [])),
    route,
  );

  const [mapState, setMapState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [active, setActive] = useState<number | null>(null);
  const failed = mapState === 'failed';

  return (
    <Frame
      verb="Mapping"
      kind="Map"
      title={str(props.title)}
      subtitle={str(props.subtitle)}
      source={str(props.source)}
      status={status}
      raw={props}
      bleed
      reserve={RESERVE}
    >
      <style href="unfold-map" precedence="default">
        {MAP_CSS}
      </style>

      {!failed && (
        <div className="relative border-y border-border bg-ghost" style={{ height: MAP_HEIGHT }}>
          <MapCanvas
            pins={pins}
            route={route}
            live={streaming}
            active={active}
            onActive={setActive}
            onReady={() => setMapState('ready')}
            onFail={() => setMapState('failed')}
          />
          <AnimatePresence>
            {mapState === 'loading' && (
              <motion.div key="ghost" className="absolute inset-0" exit={{ opacity: 0 }} transition={tweens.fade}>
                <Skeleton className="size-full rounded-none" />
              </motion.div>
            )}
          </AnimatePresence>
          {mapState === 'ready' && <Attribution />}
        </div>
      )}

      <div className={cn('px-5 pb-4', failed ? 'pt-0' : 'pt-3')}>
        {failed && <p className="m-0 mb-2 text-[12px] leading-4 text-subtle">The map couldn’t load here, so the places are listed instead.</p>}
        <ol className="m-0 -mx-2 list-none p-0">
          {shown.map((p, i) => (
            <PlaceRow
              key={i}
              place={p}
              number={i + 1}
              hasPin={validCoords(p)}
              active={active === i}
              onActive={(on) => setActive(on ? i : null)}
            />
          ))}
          {streaming && (shown.length === 0 ? [0, 1, 2] : places.length > shown.length ? [0] : []).map((k) => <GhostRow key={`ghost-${k}`} />)}
        </ol>
      </div>
    </Frame>
  );
}

/**
 * Shifts longitudes by multiples of 360° so places that straddle the date line stay together
 * (MapLibre draws and fits longitudes beyond ±180). A route unwraps point by point, so every leg
 * takes the short way; unordered places open the circle at its widest empty gap.
 */
function unwrapLongitudes(pins: Pin[], ordered: boolean): Pin[] {
  if (pins.length < 2) return pins;
  if (ordered) {
    let prev = pins[0]!.lng;
    return pins.map((p, i) => {
      if (i === 0) return p;
      const lng = p.lng - 360 * Math.round((p.lng - prev) / 360);
      prev = lng;
      return lng === p.lng ? p : { ...p, lng };
    });
  }
  const sorted = pins.map((p) => p.lng).sort((a, b) => a - b);
  let widest = 360 - (sorted[sorted.length - 1]! - sorted[0]!);
  let cut: number | null = null;
  for (let i = 1; i < sorted.length; i++) {
    const gap = sorted[i]! - sorted[i - 1]!;
    if (gap > widest) {
      widest = gap;
      cut = sorted[i]!;
    }
  }
  return cut === null ? pins : pins.map((p) => (p.lng < cut ? { ...p, lng: p.lng + 360 } : p));
}

function PlaceRow({
  place,
  number,
  hasPin,
  active,
  onActive,
}: {
  place: Place;
  number: number;
  hasPin: boolean;
  active: boolean;
  onActive: (on: boolean) => void;
}) {
  const description = str(place.description);
  const time = str(place.time);
  return (
    <motion.li
      className={cn(
        'grid grid-cols-[20px_1fr_auto] items-start gap-x-3 rounded-[10px] px-2 py-2 transition-colors duration-150',
        active && 'bg-surface-2',
      )}
      onPointerEnter={hasPin ? () => onActive(true) : undefined}
      onPointerLeave={hasPin ? () => onActive(false) : undefined}
      {...enter}
    >
      <span
        aria-hidden
        className="tabular mt-0.5 grid size-5 place-items-center rounded-full text-[11px] font-semibold leading-none text-white"
        style={{ background: hasPin ? 'var(--chart-1)' : tint('var(--chart-1)', 45) }}
      >
        {number}
      </span>
      <div className="min-w-0">
        <div className="truncate text-[14px] font-[520] leading-6 tracking-[-0.006em] text-foreground">{str(place.name)}</div>
        {description && <p className="m-0 line-clamp-2 text-[13px] leading-[19px] text-muted-foreground">{description}</p>}
      </div>
      {time ? <span className="tabular pt-[3px] text-right text-[12px] leading-[18px] text-subtle">{time}</span> : <span />}
    </motion.li>
  );
}

function GhostRow() {
  return (
    <li className="grid grid-cols-[20px_1fr_auto] items-start gap-x-3 px-2 py-2" aria-hidden>
      <span className="mt-0.5 size-5 rounded-full bg-ghost" />
      <div className="flex flex-col gap-2 pt-1.5">
        <Skeleton className="h-3 w-36" />
        <Skeleton className="h-2.5 w-56" />
      </div>
      <Skeleton className="mt-1.5 h-2.5 w-8" />
    </li>
  );
}

/** OpenFreeMap and OpenStreetMap attribution, required by both. Compact, in the map's corner. */
function Attribution() {
  const link = 'text-subtle no-underline [@media(hover:hover)]:hover:text-foreground [@media(hover:hover)]:hover:underline';
  return (
    <motion.div
      className="absolute bottom-1.5 right-1.5 z-[3] rounded-md px-1.5 py-0.5 text-[10px] leading-[14px] text-subtle"
      style={{ background: tint('var(--card)', 82) }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={tweens.fade}
    >
      <a className={link} href="https://openfreemap.org" target="_blank" rel="noreferrer">
        OpenFreeMap
      </a>{' '}
      <a className={link} href="https://www.openmaptiles.org/" target="_blank" rel="noreferrer">
        © OpenMapTiles
      </a>{' '}
      <a className={link} href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
        © OpenStreetMap
      </a>
    </motion.div>
  );
}
