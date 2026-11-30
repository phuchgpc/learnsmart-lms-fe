import {Grid} from '@astryxdesign/core/Grid';
import {StatCard, type StatCardProps} from './StatCard';

export interface StatGridProps {
  stats: readonly (StatCardProps & {key: string})[];
  /** Tiles per row at most (they wrap below ~220 px each). */
  max?: 3 | 4;
}

/** A row of headline numbers (KPI tiles). */
export function StatGrid({stats, max = 3}: StatGridProps) {
  return (
    <Grid columns={{minWidth: 220, max, repeat: 'fill'}} gap={4} align="stretch">
      {stats.map(({key, ...stat}) => (
        <StatCard key={key} {...stat} />
      ))}
    </Grid>
  );
}
