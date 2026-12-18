'use client';
import type { chart, PartialPropsOf } from '@unfold-ui/core';
import { motion } from 'motion/react';
import { Frame } from '../../primitives/frame';
import { Skeleton, Swap } from '../../primitives/skeleton';
import { str } from '../../lib/stream';
import type { UnfoldComponentProps } from '../../types';
import { Bars } from './bars';
import { Columns } from './columns';
import { toModel, type ChartModel } from './data';
import { Donut } from './donut';
import { Lines } from './lines';
import { DataTable, Grid } from './parts';
import { tweens } from '../../motion';

export type ChartProps = UnfoldComponentProps<PartialPropsOf<typeof chart>>;

/** Body padding (16 top + 20 bottom) plus the plot, so the frame opens near its final height. */
function reserveFor(type: string | undefined, model: ChartModel): number {
  const legend = model.series.length > 1 ? 28 : 0;
  if (type === 'bar') return 36 + Math.max(model.data.length, 4) * 40 - 8;
  if (type === 'donut') return 36 + 184;
  return 36 + legend + 220 + 24;
}

export function Chart({ props, status }: ChartProps) {
  const streaming = status === 'streaming';
  const model = toModel(props, streaming);
  const type = model.type === 'bar' && model.series.length > 1 ? 'column' : model.type;

  return (
    <Frame
      verb="Plotting"
      kind="Chart"
      title={str(props.title)}
      subtitle={str(props.subtitle)}
      source={str(props.source)}
      status={status}
      raw={props}
      reserve={reserveFor(type, model)}
      table={model.data.length ? <DataTable model={model} /> : undefined}
    >
      <Swap ready={!!type} ghost={<ChartGhost />}>
        {type && (
          <motion.div key={type} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={tweens.fade}>
            {type === 'bar' && <Bars model={model} />}
            {type === 'column' && <Columns model={model} />}
            {(type === 'line' || type === 'area') && <Lines model={model} area={type === 'area'} live={streaming} />}
            {type === 'donut' && <Donut model={model} />}
          </motion.div>
        )}
      </Swap>
    </Frame>
  );
}

/** Before the chart type is known: the plot's hairlines and label ghosts, no marks. */
function ChartGhost() {
  return (
    <div>
      <div className="relative" style={{ height: 220 }}>
        <Grid ticks={[0, 0.25, 0.5, 0.75, 1]} min={0} max={1} gutter={40} height={220} />
      </div>
      <div className="mt-2 flex h-4 items-center justify-between pl-10">
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-2 w-8" />
        ))}
      </div>
    </div>
  );
}
